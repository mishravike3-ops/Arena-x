import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Trophy,
  KeyRound,
  Users,
  ClipboardList,
  Wallet,
  Award,
  QrCode,
  Plus,
  ShieldAlert,
  Check,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { GameTitle, MatchFormat, PrizeTier, Tournament, TournamentStatus } from '../types/domain';
import {
  ASSETS,
  ROOM_BANNER_PRESETS,
  formatCurrencyCompact,
  getStatusColorClass,
  getStatusLabel,
} from '../services/config';

type AdminTab =
  | 'overview'
  | 'tournaments'
  | 'rooms'
  | 'players'
  | 'registrations'
  | 'finance'
  | 'results'
  | 'qr';

const ADMIN_NAV: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy },
  { id: 'rooms', label: 'Rooms', icon: KeyRound },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'registrations', label: 'Registrations', icon: ClipboardList },
  { id: 'finance', label: 'Deposits & Payouts', icon: Wallet },
  { id: 'results', label: 'Results', icon: Award },
  { id: 'qr', label: 'QR Payment', icon: QrCode },
];

export function AdminDashboardPage() {
  const {
    currentUser,
    isAdmin,
    authReady,
    tournaments,
    allPlayers,
    allRegistrations,
    adminDeposits,
    adminWithdrawals,
    matchResults,
    paymentSettings,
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
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [busy, setBusy] = useState(false);

  // Create tournament
  const [title, setTitle] = useState('');
  const [game, setGame] = useState<GameTitle>('Free Fire');
  const [format, setFormat] = useState<MatchFormat>('Squad');
  const [map, setMap] = useState('Bermuda');
  const [entryFee, setEntryFee] = useState('0');
  const [prizePool, setPrizePool] = useState('0');
  const [perKillPrize, setPerKillPrize] = useState('0');
  const [paidRanks, setPaidRanks] = useState('5');
  const [minLevel, setMinLevel] = useState('0');
  const [maxLevel, setMaxLevel] = useState('0');
  const [survivalNote, setSurvivalNote] = useState('');
  const [killsOutsideTopPaid, setKillsOutsideTopPaid] = useState(true);
  const [rankPrizes, setRankPrizes] = useState<string[]>(['0', '0', '0', '0', '0']);
  const [maxSlots, setMaxSlots] = useState('48');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [selectedBannerUrl, setSelectedBannerUrl] = useState<string>(ASSETS.freeFireCard);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Room publisher
  const [roomTournamentId, setRoomTournamentId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');

  // Match result bulk editor (keyed by registrationId)
  const [resultTournamentId, setResultTournamentId] = useState('');
  const [rowDrafts, setRowDrafts] = useState<Record<string, { rank: string; kills: string }>>({});
  const [showAllResultsHistory, setShowAllResultsHistory] = useState(false);

  // QR payment settings
  const [upiId, setUpiId] = useState(paymentSettings.upiId);
  const [accountName, setAccountName] = useState(paymentSettings.accountName);
  const [minDeposit, setMinDeposit] = useState(String(paymentSettings.minDeposit));
  const [minWithdrawal, setMinWithdrawal] = useState(String(paymentSettings.minWithdrawal));
  const [paymentNote, setPaymentNote] = useState(paymentSettings.note);

  useEffect(() => {
    setUpiId(paymentSettings.upiId);
    setAccountName(paymentSettings.accountName);
    setMinDeposit(String(paymentSettings.minDeposit));
    setMinWithdrawal(String(paymentSettings.minWithdrawal));
    setPaymentNote(paymentSettings.note);
  }, [paymentSettings]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminCollections();
    }
  }, [isAdmin, loadAdminCollections]);

  useEffect(() => {
    if (!roomTournamentId && tournaments[0]?.id) setRoomTournamentId(tournaments[0].id);
    if (!resultTournamentId && tournaments[0]?.id) setResultTournamentId(tournaments[0].id);
  }, [tournaments, roomTournamentId, resultTournamentId]);

  if (authReady && (!currentUser || !isAdmin)) {
    return (
      <div className="mx-auto max-w-[540px] px-4 sm:px-6 py-20 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#e5b143]" strokeWidth={1.5} />
        <h1 className="mt-4 font-display text-4xl font-bold text-white">Restricted Area</h1>
        <p className="mt-2 text-sm text-zinc-400">
          {!currentUser ? 'Sign in to continue.' : 'You do not have access to this page.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          {!currentUser && (
            <Link
              to="/login"
              className="rounded-lg bg-[#e5b143] px-5 py-2.5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a]"
            >
              Sign In
            </Link>
          )}
          <Link
            to="/"
            className="rounded-lg border border-white/[0.12] bg-[#111317] px-5 py-2.5 text-sm font-medium text-white hover:border-white/25"
          >
            Home
          </Link>
        </div>
      </div>
    );
  }

  const syncPaidRankCount = (rawValue: string) => {
    setPaidRanks(rawValue);
    const n = Math.min(12, Math.max(1, Math.floor(Number(rawValue) || 1)));
    setRankPrizes((prev) => {
      if (prev.length === n) return prev;
      if (prev.length < n) {
        return [...prev, ...Array.from({ length: n - prev.length }, () => '0')];
      }
      return prev.slice(0, n);
    });
  };

  const getOrdinalLabel = (rank: number) => {
    if (rank === 1) return '1st Place';
    if (rank === 2) return '2nd Place';
    if (rank === 3) return '3rd Place';
    return `${rank}th Place`;
  };

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date.trim() || !time.trim()) return;
    setBusy(true);
    try {
      const paidRankCount = Math.min(12, Math.max(1, Math.floor(Number(paidRanks) || 1)));
      const prizeBreakdown: PrizeTier[] = rankPrizes
        .slice(0, paidRankCount)
        .map((amt, idx) => ({
          position: getOrdinalLabel(idx + 1),
          amount: Math.max(0, Number(amt) || 0),
        }));
      const minLvNum = Math.max(0, Math.floor(Number(minLevel) || 0));
      const maxLvNum = Math.max(0, Math.floor(Number(maxLevel) || 0));
      const perKillNum = Math.max(0, Number(perKillPrize) || 0);
      const customRules = [
        'Follow official match rules and fair play standards.',
        `Only Top ${paidRankCount} rank${paidRankCount === 1 ? '' : 's'} qualify for rank prize money.`,
      ];
      if (perKillNum > 0) {
        customRules.push(
          killsOutsideTopPaid
            ? `Kill bonus: ${perKillNum} Coins per verified elimination.`
            : `Kill bonus: ${perKillNum} Coins per kill (Top ${paidRankCount} finishers only).`
        );
      }
      if (minLvNum > 0 || maxLvNum > 0) {
        customRules.push(
          minLvNum > 0 && maxLvNum > 0
            ? `Allowed in-game level: ${minLvNum} to ${maxLvNum}.`
            : maxLvNum > 0
              ? `Maximum allowed in-game level: ${maxLvNum}.`
              : `Minimum required in-game level: ${minLvNum}.`
        );
      }
      if (survivalNote.trim()) {
        customRules.push(survivalNote.trim());
      }

      let formattedTime = time.trim();
      const time24Match = formattedTime.match(/^(\d{2}):(\d{2})$/);
      if (time24Match) {
        const rawHour = Number(time24Match[1]);
        const mins = time24Match[2];
        const meridiem = rawHour >= 12 ? 'PM' : 'AM';
        const hour12 = rawHour % 12 || 12;
        formattedTime = `${hour12}:${mins} ${meridiem}`;
      }

      const ok = await createTournament({
        title: title.trim(),
        game,
        format,
        map: map.trim() || 'Standard',
        status: 'upcoming',
        entryFee: Math.max(0, Number(entryFee) || 0),
        prizePool: Math.max(0, Number(prizePool) || 0),
        perKillPrize: perKillNum,
        maxSlots: Math.max(2, Number(maxSlots) || 48),
        date: date.trim(),
        time: formattedTime,
        region: 'India',
        bannerUrl: selectedBannerUrl || (game === 'Free Fire' ? ASSETS.freeFireCard : ASSETS.bgmiCard),
        rules: customRules,
        prizeBreakdown,
        paidRanks: paidRankCount,
        minLevel: minLvNum > 0 ? minLvNum : undefined,
        maxLevel: maxLvNum > 0 ? maxLvNum : undefined,
        survivalNote: survivalNote.trim() || undefined,
        killsOutsideTopPaid,
      });
      if (ok) {
        setTitle('');
        setDate('');
        setTime('');
        setSurvivalNote('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePublishRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomTournamentId || !roomId.trim() || !roomPassword.trim()) return;
    setBusy(true);
    try {
      const ok = await publishRoomCredentials(roomTournamentId, roomId, roomPassword);
      if (ok) {
        setRoomId('');
        setRoomPassword('');
      }
    } finally {
      setBusy(false);
    }
  };

  const getRankPrizeForTournament = (t: Tournament | undefined, rank: number): number => {
    if (!t || rank <= 0) return 0;
    const cutoff = t.paidRanks && t.paidRanks > 0 ? t.paidRanks : t.prizeBreakdown.length;
    if (cutoff > 0 && rank > cutoff) return 0;
    const tier = t.prizeBreakdown[rank - 1];
    return tier ? Math.max(0, Number(tier.amount) || 0) : 0;
  };

  const computeRowPayout = (t: Tournament | undefined, rankStr: string, killsStr: string) => {
    const rankNum = Math.max(0, Math.floor(Number(rankStr) || 0));
    const killsNum = Math.max(0, Math.floor(Number(killsStr) || 0));
    const cutoff = t?.paidRanks && t.paidRanks > 0 ? t.paidRanks : t?.prizeBreakdown.length ?? 0;
    const inTopRanks = rankNum > 0 && (cutoff === 0 || rankNum <= cutoff);
    const rankPrize = inTopRanks ? getRankPrizeForTournament(t, rankNum) : 0;
    const perKill = Math.max(0, Number(t?.perKillPrize ?? 0));
    const killsAllowed = t?.killsOutsideTopPaid === false ? inTopRanks : true;
    const killPrize = killsAllowed ? killsNum * perKill : 0;
    return {
      rankNum,
      killsNum,
      rankPrize,
      killPrize,
      totalPrize: rankPrize + killPrize,
      breakdownNote:
        rankNum > 0
          ? `Rank #${rankNum} (${rankPrize} Coins) + ${killsNum} kills (${killPrize} Coins)`
          : `Unranked (0 Coins) + ${killsNum} kills (${killPrize} Coins)`,
    };
  };

  const handleEndMatchQuick = async (tournamentId: string) => {
    setBusy(true);
    try {
      const ok = await updateTournament(tournamentId, { status: 'completed' });
      if (ok) {
        setResultTournamentId(tournamentId);
        setActiveTab('results');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSingleRow = async (
    t: Tournament,
    regId: string,
    teamName: string,
    playerName: string,
    draft: { rank: string; kills: string }
  ) => {
    const calc = computeRowPayout(t, draft.rank, draft.kills);
    setBusy(true);
    try {
      await recordMatchResult(
        {
          registrationId: regId,
          tournamentId: t.id,
          teamName,
          playerName,
          placement: calc.rankNum > 0 ? calc.rankNum : (t.maxSlots || 99),
          kills: calc.killsNum,
          prizeAmount: calc.totalPrize,
        },
        calc.breakdownNote
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSettleAll = async (t: Tournament, endMatch: boolean) => {
    const regs = allRegistrations.filter((r) => r.tournamentId === t.id && r.prizeWon === undefined);
    if (regs.length === 0) {
      if (endMatch && t.status !== 'completed') {
        await updateTournament(t.id, { status: 'completed' });
      }
      return;
    }
    const entries = regs.map((reg) => {
      const player = allPlayers.find((p) => p.uid === reg.userId);
      const draft = rowDrafts[reg.id] ?? { rank: '', kills: '0' };
      const calc = computeRowPayout(t, draft.rank, draft.kills);
      return {
        registrationId: reg.id,
        tournamentId: t.id,
        teamName: reg.teamName,
        playerName: player?.fullName || reg.teamName,
        placement: calc.rankNum > 0 ? calc.rankNum : (t.maxSlots || 99),
        kills: calc.killsNum,
        prizeAmount: calc.totalPrize,
        breakdownNote: calc.breakdownNote,
      };
    });
    setBusy(true);
    try {
      await settleTournamentResults(t.id, entries, { endMatch });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQrSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updatePaymentSettings({
        upiId,
        accountName,
        qrImageUrl: paymentSettings.qrImageUrl,
        minDeposit: Number(minDeposit) || 50,
        minWithdrawal: Number(minWithdrawal) || 100,
        note: paymentNote,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#0c0e12] p-4">
        <div className="px-3 py-2 mb-3">
          <p className="font-display text-xl font-bold tracking-wide text-white">Admin</p>
        </div>
        <nav className="space-y-1" aria-label="Admin sections">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#e5b143]/12 text-[#e5b143]'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="lg:hidden border-b border-white/[0.08] bg-[#0c0e12] overflow-x-auto px-4 py-2">
        <div className="flex items-center gap-1.5 min-w-max">
          {ADMIN_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[38px] rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === item.id
                  ? 'bg-[#e5b143] text-[#090a0c] font-semibold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
        <div className="max-w-[1120px]">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Overview</h1>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Tournaments', value: String(tournaments.length) },
                  { label: 'Players', value: String(allPlayers.length) },
                  {
                    label: 'Pending Deposits',
                    value: String(adminDeposits.filter((d) => d.status === 'pending').length),
                  },
                  {
                    label: 'Pending Redeems',
                    value: String(adminWithdrawals.filter((w) => w.status === 'pending').length),
                  },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-white/[0.08] bg-[#111317] p-5">
                    <p className="text-xs text-zinc-400">{stat.label}</p>
                    <p className="mt-1.5 font-mono text-3xl font-semibold text-white tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'tournaments' && (
            <div className="space-y-8">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Tournaments</h1>

              <form
                onSubmit={handleCreateTournament}
                className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-[#e5b143]" />
                  <h2 className="font-display text-2xl font-semibold text-white">Create Tournament</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label htmlFor="adminTitle" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Title
                    </label>
                    <input
                      id="adminTitle"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Tournament title"
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white focus:border-[#e5b143] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminGame" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Game
                    </label>
                    <select
                      id="adminGame"
                      value={game}
                      onChange={(e) => {
                        const nextGame = e.target.value as GameTitle;
                        setGame(nextGame);
                        setMap(nextGame === 'Free Fire' ? 'Bermuda' : 'Erangel');
                        const match = ROOM_BANNER_PRESETS.find((p) => p.game === nextGame && p.format === format)
                          || ROOM_BANNER_PRESETS.find((p) => p.game === nextGame);
                        if (match) setSelectedBannerUrl(match.url);
                      }}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white"
                    >
                      <option value="Free Fire">Free Fire</option>
                      <option value="BGMI">BGMI</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div>
                    <label htmlFor="adminFormat" className="block text-xs font-medium text-zinc-300 mb-1.5">Format</label>
                    <select
                      id="adminFormat"
                      value={format}
                      onChange={(e) => {
                        const nextFormat = e.target.value as MatchFormat;
                        setFormat(nextFormat);
                        const match = ROOM_BANNER_PRESETS.find((p) => p.game === game && p.format === nextFormat);
                        if (match) setSelectedBannerUrl(match.url);
                      }}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 text-sm text-white"
                    >
                      <option value="1v1">1v1</option>
                      <option value="2v2">2v2</option>
                      <option value="4v4">4v4</option>
                      <option value="TDM">TDM</option>
                      <option value="Solo">Solo</option>
                      <option value="Duo">Duo</option>
                      <option value="Squad">Squad</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adminMap" className="block text-xs font-medium text-zinc-300 mb-1.5">Map</label>
                    <input
                      id="adminMap"
                      type="text"
                      value={map}
                      onChange={(e) => setMap(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminEntry" className="block text-xs font-medium text-zinc-300 mb-1.5">Entry Fee</label>
                    <input
                      id="adminEntry"
                      type="number"
                      min={0}
                      value={entryFee}
                      onChange={(e) => setEntryFee(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminPrize" className="block text-xs font-medium text-zinc-300 mb-1.5">Prize Pool</label>
                    <input
                      id="adminPrize"
                      type="number"
                      min={0}
                      value={prizePool}
                      onChange={(e) => setPrizePool(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminSlots" className="block text-xs font-medium text-zinc-300 mb-1.5">Max Slots</label>
                    <input
                      id="adminSlots"
                      type="number"
                      min={2}
                      value={maxSlots}
                      onChange={(e) => setMaxSlots(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 border-t border-white/[0.06]">
                  <div>
                    <label htmlFor="adminPerKill" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Per Kill Prize (Coins)
                    </label>
                    <input
                      id="adminPerKill"
                      type="number"
                      min={0}
                      value={perKillPrize}
                      onChange={(e) => setPerKillPrize(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminPaidRanks" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Top Paid Ranks
                    </label>
                    <input
                      id="adminPaidRanks"
                      type="number"
                      min={1}
                      max={12}
                      value={paidRanks}
                      onChange={(e) => syncPaidRankCount(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminMinLevel" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Min Level (0 = Any)
                    </label>
                    <input
                      id="adminMinLevel"
                      type="number"
                      min={0}
                      max={200}
                      value={minLevel}
                      onChange={(e) => setMinLevel(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminMaxLevel" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Max Level (0 = Any)
                    </label>
                    <input
                      id="adminMaxLevel"
                      type="number"
                      min={0}
                      max={200}
                      value={maxLevel}
                      onChange={(e) => setMaxLevel(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div>
                      <label htmlFor="adminSurvivalNote" className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Survival / Qualification Note
                      </label>
                      <input
                        id="adminSurvivalNote"
                        type="text"
                        value={survivalNote}
                        onChange={(e) => setSurvivalNote(e.target.value)}
                        placeholder="e.g. Top 5 survive for rank prize"
                        className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 text-sm text-white"
                      />
                    </div>
                    <label className="flex items-start gap-2.5 pt-2 md:pt-5 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={killsOutsideTopPaid}
                        onChange={(e) => setKillsOutsideTopPaid(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#090a0c] accent-[#e5b143]"
                      />
                      <span>
                        Players ranked below Top {Math.max(1, Math.min(12, Math.floor(Number(paidRanks) || 1)))} still earn per-kill prize (unchecked = strictly 0 Coins total)
                      </span>
                    </label>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-zinc-300 mb-2">
                      Rank Prize Breakdown (0 Coins for everyone below Top {Math.max(1, Math.min(12, Math.floor(Number(paidRanks) || 1)))})
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {rankPrizes.map((amt, idx) => (
                        <div key={idx}>
                          <label htmlFor={`rankPrize-${idx}`} className="block text-[11px] text-zinc-400 mb-1">
                            #{idx + 1} Prize (Coins)
                          </label>
                          <input
                            id={`rankPrize-${idx}`}
                            type="number"
                            min={0}
                            value={amt}
                            onChange={(e) => {
                              const next = [...rankPrizes];
                              next[idx] = e.target.value;
                              setRankPrizes(next);
                            }}
                            className="w-full min-h-[38px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 font-mono text-sm text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <label htmlFor="adminDate" className="block text-xs font-medium text-zinc-300 mb-1.5">Date</label>
                    <input
                      id="adminDate"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      onClick={(e) => {
                        try {
                          (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                        } catch {
                          // Fallback to browser default picker behavior
                        }
                      }}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 text-sm text-white focus:border-[#e5b143] focus:outline-none cursor-pointer"
                    />
                  </div>
                  <div>
                    <label htmlFor="adminTime" className="block text-xs font-medium text-zinc-300 mb-1.5">Time</label>
                    <input
                      id="adminTime"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      onClick={(e) => {
                        try {
                          (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                        } catch {
                          // Fallback to browser default picker behavior
                        }
                      }}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3 text-sm text-white focus:border-[#e5b143] focus:outline-none cursor-pointer"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[42px] rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] disabled:opacity-50"
                  >
                    {busy ? 'Creating...' : 'Create Tournament'}
                  </button>
                </div>

                <div className="pt-2">
                  <p className="text-xs font-medium text-zinc-300 mb-2.5">Select Room Banner</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ROOM_BANNER_PRESETS.map((preset) => {
                      const active = selectedBannerUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSelectedBannerUrl(preset.url)}
                          className={`group relative overflow-hidden rounded-lg border text-left transition-all ${
                            active
                              ? 'border-[#e5b143] ring-1 ring-[#e5b143]'
                              : 'border-white/[0.1] hover:border-white/30'
                          }`}
                        >
                          <div className="aspect-[16/9] w-full bg-[#090a0c]">
                            <img
                              src={preset.url}
                              alt={preset.label}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1 bg-[#090a0c] px-2 py-1.5">
                            <span className="truncate text-[11px] font-medium text-zinc-200">
                              {preset.label}
                            </span>
                            {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#e5b143]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
                <table className="w-full min-w-[600px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                      <th className="py-3.5 px-5">Tournament</th>
                      <th className="py-3.5 px-4">Game</th>
                      <th className="py-3.5 px-4 text-right">Slots</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {tournaments.map((t) => (
                      <tr key={t.id}>
                        <td className="py-3.5 px-5 font-medium text-white">
                          <div className="flex items-center gap-3">
                            {t.bannerUrl && (
                              <img
                                src={t.bannerUrl}
                                alt=""
                                className="h-9 w-16 rounded object-cover shrink-0 bg-[#090a0c]"
                              />
                            )}
                            <div>
                              <p>{t.title}</p>
                              <p className="text-[11px] font-normal text-zinc-400">
                                {[
                                  t.perKillPrize > 0 ? `${t.perKillPrize} Coins/kill` : null,
                                  t.paidRanks ? `Top ${t.paidRanks} paid` : null,
                                  t.maxLevel ? `Max Lv ${t.maxLevel}` : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ') || 'Standard payout'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-400">{t.game} · {t.format}</td>
                        <td className="py-3.5 px-4 text-right font-mono text-zinc-200 tabular-nums">
                          {t.bookedSlots}/{t.maxSlots}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <select
                              aria-label={`Status for ${t.title}`}
                              value={t.status}
                              onChange={(e) =>
                                void updateTournament(t.id, { status: e.target.value as TournamentStatus })
                              }
                              className="rounded-lg border border-white/[0.1] bg-[#090a0c] px-2.5 py-1.5 text-xs text-white"
                            >
                              <option value="upcoming">Upcoming</option>
                              <option value="live">Live</option>
                              <option value="completed">Completed</option>
                            </select>
                            {t.status !== 'completed' ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleEndMatchQuick(t.id)}
                                className="rounded-lg bg-[#e5b143] px-3 py-1.5 text-xs font-semibold text-[#090a0c] hover:bg-[#f0c15a] whitespace-nowrap disabled:opacity-50"
                              >
                                End Match
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setResultTournamentId(t.id);
                                  setActiveTab('results');
                                }}
                                className="rounded-lg border border-white/[0.14] bg-[#1c2028] px-3 py-1.5 text-xs font-medium text-white hover:border-[#e5b143]/50 whitespace-nowrap"
                              >
                                Results
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {tournaments.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-10 px-5 text-center text-sm text-zinc-400">
                          No tournaments created yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'rooms' && (
            <div className="space-y-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Room Credentials</h1>
              <form
                onSubmit={handlePublishRoom}
                className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 space-y-4 max-w-xl"
              >
                <div>
                  <label htmlFor="roomTournament" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Tournament
                  </label>
                  <select
                    id="roomTournament"
                    value={roomTournamentId}
                    onChange={(e) => setRoomTournamentId(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white"
                  >
                    {tournaments.length === 0 && <option value="">No tournaments</option>}
                    {tournaments.map((t) => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    placeholder="Room ID"
                    className="min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white"
                  />
                  <input
                    type="text"
                    value={roomPassword}
                    onChange={(e) => setRoomPassword(e.target.value)}
                    placeholder="Room Password"
                    className="min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || tournaments.length === 0}
                  className="min-h-[44px] rounded-lg bg-[#e5b143] px-6 text-sm font-semibold text-[#090a0c] disabled:opacity-50"
                >
                  Publish
                </button>
              </form>
            </div>
          )}

          {activeTab === 'players' && (
            <div className="space-y-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Players</h1>
              <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
                <table className="w-full min-w-[580px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                      <th className="py-3.5 px-5">Name</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Free Fire UID</th>
                      <th className="py-3.5 px-5">BGMI ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {allPlayers.map((player) => (
                      <tr key={player.uid}>
                        <td className="py-3.5 px-5 font-medium text-white">{player.fullName}</td>
                        <td className="py-3.5 px-4 text-zinc-400">{player.email}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-zinc-300">{player.freeFireUid || '—'}</td>
                        <td className="py-3.5 px-5 font-mono text-xs text-zinc-300">{player.bgmiId || '—'}</td>
                      </tr>
                    ))}
                    {allPlayers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-10 px-5 text-center text-sm text-zinc-400">
                          No players yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'registrations' && (
            <div className="space-y-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Registrations</h1>
              <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
                <table className="w-full min-w-[580px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                      <th className="py-3.5 px-5">Team</th>
                      <th className="py-3.5 px-4">In-Game ID</th>
                      <th className="py-3.5 px-4 text-right">Slot</th>
                      <th className="py-3.5 px-5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {allRegistrations.map((reg) => (
                      <tr key={reg.id}>
                        <td className="py-3.5 px-5 font-medium text-white">{reg.teamName}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-zinc-300">{reg.inGameId}</td>
                        <td className="py-3.5 px-4 text-right font-mono text-zinc-200">#{reg.slotNumber}</td>
                        <td className={`py-3.5 px-5 text-right text-xs font-medium ${getStatusColorClass(reg.status)}`}>
                          {getStatusLabel(reg.status)}
                        </td>
                      </tr>
                    ))}
                    {allRegistrations.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-10 px-5 text-center text-sm text-zinc-400">
                          No registrations yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'finance' && (
            <div className="space-y-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Deposits &amp; Payouts</h1>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
                  <h2 className="font-display text-2xl font-semibold text-white">Deposit Requests</h2>
                  {adminDeposits.length === 0 ? (
                    <p className="mt-3 text-sm text-zinc-400">No deposit requests.</p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {adminDeposits.map((dep) => {
                        const normalizedUtr = dep.utrNumber.trim().toLowerCase();
                        const duplicateCount = normalizedUtr
                          ? adminDeposits.filter(
                              (other) => other.utrNumber.trim().toLowerCase() === normalizedUtr
                            ).length
                          : 0;
                        return (
                        <div key={dep.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/[0.06] pt-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white">
                              {dep.playerName} · {formatCurrencyCompact(dep.amount)}
                            </p>
                            <p className="text-xs font-mono text-zinc-400">
                              UTR: {dep.utrNumber} · {getStatusLabel(dep.status)}
                            </p>
                            {duplicateCount > 1 && (
                              <p className="mt-1 text-xs font-medium text-red-400">
                                Warning: Duplicate UTR ({duplicateCount} requests)
                              </p>
                            )}
                            {dep.screenshotUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewImageUrl(dep.screenshotUrl ?? null)}
                                className="mt-2 inline-flex items-center gap-2 text-xs text-[#e5b143] underline"
                              >
                                <img
                                  src={dep.screenshotUrl}
                                  alt="Payment screenshot"
                                  className="h-10 w-10 rounded border border-white/[0.1] object-cover"
                                />
                                <span>View Screenshot</span>
                              </button>
                            )}
                          </div>
                          {dep.status === 'pending' && (
                            <div className="flex gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void reviewDeposit(dep.id, 'approved', 'Verified')}
                                className="rounded-md bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => void reviewDeposit(dep.id, 'rejected', 'Invalid reference')}
                                className="rounded-md bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-300"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                          {dep.status === 'approved' && !dep.credited && (
                            <button
                              type="button"
                              onClick={() => void creditApprovedDeposit(dep.id)}
                              className="rounded-md bg-[#e5b143] px-3 py-1.5 text-xs font-semibold text-[#090a0c] shrink-0"
                            >
                              Credit {formatCurrencyCompact(dep.amount)}
                            </button>
                          )}
                          {dep.status === 'approved' && dep.credited && (
                            <span className="text-xs font-medium text-emerald-400 shrink-0">
                              Credited
                            </span>
                          )}
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
                  <h2 className="font-display text-2xl font-semibold text-white">Redeem Requests</h2>
                  {adminWithdrawals.length === 0 ? (
                    <p className="mt-3 text-sm text-zinc-400">No redeem requests.</p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {adminWithdrawals.map((wd) => (
                        <div key={wd.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/[0.06] pt-3">
                          <div>
                            <p className="text-sm font-medium text-white">
                              {wd.playerName} · {formatCurrencyCompact(wd.amount)}
                            </p>
                            <p className="text-xs text-zinc-400">
                              {wd.method} · {wd.destination} · {getStatusLabel(wd.status)}
                            </p>
                          </div>
                          {wd.status === 'pending' && (
                            <div className="flex gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void reviewWithdrawal(wd.id, 'approved', 'Approved')}
                                className="rounded-md bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => void reviewWithdrawal(wd.id, 'rejected', 'Rejected')}
                                className="rounded-md bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-300"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'results' && (() => {
            const selectedTournament = tournaments.find((t) => t.id === resultTournamentId);
            const tournamentRegs = allRegistrations.filter((r) => r.tournamentId === resultTournamentId);
            const unpaidRegs = tournamentRegs.filter((r) => r.prizeWon === undefined);
            const totalPendingPayout = unpaidRegs.reduce((sum, reg) => {
              const draft = rowDrafts[reg.id] ?? { rank: '', kills: '0' };
              return sum + computeRowPayout(selectedTournament, draft.rank, draft.kills).totalPrize;
            }, 0);
            const filteredHistory = showAllResultsHistory
              ? matchResults
              : matchResults.filter((m) => m.tournamentId === resultTournamentId);
            const paidCutoff = selectedTournament?.paidRanks ?? selectedTournament?.prizeBreakdown.length ?? 0;

            return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                    Match Results &amp; Payouts
                  </h1>
                  <select
                    aria-label="Select tournament for results"
                    value={resultTournamentId}
                    onChange={(e) => setResultTournamentId(e.target.value)}
                    className="min-h-[42px] rounded-lg border border-white/[0.1] bg-[#111317] px-3.5 text-sm text-white"
                  >
                    {tournaments.length === 0 && <option value="">No tournaments</option>}
                    {tournaments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({getStatusLabel(t.status)})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedTournament && (
                  <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-300">
                        <span>
                          Status:{' '}
                          <span className={`font-semibold ${getStatusColorClass(selectedTournament.status)}`}>
                            {getStatusLabel(selectedTournament.status)}
                          </span>
                        </span>
                        <span>
                          Per Kill:{' '}
                          <span className="font-mono font-semibold text-emerald-400">
                            {formatCurrencyCompact(selectedTournament.perKillPrize)}
                          </span>
                        </span>
                        <span>
                          Paid Ranks:{' '}
                          <span className="font-mono font-semibold text-[#e5b143]">
                            {paidCutoff > 0 ? `Top ${paidCutoff} Only` : 'Not set'}
                          </span>
                        </span>
                        <span>
                          Outside Top N Kills:{' '}
                          <span className="font-medium text-white">
                            {selectedTournament.killsOutsideTopPaid === false ? '0 Coins total' : 'Earned'}
                          </span>
                        </span>
                      </div>
                      {selectedTournament.status !== 'completed' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleEndMatchQuick(selectedTournament.id)}
                          className="rounded-lg border border-[#e5b143]/40 bg-[#e5b143]/10 px-3.5 py-1.5 text-xs font-semibold text-[#e5b143] hover:bg-[#e5b143]/20"
                        >
                          End Match Now
                        </button>
                      )}
                    </div>
                    {selectedTournament.prizeBreakdown.length > 0 && (
                      <div className="flex flex-wrap gap-3 border-t border-white/[0.06] pt-3 text-xs text-zinc-400">
                        {selectedTournament.prizeBreakdown.map((tier, idx) => (
                          <span key={tier.position} className="font-mono">
                            #{idx + 1}: <span className="text-zinc-200">{formatCurrencyCompact(tier.amount)}</span>
                          </span>
                        ))}
                        {paidCutoff > 0 && (
                          <span className="font-mono text-zinc-500">#{paidCutoff + 1}+: 0 Coins rank</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {selectedTournament && (
                  <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
                    <table className="w-full min-w-[740px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                          <th className="py-3.5 px-5">Player / Team</th>
                          <th className="py-3.5 px-3 text-center">Rank</th>
                          <th className="py-3.5 px-3 text-center">Kills</th>
                          <th className="py-3.5 px-3 text-right">Rank Coins</th>
                          <th className="py-3.5 px-3 text-right">Kill Coins</th>
                          <th className="py-3.5 px-3 text-right">Total Coins</th>
                          <th className="py-3.5 px-5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-sm">
                        {tournamentRegs.map((reg) => {
                          const player = allPlayers.find((p) => p.uid === reg.userId);
                          const displayName = player?.fullName || reg.teamName;
                          const isPaid = reg.prizeWon !== undefined;
                          const draft = rowDrafts[reg.id] ?? { rank: '', kills: '0' };
                          const calc = computeRowPayout(selectedTournament, draft.rank, draft.kills);

                          return (
                            <tr key={reg.id}>
                              <td className="py-3 px-5">
                                <p className="font-medium text-white">
                                  #{reg.slotNumber} · {reg.teamName}
                                </p>
                                <p className="text-xs text-zinc-400 font-mono">
                                  {displayName} · ID: {reg.inGameId}
                                </p>
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isPaid ? (
                                  <span className="font-mono text-zinc-300">#{reg.placement ?? '—'}</span>
                                ) : (
                                  <input
                                    type="number"
                                    min={0}
                                    value={draft.rank}
                                    onChange={(e) =>
                                      setRowDrafts((prev) => ({
                                        ...prev,
                                        [reg.id]: { ...draft, rank: e.target.value },
                                      }))
                                    }
                                    placeholder={paidCutoff > 0 ? `1-${paidCutoff}` : '#'}
                                    aria-label={`Rank for ${reg.teamName}`}
                                    className="w-20 min-h-[36px] rounded-lg border border-white/[0.12] bg-[#090a0c] px-2 text-center font-mono text-sm text-white"
                                  />
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isPaid ? (
                                  <span className="font-mono text-zinc-300">{reg.kills ?? 0}</span>
                                ) : (
                                  <input
                                    type="number"
                                    min={0}
                                    value={draft.kills}
                                    onChange={(e) =>
                                      setRowDrafts((prev) => ({
                                        ...prev,
                                        [reg.id]: { ...draft, kills: e.target.value },
                                      }))
                                    }
                                    aria-label={`Kills for ${reg.teamName}`}
                                    className="w-20 min-h-[36px] rounded-lg border border-white/[0.12] bg-[#090a0c] px-2 text-center font-mono text-sm text-white"
                                  />
                                )}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-zinc-300 tabular-nums">
                                {isPaid ? '—' : formatCurrencyCompact(calc.rankPrize)}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-emerald-400 tabular-nums">
                                {isPaid ? '—' : formatCurrencyCompact(calc.killPrize)}
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-semibold text-[#e5b143] tabular-nums">
                                {formatCurrencyCompact(isPaid ? reg.prizeWon ?? 0 : calc.totalPrize)}
                              </td>
                              <td className="py-3 px-5 text-right">
                                {isPaid ? (
                                  <span className="text-xs font-medium text-emerald-400">Paid</span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      void handleSaveSingleRow(
                                        selectedTournament,
                                        reg.id,
                                        reg.teamName,
                                        displayName,
                                        draft
                                      )
                                    }
                                    className="rounded-lg bg-[#e5b143]/15 px-3 py-1.5 text-xs font-semibold text-[#e5b143] hover:bg-[#e5b143]/25 disabled:opacity-50"
                                  >
                                    Save
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {tournamentRegs.length === 0 && (
                          <tr>
                            <td colSpan={7} className="py-10 px-5 text-center text-sm text-zinc-400">
                              No players registered for this tournament yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    {tournamentRegs.length > 0 && (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-white/[0.08] bg-[#0c0e12] px-5 py-4">
                        <div className="text-xs text-zinc-400">
                          Unpaid players:{' '}
                          <span className="font-mono font-semibold text-white">{unpaidRegs.length}</span>
                          {' · '}
                          Total payout to credit:{' '}
                          <span className="font-mono font-semibold text-[#e5b143]">
                            {formatCurrencyCompact(totalPendingPayout)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={busy || (unpaidRegs.length === 0 && selectedTournament.status === 'completed')}
                          onClick={() => void handleSettleAll(selectedTournament, true)}
                          className="min-h-[42px] rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] disabled:opacity-50"
                        >
                          {busy
                            ? 'Processing...'
                            : selectedTournament.status !== 'completed'
                              ? 'End Match & Pay All'
                              : unpaidRegs.length > 0
                                ? `Save & Pay All (${unpaidRegs.length})`
                                : 'All Settled'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold text-white">Recorded Results</h2>
                    <button
                      type="button"
                      onClick={() => setShowAllResultsHistory((prev) => !prev)}
                      className="text-xs text-[#e5b143] hover:underline"
                    >
                      {showAllResultsHistory ? 'Show Selected Only' : 'Show All Tournaments'}
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
                    <table className="w-full min-w-[500px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                          <th className="py-3 px-5">Team / Player</th>
                          <th className="py-3 px-4 text-right">Rank</th>
                          <th className="py-3 px-4 text-right">Kills</th>
                          <th className="py-3 px-5 text-right">Prize Credited</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-sm">
                        {filteredHistory.map((row) => (
                          <tr key={`${row.tournamentId}-${row.registrationId}`}>
                            <td className="py-3 px-5 text-white">{row.teamName} · {row.playerName}</td>
                            <td className="py-3 px-4 text-right font-mono text-zinc-200 tabular-nums">#{row.placement}</td>
                            <td className="py-3 px-4 text-right font-mono text-zinc-200 tabular-nums">{row.kills}</td>
                            <td className="py-3 px-5 text-right font-mono text-[#e5b143] tabular-nums">
                              {formatCurrencyCompact(row.prizeAmount)}
                            </td>
                          </tr>
                        ))}
                        {filteredHistory.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-8 px-5 text-center text-sm text-zinc-400">
                              No results recorded yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {activeTab === 'qr' && (
            <div className="space-y-6">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">QR Payment Settings</h1>
              <form
                onSubmit={handleSaveQrSettings}
                className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 space-y-5 max-w-xl"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={paymentSettings.qrImageUrl}
                    alt="Active QR Code"
                    className="h-32 w-32 rounded-lg bg-white p-1.5 object-contain shrink-0"
                  />
                  <div>
                    <p className="text-sm font-medium text-white">{accountName || paymentSettings.accountName}</p>
                    <p className="mt-1 font-mono text-xs text-[#e5b143]">{upiId || paymentSettings.upiId}</p>
                    <p className="mt-2 text-xs text-zinc-500">Active payment QR code.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="upiId" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      UPI ID
                    </label>
                    <input
                      id="upiId"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="name@upi"
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="accountName" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Display Name
                    </label>
                    <input
                      id="accountName"
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="minDeposit" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Min Deposit (Coins / ₹)
                    </label>
                    <input
                      id="minDeposit"
                      type="number"
                      min={1}
                      value={minDeposit}
                      onChange={(e) => setMinDeposit(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="minWithdrawal" className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Min Redeem (Coins / ₹)
                    </label>
                    <input
                      id="minWithdrawal"
                      type="number"
                      min={1}
                      value={minWithdrawal}
                      onChange={(e) => setMinWithdrawal(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="paymentNote" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Instructions
                  </label>
                  <textarea
                    id="paymentNote"
                    rows={3}
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#090a0c] p-3 text-sm text-white focus:border-[#e5b143] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] rounded-lg bg-[#e5b143] px-6 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Payment Settings'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewImageUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full rounded-xl border border-white/[0.12] bg-[#111317] p-3">
            <img
              src={previewImageUrl}
              alt="Payment screenshot preview"
              className="max-h-[75vh] w-full rounded-lg object-contain bg-white"
            />
            <button
              type="button"
              onClick={() => setPreviewImageUrl(null)}
              className="mt-3 w-full min-h-[42px] rounded-lg bg-[#e5b143] text-sm font-semibold text-[#090a0c]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
