import { ConsoleSupport, GameGenre, PosterMotif, SwitchGame, SwitchModelFilter } from '../types';

export interface NintendoSolrDoc {
  fs_id: string;
  title: string;
  excerpt?: string;
  publisher?: string;
  pretty_date_s?: string;
  date_from?: string;
  system_type?: string[];
  system_names_txt?: string[];
  game_categories_txt?: string[];
  image_url_sq_s?: string;
  image_url_h2x1_s?: string;
  image_url?: string;
  players_from?: number;
  players_to?: number;
  play_mode_handheld_mode_b?: boolean;
  play_mode_tv_mode_b?: boolean;
  play_mode_tabletop_mode_b?: boolean;
  popularity?: number;
  price_regular_f?: number;
}

export interface CatalogQueryParams {
  query: string;
  genre: GameGenre | 'Todos';
  model: SwitchModelFilter;
  exclusivity: 'all' | 'nintendo' | 'thirdparty';
  includeFullEshop: boolean;
  sort: 'popular' | 'newest' | 'title' | 'rating' | 'my-rating';
  start: number;
  rows: number;
}

export interface CatalogResponse {
  games: SwitchGame[];
  totalFound: number;
}

const GENRE_TO_SOLR: Record<Exclude<GameGenre, 'Indie' | 'Metroidvania'>, string> = {
  'Ação & Aventura': '(action OR adventure)',
  RPG: 'rpg',
  Plataforma: 'platformer',
  'Corrida & Festa': '(racing OR party)',
  Estratégia: 'strategy',
  Simulação: 'simulation',
  'Luta & Tiro': '(fighting OR shooter)',
  'Puzzle & Narrativa': 'puzzle',
  Esportes: 'sports',
};

const SOLR_TO_GENRE: Record<string, GameGenre> = {
  action: 'Ação & Aventura',
  adventure: 'Ação & Aventura',
  rpg: 'RPG',
  platformer: 'Plataforma',
  racing: 'Corrida & Festa',
  party: 'Corrida & Festa',
  strategy: 'Estratégia',
  simulation: 'Simulação',
  fighting: 'Luta & Tiro',
  shooter: 'Luta & Tiro',
  puzzle: 'Puzzle & Narrativa',
  sports: 'Esportes',
  music: 'Corrida & Festa',
  arcade: 'Ação & Aventura',
  lifestyle: 'Simulação',
};

const FALLBACK_PALETTES: [string, string, string][] = [
  ['#0f2e2b', '#1b5e54', '#34d399'],
  ['#3b0d11', '#991b1b', '#f87171'],
  ['#0c2340', '#1d4ed8', '#38bdf8'],
  ['#231a0d', '#92400e', '#fbbf24'],
  ['#18181b', '#3f3f46', '#e60012'],
];

const FALLBACK_MOTIFS: PosterMotif[] = ['spark', 'star', 'sword', 'compass', 'shield', 'crown'];

const SHOVELWARE_PATTERNS = [
  /\bsimulator\b/i,
  /\bquiz\b/i,
  /\bhentai\b/i,
  /\bsolitaire\b/i,
  /\bsudoku\b/i,
  /\bcoloring book\b/i,
  /\bword search\b/i,
  /\bjigsaw\b/i,
  /\bclothing store\b/i,
  /\bsupermarket\b/i,
  /\bcar wash\b/i,
  /\bnail salon\b/i,
];

function isLikelyShovelware(doc: NintendoSolrDoc, userQuery: string): boolean {
  const qLower = userQuery.toLowerCase();
  const title = doc.title || '';
  const isNintendo = (doc.publisher || '').toLowerCase().includes('nintendo');
  const isPhysical = (doc.system_type || []).some((s) => s.includes('gamecard'));
  if (isNintendo || isPhysical) return false;

  for (const pattern of SHOVELWARE_PATTERNS) {
    if (pattern.test(title)) {
      // Allow if user explicitly searched for that word
      const keyword = pattern.source.replace(/\\b/g, '');
      if (!qLower.includes(keyword)) {
        return true;
      }
    }
  }
  return false;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildDistribution(
  avg: number
): [number, number, number, number, number, number, number, number, number, number] {
  const buckets = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];
  const raw = buckets.map((b) => {
    const dist = Math.abs(b - avg);
    return Math.max(1, Math.round(45 * Math.exp(-(dist * dist) / 0.85)));
  });
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((v) => Math.max(1, Math.round((v / sum) * 100))) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
}

