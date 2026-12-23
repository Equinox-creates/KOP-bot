import React, { useEffect, useState } from 'react';
import { IconDeviceFloppy, IconLoader2, IconPlus, IconTrash, IconX } from '@tabler/icons-react';
import { ColorPicker } from './ColorPicker';
import type {
  CustomEmbedField,
  CustomModule,
  CustomModuleAction,
  CustomModuleButtonStyle,
  CustomModuleTrigger,
  DiscordResource,
} from '../types';

interface CustomModuleModalProps {
  open: boolean;
  initial: CustomModule | null;
  botName: string;
  botAvatarUrl: string;
  botBannerUrl: string;
  channels: DiscordResource[];
  roles: DiscordResource[];
  saving: boolean;
  onClose: () => void;
  onSave: (module: CustomModule, isNew: boolean) => void;
}

const TRIGGER_OPTIONS: Array<{ value: CustomModuleTrigger; label: string; hint: string }> = [
  { value: 'manual', label: 'Manual send', hint: 'Send on demand from the dashboard.' },
  { value: 'command', label: 'Chat command', hint: 'Triggers on a prefix like !rules.' },
  { value: 'keyword', label: 'Keyword match', hint: 'Triggers when a message contains a phrase.' },
  { value: 'member_join', label: 'Member joins', hint: 'Runs automatically when someone joins.' },
  { value: 'member_leave', label: 'Member leaves', hint: 'Runs automatically when someone leaves.' },
];

const ACTION_OPTIONS: Array<{ value: CustomModuleAction; label: string }> = [
  { value: 'send_message', label: 'Send message / embed' },
  { value: 'reply_dm', label: 'Send via DM to user' },
  { value: 'add_role', label: 'Send message & grant role' },
  { value: 'delete_trigger', label: 'Delete trigger message & respond' },
];

const BUTTON_STYLES: Array<{ value: CustomModuleButtonStyle; label: string; cls: string }> = [
  { value: 'Primary', label: 'Blurple', cls: 'bg-[#5865f2]' },
  { value: 'Secondary', label: 'Gray', cls: 'bg-[#4e5058]' },
  { value: 'Success', label: 'Green', cls: 'bg-[#248046]' },
  { value: 'Danger', label: 'Red', cls: 'bg-[#da373c]' },
  { value: 'Link', label: 'Link URL', cls: 'bg-[#4e5058]' },
];

export const EMPTY_CUSTOM_MODULE: CustomModule = {
  id: '',
  name: '',
  summary: '',
  enabled: true,
  triggerType: 'command',
  triggerValue: '!info',
  channelId: '',
  watchChannelId: '',
  roleId: '',
  actionType: 'send_message',
  cooldownSeconds: 5,
  content: '',
  authorName: '',
  authorIconUrl: '',
  title: '',
  titleUrl: '',
  description: '',
  color: '#5865F2',
  imageUrl: '',
  thumbnailUrl: '',
  footerText: '',
  footerIcon: '',
  timestamp: true,
  fields: [],
  buttonEnabled: false,
  buttonLabel: '',
  buttonStyle: 'Primary',
  buttonUrl: '',
  buttonReply: '',
  buttonRoleId: '',
};

interface ResourcePickerProps {
  label: string;
  prefix: '#' | '@';
  value: string;
  resources: DiscordResource[];
  placeholder: string;
  hint?: string;
  onChange: (val: string) => void;
}

