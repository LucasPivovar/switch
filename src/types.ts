export type GameGenre =
  | 'Ação & Aventura'
  | 'RPG'
  | 'Plataforma'
  | 'Indie'
  | 'Corrida & Festa'
  | 'Estratégia'
  | 'Metroidvania'
  | 'Simulação'
  | 'Luta & Tiro'
  | 'Puzzle & Narrativa'
  | 'Esportes';

export type ExclusivityType = 'Exclusivo Nintendo' | 'Exclusivo Console' | 'Multiplataforma';

export type PlayStatus = 'played' | 'playing' | 'wishlist' | 'dropped';

export type SwitchModelFilter =
  | 'all'
  | 'switch1'
  | 'oled'
  | 'lite'
  | 'switch2-native'
  | 'switch2-all';

export interface ConsoleSupport {
  switch1: boolean;
  oled: boolean;
  lite: 'native' | 'joycon-required' | false;
  switch2: 'exclusive' | 'edition' | 'backward-compatible';
}

export type PosterMotif =
  | 'triforce'
  | 'cap'
  | 'kart'
  | 'smash'
  | 'leaf'
  | 'visor'
  | 'mask'
  | 'flame'
  | 'mountain'
  | 'sword'
  | 'ink'
  | 'ghost'
  | 'pokeball'
  | 'flower'
  | 'sprout'
  | 'star'
  | 'paper'
  | 'moon'
  | 'cards'
  | 'compass'
  | 'crown'
  | 'shield'
  | 'wave'
  | 'spark';

export interface SwitchGame {
  id: string;
  title: string;
  year: number;
  releaseDateLabel?: string;
  developer: string;
  publisher: string;
  genres: GameGenre[];
  exclusivity: ExclusivityType;
  playtimeHours: number;
  players: string;
  synopsis: string;
  /** Base community average (0.5 to 5.0) */
  baseRating: number;
  /** Base number of community ratings */
  baseRatingsCount: number;
  /** 10 buckets from 0.5 to 5.0 */
  distribution: [number, number, number, number, number, number, number, number, number, number];
  /** Editorial fallback palette */
  palette: [string, string, string];
  motif: PosterMotif;
  /** Official real box-art photo (1:1 square) */
  coverUrl?: string;
  /** Official 2:1 widescreen hero/banner photo */
  bannerUrl?: string;
  /** Exact compatibility across Switch 1, OLED, Lite, and Switch 2 */
  consoleSupport: ConsoleSupport;
  featured?: boolean;
  source?: 'nintendo-api' | 'custom';
}

export interface GameReview {
  id: string;
  gameId: string;
  author: string;
  handle: string;
  isUser: boolean;
  rating: number; // 0.5 to 5.0 in 0.5 steps
  text: string;
  containsSpoilers: boolean;
  playedDate: string; // YYYY-MM-DD
  createdAt: string; // ISO string
  likes: number;
  likedByUser?: boolean;
}

export interface UserGameEntry {
  gameId: string;
  rating?: number; // 0.5 to 5.0
  status?: PlayStatus;
  favorite?: boolean;
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  handle: string;
  bio: string;
  topFourIds: string[];
}
