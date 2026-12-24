import { Info, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface NoticeBannerProps {
  tone?: 'info' | 'warning' | 'success';
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function NoticeBanner({ tone = 'info', title, description, action }: NoticeBannerProps) {
  const iconClass =
    tone === 'warning'
      ? 'text-[#e5b143]'
      : tone === 'success'
        ? 'text-emerald-400'
        : 'text-zinc-300';

  const borderClass =
    tone === 'warning'
      ? 'border-[#e5b143]/25 bg-[#e5b143]/[0.05]'
      : tone === 'success'
        ? 'border-emerald-500/25 bg-emerald-500/[0.05]'
        : 'border-white/[0.08] bg-[#111317]';

  const Icon = tone === 'warning' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info;

  return (
    <div className={`rounded-xl border px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${borderClass}`}>
      <div className="flex items-start gap-3">
        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconClass}`} strokeWidth={1.75} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-100">{title}</p>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