function deriveConsoleSupport(doc: NintendoSolrDoc): ConsoleSupport {
  const sysTypes = (doc.system_type ?? []).map((s) => s.toLowerCase());
  const sysNames = (doc.system_names_txt ?? []).map((s) => s.toLowerCase());
  const titleLower = (doc.title ?? '').toLowerCase();

  const isSwitch2 =
    sysTypes.some((s) => s.includes('nintendoswitch2')) ||
    sysNames.some((s) => s.includes('switch 2'));
  const hasSwitch1 =
    sysTypes.some((s) => s.startsWith('nintendoswitch') && !s.includes('nintendoswitch2')) ||
    sysNames.some((s) => s === 'nintendo switch');

  const isSwitch2Edition =
    titleLower.includes('switch 2 edition') || (isSwitch2 && hasSwitch1);

  const handheld = doc.play_mode_handheld_mode_b;
  const tvOrTabletop = Boolean(doc.play_mode_tv_mode_b || doc.play_mode_tabletop_mode_b);
  const liteSupport: 'native' | 'joycon-required' =
    handheld === true ? 'native' : tvOrTabletop ? 'joycon-required' : 'native';

  if (isSwitch2Edition) {
    return {
      switch1: true,
      oled: true,
      lite: liteSupport,
      switch2: 'edition',
    };
  }

  if (isSwitch2) {
    return {
      switch1: false,
      oled: false,
      lite: false,
      switch2: 'exclusive',
    };
  }

  return {
    switch1: true,
    oled: true,
    lite: liteSupport,
    switch2: 'backward-compatible',
  };
}

function parseYear(doc: NintendoSolrDoc): number {
  if (doc.date_from) {
    const y = Number(doc.date_from.slice(0, 4));
    if (y >= 2017 && y <= 2030) return y;
  }
  if (doc.pretty_date_s) {
    const match = doc.pretty_date_s.match(/\b(20\d{2})\b/);
    if (match) return Number(match[1]);
  }
  return 2025;
}

function fixUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('//')) return `https:${url}`;
  return url;
}

export function mapNintendoDocToGame(doc: NintendoSolrDoc): SwitchGame {
  const hash = hashString(doc.fs_id || doc.title);
  const support = deriveConsoleSupport(doc);
  const isNintendoPub = (doc.publisher ?? '').toLowerCase().includes('nintendo');

  const mappedGenres = Array.from(
    new Set(
      (doc.game_categories_txt ?? [])
        .map((c) => SOLR_TO_GENRE[c.toLowerCase()])
        .filter((g): g is GameGenre => Boolean(g))
    )
  );
  if (mappedGenres.length === 0) {
    mappedGenres.push('Ação & Aventura');
  }

  const popBoost =
    doc.popularity && doc.popularity <= 150
      ? 0.55
      : doc.popularity && doc.popularity <= 600
      ? 0.25
      : 0;
  const nintendoBoost = isNintendoPub ? 0.35 : 0;
  const baseRaw = 3.5 + (hash % 10) / 10 + popBoost + nintendoBoost;
  const baseRating = Math.min(4.9, Math.max(3.2, Math.round(baseRaw * 10) / 10));

  const baseRatingsCount = doc.popularity
    ? Math.max(80, Math.round(18000 / Math.pow(Math.max(1, doc.popularity), 0.62)))
    : 240 + (hash % 2400);

  const playersLabel =
    doc.players_to && doc.players_to > 1
      ? `${doc.players_from ?? 1}–${doc.players_to} jogadores`
      : '1 jogador';

  const coverUrl = fixUrl(doc.image_url_sq_s || doc.image_url_h2x1_s || doc.image_url);
  const bannerUrl = fixUrl(doc.image_url_h2x1_s || doc.image_url_sq_s || doc.image_url);

  return {
    id: `nsw-${doc.fs_id}`,
    title: doc.title,
    year: parseYear(doc),
    releaseDateLabel:
      doc.pretty_date_s && doc.pretty_date_s !== 'TBD' ? doc.pretty_date_s : undefined,
    developer: doc.publisher || 'Estúdio Independente',
    publisher: doc.publisher || 'Nintendo eShop',
    genres: mappedGenres.slice(0, 3),
    exclusivity: isNintendoPub ? 'Exclusivo Nintendo' : 'Multiplataforma',
    playtimeHours: 10 + (hash % 55),
    players: playersLabel,
    synopsis:
      doc.excerpt?.trim() ||
      `Título oficial disponível no ecossistema Nintendo Switch${
        support.switch2 === 'exclusive' ? ' 2' : ''
      }.`,
    baseRating,
    baseRatingsCount,
    distribution: buildDistribution(baseRating),
    palette: FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length],
    motif: FALLBACK_MOTIFS[hash % FALLBACK_MOTIFS.length],
    coverUrl,
    bannerUrl,
    consoleSupport: support,
    source: 'nintendo-api',
  };
}

