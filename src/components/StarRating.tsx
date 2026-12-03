import React, { useState } from 'react';

interface StarRatingProps {
  value: number; // 0 to 5 in 0.5 increments
  onChange?: (rating: number) => void;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  readOnly?: boolean;
  showLabel?: boolean;
  accentColor?: string;
}

const RATING_LABELS: Record<number, string> = {
  0.5: 'Terrível',
  1.0: 'Muito ruim',
  1.5: 'Ruim',
  2.0: 'Fraco',
  2.5: 'Mediano',
  3.0: 'Bom',
  3.5: 'Muito bom',
  4.0: 'Excelente',
  4.5: 'Incrível',
  5.0: 'Obra-prima',
};

const SIZE_MAP = {
  xs: 12,
  sm: 15,
  md: 22,
  lg: 28,
};

function StarSvg({
  fillState,
  px,
  accentColor,
  clipId,
}: {
  fillState: 'empty' | 'half' | 'full';
  px: number;
  accentColor: string;
  clipId: string;
}) {
  return (
    <svg width={px} height={px} viewBox="0 0 24 24" className="shrink-0">
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="12" height="24" />
        </clipPath>
      </defs>
      {/* Background empty star */}
      <path
        d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.3l-5.84 3.08 1.12-6.5-4.73-4.61 6.53-.95L12 2.4z"
        fill="rgba(255,255,255,0.12)"
      />
      {fillState === 'full' && (
        <path
          d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.3l-5.84 3.08 1.12-6.5-4.73-4.61 6.53-.95L12 2.4z"
          fill={accentColor}
        />
      )}
      {fillState === 'half' && (
        <path
          d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.5L12 17.3l-5.84 3.08 1.12-6.5-4.73-4.61 6.53-.95L12 2.4z"
          fill={accentColor}
          clipPath={`url(#${clipId})`}
        />
      )}
    </svg>
  );
}

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  size = 'md',
  readOnly = false,
  showLabel = false,
  accentColor = '#00e054',
}) => {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue !== null ? hoverValue : value;
  const px = SIZE_MAP[size];

  const handleSelect = (newVal: number) => {
    if (readOnly || !onChange) return;
    // Clicking the same exact rating clears it (Letterboxd behavior)
    onChange(newVal === value ? 0 : newVal);
  };

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => setHoverValue(null)}
        role={readOnly ? 'img' : 'radiogroup'}
        aria-label={`Avaliação: ${value} de 5 estrelas`}
      >
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const halfVal = starIndex - 0.5;
          const fullVal = starIndex;
          const fillState: 'empty' | 'half' | 'full' =
            displayValue >= fullVal ? 'full' : displayValue >= halfVal ? 'half' : 'empty';
          const clipId = `half-star-${size}-${starIndex}-${Math.round(displayValue * 10)}`;

          if (readOnly) {
            return (
              <span key={starIndex} className="inline-flex">
                <StarSvg fillState={fillState} px={px} accentColor={accentColor} clipId={clipId} />
              </span>
            );
          }

          return (
            <div
              key={starIndex}
              className="relative inline-flex cursor-pointer p-0.5 transition-transform duration-100 hover:scale-110"
            >
              <StarSvg fillState={fillState} px={px} accentColor={accentColor} clipId={clipId} />
              {/* Left half hitbox (0.5) */}
              <button
                type="button"
                aria-label={`${halfVal} estrelas`}
                onMouseEnter={() => setHoverValue(halfVal)}
                onClick={() => handleSelect(halfVal)}
                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
              />
              {/* Right half hitbox (1.0) */}
              <button
                type="button"
                aria-label={`${fullVal} estrelas`}
                onMouseEnter={() => setHoverValue(fullVal)}
                onClick={() => handleSelect(fullVal)}
                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
              />
            </div>
          );
        })}
      </div>

      {showLabel && (
        <div className="flex items-center gap-1.5 text-xs">
          {displayValue > 0 ? (
            <>
              <span className="font-mono-tabular font-semibold text-[#00e054]">
                {displayValue.toFixed(1)}
              </span>
              <span className="text-[#a1a1aa]">{RATING_LABELS[displayValue] ?? ''}</span>
            </>
          ) : (
            <span className="text-[#71717a]">Clique nas estrelas para avaliar</span>
          )}
        </div>
      )}
    </div>
  );
};
