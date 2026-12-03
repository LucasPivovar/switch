import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Gamepad2,
  Heart,
  Library,
  Loader2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { ALL_GENRES } from './data/games';
import { fetchNintendoCatalog } from './services/nintendoCatalog';
import {
  GameGenre,
  GameReview,
  PlayStatus,
  SwitchGame,
  SwitchModelFilter,
  UserGameEntry,
  UserProfile,
} from './types';
import { GamePoster } from './components/GamePoster';
import { StarRating } from './components/StarRating';
import { GameDetailModal } from './components/GameDetailModal';
import { AddGameModal } from './components/AddGameModal';
import { ReviewsFeed } from './components/ReviewsFeed';
import { ProfileView } from './components/ProfileView';
import { ConsoleBadges } from './components/ConsoleBadges';

type NavTab = 'catalog' | 'reviews' | 'profile';
type SortOption = 'popular' | 'rating' | 'newest' | 'title' | 'my-rating';
type PersonalFilter = 'all' | 'rated' | 'wishlist' | 'played';

const PAGE_SIZE = 36;

const STORAGE_KEYS = {
  games: 'switchboxd_custom_games_v2',
  cache: 'switchboxd_game_cache_v2',
  entries: 'switchboxd_entries_v2',
  reviews: 'switchboxd_reviews_v2',
  profile: 'switchboxd_profile_v2',
};

const DEFAULT_PROFILE: UserProfile = {
  name: 'Jogador Switch',
  handle: '@switchplayer',
  bio: 'Explorando todo o catálogo de Nintendo Switch 1, OLED, Lite e Switch 2.',
  topFourIds: [],
};

