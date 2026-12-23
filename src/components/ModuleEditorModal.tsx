import React, { useEffect } from 'react';
import { IconDeviceFloppy, IconLoader2, IconX } from '@tabler/icons-react';
import { ColorPicker } from './ColorPicker';
import type { DiscordResource, ModuleConfig, ModuleKey } from '../types';

interface ModuleEditorModalProps {
  moduleKey: ModuleKey | null;
  moduleTitle: string;
  botName: string;
  botAvatarUrl: string;
  botBannerUrl: string;
  channels: DiscordResource[];
  roles: DiscordResource[];
  form: ModuleConfig | null;
  saving: boolean;
  onChange: (next: ModuleConfig) => void;
  onClose: () => void;
  onSave: () => void;
}

const SUPPORTS_BUTTON: Record<ModuleKey, boolean> = {
  verification: true,
  help: true,
  production: true,
  welcome: false,
  honeypot: false,
  member_joined_log: false,
  member_left_log: false,
};

interface ResourceFieldProps {
  label: string;
  hint?: string;
  prefix: '#' | '@';
  value: string;
  resources: DiscordResource[];
  placeholder: string;
  onChange: (value: string) => void;
}

function ResourceField({
  label,
  hint,
  prefix,
  value,
  resources,
  placeholder,
  onChange,
}: ResourceFieldProps) {
  const hasMatch = resources.some((r) => r.id === value);
  const grouped = resources.reduce<Record<string, DiscordResource[]>>((acc, item) => {
    const key = item.guildName || 'Server';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
  const guildNames = Object.keys(grouped);

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-[#c5cad3]">{label}</label>
      {resources.length > 0 && (
        <select
          value={hasMatch ? value : ''}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm text-[#eceef2] focus:outline-none focus:border-[#5865f2] transition-colors cursor-pointer"
        >
          <option value="">
            {hasMatch ? 'Switch selection...' : `Pick a ${prefix === '#' ? 'channel' : 'role'}...`}
          </option>
          {guildNames.length === 1
            ? grouped[guildNames[0]].map((item) => (
                <option key={item.id} value={item.id}>
                  {prefix}
                  {item.name}
                </option>
              ))
            : guildNames.map((guild) => (
                <optgroup key={guild} label={guild}>
                  {grouped[guild].map((item) => (
                    <option key={item.id} value={item.id}>
                      {prefix}
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
        </select>
      )}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
      />
      {hint && <p className="text-[11px] text-[#7c838e] leading-snug">{hint}</p>}
    </div>
  );
}

export function ModuleEditorModal({
  moduleKey,
  moduleTitle,
  botName,
  botAvatarUrl,
  botBannerUrl,
  channels,
  roles,
  form,
  saving,
  onChange,
  onClose,
  onSave,
}: ModuleEditorModalProps) {
  useEffect(() => {
    if (!moduleKey) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [moduleKey, onClose]);

  if (!moduleKey || !form) return null;

  const update = <K extends keyof ModuleConfig>(field: K, value: ModuleConfig[K]) => {
    onChange({ ...form, [field]: value });
  };

  const isEnabled = form.enabled !== false;
  const previewColor = /^#[0-9a-fA-F]{6}$/.test(form.color) ? form.color : '#5865F2';
  const resolvedImage =
    form.imageUrl === 'banner' ? botBannerUrl || botAvatarUrl : form.imageUrl;
  const resolvedThumb =
    form.thumbnailUrl === '{{user.avatar}}' ? botAvatarUrl : form.thumbnailUrl;
  const showButton = SUPPORTS_BUTTON[moduleKey];

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-editor-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full max-w-5xl bg-[#16181c] border border-[#25282f] rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25282f] shrink-0">
          <div className="min-w-0">
            <h2 id="module-editor-title" className="text-base font-semibold text-[#eceef2] truncate">
              Configure {moduleTitle}
            </h2>
            <p className="text-xs text-[#7c838e] mt-0.5">
              Changes take effect immediately after saving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close module editor"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#23262d] transition-colors cursor-pointer shrink-0"
          >
            <IconX size={18} stroke={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] divide-y lg:divide-y-0 lg:divide-x divide-[#25282f]">
          {/* Form Fields */}
          <div className="p-6 space-y-5">
            {/* Enable / Disable Toggle */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#25282f]">
              <div>
                <p className="text-sm font-medium text-[#eceef2]">Module status</p>
                <p className="text-xs text-[#7c838e] mt-0.5">
                  {isEnabled
                    ? 'Active and listening for Discord events.'
                    : 'Paused. Automatic triggers are skipped.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isEnabled}
                onClick={() => update('enabled', !isEnabled)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                  isEnabled ? 'bg-[#23a55a]' : 'bg-[#2c303a]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    isEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Module-specific Channels & Roles */}
            {moduleKey === 'honeypot' && (
              <div className="space-y-4 pb-4 border-b border-[#25282f]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ResourceField
                    label="Trap channel to watch"
                    prefix="#"
                    value={form.watchChannelId || ''}
                    resources={channels}
                    placeholder="Channel ID"
                    hint="Messages here from unverified users are deleted and banned."
                    onChange={(val) => update('watchChannelId', val)}
                  />
                  <ResourceField
                    label="Ban alert log channel"
                    prefix="#"
                    value={form.logChannelId || form.channelId || ''}
                    resources={channels}
                    placeholder="Channel ID"
                    hint="Where honeypot ban alerts are posted."
                    onChange={(val) => onChange({ ...form, logChannelId: val, channelId: val })}
                  />
                </div>
                <ResourceField
                  label="Exempt verified role"
                  prefix="@"
                  value={form.roleId || ''}
                  resources={roles}
                  placeholder="Role ID (leave blank to ban everyone)"
                  hint="Members with this role will not be banned if they type in the trap channel."
                  onChange={(val) => update('roleId', val)}
                />
              </div>
            )}

            {moduleKey === 'verification' && (
              <div className="space-y-4 pb-4 border-b border-[#25282f]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ResourceField
                    label="Verification wall channel"
                    prefix="#"
                    value={form.channelId || ''}
                    resources={channels}
                    placeholder="Channel ID"
                    onChange={(val) => update('channelId', val)}
                  />
                  <ResourceField
                    label="Verification log channel"
                    prefix="#"
                    value={form.logChannelId || ''}
                    resources={channels}
                    placeholder="Channel ID"
                    onChange={(val) => update('logChannelId', val)}
                  />
                </div>
                <ResourceField
                  label="Verified role granted on pass"
                  prefix="@"
                  value={form.roleId || ''}
                  resources={roles}
                  placeholder="Role ID"
                  onChange={(val) => update('roleId', val)}
                />
              </div>
            )}

            {moduleKey === 'member_joined_log' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#25282f]">
                <ResourceField
                  label="Join & audit log channel"
                  prefix="#"
                  value={form.channelId || ''}
                  resources={channels}
                  placeholder="Channel ID"
                  hint="Also receives live server audit logs."
                  onChange={(val) => update('channelId', val)}
                />
                <ResourceField
                  label="Auto-assign role on join"
                  prefix="@"
                  value={form.roleId || ''}
                  resources={roles}
                  placeholder="Role ID (leave blank for none)"
                  onChange={(val) => update('roleId', val)}
                />
              </div>
            )}

            {moduleKey !== 'honeypot' &&
              moduleKey !== 'verification' &&
              moduleKey !== 'member_joined_log' && (
                <div className="pb-4 border-b border-[#25282f]">
                  <ResourceField
                    label="Target channel"
                    prefix="#"
                    value={form.channelId || ''}
                    resources={channels}
                    placeholder="e.g. 1435153706021683244"
                    onChange={(val) => update('channelId', val)}
                  />
                </div>
              )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#c5cad3]">
                Embed accent color
              </label>
              <ColorPicker
                value={form.color || '#5865F2'}
                onChange={(hex) => update('color', hex)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#c5cad3]">
                Message content (outside embed)
              </label>
              <textarea
                rows={2}
                value={form.content || ''}
                onChange={(e) => update('content', e.target.value)}
                placeholder="Optional plain text above the embed"
                className="w-full bg-[#111215] border border-[#2c303a] rounded-lg px-3 py-2.5 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#c5cad3]">
                Embed title
              </label>
              <input
                type="text"
                value={form.title || ''}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Optional title"
                className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#c5cad3]">
                Embed description
              </label>
              <textarea
                rows={4}
                value={form.description || ''}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Write the message body. Placeholders like {{user.tag}} or <@{{user.id}}> are supported on event modules."
                className="w-full bg-[#111215] border border-[#2c303a] rounded-lg px-3 py-2.5 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors resize-y leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#c5cad3]">
                  Image URL
                </label>
                <input
                  type="text"
                  value={form.imageUrl || ''}
                  onChange={(e) => update('imageUrl', e.target.value)}
                  placeholder="https://... or 'banner'"
                  className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#c5cad3]">
                  Thumbnail URL
                </label>
                <input
                  type="text"
                  value={form.thumbnailUrl || ''}
                  onChange={(e) => update('thumbnailUrl', e.target.value)}
                  placeholder="https://... or '{{user.avatar}}'"
                  className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#c5cad3]">
                  Footer text
                </label>
                <input
                  type="text"
                  value={form.footerText || ''}
                  onChange={(e) => update('footerText', e.target.value)}
                  placeholder="Optional footer line"
                  className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#c5cad3]">
                  Footer icon URL
                </label>
                <input
                  type="text"
                  value={form.footerIcon || ''}
                  onChange={(e) => update('footerIcon', e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
                />
              </div>
            </div>

            {showButton && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#c5cad3]">
                  Action button label
                </label>
                <input
                  type="text"
                  value={form.buttonLabel || ''}
                  onChange={(e) => update('buttonLabel', e.target.value)}
                  placeholder="e.g. Start Verification"
                  className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
                />
              </div>
            )}
          </div>

          {/* Live Discord Embed Preview */}
          <div className="p-6 bg-[#111215] flex flex-col gap-4">
            <div>
              <p className="text-xs font-medium text-[#949ba4]">Live preview</p>
              <p className="text-xs text-[#6d737c] mt-0.5">
                Approximate rendering in Discord.
              </p>
            </div>

            <div className="rounded-xl bg-[#313338] p-4 border border-white/5 flex gap-3 items-start">
              <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-[#23262d]">
                {botAvatarUrl ? (
                  <img
                    src={botAvatarUrl}
                    alt={botName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full skeleton-loader" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-[#f2f3f5] truncate">
                    {botName || 'Bot'}
                  </span>
                  <span className="text-[10px] font-medium text-white bg-[#5865f2] px-1 py-0.5 rounded leading-none">
                    APP
                  </span>
                  <span className="text-[#949ba4] text-[11px] tabular-nums">Today at 12:00</span>
                </div>

                {form.content && (
                  <p className="text-[13px] text-[#dbdee1] whitespace-pre-wrap break-words leading-snug">
                    {form.content}
                  </p>
                )}

                <div
                  className="rounded-r-md bg-[#2b2d31] p-3.5 border-l-4 space-y-2.5"
                  style={{ borderLeftColor: previewColor }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      {form.title && (
                        <p className="text-[14px] font-semibold text-[#f2f3f5] break-words">
                          {form.title}
                        </p>
                      )}
                      {form.description ? (
                        <p className="text-[13px] text-[#dbdee1] whitespace-pre-wrap break-words leading-relaxed">
                          {form.description}
                        </p>
                      ) : (
                        !form.title && (
                          <p className="text-xs text-[#949ba4] italic">No embed body yet.</p>
                        )
                      )}
                    </div>

                    {resolvedThumb && (
                      <img
                        src={resolvedThumb}
                        alt="Embed thumbnail"
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-md object-cover shrink-0 bg-[#1e1f22]"
                      />
                    )}
                  </div>

                  {resolvedImage && (
                    <img
                      src={resolvedImage}
                      alt="Embed banner"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-40 rounded-md object-cover bg-[#1e1f22]"
                    />
                  )}

                  {form.footerText && (
                    <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-[#949ba4]">
                      {form.footerIcon && (
                        <img
                          src={form.footerIcon}
                          alt="Footer icon"
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 rounded-full object-cover"
                        />
                      )}
                      <span className="truncate">{form.footerText}</span>
                    </div>
                  )}
                </div>

                {showButton && form.buttonLabel && (
                  <div className="pt-0.5">
                    <span className="inline-flex items-center px-3 py-1.5 rounded bg-[#248046] text-white text-xs font-medium">
                      {form.buttonLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#25282f] flex items-center justify-end gap-2.5 shrink-0 bg-[#16181c]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-sm font-medium text-[#d5d9e0] bg-[#23262d] hover:bg-[#2d313a] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="h-9 px-4 rounded-lg text-sm font-medium text-white bg-[#5865f2] hover:bg-[#4752c4] flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <IconLoader2 size={16} stroke={1.75} className="animate-spin" />
            ) : (
              <IconDeviceFloppy size={16} stroke={1.75} />
            )}
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
