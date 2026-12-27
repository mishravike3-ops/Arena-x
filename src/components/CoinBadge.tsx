import { BRAND_LOGO_URL, BRAND_NAME, formatCoinNumber } from '../services/config';

type CoinSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<CoinSize, string> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

interface CoinIconProps {
  size?: CoinSize;
  className?: string;
}

export function CoinIcon({ size = 'sm', className = '' }: CoinIconProps) {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt={`${BRAND_NAME} Coin`}
      className={`inline-block shrink-0 rounded-full bg-black object-cover ring-1 ring-[#e5b143]/80 ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}

interface CoinAmountProps {
  amount: number;
  compact?: boolean;
  size?: CoinSize;
  showLabel?: boolean;
  className?: string;
  labelClassName?: string;
}

export function CoinAmount({
  amount,
  compact = true,
  size = 'xs',
  showLabel = false,
  className = '',
  labelClassName = 'text-[0.72em] font-sans font-medium text-zinc-400',
}: CoinAmountProps) {
  const formatted = formatCoinNumber(amount, !compact);
  return (
    <span className={`inline-flex items-center gap-1.5 align-middle tabular-nums ${className}`}>
      <CoinIcon size={size} />
      <span>{formatted}</span>
      {showLabel && <span className={labelClassName}>{amount === 1 ? 'Coin' : 'Coins'}</span>}
    </span>
  );
}