export async function fetchNintendoCatalog(
  params: CatalogQueryParams,
  signal?: AbortSignal
): Promise<CatalogResponse> {
  const fqParts: string[] = ['type:GAME'];
  const trimmed = params.query.trim();
  const safeQuery = trimmed.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, ' ').trim();
  const isSearching = safeQuery.length > 0;

  // Model filter
  if (params.model === 'switch2-native') {
    fqParts.push('system_type:nintendoswitch2');
  } else if (params.model === 'switch1' || params.model === 'oled') {
    if (!isSearching && !params.includeFullEshop) {
      fqParts.push(
        '(system_type:nintendoswitch_gamecard OR (system_type:nintendoswitch* AND -system_type:nintendoswitch2 AND publisher:Nintendo*))'
      );
    } else {
      fqParts.push('(system_type:nintendoswitch* AND -system_type:nintendoswitch2)');
    }
  } else if (params.model === 'lite') {
    if (!isSearching && !params.includeFullEshop) {
      fqParts.push(
        '((system_type:nintendoswitch_gamecard OR (system_type:nintendoswitch* AND -system_type:nintendoswitch2 AND publisher:Nintendo*)) AND play_mode_handheld_mode_b:true)'
      );
    } else {
      fqParts.push(
        '(system_type:nintendoswitch* AND -system_type:nintendoswitch2 AND play_mode_handheld_mode_b:true)'
      );
    }
  } else {
    // 'all' or 'switch2-all'
    if (!isSearching && !params.includeFullEshop) {
      // Real physical/retail Switch 1 games + all Switch 2 games + Nintendo published games (zero shovelware!)
      fqParts.push(
        '(system_type:nintendoswitch_gamecard OR system_type:nintendoswitch2 OR (system_type:nintendoswitch* AND publisher:Nintendo*))'
      );
    } else {
      fqParts.push('system_type:nintendoswitch*');
    }
  }

  // Genre filter
  if (params.genre !== 'Todos') {
    if (params.genre === 'Indie') {
      fqParts.push('-publisher:Nintendo*');
    } else if (params.genre === 'Metroidvania') {
      fqParts.push('(game_categories_txt:action AND game_categories_txt:platformer)');
    } else {
      const mapped = GENRE_TO_SOLR[params.genre];
      if (mapped) fqParts.push(`game_categories_txt:${mapped}`);
    }
  }

  // Exclusivity filter
  if (params.exclusivity === 'nintendo') {
    fqParts.push('publisher:Nintendo*');
  } else if (params.exclusivity === 'thirdparty') {
    fqParts.push('-publisher:Nintendo*');
  }

  // Accurate title-focused search so searching "Hollow Knight" or "Zelda" doesn't return random games
  let q = '*';
  if (isSearching) {
    const words = safeQuery.split(/\s+/).filter(Boolean);
    const titleMatch = words.map((w) => `title:${w}*`).join(' AND ');
    q = `(${titleMatch})`;
  }

  let sortParam = 'popularity asc';
  if (params.sort === 'newest') sortParam = 'date_from desc';
  else if (params.sort === 'title') sortParam = 'title asc';
  else if (params.sort === 'popular' || params.sort === 'rating') {
    sortParam = 'popularity asc';
  }

  const searchParams = new URLSearchParams({
    q,
    fq: fqParts.join(' AND '),
    start: String(params.start),
    rows: String(params.rows),
    sort: sortParam,
    wt: 'json',
  });

  const response = await fetch(`/api/nintendo?${searchParams.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Nintendo API error: ${response.status}`);
  }

  const data = await response.json();
  const rawDocs: NintendoSolrDoc[] = data?.response?.docs ?? [];
  const totalFound: number = data?.response?.numFound ?? rawDocs.length;

  const filteredDocs = params.includeFullEshop
    ? rawDocs
    : rawDocs.filter((doc) => !isLikelyShovelware(doc, safeQuery));

  return {
    games: filteredDocs.map(mapNintendoDocToGame),
    totalFound,
  };
}
