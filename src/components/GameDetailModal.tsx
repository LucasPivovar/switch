import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Gamepad2,
  Heart,
  PauseCircle,
  Pencil,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { GameReview, PlayStatus, SwitchGame, UserGameEntry } from '../types';
import { GamePoster } from './GamePoster';
import { StarRating } from './StarRating';
import { RatingHistogram } from './RatingHistogram';
import { ConsoleBadges } from './ConsoleBadges';

interface GameDetailModalProps {
  game: SwitchGame;
  entry?: UserGameEntry;
  reviews: GameReview[];
  onClose: () => void;
  onRate: (gameId: string, rating: number) => void;
  onSetStatus: (gameId: string, status: PlayStatus | undefined) => void;
  onToggleFavorite: (gameId: string) => void;
  onSaveReview: (review: {
    gameId: string;
    rating: number;
    text: string;
    containsSpoilers: boolean;
    playedDate: string;
  }) => void;
  onDeleteReview: (reviewId: string) => void;
  onToggleLikeReview: (reviewId: string) => void;
}

const STATUS_OPTIONS: { id: PlayStatus; label: string; icon: React.ReactNode }[] = [
  { id: 'played', label: 'Zerado', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  { id: 'playing', label: 'Jogando', icon: <Gamepad2 className="h-3.5 w-3.5" /> },
  { id: 'wishlist', label: 'Quero jogar', icon: <Bookmark className="h-3.5 w-3.5" /> },
  { id: 'dropped', label: 'Pausado', icon: <PauseCircle className="h-3.5 w-3.5" /> },
];

export const GameDetailModal: React.FC<GameDetailModalProps> = ({
  game,
  entry,
  reviews,
  onClose,
  onRate,
  onSetStatus,
  onToggleFavorite,
  onSaveReview,
  onDeleteReview,
  onToggleLikeReview,
}) => {
  const userReview = reviews.find((r) => r.isUser);
  const [draftRating, setDraftRating] = useState<number>(entry?.rating ?? userReview?.rating ?? 0);
  const [draftText, setDraftText] = useState<string>(userReview?.text ?? '');
  const [containsSpoilers, setContainsSpoilers] = useState<boolean>(
    userReview?.containsSpoilers ?? false
  );
  const [playedDate, setPlayedDate] = useState<string>(
    userReview?.playedDate ?? new Date().toISOString().slice(0, 10)
  );
  const [isEditingReview, setIsEditingReview] = useState<boolean>(!userReview);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftRating(entry?.rating ?? userReview?.rating ?? 0);
  }, [entry?.rating, userReview?.rating]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const handleQuickRate = (newRating: number) => {
    setDraftRating(newRating);
    onRate(game.id, newRating);
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftRating <= 0 && !draftText.trim()) return;
    const finalRating = draftRating > 0 ? draftRating : 3.5;
    onSaveReview({
      gameId: game.id,
      rating: finalRating,
      text: draftText.trim(),
      containsSpoilers,
      playedDate,
    });
    setIsEditingReview(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const effectiveCount = game.baseRatingsCount + (entry?.rating ? 1 : 0);
  const effectiveAvg = entry?.rating
    ? (game.baseRating * game.baseRatingsCount + entry.rating) / effectiveCount
    : game.baseRating;

  const sortedReviews = [...reviews].sort((a, b) => {
    if (a.isUser && !b.isUser) return -1;
    if (!a.isUser && b.isUser) return 1;
    return b.likes - a.likes;
  });

  const platformBreadcrumb =
    game.consoleSupport.switch2 === 'exclusive'
      ? 'Nintendo Switch 2'
      : game.consoleSupport.switch2 === 'edition'
      ? 'Switch 1 & Switch 2 Edition'
      : 'Nintendo Switch (1 / OLED / Lite / 2)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-0 sm:p-6 backdrop-blur-sm animate-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
    >
      <div
        className="relative flex max-h-[100dvh] sm:max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden sm:rounded-[18px] border border-white/[0.1] bg-[#0e0e11] shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs text-[#a1a1aa] min-w-0">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#e60012]" />
            <span className="shrink-0">{platformBreadcrumb}</span>
            <span className="text-white/20">/</span>
            <span className="font-mono-tabular shrink-0">{game.year}</span>
            <span className="text-white/20">/</span>
            <span className="truncate text-[#f4f4f5]">{game.title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto">
          {/* Official Widescreen Cover Banner */}
          {game.bannerUrl && (
            <div className="relative h-36 sm:h-48 w-full overflow-hidden border-b border-white/[0.08] bg-[#121215]">
              <img
                src={game.bannerUrl}
                alt={`Banner de ${game.title}`}
                className="h-full w-full object-cover opacity-55"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e11] via-[#0e0e11]/45 to-transparent" />
            </div>
          )}

          <div className={`px-5 pb-7 sm:px-7 ${game.bannerUrl ? '-mt-14 relative z-10' : 'pt-6'}`}>
            <div className="grid grid-cols-1 gap-7 md:grid-cols-[210px_1fr]">
              {/* Left column: Cover Photo & Quick Actions */}
              <div className="flex flex-col gap-4">
                <div className="mx-auto w-[180px] sm:w-[210px] md:w-full shadow-2xl rounded-[12px]">
                  <GamePoster game={game} size="lg" />
                </div>

                {/* Favorite toggle */}
                <button
                  type="button"
                  onClick={() => onToggleFavorite(game.id)}
                  className={`flex w-full items-center justify-center gap-2 rounded-[10px] border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    entry?.favorite
                      ? 'border-[#ff3b4a]/40 bg-[#e60012]/15 text-[#ff6b76]'
                      : 'border-white/[0.08] bg-[#141418] text-[#d4d4d8] hover:border-white/20'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      entry?.favorite ? 'fill-[#ff3b4a] text-[#ff3b4a]' : 'text-[#a1a1aa]'
                    }`}
                  />
                  {entry?.favorite ? 'Nos seus favoritos' : 'Favoritar jogo'}
                </button>

                {/* Status grid */}
                <div className="grid grid-cols-2 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = entry?.status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetStatus(game.id, active ? undefined : opt.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-[9px] border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#00e054]/40 bg-[#00e054]/12 text-[#00e054]'
                            : 'border-white/[0.08] bg-[#141418] text-[#a1a1aa] hover:text-white'
                        }`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Technical specs */}
                <div className="space-y-2 border-t border-white/[0.08] pt-3.5 text-xs text-[#a1a1aa]">
                  {game.releaseDateLabel && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#71717a]">Lançamento</span>
                      <span className="font-mono-tabular text-[#e4e4e7]">
                        {game.releaseDateLabel}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[#71717a]">
                      <Clock className="h-3.5 w-3.5" /> Duração média
                    </span>
                    <span className="font-mono-tabular text-[#e4e4e7]">~{game.playtimeHours}h</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[#71717a]">
                      <Users className="h-3.5 w-3.5" /> Jogadores
                    </span>
                    <span className="text-[#e4e4e7]">{game.players}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#71717a]">Publicadora</span>
                    <span className="truncate max-w-[120px] text-[#e4e4e7]">{game.publisher}</span>
                  </div>
                </div>
              </div>

              {/* Right column: Info, Console Compatibility, Histogram, Rating & Reviews */}
              <div className="flex flex-col gap-5 pt-1 md:pt-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        game.exclusivity === 'Exclusivo Nintendo'
                          ? 'bg-[#e60012]/15 text-[#ff6b76] border border-[#e60012]/30'
                          : 'bg-white/[0.06] text-[#a1a1aa] border border-white/[0.08]'
                      }`}
                    >
                      {game.exclusivity}
                    </span>
                    {game.genres.map((g) => (
                      <span
                        key={g}
                        className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-[#a1a1aa]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>

                  <h2
                    id="game-modal-title"
                    className="mt-3 font-display text-2xl sm:text-3xl font-bold leading-[1.15] text-[#f4f4f5]"
                  >
                    {game.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#a1a1aa]">
                    <span className="text-[#e4e4e7]">{game.publisher}</span> ·{' '}
                    <span className="font-mono-tabular">{game.year}</span>
                  </p>

                  <p className="mt-3.5 text-sm leading-relaxed text-[#d4d4d8] max-w-[65ch]">
                    {game.synopsis}
                  </p>
                </div>

                {/* Switch 1 / OLED / Lite / Switch 2 Compatibility Matrix */}
                <ConsoleBadges support={game.consoleSupport} variant="detailed" />

                {/* Letterboxd-style histogram */}
                <RatingHistogram
                  distribution={game.distribution}
                  average={effectiveAvg}
                  totalCount={effectiveCount}
                  userRating={entry?.rating}
                />

                {/* Interactive Rating & Review Composer */}
                <div className="rounded-[14px] border border-white/[0.08] bg-[#131317] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#f4f4f5]">
                      {userReview ? 'Sua avaliação' : 'Avaliar este jogo'}
                    </h3>
                    {savedNotice && (
                      <span className="text-xs font-medium text-[#00e054]">
                        Avaliação salva no seu diário
                      </span>
                    )}
                  </div>

                  <div className="mt-3">
                    <StarRating
                      value={draftRating}
                      onChange={handleQuickRate}
                      size="lg"
                      showLabel
                    />
                  </div>

                  {isEditingReview ? (
                    <form onSubmit={handleSubmitReview} className="mt-4 space-y-3">
                      <div>
                        <label htmlFor="review-textarea" className="sr-only">
                          Escreva sua resenha
                        </label>
                        <textarea
                          id="review-textarea"
                          rows={3}
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          placeholder="O que você achou da jogabilidade, trilha sonora, história ou performance no seu Switch? (opcional)"
                          className="w-full resize-y rounded-[10px] border border-white/[0.1] bg-[#09090b] px-3.5 py-2.5 text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4">
                          <label className="inline-flex items-center gap-2 text-xs text-[#a1a1aa] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={containsSpoilers}
                              onChange={(e) => setContainsSpoilers(e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-white/20 bg-[#09090b] accent-[#e60012]"
                            />
                            Contém spoilers
                          </label>

                          <label className="inline-flex items-center gap-1.5 text-xs text-[#a1a1aa]">
                            <Calendar className="h-3.5 w-3.5 text-[#71717a]" />
                            <input
                              type="date"
                              value={playedDate}
                              onChange={(e) => setPlayedDate(e.target.value)}
                              className="rounded-[6px] border border-white/[0.08] bg-[#09090b] px-2 py-1 font-mono-tabular text-xs text-[#d4d4d8]"
                            />
                          </label>
                        </div>

                        <div className="flex items-center gap-2">
                          {userReview && (
                            <button
                              type="button"
                              onClick={() => {
                                setDraftText(userReview.text);
                                setContainsSpoilers(userReview.containsSpoilers);
                                setIsEditingReview(false);
                              }}
                              className="rounded-[8px] border border-white/10 px-3 py-1.5 text-xs text-[#a1a1aa] hover:text-white cursor-pointer"
                            >
                              Cancelar
                            </button>
                          )}
                          <button
                            type="submit"
                            disabled={draftRating <= 0 && !draftText.trim()}
                            className="rounded-[8px] bg-[#00e054] px-4 py-1.5 text-xs font-semibold text-[#05200e] transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer"
                          >
                            {userReview ? 'Atualizar resenha' : 'Publicar avaliação'}
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                      <span className="text-xs text-[#a1a1aa]">
                        Você já publicou uma resenha para este jogo.
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsEditingReview(true)}
                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#e4e4e7] hover:bg-white/[0.08] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Editar resenha
                      </button>
                    </div>
                  )}
                </div>

                {/* Reviews Feed for this Game */}
                <div>
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                    <h3 className="font-display text-sm font-semibold text-[#f4f4f5]">
                      Resenhas da comunidade{' '}
                      <span className="ml-1 font-mono-tabular text-xs font-normal text-[#71717a]">
                        ({sortedReviews.length})
                      </span>
                    </h3>
                  </div>

                  {sortedReviews.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#71717a]">
                      Ainda não há resenhas escritas para este jogo. Seja o primeiro a avaliar!
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.07]">
                      {sortedReviews.map((rev) => {
                        const isSpoilerHidden = rev.containsSpoilers && !revealedSpoilers[rev.id];
                        return (
                          <article key={rev.id} className="py-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                                    rev.isUser
                                      ? 'bg-[#e60012]/20 text-[#ff6b76] border border-[#e60012]/40'
                                      : 'bg-white/[0.08] text-[#d4d4d8]'
                                  }`}
                                >
                                  {rev.author.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold text-[#f4f4f5]">
                                      {rev.author}
                                    </span>
                                    {rev.isUser && (
                                      <span className="rounded-full bg-[#00e054]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#00e054]">
                                        Você
                                      </span>
                                    )}
                                    <StarRating value={rev.rating} readOnly size="xs" />
                                  </div>
                                  <p className="font-mono-tabular text-[11px] text-[#71717a]">
                                    {rev.handle} · jogado em{' '}
                                    {new Date(rev.playedDate + 'T12:00:00').toLocaleDateString('pt-BR')}
                                  </p>
                                </div>
                              </div>

                              {rev.isUser && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteReview(rev.id);
                                    setDraftText('');
                                    setIsEditingReview(true);
                                  }}
                                  aria-label="Excluir minha resenha"
                                  className="rounded-[6px] p-1.5 text-[#71717a] hover:bg-white/[0.06] hover:text-[#ff6b76] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            {rev.text && (
                              <div className="mt-2.5 pl-9">
                                {isSpoilerHidden ? (
                                  <div className="flex items-center justify-between rounded-[9px] border border-white/[0.08] bg-[#141418] px-3 py-2.5">
                                    <span className="text-xs text-[#a1a1aa]">
                                      Esta resenha contém spoilers.
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedSpoilers((prev) => ({ ...prev, [rev.id]: true }))
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-medium text-[#f4f4f5] hover:underline cursor-pointer"
                                    >
                                      <Eye className="h-3.5 w-3.5" /> Revelar
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <p className="text-sm leading-relaxed text-[#d4d4d8] whitespace-pre-line">
                                      {rev.text}
                                    </p>
                                    {rev.containsSpoilers && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setRevealedSpoilers((prev) => ({
                                            ...prev,
                                            [rev.id]: false,
                                          }))
                                        }
                                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#71717a] hover:text-[#a1a1aa] cursor-pointer"
                                      >
                                        <EyeOff className="h-3 w-3" /> Ocultar spoiler
                                      </button>
                                    )}
                                  </>
                                )}

                                <div className="mt-2.5 flex items-center gap-4">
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
                                      className={`h-3.5 w-3.5 ${
                                        rev.likedByUser ? 'fill-[#00e054]/20' : ''
                                      }`}
                                    />
                                    <span className="font-mono-tabular">{rev.likes}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
