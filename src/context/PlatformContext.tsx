import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { compressImageToDataUrl } from '../lib/imageUtils';
import {
  CURRENCY_CODE,
  DEFAULT_PAYMENT_SETTINGS,
  FIRESTORE_COLLECTIONS,
} from '../services/config';
import {
  ADMIN_EMAILS,
  auth,
  db,
  getReadableAuthError,
  initAnalyticsSafely,
} from '../lib/firebase';
import type {
  DepositRecord,
  MatchResultEntry,
  PaymentSettings,
  Tournament,
  TournamentRegistration,
  UserProfile,
  WalletSummary,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/domain';

interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'error';
  text: string;
}

interface PlatformContextValue {
  authReady: boolean;
  isAdmin: boolean;
  loadingTournaments: boolean;
  paymentSettings: PaymentSettings;
  currentUser: UserProfile | null;
  tournaments: Tournament[];
  registrations: TournamentRegistration[];
  allPlayers: UserProfile[];
  allRegistrations: TournamentRegistration[];
  wallet: WalletSummary;
  transactions: WalletTransaction[];
  deposits: DepositRecord[];
  withdrawals: WithdrawalRequest[];
  adminDeposits: DepositRecord[];
  adminWithdrawals: WithdrawalRequest[];
  matchResults: MatchResultEntry[];
  recentWinners: MatchResultEntry[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  // Auth
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  logout: () => Promise<void>;
  // Player
  updateUserProfile: (patch: {
    fullName: string;
    username: string;
    freeFireUid: string;
    bgmiId: string;
    phone: string;
    country: string;
  }) => Promise<boolean>;
  uploadProfilePhoto: (file: File) => Promise<boolean>;
  updatePreferences: (patch: {
    notifications?: UserProfile['notifications'];
    privacy?: UserProfile['privacy'];
  }) => Promise<boolean>;
  registerForTournament: (tournament: Tournament, teamName: string, inGameId: string) => Promise<boolean>;
  submitDepositRequest: (amount: number, utrNumber: string, screenshot?: File | null) => Promise<boolean>;
  submitWithdrawalRequest: (
    amount: number,
    method: 'UPI' | 'Bank Transfer',
    destination: string
  ) => Promise<boolean>;
  fetchRoomCredentials: (tournamentId: string) => Promise<{ roomId: string; roomPassword: string } | null>;
  // Admin
  loadAdminCollections: () => Promise<void>;
  createTournament: (input: Omit<Tournament, 'id' | 'bookedSlots' | 'roomReleased'>) => Promise<boolean>;
  updateTournament: (id: string, patch: Partial<Tournament>) => Promise<boolean>;
  publishRoomCredentials: (tournamentId: string, roomId: string, roomPassword: string) => Promise<boolean>;
  recordMatchResult: (entry: MatchResultEntry, breakdownNote?: string) => Promise<boolean>;
  settleTournamentResults: (
    tournamentId: string,
    entries: Array<MatchResultEntry & { breakdownNote?: string }>,
    options?: { endMatch?: boolean }
  ) => Promise<{ settled: number; skipped: number }>;
  reviewDeposit: (depositId: string, status: 'approved' | 'rejected', note: string) => Promise<boolean>;
  creditApprovedDeposit: (depositId: string) => Promise<boolean>;
  reviewWithdrawal: (withdrawalId: string, status: 'approved' | 'rejected', note: string) => Promise<boolean>;
  updatePaymentSettings: (settings: PaymentSettings, qrFile?: File | null) => Promise<boolean>;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const EMPTY_WALLET: WalletSummary = {
  userId: '',
  availableBalance: 0,
  depositBalance: 0,
  winningBalance: 0,
  pendingWithdrawals: 0,
  totalDeposits: 0,
  totalWinnings: 0,
  currency: CURRENCY_CODE,
  updatedAt: '',
};

function computeWalletBalances(d: Record<string, unknown>) {
  const availableBalance = Math.max(0, Number(d.availableBalance ?? 0));
  const totalWinnings = Math.max(0, Number(d.totalWinnings ?? 0));
  const totalDeposits = Math.max(0, Number(d.totalDeposits ?? 0));
  const rawWinning =
    d.winningBalance !== undefined ? Number(d.winningBalance) : totalWinnings;
  const winningBalance = Math.min(
    availableBalance,
    Math.max(0, Number.isFinite(rawWinning) ? rawWinning : 0)
  );
  const rawDeposit =
    d.depositBalance !== undefined ? Number(d.depositBalance) : availableBalance - winningBalance;
  const depositBalance = Math.max(0, Number.isFinite(rawDeposit) ? rawDeposit : 0);
  return {
    availableBalance,
    depositBalance,
    winningBalance,
    totalDeposits,
    totalWinnings,
  };
}

const DEFAULT_NOTIFICATIONS: UserProfile['notifications'] = {
  roomRelease: true,
  matchReminders: true,
  walletUpdates: true,
  tournamentAlerts: false,
};

const DEFAULT_PRIVACY: UserProfile['privacy'] = {
  showGameIds: false,
  showMatchHistory: true,
};

function tsToString(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return '';
}

function withTimeout<T>(promise: Promise<T>, ms = 20000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function getReadableWriteError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : '';
  if (msg === 'timeout') return 'Request timed out. Please try again.';
  if (code === 'permission-denied') return 'Permission denied. Please verify account access.';
  if (code === 'unavailable') return 'Connection unavailable. Check your internet and try again.';
  return fallback;
}

const VALID_FORMATS = new Set(['Solo', 'Duo', 'Squad', '1v1', '2v2', '4v4', 'TDM']);

function mapUserDoc(uid: string, data: Record<string, unknown>, isUserAdmin: boolean): UserProfile {
  return {
    uid,
    fullName: String(data.fullName ?? ''),
    username: String(data.username ?? ''),
    email: String(data.email ?? ''),
    photoUrl: String(data.photoUrl ?? ''),
    role: isUserAdmin ? 'admin' : 'player',
    freeFireUid: String(data.freeFireUid ?? ''),
    bgmiId: String(data.bgmiId ?? ''),
    phone: String(data.phone ?? ''),
    country: String(data.country ?? 'India'),
    createdAt: tsToString(data.createdAt),
    notifications: {
      roomRelease: Boolean((data.notifications as UserProfile['notifications'] | undefined)?.roomRelease ?? true),
      matchReminders: Boolean((data.notifications as UserProfile['notifications'] | undefined)?.matchReminders ?? true),
      walletUpdates: Boolean((data.notifications as UserProfile['notifications'] | undefined)?.walletUpdates ?? true),
      tournamentAlerts: Boolean((data.notifications as UserProfile['notifications'] | undefined)?.tournamentAlerts ?? false),
    },
    privacy: {
      showGameIds: Boolean((data.privacy as UserProfile['privacy'] | undefined)?.showGameIds ?? false),
      showMatchHistory: Boolean((data.privacy as UserProfile['privacy'] | undefined)?.showMatchHistory ?? true),
    },
  };
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [registrations, setRegistrations] = useState<TournamentRegistration[]>([]);
  const [wallet, setWallet] = useState<WalletSummary>(EMPTY_WALLET);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResultEntry[]>([]);
  const [recentWinners, setRecentWinners] = useState<MatchResultEntry[]>([]);

  const [allPlayers, setAllPlayers] = useState<UserProfile[]>([]);
  const [allRegistrations, setAllRegistrations] = useState<TournamentRegistration[]>([]);
  const [adminDeposits, setAdminDeposits] = useState<DepositRecord[]>([]);
  const [adminWithdrawals, setAdminWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      const filtered = prev.filter((item) => item.text !== text);
      return [...filtered.slice(-2), { id, tone, text }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadPaymentSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.settings, 'payment'));
      if (snap.exists()) {
        const d = snap.data();
        setPaymentSettings({
          upiId: String(d.upiId ?? '').trim() || DEFAULT_PAYMENT_SETTINGS.upiId,
          accountName: String(d.accountName ?? '').trim() || DEFAULT_PAYMENT_SETTINGS.accountName,
          qrImageUrl: String(d.qrImageUrl ?? '').trim() || DEFAULT_PAYMENT_SETTINGS.qrImageUrl,
          minDeposit: Number(d.minDeposit ?? DEFAULT_PAYMENT_SETTINGS.minDeposit),
          minWithdrawal: Number(d.minWithdrawal ?? DEFAULT_PAYMENT_SETTINGS.minWithdrawal),
          note: String(d.note ?? '').trim() || DEFAULT_PAYMENT_SETTINGS.note,
        });
      }
    } catch {
      setPaymentSettings(DEFAULT_PAYMENT_SETTINGS);
    }
  }, []);

  const loadTournaments = useCallback(async () => {
    setLoadingTournaments(true);
    try {
      const q = query(collection(db, FIRESTORE_COLLECTIONS.tournaments), limit(50));
      const snap = await getDocs(q);
      const loaded: Tournament[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          game: d.game === 'BGMI' ? 'BGMI' : 'Free Fire',
          format: (VALID_FORMATS.has(String(d.format)) ? d.format : 'Squad') as Tournament['format'],
          map: String(d.map ?? ''),
          status: d.status === 'live' || d.status === 'completed' ? d.status : 'upcoming',
          entryFee: Number(d.entryFee ?? 0),
          prizePool: Number(d.prizePool ?? 0),
          perKillPrize: Number(d.perKillPrize ?? 0),
          maxSlots: Number(d.maxSlots ?? 48),
          bookedSlots: Number(d.bookedSlots ?? 0),
          date: String(d.date ?? ''),
          time: String(d.time ?? ''),
          region: String(d.region ?? 'India'),
          bannerUrl: String(d.bannerUrl ?? ''),
          rules: Array.isArray(d.rules) ? d.rules.map(String) : [],
          prizeBreakdown: Array.isArray(d.prizeBreakdown) ? d.prizeBreakdown : [],
          roomReleased: Boolean(d.roomReleased),
          minLevel: d.minLevel !== undefined ? Number(d.minLevel) : undefined,
          maxLevel: d.maxLevel !== undefined ? Number(d.maxLevel) : undefined,
          paidRanks: d.paidRanks !== undefined ? Number(d.paidRanks) : undefined,
          survivalNote: d.survivalNote ? String(d.survivalNote) : undefined,
          killsOutsideTopPaid:
            d.killsOutsideTopPaid !== undefined ? Boolean(d.killsOutsideTopPaid) : undefined,
        };
      });
      setTournaments(loaded);
    } catch {
      setTournaments([]);
    } finally {
      setLoadingTournaments(false);
    }
  }, []);

  const loadRecentWinners = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.matchResults), limit(30))
      );
      const loaded: MatchResultEntry[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            registrationId: String(d.registrationId ?? docSnap.id),
            tournamentId: String(d.tournamentId ?? ''),
            playerName: String(d.playerName ?? ''),
            teamName: String(d.teamName ?? ''),
            placement: Number(d.placement ?? 1),
            kills: Number(d.kills ?? 0),
            prizeAmount: Number(d.prizeAmount ?? 0),
          };
        })
        .filter((item) => item.prizeAmount > 0 || item.placement <= 3)
        .sort((a, b) => b.prizeAmount - a.prizeAmount || a.placement - b.placement)
        .slice(0, 8);
      setRecentWinners(loaded);
    } catch {
      setRecentWinners([]);
    }
  }, []);

  const loadUserRecords = useCallback(async (uid: string) => {
    try {
      const walletSnap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.wallets, uid));
      if (walletSnap.exists()) {
        const d = walletSnap.data();
        const balances = computeWalletBalances(d);
        setWallet({
          userId: uid,
          availableBalance: balances.availableBalance,
          depositBalance: balances.depositBalance,
          winningBalance: balances.winningBalance,
          pendingWithdrawals: Number(d.pendingWithdrawals ?? 0),
          totalDeposits: balances.totalDeposits,
          totalWinnings: balances.totalWinnings,
          currency: String(d.currency ?? CURRENCY_CODE),
          updatedAt: tsToString(d.updatedAt),
        });
      } else {
        setWallet({ ...EMPTY_WALLET, userId: uid });
      }
    } catch {
      setWallet({ ...EMPTY_WALLET, userId: uid });
    }

    try {
      const regSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.registrations), where('userId', '==', uid), limit(50))
      );
      setRegistrations(
        regSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            tournamentId: String(d.tournamentId ?? ''),
            userId: String(d.userId ?? uid),
            teamName: String(d.teamName ?? ''),
            inGameId: String(d.inGameId ?? ''),
            slotNumber: Number(d.slotNumber ?? 1),
            status: d.status ?? 'confirmed',
            registeredAt: tsToString(d.registeredAt),
            placement: d.placement !== undefined ? Number(d.placement) : undefined,
            kills: d.kills !== undefined ? Number(d.kills) : undefined,
            prizeWon: d.prizeWon !== undefined ? Number(d.prizeWon) : undefined,
          };
        })
      );
    } catch {
      setRegistrations([]);
    }

    try {
      const txSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.transactions), where('userId', '==', uid), limit(50))
      );
      setTransactions(
        txSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId ?? uid),
            type: d.type ?? 'deposit',
            amount: Number(d.amount ?? 0),
            currency: String(d.currency ?? CURRENCY_CODE),
            status: d.status ?? 'pending',
            method: String(d.method ?? ''),
            referenceId: String(d.referenceId ?? docSnap.id),
            notes: String(d.notes ?? ''),
            createdAt: tsToString(d.createdAt),
            updatedAt: tsToString(d.updatedAt),
          };
        })
      );
    } catch {
      setTransactions([]);
    }

    try {
      const depSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.deposits), where('userId', '==', uid), limit(50))
      );
      setDeposits(
        depSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId ?? uid),
            playerName: String(d.playerName ?? ''),
            amount: Number(d.amount ?? 0),
            method: String(d.method ?? 'UPI QR'),
            utrNumber: String(d.utrNumber ?? d.orderId ?? ''),
            screenshotUrl: d.screenshotUrl ? String(d.screenshotUrl) : undefined,
            status: d.status ?? 'pending',
            createdAt: tsToString(d.createdAt),
            reviewedAt: tsToString(d.reviewedAt) || undefined,
            reviewNote: d.reviewNote ? String(d.reviewNote) : undefined,
            credited: Boolean(d.credited),
          };
        })
      );
    } catch {
      setDeposits([]);
    }

    try {
      const wdSnap = await getDocs(
        query(collection(db, FIRESTORE_COLLECTIONS.withdrawals), where('userId', '==', uid), limit(50))
      );
      setWithdrawals(
        wdSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId ?? uid),
            playerName: String(d.playerName ?? ''),
            amount: Number(d.amount ?? 0),
            method: d.method === 'Bank Transfer' ? 'Bank Transfer' : 'UPI',
            destination: String(d.destination ?? ''),
            status: d.status ?? 'pending',
            requestedAt: tsToString(d.requestedAt),
            reviewedAt: tsToString(d.reviewedAt) || undefined,
            reviewNote: d.reviewNote ? String(d.reviewNote) : undefined,
          };
        })
      );
    } catch {
      setWithdrawals([]);
    }
  }, []);

  const ensureUserProfile = useCallback(async (user: User, fallbackName?: string): Promise<UserProfile> => {
    let userIsAdmin = Boolean(
      user.email &&
        user.emailVerified &&
        ADMIN_EMAILS.includes(user.email.toLowerCase() as (typeof ADMIN_EMAILS)[number])
    );
    try {
      const adminMarker = await getDoc(doc(db, FIRESTORE_COLLECTIONS.admins, user.uid));
      if (adminMarker.exists()) userIsAdmin = true;
    } catch {
      // Ignore marker lookup failure
    }
    setIsAdmin(userIsAdmin);

    const userRef = doc(db, FIRESTORE_COLLECTIONS.users, user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return mapUserDoc(user.uid, snap.data(), userIsAdmin);
      }
      const displayName = (fallbackName || user.displayName || user.email?.split('@')[0] || 'Player').slice(0, 100);
      const safeUsername = displayName.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) || `player_${user.uid.slice(0, 6)}`;
      const profilePayload = {
        uid: user.uid,
        fullName: displayName,
        username: safeUsername,
        email: user.email || '',
        photoUrl: (user.photoURL || '').slice(0, 500),
        role: 'player' as const,
        freeFireUid: '',
        bgmiId: '',
        phone: '',
        country: 'India',
        notifications: DEFAULT_NOTIFICATIONS,
        privacy: DEFAULT_PRIVACY,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, profilePayload);
      return mapUserDoc(user.uid, { ...profilePayload, createdAt: new Date().toISOString() }, userIsAdmin);
    } catch {
      return {
        uid: user.uid,
        fullName: fallbackName || user.displayName || 'Player',
        username: user.email?.split('@')[0] || 'player',
        email: user.email || '',
        photoUrl: user.photoURL || '',
        role: userIsAdmin ? 'admin' : 'player',
        freeFireUid: '',
        bgmiId: '',
        phone: '',
        country: 'India',
        createdAt: '',
        notifications: DEFAULT_NOTIFICATIONS,
        privacy: DEFAULT_PRIVACY,
      };
    }
  }, []);

  useEffect(() => {
    void initAnalyticsSafely();
    void loadTournaments();
    void loadPaymentSettings();
    void loadRecentWinners();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const profile = await ensureUserProfile(user);
        setCurrentUser(profile);
        await loadUserRecords(user.uid);
      } else {
        setCurrentUser(null);
        setIsAdmin(false);
        setWallet(EMPTY_WALLET);
        setRegistrations([]);
        setTransactions([]);
        setDeposits([]);
        setWithdrawals([]);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [ensureUserProfile, loadPaymentSettings, loadRecentWinners, loadTournaments, loadUserRecords]);

  // Auth
  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthUser(cred.user);
      const profile = await ensureUserProfile(cred.user);
      setCurrentUser(profile);
      await loadUserRecords(cred.user.uid);
      notify('Signed in.', 'success');
      return true;
    } catch (error) {
      notify(getReadableAuthError(error), 'error');
      return false;
    }
  };

  const signUpWithEmail = async (fullName: string, email: string, password: string): Promise<boolean> => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateAuthProfile(cred.user, { displayName: fullName.trim() });
      setAuthUser(cred.user);
      const profile = await ensureUserProfile(cred.user, fullName.trim());
      setCurrentUser(profile);
      notify('Account created.', 'success');
      return true;
    } catch (error) {
      notify(getReadableAuthError(error), 'error');
      return false;
    }
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      setAuthUser(cred.user);
      const profile = await ensureUserProfile(cred.user);
      setCurrentUser(profile);
      await loadUserRecords(cred.user.uid);
      notify('Signed in with Google.', 'success');
      return true;
    } catch (error) {
      notify(getReadableAuthError(error), 'error');
      return false;
    }
  };

  const resetPassword = async (email: string): Promise<boolean> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      notify('Password reset email sent.', 'success');
      return true;
    } catch (error) {
      notify(getReadableAuthError(error), 'error');
      return false;
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<boolean> => {
    if (!authUser || !authUser.email) {
      notify('Sign in with email and password to change it.', 'info');
      return false;
    }
    try {
      const credential = EmailAuthProvider.credential(authUser.email, currentPassword);
      await reauthenticateWithCredential(authUser, credential);
      await updatePassword(authUser, newPassword);
      notify('Password updated.', 'success');
      return true;
    } catch (error) {
      notify(getReadableAuthError(error), 'error');
      return false;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setAuthUser(null);
      setCurrentUser(null);
      setIsAdmin(false);
      setWallet(EMPTY_WALLET);
      setRegistrations([]);
      setTransactions([]);
      setDeposits([]);
      setWithdrawals([]);
      setAllPlayers([]);
      setAllRegistrations([]);
      setAdminDeposits([]);
      setAdminWithdrawals([]);
      notify('Signed out.', 'success');
    } catch {
      notify('Could not sign out. Please try again.', 'error');
    }
  };

  // Player
  const updateUserProfile = async (patch: {
    fullName: string;
    username: string;
    freeFireUid: string;
    bgmiId: string;
    phone: string;
    country: string;
  }): Promise<boolean> => {
    if (!authUser) {
      notify('Please sign in first.', 'info');
      return false;
    }
    try {
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.users, authUser.uid), {
        fullName: patch.fullName.trim().slice(0, 100),
        username: patch.username.trim().slice(0, 40),
        freeFireUid: patch.freeFireUid.trim().slice(0, 32),
        bgmiId: patch.bgmiId.trim().slice(0, 32),
        phone: patch.phone.trim().slice(0, 24),
        country: patch.country.trim().slice(0, 64),
        updatedAt: serverTimestamp(),
      });
      setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
      notify('Profile updated.', 'success');
      return true;
    } catch {
      notify('Could not save profile.', 'error');
      return false;
    }
  };

  const uploadProfilePhoto = async (file: File): Promise<boolean> => {
    if (!authUser) {
      notify('Please sign in first.', 'info');
      return false;
    }
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      notify('Choose an image under 2 MB.', 'error');
      return false;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxDimension: 360,
        maxChars: 180000,
        quality: 0.78,
      });
      await withTimeout(
        updateDoc(doc(db, FIRESTORE_COLLECTIONS.users, authUser.uid), {
          photoUrl: dataUrl,
          updatedAt: serverTimestamp(),
        })
      );
      setCurrentUser((prev) => (prev ? { ...prev, photoUrl: dataUrl } : prev));
      notify('Profile photo updated.', 'success');
      return true;
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not update profile photo.'), 'error');
      return false;
    }
  };

  const updatePreferences = async (patch: {
    notifications?: UserProfile['notifications'];
    privacy?: UserProfile['privacy'];
  }): Promise<boolean> => {
    if (!authUser) {
      notify('Please sign in first.', 'info');
      return false;
    }
    try {
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.users, authUser.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
      return true;
    } catch {
      notify('Could not save preference.', 'error');
      return false;
    }
  };

  const registerForTournament = async (
    tournament: Tournament,
    teamName: string,
    inGameId: string
  ): Promise<boolean> => {
    if (!authUser) {
      notify('Please sign in to register.', 'info');
      return false;
    }

    const regId = `${tournament.id}_${authUser.uid}`;
    const regRef = doc(db, FIRESTORE_COLLECTIONS.registrations, regId);
    const tourRef = doc(db, FIRESTORE_COLLECTIONS.tournaments, tournament.id);
    const walletRef = doc(db, FIRESTORE_COLLECTIONS.wallets, authUser.uid);

    try {
      await withTimeout(
        runTransaction(db, async (tx) => {
          const [tourSnap, regSnap] = await Promise.all([tx.get(tourRef), tx.get(regRef)]);
          if (!tourSnap.exists()) {
            throw new Error('NOT_FOUND');
          }
          if (regSnap.exists()) {
            throw new Error('ALREADY_REGISTERED');
          }
          const tData = tourSnap.data();
          if (tData.status !== 'upcoming') {
            throw new Error('CLOSED');
          }
          const bookedSlots = Number(tData.bookedSlots ?? 0);
          const maxSlots = Number(tData.maxSlots ?? 0);
          const entryFee = Number(tData.entryFee ?? 0);
          if (bookedSlots >= maxSlots) {
            throw new Error('SLOTS_FULL');
          }

          if (entryFee > 0) {
            const walletSnap = await tx.get(walletRef);
            if (!walletSnap.exists()) {
              throw new Error('INSUFFICIENT_BALANCE');
            }
            const { availableBalance, depositBalance, winningBalance } = computeWalletBalances(
              walletSnap.data()
            );
            if (availableBalance < entryFee) {
              throw new Error('INSUFFICIENT_BALANCE');
            }
            const deductFromDeposit = Math.min(depositBalance, entryFee);
            const deductFromWinning = entryFee - deductFromDeposit;
            const nextDeposit = depositBalance - deductFromDeposit;
            const nextWinning = winningBalance - deductFromWinning;
            tx.update(walletRef, {
              availableBalance: nextDeposit + nextWinning,
              depositBalance: nextDeposit,
              winningBalance: nextWinning,
              updatedAt: serverTimestamp(),
            });
            const txRef = doc(collection(db, FIRESTORE_COLLECTIONS.transactions));
            tx.set(txRef, {
              userId: authUser.uid,
              type: 'entry_fee',
              amount: entryFee,
              currency: CURRENCY_CODE,
              status: 'completed',
              method: 'Wallet',
              referenceId: tournament.id,
              notes: String(tData.title ?? tournament.title).slice(0, 100),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          tx.set(regRef, {
            tournamentId: tournament.id,
            userId: authUser.uid,
            teamName: teamName.trim().slice(0, 60),
            inGameId: inGameId.trim().slice(0, 32),
            slotNumber: bookedSlots + 1,
            status: 'confirmed',
            registeredAt: serverTimestamp(),
          });

          tx.update(tourRef, {
            bookedSlots: bookedSlots + 1,
            updatedAt: serverTimestamp(),
          });
        })
      );

      await Promise.all([loadTournaments(), loadUserRecords(authUser.uid)]);
      notify('Slot confirmed.', 'success');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'ALREADY_REGISTERED') {
        notify('Already registered for this tournament.', 'info');
      } else if (msg === 'INSUFFICIENT_BALANCE') {
        notify('Insufficient wallet balance. Please add funds first.', 'error');
      } else if (msg === 'SLOTS_FULL') {
        notify('All slots are full for this tournament.', 'error');
      } else if (msg === 'CLOSED') {
        notify('Registration is closed for this tournament.', 'error');
      } else if (msg === 'NOT_FOUND') {
        notify('Tournament not found.', 'error');
      } else {
        notify(getReadableWriteError(error, 'Registration could not be completed.'), 'error');
      }
      return false;
    }
  };

  const submitDepositRequest = async (
    amount: number,
    utrNumber: string,
    screenshot?: File | null
  ): Promise<boolean> => {
    if (!authUser || !currentUser) {
      notify('Please sign in first.', 'info');
      return false;
    }
    const normalizedUtr = utrNumber.trim().toLowerCase();
    const hasDuplicateUtr = deposits.some(
      (dep) =>
        dep.status !== 'rejected' && dep.utrNumber.trim().toLowerCase() === normalizedUtr
    );
    if (hasDuplicateUtr) {
      notify('This UTR number was already submitted.', 'error');
      return false;
    }
    let screenshotUrl = '';
    if (screenshot) {
      if (!screenshot.type.startsWith('image/') || screenshot.size > 5 * 1024 * 1024) {
        notify('Upload an image under 5 MB.', 'error');
        return false;
      }
      try {
        screenshotUrl = await compressImageToDataUrl(screenshot, {
          maxDimension: 720,
          maxChars: 300000,
          quality: 0.72,
        });
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not process screenshot.', 'error');
        return false;
      }
    }

    try {
      const payload: Record<string, unknown> = {
        userId: authUser.uid,
        playerName: (currentUser.fullName || currentUser.email).slice(0, 100),
        amount,
        method: 'UPI QR',
        utrNumber: utrNumber.trim().slice(0, 64),
        status: 'pending',
        createdAt: serverTimestamp(),
      };
      if (screenshotUrl) payload.screenshotUrl = screenshotUrl;
      await withTimeout(addDoc(collection(db, FIRESTORE_COLLECTIONS.deposits), payload));
      await loadUserRecords(authUser.uid);
      notify('Deposit submitted for verification.', 'success');
      return true;
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not submit deposit request.'), 'error');
      return false;
    }
  };

  const submitWithdrawalRequest = async (
    amount: number,
    method: 'UPI' | 'Bank Transfer',
    destination: string
  ): Promise<boolean> => {
    if (!authUser || !currentUser) {
      notify('Please sign in first.', 'info');
      return false;
    }
    const pendingTotal = withdrawals
      .filter((w) => w.status === 'pending')
      .reduce((sum, w) => sum + w.amount, 0);
    const effectivePending = Math.max(pendingTotal, wallet.pendingWithdrawals);
    const withdrawable = Math.max(0, wallet.winningBalance - effectivePending);
    if (withdrawable <= 0) {
      notify('No winning Coins available to redeem.', 'error');
      return false;
    }
    if (amount > withdrawable) {
      notify('Only winning Coins can be redeemed.', 'error');
      return false;
    }
    try {
      await withTimeout(
        addDoc(collection(db, FIRESTORE_COLLECTIONS.withdrawals), {
          userId: authUser.uid,
          playerName: (currentUser.fullName || currentUser.email).slice(0, 100),
          amount,
          method,
          destination: destination.trim().slice(0, 120),
          status: 'pending',
          requestedAt: serverTimestamp(),
        })
      );
      await loadUserRecords(authUser.uid);
      notify('Redeem request submitted.', 'success');
      return true;
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not submit redeem request.'), 'error');
      return false;
    }
  };

  const fetchRoomCredentials = async (
    tournamentId: string
  ): Promise<{ roomId: string; roomPassword: string } | null> => {
    if (!authUser) return null;
    try {
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.matchRooms, tournamentId));
      if (!snap.exists()) return null;
      const d = snap.data();
      return {
        roomId: String(d.roomId ?? ''),
        roomPassword: String(d.roomPassword ?? ''),
      };
    } catch {
      return null;
    }
  };

  // Admin
  const loadAdminCollections = useCallback(async () => {
    if (!authUser || !isAdmin) return;
    try {
      const [usersSnap, regsSnap, depsSnap, wdsSnap, resSnap] = await Promise.all([
        getDocs(query(collection(db, FIRESTORE_COLLECTIONS.users), limit(50))),
        getDocs(query(collection(db, FIRESTORE_COLLECTIONS.registrations), limit(100))),
        getDocs(query(collection(db, FIRESTORE_COLLECTIONS.deposits), limit(50))),
        getDocs(query(collection(db, FIRESTORE_COLLECTIONS.withdrawals), limit(50))),
        getDocs(query(collection(db, FIRESTORE_COLLECTIONS.matchResults), limit(50))),
      ]);
      setAllPlayers(usersSnap.docs.map((d) => mapUserDoc(d.id, d.data(), false)));
      setAllRegistrations(
        regsSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            tournamentId: String(d.tournamentId ?? ''),
            userId: String(d.userId ?? ''),
            teamName: String(d.teamName ?? ''),
            inGameId: String(d.inGameId ?? ''),
            slotNumber: Number(d.slotNumber ?? 1),
            status: d.status ?? 'confirmed',
            registeredAt: tsToString(d.registeredAt),
          };
        })
      );
      setAdminDeposits(
        depsSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId ?? ''),
            playerName: String(d.playerName ?? ''),
            amount: Number(d.amount ?? 0),
            method: String(d.method ?? 'UPI QR'),
            utrNumber: String(d.utrNumber ?? d.orderId ?? ''),
            screenshotUrl: d.screenshotUrl ? String(d.screenshotUrl) : undefined,
            status: d.status ?? 'pending',
            createdAt: tsToString(d.createdAt),
            reviewedAt: tsToString(d.reviewedAt) || undefined,
            reviewNote: d.reviewNote ? String(d.reviewNote) : undefined,
            credited: Boolean(d.credited),
          };
        })
      );
      setAdminWithdrawals(
        wdsSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId ?? ''),
            playerName: String(d.playerName ?? ''),
            amount: Number(d.amount ?? 0),
            method: d.method === 'Bank Transfer' ? 'Bank Transfer' : 'UPI',
            destination: String(d.destination ?? ''),
            status: d.status ?? 'pending',
            requestedAt: tsToString(d.requestedAt),
            reviewedAt: tsToString(d.reviewedAt) || undefined,
            reviewNote: d.reviewNote ? String(d.reviewNote) : undefined,
          };
        })
      );
      setMatchResults(
        resSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            registrationId: String(d.registrationId ?? docSnap.id),
            tournamentId: String(d.tournamentId ?? ''),
            playerName: String(d.playerName ?? ''),
            teamName: String(d.teamName ?? ''),
            placement: Number(d.placement ?? 1),
            kills: Number(d.kills ?? 0),
            prizeAmount: Number(d.prizeAmount ?? 0),
          };
        })
      );
    } catch {
      notify('Could not load records.', 'error');
    }
  }, [authUser, isAdmin, notify]);

  const createTournament = async (
    input: Omit<Tournament, 'id' | 'bookedSlots' | 'roomReleased'>
  ): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    const id = `ex-${input.game.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString().slice(-6)}`;
    const payload: Record<string, unknown> = {
      title: input.title,
      game: input.game,
      format: input.format,
      map: input.map,
      status: input.status,
      entryFee: input.entryFee,
      prizePool: input.prizePool,
      perKillPrize: input.perKillPrize,
      maxSlots: input.maxSlots,
      date: input.date,
      time: input.time,
      region: input.region,
      bannerUrl: input.bannerUrl,
      rules: input.rules,
      prizeBreakdown: input.prizeBreakdown,
      bookedSlots: 0,
      roomReleased: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.minLevel !== undefined && input.minLevel > 0) payload.minLevel = input.minLevel;
    if (input.maxLevel !== undefined && input.maxLevel > 0) payload.maxLevel = input.maxLevel;
    if (input.paidRanks !== undefined && input.paidRanks > 0) payload.paidRanks = input.paidRanks;
    if (input.survivalNote && input.survivalNote.trim()) {
      payload.survivalNote = input.survivalNote.trim().slice(0, 160);
    }
    if (input.killsOutsideTopPaid !== undefined) {
      payload.killsOutsideTopPaid = input.killsOutsideTopPaid;
    }

    try {
      await withTimeout(setDoc(doc(db, FIRESTORE_COLLECTIONS.tournaments, id), payload));
      await loadTournaments();
      notify('Tournament created.', 'success');
      return true;
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not create tournament.'), 'error');
      return false;
    }
  };

  const updateTournament = async (id: string, patch: Partial<Tournament>): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    try {
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.tournaments, id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      await loadTournaments();
      notify('Tournament updated.', 'success');
      return true;
    } catch {
      notify('Could not update tournament.', 'error');
      return false;
    }
  };

  const publishRoomCredentials = async (
    tournamentId: string,
    roomId: string,
    roomPassword: string
  ): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    try {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.matchRooms, tournamentId), {
        tournamentId,
        roomId: roomId.trim(),
        roomPassword: roomPassword.trim(),
        releasedBy: authUser.uid,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.tournaments, tournamentId), {
        roomReleased: true,
        updatedAt: serverTimestamp(),
      });
      await loadTournaments();
      notify('Room details published.', 'success');
      return true;
    } catch {
      notify('Could not publish room details.', 'error');
      return false;
    }
  };

  const recordMatchResult = async (
    entry: MatchResultEntry,
    breakdownNote?: string
  ): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    try {
      let alreadySettled = false;
      await withTimeout(
        runTransaction(db, async (tx) => {
          const resultRef = doc(collection(db, FIRESTORE_COLLECTIONS.matchResults));
          if (entry.registrationId) {
            const regRef = doc(db, FIRESTORE_COLLECTIONS.registrations, entry.registrationId);
            const regSnap = await tx.get(regRef);
            if (regSnap.exists()) {
              const rData = regSnap.data();
              if (rData.prizeWon !== undefined) {
                alreadySettled = true;
                return;
              }
              const targetUserId = String(rData.userId ?? '');
              const shouldCredit = Boolean(targetUserId && entry.prizeAmount > 0);
              const walletRef = shouldCredit
                ? doc(db, FIRESTORE_COLLECTIONS.wallets, targetUserId)
                : null;
              const walletSnap = walletRef ? await tx.get(walletRef) : null;

              tx.set(resultRef, {
                ...entry,
                recordedAt: serverTimestamp(),
              });
              tx.update(regRef, {
                placement: entry.placement,
                kills: entry.kills,
                prizeWon: entry.prizeAmount,
                status: 'completed',
              });
              if (shouldCredit && walletRef && walletSnap) {
                if (walletSnap.exists()) {
                  const balances = computeWalletBalances(walletSnap.data());
                  tx.update(walletRef, {
                    availableBalance: balances.availableBalance + entry.prizeAmount,
                    depositBalance: balances.depositBalance,
                    winningBalance: balances.winningBalance + entry.prizeAmount,
                    totalWinnings: balances.totalWinnings + entry.prizeAmount,
                    updatedAt: serverTimestamp(),
                  });
                } else {
                  tx.set(walletRef, {
                    userId: targetUserId,
                    availableBalance: entry.prizeAmount,
                    depositBalance: 0,
                    winningBalance: entry.prizeAmount,
                    pendingWithdrawals: 0,
                    totalDeposits: 0,
                    totalWinnings: entry.prizeAmount,
                    currency: CURRENCY_CODE,
                    updatedAt: serverTimestamp(),
                  });
                }
                const txRef = doc(collection(db, FIRESTORE_COLLECTIONS.transactions));
                tx.set(txRef, {
                  userId: targetUserId,
                  type: 'prize_payout',
                  amount: entry.prizeAmount,
                  currency: CURRENCY_CODE,
                  status: 'completed',
                  method: 'Match Prize',
                  referenceId: entry.tournamentId,
                  notes: (breakdownNote || `Rank #${entry.placement} · ${entry.kills} kills`).slice(0, 120),
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
              return;
            }
          }

          tx.set(resultRef, {
            ...entry,
            recordedAt: serverTimestamp(),
          });
        })
      );
      if (alreadySettled) {
        notify('This player has already been settled.', 'info');
        return false;
      }
      setMatchResults((prev) => [entry, ...prev]);
      await Promise.all([loadAdminCollections(), loadUserRecords(authUser.uid), loadRecentWinners()]);
      notify(
        entry.prizeAmount > 0 ? 'Result saved and winning Coins credited.' : 'Result saved (0 Coins prize).',
        'success'
      );
      return true;
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not save result.'), 'error');
      return false;
    }
  };

  const settleTournamentResults = async (
    tournamentId: string,
    entries: Array<MatchResultEntry & { breakdownNote?: string }>,
    options?: { endMatch?: boolean }
  ): Promise<{ settled: number; skipped: number }> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return { settled: 0, skipped: entries.length };
    }
    let settled = 0;
    let skipped = 0;
    try {
      for (const entry of entries) {
        let wasSkipped = false;
        await withTimeout(
          runTransaction(db, async (tx) => {
            const regRef = doc(db, FIRESTORE_COLLECTIONS.registrations, entry.registrationId);
            const regSnap = await tx.get(regRef);
            if (!regSnap.exists()) {
              wasSkipped = true;
              return;
            }
            const rData = regSnap.data();
            if (rData.prizeWon !== undefined) {
              wasSkipped = true;
              return;
            }

            const targetUserId = String(rData.userId ?? '');
            const shouldCredit = Boolean(targetUserId && entry.prizeAmount > 0);
            const walletRef = shouldCredit
              ? doc(db, FIRESTORE_COLLECTIONS.wallets, targetUserId)
              : null;
            const walletSnap = walletRef ? await tx.get(walletRef) : null;

            const resultRef = doc(collection(db, FIRESTORE_COLLECTIONS.matchResults));
            tx.set(resultRef, {
              registrationId: entry.registrationId,
              tournamentId: entry.tournamentId,
              teamName: entry.teamName,
              playerName: entry.playerName,
              placement: entry.placement,
              kills: entry.kills,
              prizeAmount: entry.prizeAmount,
              recordedAt: serverTimestamp(),
            });

            tx.update(regRef, {
              placement: entry.placement,
              kills: entry.kills,
              prizeWon: entry.prizeAmount,
              status: 'completed',
            });

            if (shouldCredit && walletRef && walletSnap) {
              if (walletSnap.exists()) {
                const balances = computeWalletBalances(walletSnap.data());
                tx.update(walletRef, {
                  availableBalance: balances.availableBalance + entry.prizeAmount,
                  depositBalance: balances.depositBalance,
                  winningBalance: balances.winningBalance + entry.prizeAmount,
                  totalWinnings: balances.totalWinnings + entry.prizeAmount,
                  updatedAt: serverTimestamp(),
                });
              } else {
                tx.set(walletRef, {
                  userId: targetUserId,
                  availableBalance: entry.prizeAmount,
                  depositBalance: 0,
                  winningBalance: entry.prizeAmount,
                  pendingWithdrawals: 0,
                  totalDeposits: 0,
                  totalWinnings: entry.prizeAmount,
                  currency: CURRENCY_CODE,
                  updatedAt: serverTimestamp(),
                });
              }
              const txRef = doc(collection(db, FIRESTORE_COLLECTIONS.transactions));
              tx.set(txRef, {
                userId: targetUserId,
                type: 'prize_payout',
                amount: entry.prizeAmount,
                currency: CURRENCY_CODE,
                status: 'completed',
                method: 'Match Prize',
                referenceId: entry.tournamentId,
                notes: (
                  entry.breakdownNote || `Rank #${entry.placement} · ${entry.kills} kills`
                ).slice(0, 120),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          })
        );
        if (wasSkipped) skipped += 1;
        else settled += 1;
      }

      if (options?.endMatch) {
        await withTimeout(
          updateDoc(doc(db, FIRESTORE_COLLECTIONS.tournaments, tournamentId), {
            status: 'completed',
            updatedAt: serverTimestamp(),
          })
        );
      }

      await Promise.all([
        loadTournaments(),
        loadAdminCollections(),
        loadUserRecords(authUser.uid),
        loadRecentWinners(),
      ]);
      notify(
        settled > 0
          ? `Match settled: ${settled} player${settled === 1 ? '' : 's'} updated and credited.`
          : 'No unpaid players to settle.',
        settled > 0 ? 'success' : 'info'
      );
      return { settled, skipped };
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not settle all results.'), 'error');
      return { settled, skipped };
    }
  };

  const reviewDeposit = async (
    depositId: string,
    status: 'approved' | 'rejected',
    note: string
  ): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    try {
      await withTimeout(
        runTransaction(db, async (tx) => {
          const depRef = doc(db, FIRESTORE_COLLECTIONS.deposits, depositId);
          const depSnap = await tx.get(depRef);
          if (!depSnap.exists()) throw new Error('NOT_FOUND');
          const d = depSnap.data();
          if (d.status !== 'pending') throw new Error('ALREADY_REVIEWED');

          const targetUserId = String(d.userId ?? '');
          const amount = Number(d.amount ?? 0);

          if (status === 'approved' && targetUserId && amount > 0) {
            const walletRef = doc(db, FIRESTORE_COLLECTIONS.wallets, targetUserId);
            const walletSnap = await tx.get(walletRef);
            if (walletSnap.exists()) {
              const balances = computeWalletBalances(walletSnap.data());
              tx.update(walletRef, {
                availableBalance: balances.availableBalance + amount,
                depositBalance: balances.depositBalance + amount,
                winningBalance: balances.winningBalance,
                totalDeposits: balances.totalDeposits + amount,
                updatedAt: serverTimestamp(),
              });
            } else {
              tx.set(walletRef, {
                userId: targetUserId,
                availableBalance: amount,
                depositBalance: amount,
                winningBalance: 0,
                pendingWithdrawals: 0,
                totalDeposits: amount,
                totalWinnings: 0,
                currency: CURRENCY_CODE,
                updatedAt: serverTimestamp(),
              });
            }

            const txRef = doc(collection(db, FIRESTORE_COLLECTIONS.transactions));
            tx.set(txRef, {
              userId: targetUserId,
              type: 'deposit',
              amount,
              currency: CURRENCY_CODE,
              status: 'completed',
              method: String(d.method ?? 'UPI QR'),
              referenceId: String(d.utrNumber ?? depositId),
              notes: note.trim().slice(0, 120) || 'Deposit approved',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          tx.update(depRef, {
            status,
            reviewNote: note.trim().slice(0, 240),
            reviewedAt: serverTimestamp(),
            credited: status === 'approved',
          });
        })
      );

      await Promise.all([loadAdminCollections(), loadUserRecords(authUser.uid)]);
      notify(
        status === 'approved' ? 'Deposit approved and wallet credited.' : 'Deposit rejected.',
        'success'
      );
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'ALREADY_REVIEWED') {
        notify('This deposit has already been reviewed.', 'info');
      } else {
        notify(getReadableWriteError(error, 'Could not update deposit.'), 'error');
      }
      return false;
    }
  };

  const creditApprovedDeposit = async (depositId: string): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    try {
      await withTimeout(
        runTransaction(db, async (tx) => {
          const depRef = doc(db, FIRESTORE_COLLECTIONS.deposits, depositId);
          const depSnap = await tx.get(depRef);
          if (!depSnap.exists()) throw new Error('NOT_FOUND');
          const d = depSnap.data();
          if (d.status !== 'approved' || d.credited === true) {
            throw new Error('ALREADY_CREDITED');
          }

          const targetUserId = String(d.userId ?? '');
          const amount = Number(d.amount ?? 0);
          if (!targetUserId || amount <= 0) throw new Error('INVALID_DEPOSIT');

          const walletRef = doc(db, FIRESTORE_COLLECTIONS.wallets, targetUserId);
          const walletSnap = await tx.get(walletRef);
          if (walletSnap.exists()) {
            const balances = computeWalletBalances(walletSnap.data());
            tx.update(walletRef, {
              availableBalance: balances.availableBalance + amount,
              depositBalance: balances.depositBalance + amount,
              winningBalance: balances.winningBalance,
              totalDeposits: balances.totalDeposits + amount,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(walletRef, {
              userId: targetUserId,
              availableBalance: amount,
              depositBalance: amount,
              winningBalance: 0,
              pendingWithdrawals: 0,
              totalDeposits: amount,
              totalWinnings: 0,
              currency: CURRENCY_CODE,
              updatedAt: serverTimestamp(),
            });
          }

          const txRef = doc(collection(db, FIRESTORE_COLLECTIONS.transactions));
          tx.set(txRef, {
            userId: targetUserId,
            type: 'deposit',
            amount,
            currency: CURRENCY_CODE,
            status: 'completed',
            method: String(d.method ?? 'UPI QR'),
            referenceId: String(d.utrNumber ?? depositId),
            notes: 'Approved deposit credited',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          tx.update(depRef, {
            credited: true,
            reviewedAt: serverTimestamp(),
          });
        })
      );

      await Promise.all([loadAdminCollections(), loadUserRecords(authUser.uid)]);
      notify('Wallet credited successfully.', 'success');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'ALREADY_CREDITED') {
        notify('This deposit is already credited.', 'info');
      } else {
        notify(getReadableWriteError(error, 'Could not credit wallet.'), 'error');
      }
      return false;
    }
  };

  const reviewWithdrawal = async (
    withdrawalId: string,
    status: 'approved' | 'rejected',
    note: string
  ): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    try {
      await withTimeout(
        runTransaction(db, async (tx) => {
          const wdRef = doc(db, FIRESTORE_COLLECTIONS.withdrawals, withdrawalId);
          const wdSnap = await tx.get(wdRef);
          if (!wdSnap.exists()) throw new Error('NOT_FOUND');
          const d = wdSnap.data();
          if (d.status !== 'pending') throw new Error('ALREADY_REVIEWED');

          const targetUserId = String(d.userId ?? '');
          const amount = Number(d.amount ?? 0);

          if (status === 'approved' && targetUserId && amount > 0) {
            const walletRef = doc(db, FIRESTORE_COLLECTIONS.wallets, targetUserId);
            const walletSnap = await tx.get(walletRef);
            if (!walletSnap.exists()) {
              throw new Error('INSUFFICIENT_WINNING_BALANCE');
            }
            const balances = computeWalletBalances(walletSnap.data());
            if (balances.winningBalance < amount) {
              throw new Error('INSUFFICIENT_WINNING_BALANCE');
            }
            const nextWinning = balances.winningBalance - amount;
            tx.update(walletRef, {
              availableBalance: balances.depositBalance + nextWinning,
              depositBalance: balances.depositBalance,
              winningBalance: nextWinning,
              updatedAt: serverTimestamp(),
            });

            const txRef = doc(collection(db, FIRESTORE_COLLECTIONS.transactions));
            tx.set(txRef, {
              userId: targetUserId,
              type: 'withdrawal',
              amount,
              currency: CURRENCY_CODE,
              status: 'completed',
              method: String(d.method ?? 'UPI'),
              referenceId: String(d.destination ?? withdrawalId).slice(0, 120),
              notes: note.trim().slice(0, 120) || 'Redeem approved',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          tx.update(wdRef, {
            status,
            reviewNote: note.trim().slice(0, 240),
            reviewedAt: serverTimestamp(),
          });
        })
      );

      await Promise.all([loadAdminCollections(), loadUserRecords(authUser.uid)]);
      notify(
        status === 'approved' ? 'Redeem approved and balance updated.' : 'Redeem rejected.',
        'success'
      );
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'INSUFFICIENT_WINNING_BALANCE') {
        notify('Player does not have enough winning Coins.', 'error');
      } else if (msg === 'ALREADY_REVIEWED') {
        notify('This redeem request has already been reviewed.', 'info');
      } else {
        notify(getReadableWriteError(error, 'Could not update redeem request.'), 'error');
      }
      return false;
    }
  };

  const updatePaymentSettings = async (
    nextSettings: PaymentSettings,
    qrFile?: File | null
  ): Promise<boolean> => {
    if (!authUser || !isAdmin) {
      notify('Access denied.', 'error');
      return false;
    }
    let qrImageUrl = nextSettings.qrImageUrl.trim() || DEFAULT_PAYMENT_SETTINGS.qrImageUrl;
    if (qrFile) {
      if (!qrFile.type.startsWith('image/') || qrFile.size > 5 * 1024 * 1024) {
        notify('Upload a QR image under 5 MB.', 'error');
        return false;
      }
      try {
        qrImageUrl = await compressImageToDataUrl(qrFile, {
          maxDimension: 640,
          maxChars: 300000,
          quality: 0.82,
        });
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not process QR image.', 'error');
        return false;
      }
    }

    try {
      const payload = {
        upiId: nextSettings.upiId.trim().slice(0, 100) || DEFAULT_PAYMENT_SETTINGS.upiId,
        accountName: nextSettings.accountName.trim().slice(0, 100) || DEFAULT_PAYMENT_SETTINGS.accountName,
        qrImageUrl,
        minDeposit: Math.max(1, Number(nextSettings.minDeposit) || 50),
        minWithdrawal: Math.max(1, Number(nextSettings.minWithdrawal) || 100),
        note: nextSettings.note.trim().slice(0, 300) || DEFAULT_PAYMENT_SETTINGS.note,
        updatedAt: serverTimestamp(),
      };
      await withTimeout(setDoc(doc(db, FIRESTORE_COLLECTIONS.settings, 'payment'), payload));
      setPaymentSettings({
        upiId: payload.upiId,
        accountName: payload.accountName,
        qrImageUrl: payload.qrImageUrl,
        minDeposit: payload.minDeposit,
        minWithdrawal: payload.minWithdrawal,
        note: payload.note,
      });
      notify('Payment settings saved.', 'success');
      return true;
    } catch (error) {
      notify(getReadableWriteError(error, 'Could not save payment settings.'), 'error');
      return false;
    }
  };

  const value = useMemo<PlatformContextValue>(
    () => ({
      authReady,
      isAdmin,
      loadingTournaments,
      paymentSettings,
      currentUser,
      tournaments,
      registrations,
      allPlayers,
      allRegistrations,
      wallet,
      transactions,
      deposits,
      withdrawals,
      adminDeposits,
      adminWithdrawals,
      matchResults,
      recentWinners,
      toasts,
      dismissToast,
      notify,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      resetPassword,
      changePassword,
      logout,
      updateUserProfile,
      uploadProfilePhoto,
      updatePreferences,
      registerForTournament,
      submitDepositRequest,
      submitWithdrawalRequest,
      fetchRoomCredentials,
      loadAdminCollections,
      createTournament,
      updateTournament,
      publishRoomCredentials,
      recordMatchResult,
      settleTournamentResults,
      reviewDeposit,
      creditApprovedDeposit,
      reviewWithdrawal,
      updatePaymentSettings,
    }),
    [
      authReady,
      isAdmin,
      loadingTournaments,
      paymentSettings,
      currentUser,
      tournaments,
      registrations,
      allPlayers,
      allRegistrations,
      wallet,
      transactions,
      deposits,
      withdrawals,
      adminDeposits,
      adminWithdrawals,
      matchResults,
      recentWinners,
      toasts,
      dismissToast,
      notify,
      loadAdminCollections,
    ]
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  return ctx;
}