function ResourcePicker({
  label,
  prefix,
  value,
  resources,
  placeholder,
  hint,
  onChange,
}: ResourcePickerProps) {
  const hasMatch = resources.some((r) => r.id === value);
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-[#c5cad3]">{label}</label>
      {resources.length > 0 && (
        <select
          value={hasMatch ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-9 bg-[#111215] border border-[#2c303a] rounded-lg px-2.5 text-xs text-[#eceef2] focus:outline-none focus:border-[#5865f2] transition-colors cursor-pointer"
        >
          <option value="">
            {prefix === '#' ? 'Same / none selected' : 'No role selected'}
          </option>
          {resources.map((r) => (
            <option key={r.id} value={r.id}>
              {prefix}
              {r.name} ({r.guildName})
            </option>
          ))}
        </select>
      )}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-xs font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
      />
      {hint && <p className="text-[11px] text-[#7c838e] leading-snug">{hint}</p>}
    </div>
  );
}

type EditorSection = 'trigger' | 'embed' | 'fields' | 'button';

export function CustomModuleModal({
  open,
  initial,
  botName,
  botAvatarUrl,
  botBannerUrl,
  channels,
  roles,
  saving,
  onClose,
  onSave,
}: CustomModuleModalProps) {
  const [form, setForm] = useState<CustomModule>(EMPTY_CUSTOM_MODULE);
  const [section, setSection] = useState<EditorSection>('trigger');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...initial, fields: [...(initial.fields || [])] } : { ...EMPTY_CUSTOM_MODULE, fields: [] });
    setSection('trigger');
    setError('');
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const isNew = !initial?.id;
  const update = <K extends keyof CustomModule>(key: K, value: CustomModule[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const addField = () => {
    if (form.fields.length >= 10) return;
    update('fields', [...form.fields, { name: '', value: '', inline: false }]);
  };

  const updateField = (idx: number, patch: Partial<CustomEmbedField>) => {
    update(
      'fields',
      form.fields.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    );
  };

  const removeField = (idx: number) => {
    update(
      'fields',
      form.fields.filter((_, i) => i !== idx)
    );
  };

  const handleSubmit = () => {
    if (!form.name.trim()) {
      setError('Give your module a name.');
      setSection('trigger');
      return;
    }
    if ((form.triggerType === 'command' || form.triggerType === 'keyword') && !form.triggerValue.trim()) {
      setError(`Enter a ${form.triggerType === 'command' ? 'command prefix (e.g. !rules)' : 'keyword phrase'}.`);
      setSection('trigger');
      return;
    }
    if (form.buttonEnabled && !form.buttonLabel.trim()) {
      setError('Enter a button label or disable the button.');
      setSection('button');
      return;
    }
    if (form.buttonEnabled && form.buttonStyle === 'Link' && !/^https?:\/\//i.test(form.buttonUrl.trim())) {
      setError('Link buttons need a valid https:// URL.');
      setSection('button');
      return;
    }
    setError('');
    onSave(form, isNew);
  };

  const previewColor = /^#[0-9a-fA-F]{6}$/.test(form.color) ? form.color : '#5865F2';
  const resolvedImage = form.imageUrl === 'banner' ? botBannerUrl || botAvatarUrl : form.imageUrl;
  const resolvedThumb = form.thumbnailUrl === '{{user.avatar}}' ? botAvatarUrl : form.thumbnailUrl;
  const activeButtonStyle =
    BUTTON_STYLES.find((s) => s.value === form.buttonStyle)?.cls || 'bg-[#5865f2]';

  const inputCls =
    'w-full h-9 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors';

  const showRoleLabel =
    form.triggerType === 'keyword'
      ? 'Exempt role (skip if user has this)'
      : form.triggerType === 'command'
        ? form.actionType === 'add_role'
          ? 'Role granted on trigger'
          : 'Required role (optional)'
        : 'Role granted on trigger (optional)';

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-module-modal-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full max-w-6xl bg-[#16181c] border border-[#25282f] rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25282f] shrink-0">
          <div className="min-w-0">
            <h2 id="custom-module-modal-title" className="text-base font-semibold text-[#eceef2] truncate">
              {isNew ? 'Create custom module' : `Edit ${initial?.name}`}
            </h2>
            <p className="text-xs text-[#7c838e] mt-0.5">
              Build triggers, automated actions, rich embeds, fields, and interactive buttons.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom module builder"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#23262d] transition-colors cursor-pointer shrink-0"
          >
            <IconX size={18} stroke={1.75} />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 border-b border-[#25282f] flex items-center gap-1 overflow-x-auto shrink-0 bg-[#14161a]">
          {[
            { id: 'trigger' as EditorSection, label: 'Trigger & Actions' },
            { id: 'embed' as EditorSection, label: 'Message & Embed' },
            { id: 'fields' as EditorSection, label: `Embed Fields (${form.fields.length})` },
            { id: 'button' as EditorSection, label: 'Interactive Button' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`h-11 px-3.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                section === tab.id
                  ? 'border-[#5865f2] text-[#eceef2]'
                  : 'border-transparent text-[#8b929d] hover:text-[#eceef2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] divide-y lg:divide-y-0 lg:divide-x divide-[#25282f]">
          {/* Controls */}
          <div className="p-6 space-y-5">
            {error && (
              <div className="rounded-lg border border-[#da373c]/40 bg-[#da373c]/10 px-3.5 py-2.5 text-xs text-[#f2787b]">
                {error}
              </div>
            )}

            {section === 'trigger' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#25282f]">
                  <div>
                    <p className="text-sm font-medium text-[#eceef2]">Module status</p>
                    <p className="text-xs text-[#7c838e] mt-0.5">
                      {form.enabled ? 'Active and ready on Discord.' : 'Paused. Triggers are ignored.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.enabled}
                    onClick={() => update('enabled', !form.enabled)}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                      form.enabled ? 'bg-[#23a55a]' : 'bg-[#2c303a]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                        form.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Module name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => update('name', e.target.value)}
                      placeholder="e.g. Server Rules"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Cooldown (seconds)</label>
                    <input
                      type="number"
                      min={0}
                      max={3600}
                      value={form.cooldownSeconds}
                      onChange={(e) => update('cooldownSeconds', Math.max(0, Number(e.target.value) || 0))}
                      className={`${inputCls} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#c5cad3]">Short description</label>
                  <input
                    type="text"
                    value={form.summary}
                    onChange={(e) => update('summary', e.target.value)}
                    placeholder="Shown on the module card"
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Trigger mode</label>
                    <select
                      value={form.triggerType}
                      onChange={(e) => update('triggerType', e.target.value as CustomModuleTrigger)}
                      className={`${inputCls} cursor-pointer`}
                    >
                      {TRIGGER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#7c838e]">
                      {TRIGGER_OPTIONS.find((o) => o.value === form.triggerType)?.hint}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Response action</label>
                    <select
                      value={form.actionType}
                      onChange={(e) => update('actionType', e.target.value as CustomModuleAction)}
                      className={`${inputCls} cursor-pointer`}
                    >
                      {ACTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(form.triggerType === 'command' || form.triggerType === 'keyword') && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">
                      {form.triggerType === 'command' ? 'Command trigger' : 'Keyword or phrase'}
                    </label>
                    <input
                      type="text"
                      value={form.triggerValue}
                      onChange={(e) => update('triggerValue', e.target.value)}
                      placeholder={form.triggerType === 'command' ? '!rules' : 'free nitro'}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#25282f]">
                  <ResourcePicker
                    label="Output channel"
                    prefix="#"
                    value={form.channelId}
                    resources={channels}
                    placeholder="Channel ID (optional for replies)"
                    hint="Required for Manual send, Member join, and Member leave."
                    onChange={(v) => update('channelId', v)}
                  />
                  {(form.triggerType === 'command' || form.triggerType === 'keyword') && (
                    <ResourcePicker
                      label="Watch channel (optional)"
                      prefix="#"
                      value={form.watchChannelId}
                      resources={channels}
                      placeholder="Leave empty for all channels"
                      hint="Restrict this trigger to a single channel."
                      onChange={(v) => update('watchChannelId', v)}
                    />
                  )}
                </div>

                <ResourcePicker
                  label={showRoleLabel}
                  prefix="@"
                  value={form.roleId}
                  resources={roles}
                  placeholder="Role ID (optional)"
                  onChange={(v) => update('roleId', v)}
                />
              </div>
            )}

            {section === 'embed' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#c5cad3]">
                    Message content (outside embed)
                  </label>
                  <textarea
                    rows={2}
                    value={form.content}
                    onChange={(e) => update('content', e.target.value)}
                    placeholder="Supports {{user.username}}, {{user.tag}}, <@{{user.id}}>, {{server.name}}"
                    className="w-full bg-[#111215] border border-[#2c303a] rounded-lg px-3 py-2 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Embed accent color</label>
                    <ColorPicker value={form.color} onChange={(hex) => update('color', hex)} />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2.5 text-xs text-[#c5cad3] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.timestamp}
                        onChange={(e) => update('timestamp', e.target.checked)}
                        className="w-4 h-4 rounded accent-[#5865f2]"
                      />
                      Include Discord timestamp
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Author name</label>
                    <input
                      type="text"
                      value={form.authorName}
                      onChange={(e) => update('authorName', e.target.value)}
                      placeholder="Optional"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Author icon URL</label>
                    <input
                      type="text"
                      value={form.authorIconUrl}
                      onChange={(e) => update('authorIconUrl', e.target.value)}
                      placeholder="https://... or {{user.avatar}}"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Embed title</label>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => update('title', e.target.value)}
                      placeholder="Optional title"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Title URL</label>
                    <input
                      type="text"
                      value={form.titleUrl}
                      onChange={(e) => update('titleUrl', e.target.value)}
                      placeholder="https://..."
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#c5cad3]">Embed description</label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => update('description', e.target.value)}
                    placeholder="Body text. Placeholders like <@{{user.id}}> and {{server.name}} work automatically."
                    className="w-full bg-[#111215] border border-[#2c303a] rounded-lg px-3 py-2 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors resize-y leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Image URL</label>
                    <input
                      type="text"
                      value={form.imageUrl}
                      onChange={(e) => update('imageUrl', e.target.value)}
                      placeholder="https://... or 'banner'"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Thumbnail URL</label>
                    <input
                      type="text"
                      value={form.thumbnailUrl}
                      onChange={(e) => update('thumbnailUrl', e.target.value)}
                      placeholder="https://... or '{{user.avatar}}'"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Footer text</label>
                    <input
                      type="text"
                      value={form.footerText}
                      onChange={(e) => update('footerText', e.target.value)}
                      placeholder="Optional footer"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#c5cad3]">Footer icon URL</label>
                    <input
                      type="text"
                      value={form.footerIcon}
                      onChange={(e) => update('footerIcon', e.target.value)}
                      placeholder="https://..."
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>
              </div>
            )}

            {section === 'fields' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#eceef2]">Custom embed fields</p>
                    <p className="text-xs text-[#7c838e]">Add up to 10 structured key/value blocks.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addField}
                    disabled={form.fields.length >= 10}
                    className="h-9 px-3 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#eceef2] text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <IconPlus size={14} stroke={1.75} />
                    Add field
                  </button>
                </div>

                {form.fields.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#2c303a] p-6 text-center text-xs text-[#7c838e]">
                    No custom fields yet. Click Add field to include structured rows in your embed.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {form.fields.map((field, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#111215] border border-[#25282f] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-[#7c838e]">Field #{idx + 1}</span>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 text-xs text-[#c5cad3] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={field.inline}
                                onChange={(e) => updateField(idx, { inline: e.target.checked })}
                                className="w-3.5 h-3.5 accent-[#5865f2]"
                              />
                              Inline
                            </label>
                            <button
                              type="button"
                              onClick={() => removeField(idx)}
                              aria-label="Remove field"
                              className="text-[#7c838e] hover:text-[#f2787b] transition-colors cursor-pointer"
                            >
                              <IconTrash size={14} stroke={1.75} />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={field.name}
                          onChange={(e) => updateField(idx, { name: e.target.value })}
                          placeholder="Field title"
                          className={inputCls}
                        />
                        <textarea
                          rows={2}
                          value={field.value}
                          onChange={(e) => updateField(idx, { value: e.target.value })}
                          placeholder="Field value"
                          className="w-full bg-[#16181c] border border-[#2c303a] rounded-lg px-3 py-2 text-xs text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors resize-none"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {section === 'button' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#25282f]">
                  <div>
                    <p className="text-sm font-medium text-[#eceef2]">Attach interactive button</p>
                    <p className="text-xs text-[#7c838e] mt-0.5">
                      Link externally, send a private reply, or toggle a role on click.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.buttonEnabled}
                    onClick={() => update('buttonEnabled', !form.buttonEnabled)}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                      form.buttonEnabled ? 'bg-[#5865f2]' : 'bg-[#2c303a]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                        form.buttonEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {form.buttonEnabled && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#c5cad3]">Button label</label>
                        <input
                          type="text"
                          value={form.buttonLabel}
                          onChange={(e) => update('buttonLabel', e.target.value)}
                          placeholder="e.g. Claim Role"
                          className={inputCls}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#c5cad3]">Button style</label>
                        <select
                          value={form.buttonStyle}
                          onChange={(e) =>
                            update('buttonStyle', e.target.value as CustomModuleButtonStyle)
                          }
                          className={`${inputCls} cursor-pointer`}
                        >
                          {BUTTON_STYLES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {form.buttonStyle === 'Link' ? (
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#c5cad3]">Target URL</label>
                        <input
                          type="text"
                          value={form.buttonUrl}
                          onChange={(e) => update('buttonUrl', e.target.value)}
                          placeholder="https://example.com"
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#c5cad3]">
                            Private reply text on click
                          </label>
                          <textarea
                            rows={3}
                            value={form.buttonReply}
                            onChange={(e) => update('buttonReply', e.target.value)}
                            placeholder="Message shown only to the user who clicked the button."
                            className="w-full bg-[#111215] border border-[#2c303a] rounded-lg px-3 py-2 text-sm text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors resize-none"
                          />
                        </div>
                        <ResourcePicker
                          label="Toggle role on click (optional)"
                          prefix="@"
                          value={form.buttonRoleId}
                          resources={roles}
                          placeholder="Role ID"
                          hint="Gives the role if the user does not have it, or removes it if they do."
                          onChange={(v) => update('buttonRoleId', v)}
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Live Discord Preview */}
          <div className="p-6 bg-[#111215] flex flex-col gap-4">
            <div>
              <p className="text-xs font-medium text-[#949ba4]">Live preview</p>
              <p className="text-xs text-[#6d737c] mt-0.5">Approximate Discord message output.</p>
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
                  <span className="font-semibold text-[#f2f3f5] truncate">{botName || 'Bot'}</span>
                  <span className="text-[10px] font-medium text-white bg-[#5865f2] px-1 py-0.5 rounded leading-none">
                    APP
                  </span>
                </div>

                {form.content && (
                  <p className="text-[13px] text-[#dbdee1] whitespace-pre-wrap break-words leading-snug">
                    {form.content}
                  </p>
                )}

                {(form.authorName ||
                  form.title ||
                  form.description ||
                  form.fields.length > 0 ||
                  resolvedImage ||
                  resolvedThumb ||
                  form.footerText) && (
                  <div
                    className="rounded-r-md bg-[#2b2d31] p-3.5 border-l-4 space-y-2.5"
                    style={{ borderLeftColor: previewColor }}
                  >
                    {form.authorName && (
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#f2f3f5]">
                        {form.authorIconUrl && (
                          <img
                            src={
                              form.authorIconUrl === '{{user.avatar}}'
                                ? botAvatarUrl
                                : form.authorIconUrl
                            }
                            alt="Author icon"
                            referrerPolicy="no-referrer"
                            className="w-5 h-5 rounded-full object-cover"
                          />
                        )}
                        <span className="truncate">{form.authorName}</span>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        {form.title && (
                          <p
                            className={`text-[14px] font-semibold break-words ${
                              form.titleUrl ? 'text-[#00a8fc]' : 'text-[#f2f3f5]'
                            }`}
                          >
                            {form.title}
                          </p>
                        )}
                        {form.description && (
                          <p className="text-[13px] text-[#dbdee1] whitespace-pre-wrap break-words leading-relaxed">
                            {form.description}
                          </p>
                        )}
                      </div>

                      {resolvedThumb && (
                        <img
                          src={resolvedThumb}
                          alt="Embed thumbnail"
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-md object-cover shrink-0 bg-[#1e1f22]"
                        />
                      )}
                    </div>

                    {form.fields.length > 0 && (
                      <div className="grid grid-cols-12 gap-2 pt-0.5">
                        {form.fields.map((f, idx) => (
                          <div
                            key={idx}
                            className={f.inline ? 'col-span-4 min-w-0' : 'col-span-12 min-w-0'}
                          >
                            <p className="text-[11px] font-semibold text-[#f2f3f5] truncate">
                              {f.name || 'Field name'}
                            </p>
                            <p className="text-[12px] text-[#dbdee1] whitespace-pre-wrap break-words">
                              {f.value || 'Value'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {resolvedImage && (
                      <img
                        src={resolvedImage}
                        alt="Embed image"
                        referrerPolicy="no-referrer"
                        className="w-full max-h-36 rounded-md object-cover bg-[#1e1f22]"
                      />
                    )}

                    {(form.footerText || form.timestamp) && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#949ba4]">
                        {form.footerIcon && (
                          <img
                            src={form.footerIcon}
                            alt="Footer icon"
                            referrerPolicy="no-referrer"
                            className="w-4 h-4 rounded-full object-cover"
                          />
                        )}
                        <span className="truncate">
                          {[form.footerText, form.timestamp ? 'Today at 12:00' : '']
                            .filter(Boolean)
                            .join(' • ')}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {form.buttonEnabled && form.buttonLabel && (
                  <div className="pt-0.5">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 rounded text-white text-xs font-medium ${activeButtonStyle}`}
                    >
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
            onClick={handleSubmit}
            disabled={saving}
            className="h-9 px-4 rounded-lg text-sm font-medium text-white bg-[#5865f2] hover:bg-[#4752c4] flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <IconLoader2 size={16} stroke={1.75} className="animate-spin" />
            ) : (
              <IconDeviceFloppy size={16} stroke={1.75} />
            )}
            {saving ? 'Saving...' : isNew ? 'Create module' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
