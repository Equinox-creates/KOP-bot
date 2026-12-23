import React, { useEffect, useRef, useState } from 'react';
import { IconCheck, IconColorPicker } from '@tabler/icons-react';

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

const PRESET_COLORS = [
  '#5865F2', // Blurple
  '#3B82F6', // Blue
  '#0EA5E9', // Sky
  '#14B8A6', // Teal
  '#23A55A', // Green
  '#84CC16', // Lime
  '#F0B232', // Amber
  '#F97316', // Orange
  '#DA373C', // Red
  '#E11D48', // Rose
  '#EC4899', // Pink
  '#A855F7', // Purple
  '#732B78', // Plum
  '#4F46E5', // Indigo
  '#64748B', // Slate
  '#475569', // Cool Gray
  '#2B2D31', // Discord Dark
  '#111214', // Charcoal
];

const normalizeHex = (input: string) => {
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toUpperCase()}`;
  return null;
};

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value || '#5865F2');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(value || '#5865F2');
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const safeColor = normalizeHex(value) || '#5865F2';

  const handleHexInput = (raw: string) => {
    setDraft(raw);
    const valid = normalizeHex(raw);
    if (valid) onChange(valid);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label="Open color palette"
          className="h-10 px-3 rounded-lg border border-[#2c303a] bg-[#111215] hover:border-[#414756] transition-colors flex items-center gap-2.5 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2]"
        >
          <span
            className="w-5 h-5 rounded-md border border-white/15 shrink-0"
            style={{ backgroundColor: safeColor }}
          />
          <span className="text-xs font-medium text-[#d5d9e0] whitespace-nowrap">Palette</span>
        </button>

        <input
          type="text"
          value={draft}
          onChange={(e) => handleHexInput(e.target.value)}
          placeholder="#5865F2"
          spellCheck={false}
          className="flex-1 min-w-0 h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865F2] transition-colors"
        />
      </div>

      {open && (
        <div className="mt-2 p-4 rounded-xl bg-[#181a1f] border border-[#2c303a] shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#949ba4]">Swatches</p>
            <span className="text-xs font-mono text-[#c5cad3] tabular-nums">{safeColor}</span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
            {PRESET_COLORS.map((hex) => {
              const selected = safeColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  title={hex}
                  aria-label={`Select color ${hex}`}
                  onClick={() => {
                    onChange(hex);
                    setDraft(hex);
                  }}
                  className={`relative h-8 w-full rounded-lg border transition-transform duration-150 cursor-pointer flex items-center justify-center hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2] ${
                    selected ? 'border-white ring-1 ring-white/50' : 'border-white/10'
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {selected && <IconCheck size={14} stroke={2.25} className="text-white drop-shadow" />}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#25282f] flex items-center justify-between gap-4">
            <label className="flex items-center gap-2.5 cursor-pointer group flex-1">
              <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[#2c303a]">
                <input
                  type="color"
                  value={safeColor}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    onChange(next);
                    setDraft(next);
                  }}
                  aria-label="Choose custom color"
                  className="color-swatch w-full h-full cursor-pointer"
                />
              </div>
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-medium text-[#eceef2] group-hover:text-white transition-colors">
                  <IconColorPicker size={14} stroke={1.75} className="text-[#949ba4]" />
                  Custom spectrum
                </span>
                <span className="block text-xs text-[#7c838e]">
                  Click swatch to open full color wheel
                </span>
              </div>
            </label>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-[#eceef2] bg-[#25282f] hover:bg-[#31353f] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
