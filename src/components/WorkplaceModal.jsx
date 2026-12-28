import React from 'react';
import { Check } from 'lucide-react';
import { INPUT_CLASS, SheetModal } from '@/components/ui/primitives';
import {
  WORKPLACE_PALETTES,
  formatNumberInput,
  getWorkplaceColor,
  parseNumericInput,
  resolvePaletteId
} from '@/lib/core';

export function WorkplaceModal({
  wpModal,
  onClose,
  state,
  wpName,
  setWpName,
  wpRate,
  setWpRate,
  wpColor,
  setWpColor,
  onSubmit,
  txt
}) {
  const findColorOwner = (paletteId) =>
    state.settings.workplaces.find(
      (wp) =>
        wp !== wpModal?.origName
        && (resolvePaletteId(state.settings.workplaceColors?.[wp]) || getWorkplaceColor(wp, state.settings).id) === paletteId
    );
  const selectedOwner = findColorOwner(wpColor);

  return (
    <SheetModal open={Boolean(wpModal)} onClose={onClose} align="bottom">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant">{txt.wpNamePh}</span>
          <input
            type="text"
            required
            value={wpName}
            onChange={(e) => setWpName(e.target.value)}
            placeholder={txt.wpNamePh}
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-surface-variant">{txt.rate}</span>
          <input
            inputMode="numeric"
            required
            value={wpRate}
            onChange={(e) => setWpRate(formatNumberInput(parseNumericInput(e.target.value)))}
            placeholder="0"
            className={INPUT_CLASS}
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-on-surface-variant">{txt.colorTag}</span>
          <div className="grid grid-cols-6 gap-2.5">
            {WORKPLACE_PALETTES.map((p) => {
              const ownerWp = findColorOwner(p.id);
              const selected = wpColor === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setWpColor(p.id)}
                  aria-label={ownerWp ? `${p.id} (${ownerWp})` : p.id}
                  title={ownerWp ? txt.swapColorHint.replace('{wp}', ownerWp) : p.id}
                  className={`relative w-10 h-10 rounded-full mx-auto cursor-pointer flex items-center justify-center transition-transform active:scale-90 ${selected ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                  style={{ background: p.hex }}
                >
                  {selected && <Check size={16} strokeWidth={2.6} className="text-white" />}
                  {!selected && ownerWp && (
                    <span className="w-2.5 h-2.5 rounded-full bg-white/90 ring-1 ring-black/15" />
                  )}
                </button>
              );
            })}
          </div>
          {selectedOwner && (
            <p className="text-[12px] text-on-surface-variant">
              {txt.swapColorHint.replace('{wp}', selectedOwner)}
            </p>
          )}
        </div>
        <footer className="pt-2">
          <button
            type="submit"
            className="w-full min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
          >
            {txt.saveWp}
          </button>
        </footer>
      </form>
    </SheetModal>
  );
}
