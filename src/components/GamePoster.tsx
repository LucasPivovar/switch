import React, { useState } from 'react';
import { SwitchGame } from '../types';

interface GamePosterProps {
  game: SwitchGame;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const GamePoster: React.FC<GamePosterProps> = ({ game, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const [bgDark, bgMid, accent] = game.palette;

  const showPhoto = Boolean(game.coverUrl && !imgError);
  const isSwitch2Native =
    game.consoleSupport.switch2 === 'exclusive' || game.consoleSupport.switch2 === 'edition';

  return (
    <div
      className={`relative aspect-square w-full overflow-hidden rounded-[12px] border border-white/10 bg-[#121215] select-none ${className}`}
      style={
        showPhoto
          ? undefined
          : {
              background: `linear-gradient(155deg, ${bgMid} 0%, ${bgDark} 62%, #09090b 100%)`,
            }
      }
    >
      {showPhoto ? (
        <img
          src={game.coverUrl}
          alt={game.title}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-end p-3">
          <p
            className="truncate text-[10px] font-medium uppercase tracking-wider"
            style={{ color: accent }}
          >
            {game.developer}
          </p>
          <h3
            className={`mt-0.5 font-display font-semibold leading-[1.15] text-[#f4f4f5] line-clamp-3 ${
              size === 'sm' ? 'text-[12px]' : size === 'lg' ? 'text-[18px]' : 'text-[14px]'
            }`}
          >
            {game.title}
          </h3>
        </div>
      )}

      {/* Top-left Switch Version Badge */}
      <div
        className={`absolute left-0 top-0 z-10 flex items-center gap-1 rounded-br-[8px] px-2 py-1 shadow-sm ${
          isSwitch2Native ? 'bg-[#e60012]' : 'bg-black/75 backdrop-blur-md border-r border-b border-white/10'
        }`}
      >
        <span className="inline-block h-2.5 w-1.5 rounded-l-[2px] border border-white/90" />
        <span className="inline-block h-2.5 w-1.5 rounded-r-[2px] bg-white/95" />
        <span className="ml-0.5 font-mono-tabular text-[9px] font-bold tracking-wider text-white">
          {isSwitch2Native ? 'SW2' : 'SW1'}
        </span>
      </div>

      {/* Year pill top-right */}
      <div className="absolute right-2 top-2 z-10 rounded-[6px] bg-black/65 px-1.5 py-0.5 font-mono-tabular text-[10px] font-medium text-white/90 backdrop-blur-sm">
        {game.year}
      </div>

      {/* Subtle top-edge highlight */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[12px]"
        style={{ boxShadow: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.14)' }}
      />
    </div>
  );
};
