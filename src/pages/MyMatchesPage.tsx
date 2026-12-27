import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Lock, Calendar, KeyRound, Clock } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { NoticeBanner } from '../components/NoticeBanner';
import { CoinAmount } from '../components/CoinBadge';
import { getStatusColorClass, getStatusLabel } from '../services/config';
import { getMatchCountdown } from '../lib/dateUtils';

export function MyMatchesPage() {
  const { currentUser, registrations, tournaments, fetchRoomCredentials, notify } = usePlatform();
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');
  const [revealedRooms, setRevealedRooms] = useState<Record<string, { roomId: string; roomPassword: string }>>({});
  const [loadingRoom, setLoadingRoom] = useState<string | null>(null);

  const mappedRegistrations = registrations
    .map((reg) => ({
      registration: reg,
      tournament: tournaments.find((t) => t.id === reg.tournamentId),
    }))
    .filter((entry) => Boolean(entry.tournament));

  const visibleEntries = mappedRegistrations.filter(({ tournament }) =>
    tab === 'upcoming'
      ? tournament?.status === 'upcoming' || tournament?.status === 'live'
      : tournament?.status === 'completed'
  );

  const handleRevealRoom = async (tournamentId: string) => {
    setLoadingRoom(tournamentId);
    try {
      const creds = await fetchRoomCredentials(tournamentId);
      if (creds) {
        setRevealedRooms((prev) => ({ ...prev, [tournamentId]: creds }));
      } else {
        notify('Room credentials are not released yet.', 'info');
      }
    } finally {
      setLoadingRoom(null);
    }
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied to clipboard.`, 'success');
    } catch {
      notify(`Unable to copy ${label}.`, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
            My Matches
          </h1>
        </div>

        <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#111317] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('upcoming')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'upcoming'
                ? 'bg-[#e5b143] text-[#090a0c] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Upcoming &amp; Live
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'history'
                ? 'bg-[#e5b143] text-[#090a0c] font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Match History
          </button>
        </div>
      </div>

      {!currentUser && (
        <div className="mt-6">
          <NoticeBanner
            tone="warning"
            title="Sign in required"
            description="Sign in to see your booked matches and Room ID."
            action={
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#e5b143]/40 bg-[#e5b143]/10 px-4 text-xs font-semibold text-[#e5b143] hover:bg-[#e5b143]/20 transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
            }
          />
        </div>
      )}

      {visibleEntries.length > 0 ? (
        <div className="mt-8 space-y-4">
          {visibleEntries.map(({ registration, tournament }) => {
            if (!tournament) return null;
            const revealed = revealedRooms[tournament.id];
            return (
              <article
                key={registration.id}
                className="rounded-xl border border-white/[0.08] bg-[#111317] p-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="text-zinc-200 font-medium">{tournament.game}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tournament.format}</span>
                      <span aria-hidden="true">·</span>
                      <span>Slot #{registration.slotNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className={getStatusColorClass(tournament.status)}>
                        {getStatusLabel(tournament.status)}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-2xl font-semibold text-white">
                      {tournament.title}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                      {tournament.date} · {tournament.time} · Team: {registration.teamName}
                    </p>
                    {tab === 'upcoming' && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {getMatchCountdown(tournament.date, tournament.time) && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#090a0c] px-2.5 py-0.5 text-[11px] font-mono text-zinc-200 tabular-nums">
                            <Clock className="h-3 w-3 text-[#e5b143]" />
                            <span>{getMatchCountdown(tournament.date, tournament.time)}</span>
                          </span>
                        )}
                        {tournament.roomReleased && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                            <KeyRound className="h-3 w-3" />
                            <span>Room ID Out</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {tab === 'upcoming' ? (
                    <div className="flex flex-col sm:flex-row gap-3">
                      {revealed ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopy('Room ID', revealed.roomId)}
                            className="inline-flex min-h-[42px] items-center justify-between gap-3 rounded-lg border border-white/[0.1] bg-[#090a0c] px-4 text-xs"
                          >
                            <span className="text-zinc-400">Room ID</span>
                            <span className="font-mono font-semibold text-white">{revealed.roomId}</span>
                            <Copy className="h-3.5 w-3.5 text-zinc-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy('Room Password', revealed.roomPassword)}
                            className="inline-flex min-h-[42px] items-center justify-between gap-3 rounded-lg border border-white/[0.1] bg-[#090a0c] px-4 text-xs"
                          >
                            <span className="text-zinc-400">Password</span>
                            <span className="font-mono font-semibold text-[#e5b143]">
                              {revealed.roomPassword}
                            </span>
                            <Copy className="h-3.5 w-3.5 text-zinc-400" />
                          </button>
                        </>
                      ) : tournament.roomReleased ? (
                        <button
                          type="button"
                          onClick={() => void handleRevealRoom(tournament.id)}
                          disabled={loadingRoom === tournament.id}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#e5b143] px-4 text-xs font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors disabled:opacity-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>
                            {loadingRoom === tournament.id ? 'Loading...' : 'View Room ID'}
                          </span>
                        </button>
                      ) : (
                        <div className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#090a0c] px-4 text-xs text-zinc-400">
                          <Lock className="h-3.5 w-3.5 text-zinc-500" />
                          <span>Room ID not released yet</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-6 text-right font-mono tabular-nums">
                      <div>
                        <p className="font-sans text-xs text-zinc-500">Placement</p>
                        <p className="text-sm text-white">
                          {registration.placement ? `#${registration.placement}` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="font-sans text-xs text-zinc-500">Eliminations</p>
                        <p className="text-sm text-white">{registration.kills ?? 0}</p>
                      </div>
                      <div>
                        <p className="font-sans text-xs text-zinc-500">Prize</p>
                        <p className="text-sm text-[#e5b143]">
                          <CoinAmount amount={registration.prizeWon ?? 0} size="xs" />
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#111317] px-6 py-16 text-center">
          <Calendar className="mx-auto h-8 w-8 text-zinc-600" strokeWidth={1.5} />
          <h2 className="mt-4 font-display text-2xl font-semibold text-white">
            {tab === 'upcoming' ? 'No Upcoming Matches' : 'No Match History Yet'}
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm text-zinc-400">
            {tab === 'upcoming'
              ? 'Book a match to see your slot and Room ID here.'
              : 'Finished matches and prizes appear here.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/tournaments"
              className="rounded-lg bg-[#e5b143] px-5 py-2.5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors"
            >
              Browse Tournaments
            </Link>
            {!currentUser && (
              <Link
                to="/login"
                className="rounded-lg border border-white/[0.12] bg-[#1c2028] px-5 py-2.5 text-sm font-medium text-white hover:border-white/25 transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
