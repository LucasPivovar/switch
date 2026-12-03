import React, { useState } from 'react';
import { Bookmark, CheckCircle2, Heart, Pencil, Plus, Star, X } from 'lucide-react';
import { SwitchGame, UserGameEntry, UserProfile } from '../types';
import { GamePoster } from './GamePoster';
import { StarRating } from './StarRating';

interface ProfileViewProps {
  profile: UserProfile;
  games: SwitchGame[];
  entries: Record<string, UserGameEntry>;
  onUpdateProfile: (profile: UserProfile) => void;
  onSelectGame: (game: SwitchGame) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  games,
  entries,
  onUpdateProfile,
  onSelectGame,
}) => {
  const [editingBio, setEditingBio] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'rated' | 'played' | 'wishlist' | 'favorites'>('rated');

  const gamesById = Object.fromEntries(games.map((g) => [g.id, g]));
  const allEntries = Object.values(entries);
  const ratedEntries = allEntries.filter((e) => (e.rating ?? 0) > 0);
  const playedEntries = allEntries.filter((e) => e.status === 'played');
  const wishlistEntries = allEntries.filter((e) => e.status === 'wishlist');
  const favoriteEntries = allEntries.filter((e) => e.favorite);

  const avgUserRating =
    ratedEntries.length > 0
      ? ratedEntries.reduce((acc, e) => acc + (e.rating ?? 0), 0) / ratedEntries.length
      : 0;

  // Personal 10-bar rating distribution
  const personalDist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  ratedEntries.forEach((e) => {
    if (e.rating) {
      const idx = Math.min(9, Math.max(0, Math.round(e.rating * 2) - 1));
      personalDist[idx] += 1;
    }
  });
  const maxPersonal = Math.max(...personalDist, 1);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      name: nameDraft.trim() || 'Jogador Switch',
      bio: bioDraft.trim(),
    });
    setEditingBio(false);
  };

  const handlePickTopFour = (gameId: string) => {
    if (pickingSlot === null) return;
    const next = [...profile.topFourIds];
    next[pickingSlot] = gameId;
    onUpdateProfile({ ...profile, topFourIds: next });
    setPickingSlot(null);
    setPickerQuery('');
  };

  const tabEntries =
    activeTab === 'rated'
      ? ratedEntries.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      : activeTab === 'played'
      ? playedEntries
      : activeTab === 'wishlist'
      ? wishlistEntries
      : favoriteEntries;

  const pickerResults = games.filter((g) =>
    g.title.toLowerCase().includes(pickerQuery.toLowerCase())
  );

  return (
    <section className="mx-auto max-w-5xl space-y-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 md:flex-row md:items-end">
        <div className="flex items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#e60012]/40 bg-[#e60012]/15 font-display text-2xl font-bold text-[#ff6b76]">
            {profile.name.charAt(0).toUpperCase()}
          </div>

          <div>
            {editingBio ? (
              <form onSubmit={handleSaveProfile} className="space-y-2.5">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="rounded-[8px] border border-white/15 bg-[#141418] px-3 py-1.5 font-display text-base font-semibold text-white"
                  placeholder="Seu nome"
                />
                <input
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="block w-full sm:w-80 rounded-[8px] border border-white/15 bg-[#141418] px-3 py-1.5 text-xs text-[#d4d4d8]"
                  placeholder="Sua bio gamer..."
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-[7px] bg-[#00e054] px-3 py-1 text-xs font-semibold text-[#05200e] cursor-pointer"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBio(false)}
                    className="rounded-[7px] border border-white/10 px-3 py-1 text-xs text-[#a1a1aa] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold text-[#f4f4f5]">{profile.name}</h1>
                  <button
                    type="button"
                    onClick={() => setEditingBio(true)}
                    aria-label="Editar perfil"
                    className="rounded-[7px] border border-white/10 bg-white/[0.03] p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="font-mono-tabular text-xs text-[#71717a]">{profile.handle}</p>
                <p className="mt-2 max-w-md text-sm text-[#a1a1aa]">{profile.bio}</p>
              </>
            )}
          </div>
        </div>

        {/* Clean single-row stats (no duplicate card clutter) */}
        <div className="flex items-center gap-6 sm:gap-8">
          <div>
            <p className="font-mono-tabular text-2xl font-semibold text-[#f4f4f5]">
              {ratedEntries.length}
            </p>
            <p className="text-xs text-[#71717a]">Avaliados</p>
          </div>
          <div className="h-8 w-px bg-white/[0.08]" />
          <div>
            <p className="font-mono-tabular text-2xl font-semibold text-[#f4f4f5]">
              {playedEntries.length}
            </p>
            <p className="text-xs text-[#71717a]">Zerados</p>
          </div>
          <div className="h-8 w-px bg-white/[0.08]" />
          <div>
            <p className="font-mono-tabular text-2xl font-semibold text-[#f4f4f5]">
              {wishlistEntries.length}
            </p>
            <p className="text-xs text-[#71717a]">Quero jogar</p>
          </div>
          <div className="h-8 w-px bg-white/[0.08]" />
          <div>
            <p className="font-mono-tabular text-2xl font-semibold text-[#00e054]">
              {avgUserRating > 0 ? avgUserRating.toFixed(1) : '—'}
            </p>
            <p className="text-xs text-[#71717a]">Nota média</p>
          </div>
        </div>
      </div>

      {/* Top 4 Favorites (Letterboxd Signature) + Personal Rating Histogram */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#f4f4f5]">
              Top 4 Jogos Favoritos
            </h2>
            <span className="text-xs text-[#71717a]">Clique em um espaço para escolher</span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((slot) => {
              const gameId = profile.topFourIds[slot];
              const game = gameId ? gamesById[gameId] : undefined;

              return (
                <div key={slot} className="group relative">
                  {game ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelectGame(game)}
                        className="block w-full text-left cursor-pointer"
                      >
                        <GamePoster game={game} size="sm" className="poster-frame" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickingSlot(slot)}
                        title="Trocar jogo"
                        className="absolute right-2 bottom-2 rounded-full bg-black/75 p-1.5 text-white/80 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:text-white cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPickingSlot(slot)}
                      className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-white/15 bg-[#121215] text-[#71717a] transition-colors hover:border-white/30 hover:text-[#e4e4e7] cursor-pointer"
                    >
                      <Plus className="h-5 w-5" />
                      <span className="text-xs">Escolher #{slot + 1}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Personal Rating Histogram */}
        <div className="flex flex-col justify-between rounded-[14px] border border-white/[0.08] bg-[#111114] p-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#f4f4f5]">
              Suas notas distribuídas
            </h2>
            <p className="mt-0.5 text-xs text-[#71717a]">
              {ratedEntries.length === 0
                ? 'Avalie jogos para gerar seu gráfico'
                : `${ratedEntries.length} ${ratedEntries.length === 1 ? 'jogo avaliado' : 'jogos avaliados'}`}
            </p>
          </div>

          <div className="my-5 flex h-24 items-end gap-1.5">
            {personalDist.map((count, i) => {
              const h = count === 0 ? 6 : Math.max(14, Math.round((count / maxPersonal) * 100));
              return (
                <div key={i} className="flex h-full flex-1 flex-col justify-end">
                  <div
                    className={`w-full rounded-t-[3px] transition-all ${
                      count > 0 ? 'bg-[#00e054]' : 'bg-white/10'
                    }`}
                    style={{ height: `${h}%` }}
                    title={`${((i + 1) * 0.5).toFixed(1)}★: ${count}`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#71717a]">
            <span>0.5★</span>
            <span>2.5★</span>
            <span>5.0★</span>
          </div>
        </div>
      </div>

      {/* Personal Collection Tabs */}
      <div>
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
          {[
            { id: 'rated', label: 'Avaliados', count: ratedEntries.length, icon: <Star className="h-3.5 w-3.5" /> },
            { id: 'played', label: 'Zerados', count: playedEntries.length, icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
            { id: 'wishlist', label: 'Quero jogar', count: wishlistEntries.length, icon: <Bookmark className="h-3.5 w-3.5" /> },
            { id: 'favorites', label: 'Favoritos', count: favoriteEntries.length, icon: <Heart className="h-3.5 w-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#f4f4f5] text-[#09090b]'
                  : 'border border-white/[0.08] bg-[#121215] text-[#a1a1aa] hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
              <span className="font-mono-tabular opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        {tabEntries.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#71717a]">
            Nenhum jogo nesta lista ainda. Explore o catálogo e comece a registrar suas jogatinas!
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {tabEntries.map((entry) => {
              const game = gamesById[entry.gameId];
              if (!game) return null;
              return (
                <button
                  key={entry.gameId}
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="poster-card group text-left cursor-pointer"
                >
                  <GamePoster game={game} size="sm" className="poster-frame" />
                  <div className="mt-2 flex items-center justify-between gap-1">
                    {entry.rating ? (
                      <StarRating value={entry.rating} readOnly size="xs" />
                    ) : (
                      <span className="text-[11px] text-[#71717a]">Sem nota</span>
                    )}
                    {entry.favorite && <Heart className="h-3 w-3 fill-[#ff3b4a] text-[#ff3b4a]" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Picker modal for Top 4 */}
      {pickingSlot !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPickingSlot(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-[16px] border border-white/[0.1] bg-[#0e0e11] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
              <h3 className="font-display text-sm font-semibold text-[#f4f4f5]">
                Escolher Favorito #{pickingSlot + 1}
              </h3>
              <button
                type="button"
                onClick={() => setPickingSlot(null)}
                className="text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <input
                autoFocus
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Buscar jogo de Switch..."
                className="w-full rounded-[10px] border border-white/10 bg-[#141418] px-3 py-2 text-[#f4f4f5] placeholder-[#71717a]"
              />
              <div className="mt-3 max-h-72 divide-y divide-white/[0.06] overflow-y-auto">
                {pickerResults.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handlePickTopFour(g.id)}
                    className="flex w-full items-center justify-between py-2.5 px-2 text-left hover:bg-white/[0.05] rounded-[8px] cursor-pointer"
                  >
                    <span className="truncate text-sm text-[#e4e4e7]">{g.title}</span>
                    <span className="ml-2 font-mono-tabular text-xs text-[#71717a]">{g.year}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
