import React, { useEffect } from 'react';
import { IconCheck, IconInfoCircle, IconPhoto, IconUpload, IconX } from '@tabler/icons-react';

interface MediaModalProps {
  type: 'avatar' | 'banner' | null;
  value: string;
  onChange: (next: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function MediaModal({ type, value, onChange, onClose, onConfirm }: MediaModalProps) {
  useEffect(() => {
    if (!type) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [type, onClose]);

  if (!type) return null;

  const isAvatar = type === 'avatar';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-[#16181c] border border-[#25282f] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25282f]">
          <h2 className="text-base font-semibold text-[#eceef2] flex items-center gap-2">
            <IconPhoto size={18} stroke={1.75} className="text-[#949ba4]" />
            {isAvatar ? 'Update bot avatar' : 'Update bot banner'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#23262d] transition-colors cursor-pointer"
          >
            <IconX size={18} stroke={1.75} />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="flex items-start gap-2.5 text-xs text-[#949ba4]">
            <IconInfoCircle size={16} stroke={1.75} className="shrink-0 mt-0.5 text-[#7c838e]" />
            <p className="leading-relaxed">
              {isAvatar
                ? 'Recommended size: 512x512 px or larger (1:1 aspect ratio).'
                : 'Recommended size: 600x240 px (5:2 aspect ratio).'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="Paste image URL (https://...)"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="flex-1 min-w-0 h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
            />
            <label className="h-10 px-4 rounded-lg bg-[#23262d] hover:bg-[#2d313a] border border-[#2c303a] text-[#eceef2] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0 whitespace-nowrap">
              <IconUpload size={16} stroke={1.75} className="text-[#949ba4]" />
              Upload
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    if (typeof reader.result === 'string') {
                      onChange(reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>

          <div className="rounded-xl border border-[#25282f] bg-[#111215] p-6 flex flex-col items-center justify-center gap-3 min-h-[220px]">
            <p className="text-xs text-[#7c838e]">Preview</p>
            {isAvatar ? (
              <div className="w-36 h-36 rounded-full border border-[#2c303a] overflow-hidden bg-[#181a1f]">
                {value ? (
                  <img
                    src={value}
                    alt="Avatar preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full skeleton-loader" />
                )}
              </div>
            ) : (
              <div className="w-full max-w-md h-36 rounded-xl border border-[#2c303a] overflow-hidden bg-[#181a1f]">
                {value ? (
                  <img
                    src={value}
                    alt="Banner preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full skeleton-loader" />
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#25282f] flex items-center justify-end gap-2.5">
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="mr-auto h-9 px-3.5 rounded-lg text-xs font-medium text-[#f2787b] hover:bg-[#da373c]/15 transition-colors cursor-pointer"
            >
              Remove
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-sm font-medium text-[#d5d9e0] bg-[#23262d] hover:bg-[#2d313a] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-4 rounded-lg text-sm font-medium text-white bg-[#5865f2] hover:bg-[#4752c4] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <IconCheck size={16} stroke={2} />
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
