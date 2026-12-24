export type GameTitle = 'Free Fire' | 'BGMI';

export type MatchFormat = 'Solo' | 'Duo' | 'Squad' | '1v1' | '2v2' | '4v4' | 'TDM';

export type TournamentStatus = 'upcoming' | 'live' | 'completed';

export type RegistrationStatus = 'confirmed' | 'checked_in' | 'completed' | 'cancelled';

export type TransactionType = 'deposit' | 'withdrawal' | 'entry_fee' | 'prize_payout' | 'refund';

export type TransactionStatus = 'pending' | 'processing' | 'approved' | 'completed' | 'rejected' | 'failed';

export type UserRole = 'player' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  photoUrl: string;
  role: UserRole;
  freeFireUid: string;
  bgmiId: string;
  phone: string;
  country: string;
  createdAt: string;
  notifications: {
    roomRelease: boolean;
    matchReminders: boolean;
    walletUpdates: boolean;
    tournamentAlerts: boolean;
  };
  privacy: {
    showGameIds: boolean;
    showMatchHistory: boolean;
  };
}

export interface PrizeTier {
  position: string;
  amount: number;
}

export interface Tournament {
  id: string;
  title: string;
  game: GameTitle;
  format: MatchFormat;
  map: string;
  status: TournamentStatus;
  entryFee: number;
  prizePool: number;
  perKillPrize: number;
  maxSlots: number;
  bookedSlots: number;
  date: string;
  time: string;
  region: string;
  bannerUrl: string;
  rules: string[];
  prizeBreakdown: PrizeTier[];
  roomReleased: boolean;
  minLevel?: number;
  maxLevel?: number;
  paidRanks?: number;
  survivalNote?: string;
  killsOutsideTopPaid?: boolean;
}

export interface TournamentRegistration {
  id: string;
  tournamentId: string;
  userId: string;
  teamName: string;
  inGameId: string;
  slotNumber: number;
  status: RegistrationStatus;
  registeredAt: string;
  placement?: number;
  kills?: number;
  prizeWon?: number;
}

export interface WalletSummary {
  userId: string;
  availableBalance: number;
  depositBalance: number;
  winningBalance: number;
  pendingWithdrawals: number;
  totalDeposits: number;
  totalWinnings: number;
  currency: string;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  currency: string;
  status: TransactionStatus;
  method: string;
  referenceId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  playerName: string;
  amount: number;
  method: 'UPI' | 'Bank Transfer';
  destination: string;
  status: TransactionStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface DepositRecord {
  id: string;
  userId: string;
  playerName: string;
  amount: number;
  method: string;
  utrNumber: string;
  screenshotUrl?: string;
  status: TransactionStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  credited?: boolean;
}

export interface MatchResultEntry {
  registrationId: string;
  tournamentId: string;
  playerName: string;
  teamName: string;
  placement: number;
  kills: number;
  prizeAmount: number;
}

export interface PaymentSettings {
  upiId: string;
  accountName: string;
  qrImageUrl: string;
  minDeposit: number;
  minWithdrawal: number;
  note: string;
}
