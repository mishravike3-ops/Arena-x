import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, ShieldCheck, Users } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  formatCurrencyCompact,
  getStatusColorClass,
  getStatusLabel,
} from '../services/config';
import { AppImage } from '../components/AppImage';
import { CoinAmount } from '../components/CoinBadge';
import { NoticeBanner } from '../components/NoticeBanner';

export function TournamentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { tournaments, currentUser, registerForTournament, registrations } = usePlatform();
  const tournament = tournaments.find((item) => item.id === id);

  const [teamName, setTeamName] = useState('');
  const [inGameId, setInGameId] = useState('');
  const [acceptedRules, setAcceptedRules] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (!tournament) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="font-display text-4xl font-bold text-white">Tournament Not Found</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This tournament is not available.
        </p>
        <Link
          to="/tournaments"
          className="group mt-6 inline-flex items-center gap-2 rounded-lg bg-[#e5b143] px-5 py-2.5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] active:scale-[0.98] transition-all duration-150"
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          <span>Back to Tournaments</span>
        </Link>
      </div>
    );
  }

  const alreadyRegistered = registrations.some((r) => r.tournamentId === tournament.id);
  const slotsLeft = Math.max(0, tournament.maxSlots - tournament.bookedSlots);
  const fillPercent = tournament.maxSlots > 0
    ? Math.min(100, Math.round((tournament.bookedSlots / tournament.maxSlots) * 100))
    : 0;
  const registrationClosed = tournament.status !== 'upcoming' || slotsLeft === 0 || alreadyRegistered;

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!teamName.trim()) {
      setFormError('Enter your player or squad name.');
      return;
    }
    if (!inGameId.trim() || inGameId.trim().length < 5) {
      setFormError(`Enter a valid ${tournament.game} ID (minimum 5 characters).`);
      return;
    }
    if (!acceptedRules) {
      setFormError('Please accept the match rules.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await registerForTournament(tournament, teamName, inGameId);
      if (ok) {
        setTeamName('');
        setInGameId('');
        setAcceptedRules(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      {/* Banner Header */}
      <div className="relative border-b border-white/[0.08] overflow-hidden">
        <div className="relative min-h-[300px] sm:min-h-[340px] flex items-end">
          <AppImage
            src={tournament.bannerUrl}
            alt={tournament.title}
            fallbackTitle={tournament.game}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090a0c] via-[#090a0c]/75 to-[#090a0c]/30" />

          <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-12 pb-10">
            <Link
              to="/tournaments"
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>All Tournaments</span>
            </Link>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
              <span className="font-medium text-white">{tournament.game}</span>
              <span aria-hidden="true">·</span>
              <span>{tournament.format}</span>
              <span aria-hidden="true">·</span>
              <span>{tournament.map}</span>
              <span aria-hidden="true">·</span>
              <span>{tournament.region}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${getStatusColorClass(tournament.status)}`}>
                {getStatusLabel(tournament.status)}
              </span>
            </div>

            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
              {tournament.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-6 text-sm text-zinc-300 tabular-nums">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-zinc-400" />
                {tournament.date}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-zinc-400" />
                {tournament.time}
              </span>
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-zinc-400" />
                {tournament.bookedSlots}/{tournament.maxSlots} slots booked
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-10">
            {/* Key Financials */}
            <div className="grid grid-cols-3 gap-4 border-b border-white/[0.08] pb-8">
              <div>
                <p className="text-xs text-zinc-400">Prize Pool</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#e5b143] tabular-nums">
                  <CoinAmount amount={tournament.prizePool} size="md" />
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Entry Fee</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  {tournament.entryFee === 0 ? 'Free' : <CoinAmount amount={tournament.entryFee} size="md" />}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Per Kill Prize</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                  <CoinAmount amount={tournament.perKillPrize} size="md" />
                </p>
              </div>
            </div>

            {/* Eligibility & Payout Rules */}
            <section>
              <h2 className="font-display text-2xl font-semibold text-white">Eligibility &amp; Payout Rules</h2>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-white/[0.08] bg-[#111317] p-5">
                <div>
                  <p className="text-xs text-zinc-400">Rank Payout Cutoff</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {tournament.paidRanks && tournament.paidRanks > 0
                      ? `Top ${tournament.paidRanks} Ranks Only`
                      : tournament.prizeBreakdown.length > 0
                        ? `Top ${tournament.prizeBreakdown.length} Ranks`
                        : 'Admin Declared'}
                  </p>
                  {tournament.paidRanks && tournament.paidRanks > 0 && (
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Rank #{tournament.paidRanks + 1}+ receive 0 Coins rank prize.
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-zinc-400">Level Requirement</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {tournament.minLevel && tournament.maxLevel
                      ? `Level ${tournament.minLevel} – ${tournament.maxLevel}`
                      : tournament.maxLevel
                        ? `Max Level ${tournament.maxLevel}`
                        : tournament.minLevel
                          ? `Min Level ${tournament.minLevel}`
                          : 'All Levels Allowed'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-400">Kill Prize Rule</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {tournament.perKillPrize > 0
                      ? `${formatCurrencyCompact(tournament.perKillPrize)} per kill`
                      : 'No separate kill bonus'}
                  </p>
                  {tournament.perKillPrize > 0 && (
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {tournament.killsOutsideTopPaid === false && tournament.paidRanks
                        ? `Kills count only if you finish in Top ${tournament.paidRanks}.`
                        : 'Kill bonus applies to every verified elimination.'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-zinc-400">Survival Rule</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {tournament.survivalNote?.trim()
                      ? tournament.survivalNote
                      : tournament.paidRanks && tournament.paidRanks > 0
                        ? `Survive into Top ${tournament.paidRanks} to qualify for rank prize`
                        : 'Finish high for rank prizes'}
                  </p>
                </div>
              </div>
            </section>

            {/* Prize Distribution */}
            <section>
              <h2 className="font-display text-2xl font-semibold text-white">Prize Breakdown</h2>
              <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.08] bg-[#111317]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                      <th className="py-3 px-5">Placement / Award</th>
                      <th className="py-3 px-5 text-right">Prize Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {tournament.prizeBreakdown.map((tier) => (
                      <tr key={tier.position}>
                        <td className="py-3.5 px-5 text-zinc-200">{tier.position}</td>
                        <td className="py-3.5 px-5 text-right font-mono font-medium text-[#e5b143] tabular-nums">
                          <CoinAmount amount={tier.amount} size="xs" showLabel />
                        </td>
                      </tr>
                    ))}
                    {tournament.perKillPrize > 0 && (
                      <tr>
                        <td className="py-3.5 px-5 text-zinc-200">Per Kill Bonus</td>
                        <td className="py-3.5 px-5 text-right font-mono font-medium text-emerald-400 tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <CoinAmount amount={tournament.perKillPrize} size="xs" />
                            <span>/ kill</span>
                          </span>
                        </td>
                      </tr>
                    )}
                    {tournament.paidRanks && tournament.paidRanks > 0 && (
                      <tr>
                        <td className="py-3.5 px-5 text-zinc-500">
                          Rank #{tournament.paidRanks + 1} &amp; Below
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono text-zinc-500 tabular-nums">
                          0 Coins rank prize
                        </td>
                      </tr>
                    )}
                    {tournament.prizeBreakdown.length === 0 && tournament.perKillPrize === 0 && (
                      <tr>
                        <td colSpan={2} className="py-6 px-5 text-center text-sm text-zinc-400">
                          Prize breakdown will be updated by the organizer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Rules */}
            <section>
              <h2 className="font-display text-2xl font-semibold text-white">Match Rules</h2>
              <ul className="mt-4 space-y-3 text-sm text-zinc-300 leading-relaxed">
                {tournament.rules.map((rule, index) => (
                  <li key={rule} className="flex items-start gap-3 border-b border-white/[0.06] pb-3 last:border-b-0">
                    <span className="font-mono text-xs text-[#e5b143] mt-0.5 tabular-nums">
                      0{index + 1}
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Right Column: Registration Panel */}
          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-white">Slot Registration</h2>
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {slotsLeft} remaining
                </span>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full bg-[#e5b143]" style={{ width: `${fillPercent}%` }} />
              </div>

              <div className="mt-5">
                <NoticeBanner
                  tone="info"
                  title={alreadyRegistered ? 'Slot Confirmed' : 'Registration Details'}
                  description={
                    alreadyRegistered
                      ? 'Open My Matches to view your status and room credentials.'
                      : !currentUser
                        ? 'Sign in to reserve your slot.'
                        : 'One registration per player per tournament.'
                  }
                />
              </div>

              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="teamName" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    {tournament.format === 'Solo' || tournament.format === '1v1' ? 'Player Display Name' : 'Squad / Team Name'}
                  </label>
                  <input
                    id="teamName"
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    disabled={registrationClosed || submitting}
                    placeholder={tournament.format === 'Solo' || tournament.format === '1v1' ? 'Enter player name' : 'Enter squad name'}
                    className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white placeholder:text-zinc-500 disabled:opacity-50 focus:border-[#e5b143] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="inGameId" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    {tournament.game} In-Game ID
                  </label>
                  <input
                    id="inGameId"
                    type="text"
                    value={inGameId}
                    onChange={(e) => setInGameId(e.target.value)}
                    disabled={registrationClosed || submitting}
                    placeholder={`Enter ${tournament.game} UID`}
                    className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 disabled:opacity-50 focus:border-[#e5b143] focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedRules}
                    onChange={(e) => setAcceptedRules(e.target.checked)}
                    disabled={registrationClosed || submitting}
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#090a0c] accent-[#e5b143]"
                  />
                  <span>
                    My game ID is correct and I agree to the rules.
                  </span>
                </label>

                {formError && (
                  <p className="text-xs font-medium text-red-400" role="alert">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={registrationClosed || submitting}
                  className="w-full min-h-[46px] rounded-lg bg-[#e5b143] px-5 py-2.5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting
                    ? 'Submitting...'
                    : alreadyRegistered
                      ? 'Already Registered'
                      : registrationClosed
                        ? tournament.status === 'completed'
                          ? 'Tournament Completed'
                          : tournament.status === 'live'
                            ? 'Registration Closed (Live)'
                            : 'Slots Full'
                        : `Book Slot · ${tournament.entryFee === 0 ? 'Free' : formatCurrencyCompact(tournament.entryFee)}`}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center gap-2 text-xs text-zinc-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-zinc-400" />
                <span>Room ID appears in My Matches before the match.</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
