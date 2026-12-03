import React from 'react';
import { AlertCircle, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { ConsoleSupport } from '../types';

interface ConsoleBadgesProps {
  support: ConsoleSupport;
  variant?: 'compact' | 'detailed';
}

export const ConsoleBadges: React.FC<ConsoleBadgesProps> = ({ support, variant = 'compact' }) => {
  if (variant === 'compact') {
    if (support.switch2 === 'exclusive') {
      return (
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 rounded-[5px] border border-[#e60012]/40 bg-[#e60012]/15 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#ff6b76]">
            Exclusivo Switch 2
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-1">
        {support.switch1 && (
          <span className="rounded-[4px] border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono-tabular text-[9px] font-medium text-[#d4d4d8]">
            SW1
          </span>
        )}
        {support.oled && (
          <span className="rounded-[4px] border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono-tabular text-[9px] font-medium text-[#d4d4d8]">
            OLED
          </span>
        )}
        {support.lite === 'native' && (
          <span className="rounded-[4px] border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono-tabular text-[9px] font-medium text-[#d4d4d8]">
            Lite
          </span>
        )}
        {support.lite === 'joycon-required' && (
          <span
            title="No Switch Lite requer controle Joy-Con separado"
            className="rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono-tabular text-[9px] font-medium text-amber-300"
          >
            Lite*
          </span>
        )}
        {support.switch2 === 'edition' ? (
          <span className="rounded-[4px] border border-[#e60012]/40 bg-[#e60012]/15 px-1.5 py-0.5 font-mono-tabular text-[9px] font-semibold text-[#ff6b76]">
            SW2 Edition
          </span>
        ) : (
          <span
            title="Retrocompatível no Nintendo Switch 2"
            className="rounded-[4px] border border-[#00e054]/25 bg-[#00e054]/10 px-1.5 py-0.5 font-mono-tabular text-[9px] font-medium text-[#00e054]"
          >
            SW2
          </span>
        )}
      </div>
    );
  }

  // Detailed 4-model matrix for GameDetailModal
  const models = [
    {
      name: 'Switch 1',
      subtitle: 'Original / V2',
      state: support.switch1 ? 'ok' : 'no',
      label: support.switch1 ? 'Compatível' : 'Não suportado',
    },
    {
      name: 'Switch OLED',
      subtitle: 'Tela 7" OLED',
      state: support.oled ? 'ok' : 'no',
      label: support.oled ? 'Compatível' : 'Não suportado',
    },
    {
      name: 'Switch Lite',
      subtitle: 'Modo Portátil',
      state:
        support.lite === 'native'
          ? 'ok'
          : support.lite === 'joycon-required'
          ? 'warn'
          : 'no',
      label:
        support.lite === 'native'
          ? 'Nativo portátil'
          : support.lite === 'joycon-required'
          ? 'Requer Joy-Con extra'
          : 'Não suportado',
    },
    {
      name: 'Switch 2',
      subtitle: 'Nova Geração',
      state:
        support.switch2 === 'exclusive' || support.switch2 === 'edition' ? 'highlight' : 'ok',
      label:
        support.switch2 === 'exclusive'
          ? 'Exclusivo Switch 2'
          : support.switch2 === 'edition'
          ? 'Switch 2 Edition'
          : 'Retrocompatível',
    },
  ] as const;

  return (
    <div className="rounded-[14px] border border-white/[0.08] bg-[#111114] p-4">
      <p className="text-xs font-medium text-[#a1a1aa]">Compatibilidade por modelo</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {models.map((m) => (
          <div
            key={m.name}
            className={`rounded-[10px] border p-2.5 ${
              m.state === 'highlight'
                ? 'border-[#e60012]/40 bg-[#e60012]/10'
                : m.state === 'ok'
                ? 'border-white/[0.08] bg-[#16161a]'
                : m.state === 'warn'
                ? 'border-amber-500/30 bg-amber-500/8'
                : 'border-white/[0.05] bg-[#0c0c0f] opacity-55'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-display text-xs font-semibold text-[#f4f4f5]">{m.name}</span>
              {m.state === 'highlight' && <Sparkles className="h-3.5 w-3.5 text-[#ff6b76]" />}
              {m.state === 'ok' && <CheckCircle2 className="h-3.5 w-3.5 text-[#00e054]" />}
              {m.state === 'warn' && <AlertCircle className="h-3.5 w-3.5 text-amber-400" />}
              {m.state === 'no' && <XCircle className="h-3.5 w-3.5 text-[#71717a]" />}
            </div>
            <p className="mt-0.5 text-[10px] text-[#71717a]">{m.subtitle}</p>
            <p
              className={`mt-1.5 text-[11px] font-medium ${
                m.state === 'highlight'
                  ? 'text-[#ff6b76]'
                  : m.state === 'ok'
                  ? 'text-[#00e054]'
                  : m.state === 'warn'
                  ? 'text-amber-300'
                  : 'text-[#71717a]'
              }`}
            >
              {m.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
