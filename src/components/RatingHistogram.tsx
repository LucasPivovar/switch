import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface RatingHistogramProps {
  distribution: number[]; // length 10: 0.5 .. 5.0
  average: number;
  totalCount: number;
  userRating?: number;
}

const BUCKET_LABELS = ['0.5', '1.0', '1.5', '2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0'];

export const RatingHistogram: React.FC<RatingHistogramProps> = ({
  distribution,
  average,
  totalCount,
  userRating,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...distribution, 1);
  const totalWeight = distribution.reduce((acc, v) => acc + v, 0) || 1;

  return (
    <div className="rounded-[14px] border border-white/[0.08] bg-[#111114] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#a1a1aa]">Distribuição de notas</span>
          {hoveredIdx !== null && (
            <span className="font-mono-tabular text-xs text-[#00e054]">
              {BUCKET_LABELS[hoveredIdx]}★ · {Math.round((distribution[hoveredIdx] / totalWeight) * 100)}%
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono-tabular text-xl font-semibold text-[#f4f4f5]">
            {average.toFixed(1)}
          </span>
          <span className="font-mono-tabular text-xs text-[#71717a]">
            ({totalCount.toLocaleString('pt-BR')})
          </span>
        </div>
      </div>

      {/* 10 bars (Letterboxd style) */}
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {distribution.map((val, idx) => {
          const heightPct = Math.max(8, Math.round((val / maxVal) * 100));
          const bucketScore = (idx + 1) * 0.5;
          const isUserBucket = userRating === bucketScore;
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={BUCKET_LABELS[idx]}
              className="group relative flex h-full flex-1 items-end"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div
                className={`w-full rounded-t-[3px] transition-all duration-150 ${
                  isUserBucket
                    ? 'bg-[#00e054]'
                    : isHovered
                    ? 'bg-[#f4f4f5]'
                    : 'bg-white/20'
                }`}
                style={{ height: `${heightPct}%` }}
                title={`${BUCKET_LABELS[idx]} estrelas: ${Math.round((val / totalWeight) * 100)}%`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-[#71717a]">
        <span className="inline-flex items-center gap-0.5 font-mono-tabular">
          <Star className="h-3 w-3 fill-[#00e054] text-[#00e054]" /> 0.5
        </span>
        {userRating ? (
          <span className="font-mono-tabular text-[#00e054]">Sua nota: {userRating.toFixed(1)}★</span>
        ) : (
          <span className="text-[#71717a]">Escala Letterboxd</span>
        )}
        <span className="inline-flex items-center gap-0.5 font-mono-tabular">
          5.0 <Star className="h-3 w-3 fill-[#00e054] text-[#00e054]" />
        </span>
      </div>
    </div>
  );
};
