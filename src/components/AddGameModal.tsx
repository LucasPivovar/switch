import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ALL_GENRES } from '../data/games';
import { ConsoleSupport, ExclusivityType, GameGenre, PosterMotif, SwitchGame } from '../types';

interface AddGameModalProps {
  onClose: () => void;
  onAddGame: (game: SwitchGame) => void;
}

type ModelPreset = 'all-sw1' | 'sw1-joycon-lite' | 'sw2-edition' | 'sw2-exclusive';

const MODEL_PRESET_MAP: Record<ModelPreset, ConsoleSupport> = {
  'all-sw1': { switch1: true, oled: true, lite: 'native', switch2: 'backward-compatible' },
  'sw1-joycon-lite': {
    switch1: true,
    oled: true,
    lite: 'joycon-required',
    switch2: 'backward-compatible',
  },
  'sw2-edition': { switch1: true, oled: true, lite: 'native', switch2: 'edition' },
  'sw2-exclusive': { switch1: false, oled: false, lite: false, switch2: 'exclusive' },
};

const PALETTES: [string, string, string][] = [
  ['#1f1215', '#991b1b', '#f87171'],
  ['#0f2421', '#15803d', '#34d399'],
  ['#0c1e35', '#1d4ed8', '#38bdf8'],
  ['#24190c', '#b45309', '#facc15'],
  ['#18181b', '#3f3f46', '#e60012'],
];

const MOTIFS: PosterMotif[] = ['spark', 'sword', 'star', 'compass', 'shield', 'crown', 'wave'];

export const AddGameModal: React.FC<AddGameModalProps> = ({ onClose, onAddGame }) => {
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(2026);
  const [developer, setDeveloper] = useState('');
  const [genre, setGenre] = useState<GameGenre>('Ação & Aventura');
  const [exclusivity, setExclusivity] = useState<ExclusivityType>('Exclusivo Nintendo');
  const [modelPreset, setModelPreset] = useState<ModelPreset>('all-sw1');
  const [playtimeHours, setPlaytimeHours] = useState(20);
  const [players, setPlayers] = useState('1 jogador');
  const [coverUrl, setCoverUrl] = useState('');
  const [synopsis, setSynopsis] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !developer.trim()) return;

    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const motif = MOTIFS[Math.floor(Math.random() * MOTIFS.length)];
    const newGame: SwitchGame = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      year: Number(year) || 2026,
      developer: developer.trim(),
      publisher: developer.trim(),
      genres: [genre],
      exclusivity,
      playtimeHours: Number(playtimeHours) || 15,
      players: players.trim() || '1 jogador',
      synopsis:
        synopsis.trim() ||
        'Título adicionado pela comunidade ao catálogo SwitchBoxd.',
      baseRating: 4.0,
      baseRatingsCount: 1,
      distribution: [0, 0, 0, 0, 0, 0, 0, 100, 0, 0],
      palette,
      motif,
      coverUrl: coverUrl.trim() || undefined,
      bannerUrl: coverUrl.trim() || undefined,
      consoleSupport: MODEL_PRESET_MAP[modelPreset],
      source: 'custom',
    };

    onAddGame(newGame);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-game-title"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[16px] border border-white/[0.1] bg-[#0e0e11] shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 id="add-game-title" className="font-display text-base font-semibold text-[#f4f4f5]">
            Adicionar jogo ao catálogo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto p-5 space-y-4">
          <div>
            <label htmlFor="add-title" className="block text-xs font-medium text-[#a1a1aa]">
              Nome do jogo *
            </label>
            <input
              id="add-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Mario Kart World"
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5] placeholder-[#71717a]"
            />
          </div>

          <div>
            <label htmlFor="add-model" className="block text-xs font-medium text-[#a1a1aa]">
              Versões do Nintendo Switch compatíveis *
            </label>
            <select
              id="add-model"
              value={modelPreset}
              onChange={(e) => setModelPreset(e.target.value as ModelPreset)}
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5]"
            >
              <option value="all-sw1">Switch 1, OLED, Lite e Switch 2 (Retrocompatível)</option>
              <option value="sw1-joycon-lite">Switch 1, OLED, Switch 2 (No Lite requer Joy-Con)</option>
              <option value="sw2-edition">Switch 1, OLED, Lite + Nintendo Switch 2 Edition</option>
              <option value="sw2-exclusive">Exclusivo Nintendo Switch 2</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-dev" className="block text-xs font-medium text-[#a1a1aa]">
                Desenvolvedora / Publicadora *
              </label>
              <input
                id="add-dev"
                required
                value={developer}
                onChange={(e) => setDeveloper(e.target.value)}
                placeholder="Ex.: Nintendo"
                className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5] placeholder-[#71717a]"
              />
            </div>
            <div>
              <label htmlFor="add-year" className="block text-xs font-medium text-[#a1a1aa]">
                Ano de lançamento
              </label>
              <input
                id="add-year"
                type="number"
                min={2017}
                max={2030}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 font-mono-tabular text-[#f4f4f5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-genre" className="block text-xs font-medium text-[#a1a1aa]">
                Gênero principal
              </label>
              <select
                id="add-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as GameGenre)}
                className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5]"
              >
                {ALL_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="add-excl" className="block text-xs font-medium text-[#a1a1aa]">
                Publicação
              </label>
              <select
                id="add-excl"
                value={exclusivity}
                onChange={(e) => setExclusivity(e.target.value as ExclusivityType)}
                className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5]"
              >
                <option value="Exclusivo Nintendo">Exclusivo Nintendo</option>
                <option value="Exclusivo Console">Exclusivo Console</option>
                <option value="Multiplataforma">Multiplataforma</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-hours" className="block text-xs font-medium text-[#a1a1aa]">
                Duração estimada (horas)
              </label>
              <input
                id="add-hours"
                type="number"
                min={1}
                max={500}
                value={playtimeHours}
                onChange={(e) => setPlaytimeHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 font-mono-tabular text-[#f4f4f5]"
              />
            </div>
            <div>
              <label htmlFor="add-players" className="block text-xs font-medium text-[#a1a1aa]">
                Jogadores
              </label>
              <input
                id="add-players"
                value={players}
                onChange={(e) => setPlayers(e.target.value)}
                placeholder="1-4 jogadores"
                className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="add-cover" className="block text-xs font-medium text-[#a1a1aa]">
              URL da foto / capa do jogo
            </label>
            <input
              id="add-cover"
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5] placeholder-[#71717a]"
            />
          </div>

          <div>
            <label htmlFor="add-synopsis" className="block text-xs font-medium text-[#a1a1aa]">
              Sinopse
            </label>
            <textarea
              id="add-synopsis"
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Conte brevemente sobre o jogo..."
              className="mt-1.5 w-full rounded-[10px] border border-white/[0.1] bg-[#141418] px-3 py-2 text-[#f4f4f5] placeholder-[#71717a]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[9px] border border-white/10 px-4 py-2 text-xs font-medium text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-[9px] bg-[#e60012] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff1f31] cursor-pointer"
            >
              Salvar no catálogo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
