import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Trophy } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  ASSETS,
  getStatusColorClass,
  getStatusLabel,
} from '../services/config';
import { AppImage } from '../components/AppImage';
import { CoinAmount } from '../components/CoinBadge';
import { TournamentCard } from '../components/TournamentCard';

export function HomePage() {
  const { tournaments, loadingTournaments, currentUser, isAdmin, recentWinners } = usePlatform();

  const featured = tournaments.slice(0, 3);
  const upcomingMatches = tournaments
    .filter((t) => t.status === 'upcoming' || t.status === 'live')
    .slice(0, 5);
  const totalPrizePool = tournaments
    .filter((t) => t.status !== 'completed')
    .reduce((sum, item) => sum + item.prizePool, 0);
  const liveCount = tournaments.filter((t) => t.status === 'live').length;
  const openSlots = tournaments
    .filter((t) => t.status === 'upcoming')
    .reduce((sum, item) => sum + Math.max(0, item.maxSlots - item.bookedSlots), 0);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div className="relative min-h-[460px] sm:min-h-[540px] flex items-end">
          <AppImage
            src={ASSETS.heroArena}
            alt="Dosti Esports arena"
            fallbackTitle="Dosti Esports"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090a0c] via-[#090a0c]/75 to-[#090a0c]/35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090a0c]/95 via-[#090a0c]/55 to-transparent" />

          <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-20 pb-14 sm:pb-18">
            <h1 className="max-w-2xl font-display text-[clamp(2.75rem,5.4vw,4.5rem)] font-bold leading-[0.98] tracking-tight text-white">
              Free Fire &amp; BGMI Tournaments.
            </h1>
            <p className="mt-4 max-w-md text-sm sm:text-base text-zinc-300 leading-relaxed">
              Play. Win. Redeem.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/tournaments"
                className="group inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#e5b143] px-6 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] active:scale-[0.98] transition-all duration-150 whitespace-nowrap"
              >
                <span>Browse Tournaments</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
              {currentUser ? (
                <>
                  <Link
                    to="/matches"
                    className="inline-flex min-h-[46px] items-center text-sm font-medium text-zinc-200 underline decoration-white/25 underline-offset-4 hover:text-white hover:decoration-[#e5b143] transition-colors whitespace-nowrap"
                  >
                    My Matches
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="inline-flex min-h-[46px] items-center rounded-lg border border-[#e5b143]/40 bg-[#e5b143]/10 px-4 text-sm font-semibold text-[#e5b143] hover:bg-[#e5b143]/20 transition-colors whitespace-nowrap"
                    >
                      Admin Panel
                    </Link>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex min-h-[46px] items-center text-sm font-medium text-zinc-200 underline decoration-white/25 underline-offset-4 hover:text-white hover:decoration-[#e5b143] transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live Summary */}
      <section className="border-b border-white/[0.08] bg-[#0e1014]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-7">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-zinc-400">Divisions</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-white">
                Free Fire · BGMI
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Active Prize Pool</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-[#e5b143] tabular-nums">
                <CoinAmount amount={totalPrizePool} size="md" showLabel />
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Open Slots</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">
                {openSlots}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Live Matches</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">
                {liveCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-b border-white/[0.08] bg-[#090a0c]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            How It Works
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                title: 'Add Coins',
                text: 'Pay via UPI QR and submit your UTR to credit Coins (1 Coin = ₹1).',
              },
              {
                step: '02',
                title: 'Book Slot & Get Room ID',
                text: 'Join your match and get Room ID & password in My Matches.',
              },
              {
                step: '03',
                title: 'Win & Redeem',
                text: 'Winning Coins land in Winning Balance for instant redeem.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-white/[0.08] bg-[#111317] p-5"
              >
                <span className="font-mono text-xs font-semibold text-[#e5b143]">
                  {item.step}
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Game Categories */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Games
        </h2>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <Link
            to="/tournaments?game=Free%20Fire"
            className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111317] min-h-[240px] flex items-end hover:border-[#e5b143]/40 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200"
          >
            <AppImage
              src={ASSETS.freeFireCard}
              alt="Free Fire"
              fallbackTitle="Free Fire"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090a0c] via-[#090a0c]/55 to-transparent" />
            <div className="relative z-10 p-6 w-full flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-300">1v1 · 2v2 · 4v4 · Bermuda</p>
                <h3 className="mt-1 font-display text-3xl font-bold text-white">Free Fire</h3>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-[#e5b143] whitespace-nowrap">
                <span>View</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          <Link
            to="/tournaments?game=BGMI"
            className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111317] min-h-[240px] flex items-end hover:border-[#e5b143]/40 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200"
          >
            <AppImage
              src={ASSETS.bgmiCard}
              alt="BGMI"
              fallbackTitle="BGMI"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090a0c] via-[#090a0c]/55 to-transparent" />
            <div className="relative z-10 p-6 w-full flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-300">1v1 · TDM · Squad</p>
                <h3 className="mt-1 font-display text-3xl font-bold text-white">BGMI</h3>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-[#e5b143] whitespace-nowrap">
                <span>View</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Tournaments */}
      <section className="border-t border-white/[0.08] bg-[#0c0d10]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Tournaments
            </h2>
            <Link
              to="/tournaments"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#e5b143] hover:text-[#f0c15a] whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingTournaments ? (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[340px] rounded-xl border border-white/[0.06] bg-[#111317] animate-pulse" />
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#111317] px-6 py-14 text-center">
              <Trophy className="mx-auto h-7 w-7 text-zinc-600" strokeWidth={1.5} />
              <p className="mt-3 font-display text-2xl font-semibold text-white">
                No tournaments yet
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                New tournaments will appear here.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Upcoming Schedule Table (only shown when real matches exist) */}
      {upcomingMatches.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Upcoming Matches
          </h2>
          <div className="mt-6 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
            <table className="w-full min-w-[660px] text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                  <th className="py-3.5 px-5">Tournament</th>
                  <th className="py-3.5 px-4">Game</th>
                  <th className="py-3.5 px-4">Schedule</th>
                  <th className="py-3.5 px-4 text-right">Entry</th>
                  <th className="py-3.5 px-4 text-right">Prize Pool</th>
                  <th className="py-3.5 px-4 text-right">Slots</th>
                  <th className="py-3.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {upcomingMatches.map((match) => (
                  <tr key={match.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-5 font-medium text-white">
                      <Link to={`/tournaments/${match.id}`} className="hover:text-[#e5b143]">
                        {match.title}
                      </Link>
                    </td>
                    <td className="py-4 px-4 text-zinc-400">
                      {match.game} · {match.format}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-zinc-300 tabular-nums">
                      {match.date} · {match.time}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-zinc-200 tabular-nums">
                      {match.entryFee === 0 ? 'Free' : <CoinAmount amount={match.entryFee} size="xs" />}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-semibold text-[#e5b143] tabular-nums">
                      <CoinAmount amount={match.prizePool} size="xs" />
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-zinc-300 tabular-nums">
                      {match.bookedSlots}/{match.maxSlots}
                    </td>
                    <td className={`py-4 px-5 text-right text-xs font-medium ${getStatusColorClass(match.status)}`}>
                      {getStatusLabel(match.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {/* Recent Winners (only shown when real verified results exist) */}
      {recentWinners.length > 0 && (
        <section className="border-t border-white/[0.08] bg-[#0c0d10]">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Top Winners
            </h2>
            <div className="mt-6 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
              <table className="w-full min-w-[520px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                    <th className="py-3.5 px-5">Player / Squad</th>
                    <th className="py-3.5 px-4 text-right">Rank</th>
                    <th className="py-3.5 px-4 text-right">Kills</th>
                    <th className="py-3.5 px-5 text-right">Prize Won</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {recentWinners.map((winner, index) => (
                    <tr
                      key={`${winner.registrationId}-${index}`}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-4 px-5">
                        <p className="font-medium text-white">{winner.teamName}</p>
                        <p className="text-xs text-zinc-500">{winner.playerName}</p>
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-zinc-200 tabular-nums">
                        #{winner.placement}
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-zinc-300 tabular-nums">
                        {winner.kills}
                      </td>
                      <td className="py-4 px-5 text-right font-mono font-semibold text-[#e5b143] tabular-nums">
                        <CoinAmount amount={winner.prizeAmount} size="xs" showLabel />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
