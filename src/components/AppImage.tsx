import { useState } from 'react';
import { Trophy } from 'lucide-react';

interface AppImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function AppImage({ src, alt, className = '', fallbackTitle }: AppImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#14171d] text-zinc-400 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Trophy className="h-8 w-8 text-[#e5b143]/70 mb-2" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="text-xs font-medium tracking-wide text-zinc-400 px-4 text-center">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
