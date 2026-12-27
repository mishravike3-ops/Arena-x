import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, KeyRound } from 'lucide-react';
import type { Tournament } from '../types/domain';
import {
  formatCoinNumber,
  getStatusColorClass,
  getStatusLabel,
} from '../services/config';
import { getMatchCountdown } from '../lib/dateUtils';
import { AppImage } from './AppImage';
import { CoinAmount, CoinIcon } from './CoinBadge';

interface TournamentCardProps {
  tournament: Tournament;
}

export function TournamentCard({ tournament }: TournamentCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (tournament.status === 'completed') return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [tournament.status]);

  const slotsLeft = Math.max(0, tournament.maxSlots - tournament.bookedSlots);
  const fillPercent = tournament.maxSlots > 0
    ? Math.min(100, Math.round((tournament.bookedSlots / tournament.maxSlots) * 100))
    : 0;
  const countdown =
    tournament.status === 'upcoming'
      ? getMatchCountdown(tournament.date, tournament.time, nowMs)
      : null;

  return (
    <Link
      to={`/tournaments/${tournament.id}`}
      className="group flex flex-col rounded-xl bg-[#111317] border border-white/[0.08] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e5b143]/40 active:scale-[0.99]"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#16191f]">
        <AppImage
          src={tournament.bannerUrl}
          alt={tournament.title}
          fallbackTitle={tournament.game}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111317] via-[#111317]/30 to-transparent" />

        {(tournament.roomReleased && tournament.status !== 'completed') || countdown ? (
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            {countdown ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.14] bg-[#090a0c]/85 px-2.5 py-1 text-[11px] font-mono font-medium text-zinc-100 backdrop-blur-sm tabular-nums">
                <Clock className="h-3 w-3 text-[#e5b143]" />
                <span>{countdown}</span>
              </span>
            ) : (
              <span />
            )}
            {tournament.roomReleased && tournament.status !== 'completed' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-[#090a0c]/85 px-2.5 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur-sm">
                <KeyRound className="h-3 w-3" />
                <span>Room ID Out</span>
              </span>
            )}
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-zinc-200 font-medium">{tournament.game}</span>
            <span aria-hidden="true">·</span>
            <span>{tournament.format}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{tournament.map}</span>
          </div>
          <span className={`font-medium shrink-0 ${getStatusColorClass(tournament.status)}`}>
            {getStatusLabel(tournament.status)}
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-white leading-tight group-hover:text-[#f0c15a] transition-colors">
          {tournament.title}
        </h3>

        <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
          {tournament.date} · {tournament.time}
        </p>

        {(tournament.perKillPrize > 0 || (tournament.paidRanks ?? 0) > 0 || (tournament.maxLevel ?? 0) > 0) && (
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-zinc-500 tabular-nums">
            {tournament.perKillPrize > 0 && (
              <span className="inline-flex items-center gap-1">
                <CoinIcon size="xs" className="!h-3 !w-3" />
                <span>{formatCoinNumber(tournament.perKillPrize)}/kill</span>
              </span>
            )}
            {tournament.perKillPrize > 0 && ((tournament.paidRanks ?? 0) > 0 || (tournament.maxLevel ?? 0) > 0) && (
              <span aria-hidden="true">·</span>
            )}
            {tournament.paidRanks && tournament.paidRanks > 0 ? (
              <span>Top {tournament.paidRanks} paid</span>
            ) : null}
            {tournament.paidRanks && tournament.paidRanks > 0 && tournament.maxLevel && tournament.maxLevel > 0 ? (
              <span aria-hidden="true">·</span>
            ) : null}
            {tournament.maxLevel && tournament.maxLevel > 0 ? (
              <span>Max Lv {tournament.maxLevel}</span>
            ) : null}
          </p>
        )}

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4">
          <div>
            <p className="text-xs text-zinc-500">Prize Pool</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-[#e5b143] tabular-nums">
              <CoinAmount amount={tournament.prizePool} size="xs" />
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Entry Fee</p>
            <p className="mt-0.5 font-mono text-sm font-medium text-zinc-100 tabular-nums">
              {tournament.entryFee === 0 ? (
                'Free'
              ) : (
                <CoinAmount amount={tournament.entryFee} size="xs" />
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-500">Slots Left</p>
            <p className="mt-0.5 font-mono text-sm font-medium text-zinc-100 tabular-nums">
              {slotsLeft}/{tournament.maxSlots}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full bg-[#e5b143] transition-transform duration-300 origin-left"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs font-medium text-zinc-300 group-hover:text-white transition-colors">
          <span>View Match</span>
          <ArrowUpRight className="h-4 w-4 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#e5b143]" />
        </div>
      </div>
    </Link>
  );
}