const MODEL_TABS: { id: SwitchModelFilter; label: string; hint: string }[] = [
  { id: 'all', label: 'Todos os Switch', hint: 'Switch 1, OLED, Lite e Switch 2' },
  { id: 'switch1', label: 'Switch 1', hint: 'Original / V2' },
  { id: 'oled', label: 'Switch OLED', hint: 'Tela OLED 7"' },
  { id: 'lite', label: 'Switch Lite', hint: 'Compatível nativo portátil' },
  { id: 'switch2-native', label: 'Switch 2 (Exclusivos)', hint: 'Jogos nativos do Switch 2' },
  { id: 'switch2-all', label: 'Switch 2 (Todos)', hint: 'Nativos + Retrocompatíveis' },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('catalog');
  const [customGames, setCustomGames] = useState<SwitchGame[]>(() =>
    loadJson<SwitchGame[]>(STORAGE_KEYS.games, [])
  );
  const [cachedGames, setCachedGames] = useState<Record<string, SwitchGame>>(() =>
    loadJson<Record<string, SwitchGame>>(STORAGE_KEYS.cache, {})
  );
  const [entries, setEntries] = useState<Record<string, UserGameEntry>>(() =>
    loadJson<Record<string, UserGameEntry>>(STORAGE_KEYS.entries, {})
  );
  const [reviews, setReviews] = useState<GameReview[]>(() =>
    loadJson<GameReview[]>(STORAGE_KEYS.reviews, [])
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadJson<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );

  // Live Nintendo Catalog state
  const [apiGames, setApiGames] = useState<SwitchGame[]>([]);
  const [totalFound, setTotalFound] = useState<number>(2115);
  const [nextOffset, setNextOffset] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [modelFilter, setModelFilter] = useState<SwitchModelFilter>('all');
  const [selectedGenre, setSelectedGenre] = useState<GameGenre | 'Todos'>('Todos');
  const [exclusivityFilter, setExclusivityFilter] = useState<'all' | 'nintendo' | 'thirdparty'>('all');
  const [includeFullEshop, setIncludeFullEshop] = useState<boolean>(false);
  const [personalFilter, setPersonalFilter] = useState<PersonalFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  // Modals & spotlight
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Fetch official Nintendo Switch 1 & 2 catalog whenever filters change
  useEffect(() => {
    if (personalFilter !== 'all') {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setApiError(null);

    fetchNintendoCatalog(
      {
        query: debouncedQuery,
        genre: selectedGenre,
        model: modelFilter,
        exclusivity: exclusivityFilter,
        includeFullEshop,
        sort: sortBy,
        start: 0,
        rows: PAGE_SIZE,
      },
      controller.signal
    )
      .then((res) => {
        setApiGames(res.games);
        setTotalFound(res.totalFound);
        setNextOffset(PAGE_SIZE);
        setCachedGames((prev) => {
          const next = { ...prev };
          res.games.forEach((g) => {
            next[g.id] = g;
          });
          // Keep cache bounded to 400 most recent + all user-interacted games
          const keys = Object.keys(next);
          if (keys.length > 400) {
            const keep = new Set([
              ...Object.keys(entries),
              ...reviews.map((r) => r.gameId),
              ...profile.topFourIds,
              ...res.games.map((g) => g.id),
            ]);
            for (const k of keys) {
              if (!keep.has(k) && Object.keys(next).length > 350) {
                delete next[k];
              }
            }
          }
          return next;
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setApiError('Não foi possível conectar ao catálogo oficial da Nintendo agora.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    debouncedQuery,
    selectedGenre,
    modelFilter,
    exclusivityFilter,
    includeFullEshop,
    sortBy,
    personalFilter,
  ]);

  const handleLoadMore = async () => {
    if (isLoadingMore || nextOffset >= totalFound) return;
    setIsLoadingMore(true);
    try {
      const res = await fetchNintendoCatalog({
        query: debouncedQuery,
        genre: selectedGenre,
        model: modelFilter,
        exclusivity: exclusivityFilter,
        includeFullEshop,
        sort: sortBy,
        start: nextOffset,
        rows: PAGE_SIZE,
      });
      setNextOffset((prev) => prev + PAGE_SIZE);
      setApiGames((prev) => {
        const seen = new Set(prev.map((g) => g.id));
        const fresh = res.games.filter((g) => !seen.has(g.id));
        return [...prev, ...fresh];
      });
      setCachedGames((prev) => {
        const next = { ...prev };
        res.games.forEach((g) => {
          next[g.id] = g;
        });
        return next;
      });
    } catch {
      // Keep existing results
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Persist user state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.games, JSON.stringify(customGames));
  }, [customGames]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cache, JSON.stringify(cachedGames));
    } catch {
      // Ignore quota errors
    }
  }, [cachedGames]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
  }, [entries]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
  }, [reviews]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  // '/' shortcut to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setActiveTab('catalog');
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Combined dictionary for Profile, Reviews & Modal lookup
  const gamesById = useMemo(() => {
    const map: Record<string, SwitchGame> = { ...cachedGames };
    apiGames.forEach((g) => {
      map[g.id] = g;
    });
    customGames.forEach((g) => {
      map[g.id] = g;
    });
    return map;
  }, [cachedGames, apiGames, customGames]);

  const allKnownGames = useMemo(() => Object.values(gamesById), [gamesById]);

  // Visible list in Catalog tab
  const displayedGames = useMemo(() => {
    if (personalFilter !== 'all') {
      const q = debouncedQuery.trim().toLowerCase();
      return allKnownGames
        .filter((game) => {
          const entry = entries[game.id];
          if (personalFilter === 'rated' && !(entry?.rating && entry.rating > 0)) return false;
          if (personalFilter === 'wishlist' && entry?.status !== 'wishlist') return false;
          if (personalFilter === 'played' && entry?.status !== 'played') return false;
          if (q && !game.title.toLowerCase().includes(q)) return false;
          if (modelFilter === 'switch2-native' && game.consoleSupport.switch2 !== 'exclusive' && game.consoleSupport.switch2 !== 'edition') return false;
          if (modelFilter === 'lite' && game.consoleSupport.lite !== 'native') return false;
          if ((modelFilter === 'switch1' || modelFilter === 'oled') && !game.consoleSupport.switch1) return false;
          return true;
        })
        .sort((a, b) => (entries[b.id]?.rating ?? 0) - (entries[a.id]?.rating ?? 0));
    }

    // Prepend matching custom games to the live API page
    const q = debouncedQuery.trim().toLowerCase();
    const matchingCustom = customGames.filter((g) => {
      if (q && !g.title.toLowerCase().includes(q)) return false;
      if (selectedGenre !== 'Todos' && !g.genres.includes(selectedGenre)) return false;
      if (modelFilter === 'switch2-native' && g.consoleSupport.switch2 !== 'exclusive' && g.consoleSupport.switch2 !== 'edition') return false;
      if (modelFilter === 'lite' && g.consoleSupport.lite !== 'native') return false;
      if ((modelFilter === 'switch1' || modelFilter === 'oled') && !g.consoleSupport.switch1) return false;
      return true;
    });

    // Keep exact appended order so "Carregar mais jogos" never reorganizes existing cards!
    const merged = [...matchingCustom, ...apiGames];
    if (sortBy === 'my-rating') {
      return [...merged].sort((a, b) => (entries[b.id]?.rating ?? 0) - (entries[a.id]?.rating ?? 0));
    }
    return merged;
  }, [
    personalFilter,
    allKnownGames,
    entries,
    debouncedQuery,
    modelFilter,
    customGames,
    selectedGenre,
    apiGames,
    sortBy,
  ]);

  const spotlightPool = useMemo(
    () => apiGames.filter((g) => Boolean(g.bannerUrl)).slice(0, 10),
    [apiGames]
  );
  const spotlightGame =
    spotlightPool[spotlightIndex % Math.max(spotlightPool.length, 1)] ?? apiGames[0];

  // Handlers
  const ensureGameCached = (gameId: string) => {
    const g = gamesById[gameId];
    if (g) {
      setCachedGames((prev) => (prev[gameId] ? prev : { ...prev, [gameId]: g }));
    }
  };

  const handleRateGame = (gameId: string, rating: number) => {
    ensureGameCached(gameId);
    setEntries((prev) => {
      const existing = prev[gameId] ?? { gameId, updatedAt: new Date().toISOString() };
      return {
        ...prev,
        [gameId]: {
          ...existing,
          rating: rating > 0 ? rating : undefined,
          status: rating > 0 && !existing.status ? 'played' : existing.status,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleSetStatus = (gameId: string, status: PlayStatus | undefined) => {
    ensureGameCached(gameId);
    setEntries((prev) => {
      const existing = prev[gameId] ?? { gameId, updatedAt: new Date().toISOString() };
      return {
        ...prev,
        [gameId]: {
          ...existing,
          status,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleToggleFavorite = (gameId: string) => {
    ensureGameCached(gameId);
    setEntries((prev) => {
      const existing = prev[gameId] ?? { gameId, updatedAt: new Date().toISOString() };
      return {
        ...prev,
        [gameId]: {
          ...existing,
          favorite: !existing.favorite,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleSaveReview = (payload: {
    gameId: string;
    rating: number;
    text: string;
    containsSpoilers: boolean;
    playedDate: string;
  }) => {
    handleRateGame(payload.gameId, payload.rating);
    setReviews((prev) => {
      const existingIdx = prev.findIndex((r) => r.gameId === payload.gameId && r.isUser);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          author: profile.name,
          handle: profile.handle,
          rating: payload.rating,
          text: payload.text,
          containsSpoilers: payload.containsSpoilers,
          playedDate: payload.playedDate,
        };
        return updated;
      }
      const newRev: GameReview = {
        id: `user-rev-${Date.now()}`,
        gameId: payload.gameId,
        author: profile.name,
        handle: profile.handle,
        isUser: true,
        rating: payload.rating,
        text: payload.text,
        containsSpoilers: payload.containsSpoilers,
        playedDate: payload.playedDate,
        createdAt: new Date().toISOString(),
        likes: 0,
      };
      return [newRev, ...prev];
    });
  };

  const handleDeleteReview = (reviewId: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
  };

  const handleToggleLikeReview = (reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => {
        if (r.id !== reviewId) return r;
        const liked = !r.likedByUser;
        return { ...r, likedByUser: liked, likes: r.likes + (liked ? 1 : -1) };
      })
    );
  };

  const handleAddGame = (game: SwitchGame) => {
    setCustomGames((prev) => [game, ...prev]);
    setCachedGames((prev) => ({ ...prev, [game.id]: game }));
    setSelectedGameId(game.id);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedGenre !== 'Todos' ||
    modelFilter !== 'all' ||
    exclusivityFilter !== 'all' ||
    includeFullEshop ||
    personalFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedGenre('Todos');
    setModelFilter('all');
    setExclusivityFilter('all');
    setIncludeFullEshop(false);
    setPersonalFilter('all');
  };

  const selectedGame = selectedGameId ? gamesById[selectedGameId] : null;
  const userRatedCount = Object.values(entries).filter((e) => (e.rating ?? 0) > 0).length;

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5]">
      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('catalog');
              clearFilters();
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#e60012] shadow-sm">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
                <rect x="4" y="4" width="6.5" height="16" rx="2.5" stroke="white" strokeWidth="2" />
                <circle cx="7.25" cy="9" r="1.2" fill="white" />
                <rect x="13.5" y="4" width="6.5" height="16" rx="2.5" fill="white" />
                <circle cx="16.75" cy="14" r="1.2" fill="#e60012" />
              </svg>
            </span>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-[#f4f4f5] leading-none block">
                Switch<span className="text-[#00e054]">Boxd</span>
              </span>
              <span className="font-mono-tabular text-[10px] text-[#71717a] hidden sm:block">
                SW1 · OLED · Lite · SW2
              </span>
            </div>
          </button>

          {/* Primary Nav */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Navegação principal">
            {[
              { id: 'catalog', label: 'Catálogo', icon: <Library className="h-4 w-4" /> },
              { id: 'reviews', label: 'Resenhas', icon: <MessageSquareText className="h-4 w-4" /> },
              { id: 'profile', label: 'Meu Perfil', icon: <User className="h-4 w-4" /> },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as NavTab)}
                  className={`inline-flex items-center gap-2 rounded-[9px] px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/[0.09] text-white'
                      : 'text-[#a1a1aa] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.id === 'profile' && userRatedCount > 0 && (
                    <span className="rounded-full bg-[#00e054]/15 px-1.5 py-0.2 font-mono-tabular text-[11px] text-[#00e054]">
                      {userRatedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Search & Add Game */}
          <div className="flex flex-1 md:flex-initial items-center justify-end gap-2.5">
            <div className="relative w-full max-w-[260px] sm:max-w-[290px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'catalog') setActiveTab('catalog');
                }}
                placeholder="Buscar jogo (ex: Zelda, Hollow Knight)..."
                className="w-full rounded-[10px] border border-white/[0.09] bg-[#121215] py-1.5 pl-9 pr-8 text-[#f4f4f5] placeholder-[#71717a] transition-colors focus:border-white/25"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717a] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#71717a] sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#e60012] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ff1f31] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Adicionar</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="flex md:hidden border-t border-white/[0.06] px-2 py-1.5">
          {[
            { id: 'catalog', label: 'Catálogo', icon: <Library className="h-4 w-4" /> },
            { id: 'reviews', label: 'Resenhas', icon: <MessageSquareText className="h-4 w-4" /> },
            { id: 'profile', label: 'Perfil', icon: <User className="h-4 w-4" /> },
          ].map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as NavTab)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-[8px] py-1.5 text-xs font-medium cursor-pointer ${
                  active ? 'bg-white/[0.09] text-white' : 'text-[#a1a1aa]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
        {activeTab === 'catalog' && (
          <div className="space-y-7">
            {/* Editorial Spotlight Banner with Official Real Photo */}
            {!hasActiveFilters && spotlightGame && (
              <section className="relative overflow-hidden rounded-[18px] border border-white/[0.09] bg-[#111114]">
                {spotlightGame.bannerUrl && (
                  <img
                    src={spotlightGame.bannerUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/85 to-[#09090b]/40" />

                <div className="relative z-10 grid grid-cols-1 items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_190px]">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-xs font-medium text-[#e4e4e7] backdrop-blur-sm">
                        <Star className="h-3.5 w-3.5 fill-[#00e054] text-[#00e054]" />
                        <span className="font-mono-tabular">
                          {spotlightGame.baseRating.toFixed(1)}
                        </span>
                        <span className="text-[#a1a1aa]">· Catálogo Oficial Nintendo</span>
                      </span>
                      <span className="font-mono-tabular text-xs text-[#a1a1aa]">
                        {totalFound.toLocaleString('pt-BR')} jogos disponíveis
                      </span>
                    </div>

                    <div>
                      <h1 className="font-display text-2xl sm:text-4xl font-bold leading-[1.1] text-[#f4f4f5] max-w-2xl">
                        {spotlightGame.title}
                      </h1>
                      <div className="mt-2.5">
                        <ConsoleBadges support={spotlightGame.consoleSupport} variant="compact" />
                      </div>
                      <p className="mt-2.5 max-w-[60ch] text-sm leading-relaxed text-[#d4d4d8] line-clamp-3">
                        {spotlightGame.synopsis}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedGameId(spotlightGame.id)}
                        className="inline-flex items-center gap-2 rounded-[10px] bg-[#00e054] px-4 py-2.5 text-xs font-semibold text-[#05200e] transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        <Star className="h-3.5 w-3.5 fill-[#05200e]" />
                        Avaliar & Escrever Resenha
                      </button>

                      <button
                        type="button"
                        onClick={() => setSpotlightIndex((i) => i + 1)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs font-medium text-[#e4e4e7] hover:bg-white/[0.08] cursor-pointer backdrop-blur-sm"
                      >
                        <Shuffle className="h-3.5 w-3.5" />
                        Outro destaque
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedGameId(spotlightGame.id)}
                    className="hidden md:block text-left cursor-pointer transition-transform hover:-translate-y-1 shadow-2xl rounded-[12px]"
                  >
                    <GamePoster game={spotlightGame} size="md" />
                  </button>
                </div>
              </section>
            )}

            {/* Dedicated Switch Model Selector (Switch 1 / OLED / Lite / Switch 2) */}
            <section className="space-y-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1aa]">
                    <Gamepad2 className="h-3.5 w-3.5 text-[#ff3b4a]" />
                    Filtrar por versão do Nintendo Switch
                  </span>
                  <span className="hidden sm:inline text-[11px] text-[#71717a]">
                    Lite* = requer Joy-Con separado
                  </span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {MODEL_TABS.map((m) => {
                    const active = modelFilter === m.id;
                    const isSw2 = m.id === 'switch2-native';
                    return (
                      <button
                        key={m.id}
                        type="button"
                        title={m.hint}
                        onClick={() => setModelFilter(m.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? isSw2
                              ? 'border-[#e60012] bg-[#e60012] text-white'
                              : 'border-white bg-[#f4f4f5] text-[#09090b]'
                            : 'border-white/[0.09] bg-[#121215] text-[#d4d4d8] hover:border-white/20 hover:text-white'
                        }`}
                      >
                        {isSw2 && <Sparkles className="h-3.5 w-3.5" />}
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Genre Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {(['Todos', ...ALL_GENRES] as const).map((genre) => {
                  const active = selectedGenre === genre;
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => setSelectedGenre(genre)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-white/[0.15] text-white border border-white/25'
                          : 'border border-white/[0.08] bg-[#121215] text-[#a1a1aa] hover:border-white/20 hover:text-white'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>

              {/* Secondary Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#71717a] mr-1">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span className="font-mono-tabular text-[#d4d4d8]">
                      {personalFilter === 'all'
                        ? totalFound.toLocaleString('pt-BR')
                        : displayedGames.length.toLocaleString('pt-BR')}
                    </span>{' '}
                    {totalFound === 1 ? 'jogo' : 'jogos'}
                  </span>

                  <select
                    aria-label="Qualidade do catálogo"
                    value={includeFullEshop ? 'full' : 'curated'}
                    onChange={(e) => setIncludeFullEshop(e.target.value === 'full')}
                    className="rounded-[9px] border border-white/[0.09] bg-[#121215] px-2.5 py-1.5 text-xs text-[#d4d4d8]"
                  >
                    <option value="curated">Jogos principais (sem shovelware)</option>
                    <option value="full">Toda a eShop (inclui digitais menores)</option>
                  </select>

                  <select
                    aria-label="Filtrar por publicadora"
                    value={exclusivityFilter}
                    onChange={(e) =>
                      setExclusivityFilter(e.target.value as typeof exclusivityFilter)
                    }
                    className="rounded-[9px] border border-white/[0.09] bg-[#121215] px-2.5 py-1.5 text-xs text-[#d4d4d8]"
                  >
                    <option value="all">Todas as publicadoras</option>
                    <option value="nintendo">Publicados pela Nintendo</option>
                    <option value="thirdparty">Indies & Third-Party</option>
                  </select>

                  <select
                    aria-label="Filtrar pela minha coleção"
                    value={personalFilter}
                    onChange={(e) => setPersonalFilter(e.target.value as PersonalFilter)}
                    className="rounded-[9px] border border-white/[0.09] bg-[#121215] px-2.5 py-1.5 text-xs text-[#d4d4d8]"
                  >
                    <option value="all">Todo o catálogo</option>
                    <option value="rated">Avaliados por mim</option>
                    <option value="played">Zerados</option>
                    <option value="wishlist">Quero jogar</option>
                  </select>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1.5 text-xs text-[#ff6b76] hover:bg-[#e60012]/10 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" /> Limpar
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="sort-select" className="text-xs text-[#71717a]">
                    Ordenar:
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="rounded-[9px] border border-white/[0.09] bg-[#121215] px-2.5 py-1.5 text-xs text-[#d4d4d8]"
                  >
                    <option value="popular">Mais populares</option>
                    <option value="newest">Mais recentes</option>
                    <option value="rating">Melhor avaliados</option>
                    <option value="title">Ordem alfabética (A–Z)</option>
                    <option value="my-rating">Minha nota</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Error State */}
            {apiError && (
              <div className="flex flex-col items-center justify-center rounded-[16px] border border-white/[0.08] bg-[#111114] py-16 text-center px-4">
                <p className="font-display text-base font-semibold text-[#f4f4f5]">{apiError}</p>
                <button
                  type="button"
                  onClick={() => setDebouncedQuery((q) => q + ' ')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-[9px] bg-[#e60012] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Tentar novamente
                </button>
              </div>
            )}

            {/* Loading Skeletons */}
            {isLoading && !apiError && (
              <section className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {Array.from({ length: 18 }).map((_, idx) => (
                  <div key={idx} className="space-y-2 animate-pulse">
                    <div className="aspect-square w-full rounded-[12px] bg-white/[0.06]" />
                    <div className="h-3.5 w-4/5 rounded bg-white/[0.06]" />
                    <div className="h-3 w-3/5 rounded bg-white/[0.04]" />
                  </div>
                ))}
              </section>
            )}

            {/* Empty State */}
            {!isLoading && !apiError && displayedGames.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-[16px] border border-white/[0.07] bg-[#111114] py-20 text-center">
                <Search className="h-8 w-8 text-[#52525b]" />
                <p className="mt-3 font-display text-base font-semibold text-[#e4e4e7]">
                  Nenhum jogo encontrado
                </p>
                <p className="mt-1 max-w-sm text-sm text-[#71717a]">
                  Tente outro termo ou limpe os filtros para explorar os mais de 20.000 títulos.
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-[9px] border border-white/15 px-3.5 py-2 text-xs font-medium text-[#e4e4e7] hover:bg-white/[0.06] cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="rounded-[9px] bg-[#e60012] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ff1f31] cursor-pointer"
                  >
                    + Adicionar jogo
                  </button>
                </div>
              </div>
            )}

            {/* Giant Official Catalog Grid */}
            {!isLoading && !apiError && displayedGames.length > 0 && (
              <>
                <section
                  aria-label="Catálogo oficial de jogos Nintendo Switch"
                  className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
                >
                  {displayedGames.map((game) => {
                    const entry = entries[game.id];
                    const isWishlist = entry?.status === 'wishlist';
                    const isPlayed = entry?.status === 'played';

                    return (
                      <div key={game.id} className="poster-card group relative flex flex-col">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setSelectedGameId(game.id)}
                            className="block w-full text-left cursor-pointer"
                            aria-label={`Abrir detalhes de ${game.title}`}
                          >
                            <GamePoster game={game} size="md" className="poster-frame" />
                          </button>

                          {/* Pointer-only quick actions overlay */}
                          <div className="poster-overlay pointer-events-none absolute inset-x-2 bottom-2 flex justify-end gap-1.5 opacity-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSetStatus(game.id, isWishlist ? undefined : 'wishlist');
                              }}
                              title={isWishlist ? 'Remover de Quero jogar' : 'Salvar em Quero jogar'}
                              className={`pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition-colors cursor-pointer ${
                                isWishlist
                                  ? 'border-[#00e054]/50 bg-[#00e054]/20 text-[#00e054]'
                                  : 'border-white/20 bg-black/75 text-white/85 hover:text-white'
                              }`}
                            >
                              <Bookmark
                                className={`h-3.5 w-3.5 ${isWishlist ? 'fill-[#00e054]' : ''}`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleFavorite(game.id);
                              }}
                              title={entry?.favorite ? 'Remover dos favoritos' : 'Favoritar'}
                              className={`pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition-colors cursor-pointer ${
                                entry?.favorite
                                  ? 'border-[#ff3b4a]/50 bg-[#e60012]/25 text-[#ff6b76]'
                                  : 'border-white/20 bg-black/75 text-white/85 hover:text-white'
                              }`}
                            >
                              <Heart
                                className={`h-3.5 w-3.5 ${entry?.favorite ? 'fill-[#ff3b4a]' : ''}`}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Game Title */}
                        <button
                          type="button"
                          onClick={() => setSelectedGameId(game.id)}
                          className="mt-2.5 text-left font-display text-[13px] font-semibold leading-snug text-[#f4f4f5] line-clamp-2 hover:text-[#ff6b76] transition-colors cursor-pointer"
                        >
                          {game.title}
                        </button>

                        {/* Switch 1 / OLED / Lite / Switch 2 Badges */}
                        <div className="mt-1.5">
                          <ConsoleBadges support={game.consoleSupport} variant="compact" />
                        </div>

                        {/* Rating & User Status Row */}
                        <div className="mt-2 flex items-center justify-between gap-1">
                          {entry?.rating ? (
                            <div className="flex items-center gap-1" title="Sua nota">
                              <StarRating value={entry.rating} readOnly size="xs" />
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-xs text-[#a1a1aa]">
                              <Star className="h-3 w-3 fill-[#00e054]/80 text-[#00e054]" />
                              <span className="font-mono-tabular font-medium text-[#e4e4e7]">
                                {game.baseRating.toFixed(1)}
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-1.5">
                            {isPlayed && (
                              <span title="Zerado">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#00e054]" />
                              </span>
                            )}
                            {isWishlist && (
                              <span title="Quero jogar">
                                <Bookmark className="h-3.5 w-3.5 fill-white/60 text-white/60" />
                              </span>
                            )}
                            {entry?.favorite && (
                              <span title="Favorito">
                                <Heart className="h-3 w-3 fill-[#ff3b4a] text-[#ff3b4a]" />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </section>

                {/* Load More Pagination — strictly appends below */}
                {personalFilter === 'all' && nextOffset < totalFound && (
                  <div className="flex flex-col items-center gap-2 pt-6">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={isLoadingMore}
                      className="inline-flex items-center gap-2 rounded-[11px] border border-white/15 bg-[#141418] px-6 py-3 text-xs font-semibold text-[#f4f4f5] hover:border-white/30 hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer"
                    >
                      {isLoadingMore ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Carregando mais jogos...
                        </>
                      ) : (
                        <>
                          Carregar mais jogos{' '}
                          <span className="font-mono-tabular text-[#a1a1aa]">
                            ({displayedGames.length.toLocaleString('pt-BR')} de{' '}
                            {totalFound.toLocaleString('pt-BR')})
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <ReviewsFeed
            reviews={reviews}
            gamesById={gamesById}
            onSelectGame={(g) => setSelectedGameId(g.id)}
            onToggleLikeReview={handleToggleLikeReview}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            games={allKnownGames}
            entries={entries}
            onUpdateProfile={setProfile}
            onSelectGame={(g) => setSelectedGameId(g.id)}
          />
        )}
      </main>

      {/* Minimal Footer */}
      <footer className="mt-16 border-t border-white/[0.06] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#71717a] sm:flex-row sm:px-6">
          <p>
            <strong className="font-display text-[#a1a1aa]">SwitchBoxd</strong> — Catálogo oficial
            com 20.000+ jogos de Nintendo Switch 1, OLED, Lite e Switch 2.
          </p>
          <p>Suas notas, resenhas e favoritos ficam salvos localmente no navegador.</p>
        </div>
      </footer>

      {/* Game Detail & Review Modal */}
      {selectedGame && (
        <GameDetailModal
          game={selectedGame}
          entry={entries[selectedGame.id]}
          reviews={reviews.filter((r) => r.gameId === selectedGame.id)}
          onClose={() => setSelectedGameId(null)}
          onRate={handleRateGame}
          onSetStatus={handleSetStatus}
          onToggleFavorite={handleToggleFavorite}
          onSaveReview={handleSaveReview}
          onDeleteReview={handleDeleteReview}
          onToggleLikeReview={handleToggleLikeReview}
        />
      )}

      {/* Add Custom Game Modal */}
      {showAddModal && (
        <AddGameModal onClose={() => setShowAddModal(false)} onAddGame={handleAddGame} />
      )}
    </div>
  );
}

export default App;
