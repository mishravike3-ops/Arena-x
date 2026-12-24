import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Trophy } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { GameTitle, TournamentStatus } from '../types/domain';
import { TournamentCard } from '../components/TournamentCard';

type GameFilter = 'All' | GameTitle;
type StatusFilter = 'all' | TournamentStatus;

const GAME_TABS: GameFilter[] = ['All', 'Free Fire', 'BGMI'];
const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'live', label: 'Live' },
  { value: 'completed', label: 'Completed' },
];

export function TournamentsPage() {
  const { tournaments, loadingTournaments } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialGameParam = searchParams.get('game');
  const initialGame: GameFilter =
    initialGameParam === 'Free Fire' || initialGameParam === 'BGMI' ? initialGameParam : 'All';

  const [gameFilter, setGameFilter] = useState<GameFilter>(initialGame);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const handleGameChange = (game: GameFilter) => {
    setGameFilter(game);
    if (game === 'All') {
      searchParams.delete('game');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ game }, { replace: true });
    }
  };

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return tournaments.filter((item) => {
      if (gameFilter !== 'All' && item.game !== gameFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (normalizedQuery) {
        const haystack = `${item.title} ${item.game} ${item.map} ${item.format}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [tournaments, gameFilter, statusFilter, query]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
          Tournaments
        </h1>
        <p className="font-mono text-xs text-zinc-400 tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'tournament' : 'tournaments'}
        </p>
      </div>

      {/* Filters */}
      <div className="mt-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#111317] p-1"
            role="group"
            aria-label="Filter by game"
          >
            {GAME_TABS.map((game) => (
              <button
                key={game}
                type="button"
                onClick={() => handleGameChange(game)}
                className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  gameFilter === game
                    ? 'bg-[#e5b143] text-[#090a0c] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {game}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#111317] p-1"
            role="group"
            aria-label="Filter by status"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.value
                    ? 'bg-white/[0.1] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tournaments"
            className="w-full min-h-[42px] rounded-lg border border-white/[0.08] bg-[#111317] pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none transition-colors"
            aria-label="Search tournaments"
          />
        </div>
      </div>

      {loadingTournaments ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[340px] rounded-xl border border-white/[0.06] bg-[#111317] animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((tournament) => (
            <TournamentCard key={tournament.id} tournament={tournament} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-xl border border-white/[0.08] bg-[#111317] px-6 py-16 text-center">
          <Trophy className="mx-auto h-8 w-8 text-zinc-600" strokeWidth={1.5} />
          <p className="mt-3 font-display text-2xl font-semibold text-white">
            {tournaments.length === 0 ? 'No tournaments published' : 'No matching tournaments'}
          </p>
          {tournaments.length > 0 && (
            <button
              type="button"
              onClick={() => {
                handleGameChange('All');
                setStatusFilter('all');
                setQuery('');
              }}
              className="mt-5 rounded-lg border border-white/[0.12] bg-[#1c2028] px-5 py-2.5 text-sm font-medium text-white hover:border-[#e5b143]/50 transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
