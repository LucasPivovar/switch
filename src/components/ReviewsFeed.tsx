import React, { useState } from 'react';
import { Eye, EyeOff, MessageSquare, ThumbsUp } from 'lucide-react';
import { GameReview, SwitchGame } from '../types';
import { GamePoster } from './GamePoster';
import { StarRating } from './StarRating';

interface ReviewsFeedProps {
  reviews: GameReview[];
  gamesById: Record<string, SwitchGame>;
  onSelectGame: (game: SwitchGame) => void;
  onToggleLikeReview: (reviewId: string) => void;
}

export const ReviewsFeed: React.FC<ReviewsFeedProps> = ({
  reviews,
  gamesById,
  onSelectGame,
  onToggleLikeReview,
}) => {
  const [filter, setFilter] = useState<'all' | 'mine'>('all');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const visibleReviews = reviews
    .filter((r) => (filter === 'mine' ? r.isUser : true))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <section className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#f4f4f5]">Resenhas recentes</h1>
          <p className="mt-1 text-sm text-[#a1a1aa]">
            Opiniões, notas e descobertas da comunidade Nintendo Switch.
          </p>
        </div>

        <div className="inline-flex rounded-[10px] border border-white/[0.08] bg-[#121215] p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === 'all' ? 'bg-white/[0.1] text-white' : 'text-[#a1a1aa] hover:text-white'
            }`}
          >
            Todas ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('mine')}
            className={`rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === 'mine' ? 'bg-white/[0.1] text-white' : 'text-[#a1a1aa] hover:text-white'
            }`}
          >
            Minhas ({reviews.filter((r) => r.isUser).length})
          </button>
        </div>
      </div>

      {visibleReviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <MessageSquare className="h-9 w-9 text-[#52525b]" />
          <p className="mt-3 font-display text-base font-medium text-[#e4e4e7]">
            Nenhuma resenha encontrada
          </p>
          <p className="mt-1 max-w-sm text-sm text-[#71717a]">
            Abra qualquer jogo no catálogo, dê sua nota de 0,5 a 5 estrelas e escreva sua resenha
            para vê-la aqui.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.08]">
          {visibleReviews.map((rev) => {
            const game = gamesById[rev.gameId];
            if (!game) return null;
            const isHidden = rev.containsSpoilers && !revealed[rev.id];

            return (
              <article
                key={rev.id}
                className="grid grid-cols-[72px_1fr] sm:grid-cols-[88px_1fr] gap-4 sm:gap-5 py-6"
              >
                <button
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="text-left cursor-pointer transition-transform hover:-translate-y-0.5"
                >
                  <GamePoster game={game} size="sm" />
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <button
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="font-display text-base sm:text-lg font-semibold text-[#f4f4f5] hover:text-[#ff3b4a] transition-colors text-left cursor-pointer"
                    >
                      {game.title}
                    </button>
                    <span className="font-mono-tabular text-xs text-[#71717a]">{game.year}</span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <StarRating value={rev.rating} readOnly size="sm" />
                    <span className="text-xs text-[#a1a1aa]">
                      por <strong className="font-medium text-[#e4e4e7]">{rev.author}</strong>{' '}
                      <span className="font-mono-tabular text-[#71717a]">{rev.handle}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#71717a]">
                      · {new Date(rev.playedDate + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  </div>

                  {rev.text && (
                    <div className="mt-3">
                      {isHidden ? (
                        <div className="flex items-center justify-between rounded-[10px] border border-white/[0.08] bg-[#121215] px-3.5 py-2.5">
                          <span className="text-xs text-[#a1a1aa]">
                            Esta resenha contém spoilers sobre o jogo.
                          </span>
                          <button
                            type="button"
                            onClick={() => setRevealed((p) => ({ ...p, [rev.id]: true }))}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#f4f4f5] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Mostrar
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm leading-relaxed text-[#d4d4d8] max-w-[65ch] whitespace-pre-line">
                            {rev.text}
                          </p>
                          {rev.containsSpoilers && (
                            <button
                              type="button"
                              onClick={() => setRevealed((p) => ({ ...p, [rev.id]: false }))}
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#71717a] hover:text-[#a1a1aa] cursor-pointer"
                            >
                              <EyeOff className="h-3 w-3" /> Ocultar spoiler
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onToggleLikeReview(rev.id)}
                      className={`inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer ${
                        rev.likedByUser
                          ? 'text-[#00e054]'
                          : 'text-[#71717a] hover:text-[#d4d4d8]'
                      }`}
                    >
                      <ThumbsUp
                        className={`h-3.5 w-3.5 ${rev.likedByUser ? 'fill-[#00e054]/20' : ''}`}
                      />
                      <span className="font-mono-tabular">{rev.likes} curtidas</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
