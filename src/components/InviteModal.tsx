import React, { useEffect, useState } from 'react';
import {
  IconCheck,
  IconChevronDown,
  IconCopy,
  IconExternalLink,
  IconLogout,
  IconQrcode,
  IconRefresh,
  IconServer2,
  IconX,
} from '@tabler/icons-react';
import type { GuildSummary } from '../types';

interface InviteModalProps {
  open: boolean;
  onClose: () => void;
  botOnline: boolean;
  clientId: string;
  guilds: GuildSummary[];
  guildsLoading: boolean;
  onRefreshGuilds: () => void;
  onLeaveGuild: (guildId: string, guildName: string) => Promise<void>;
  onCopySuccess: (text: string) => void;
}

export function InviteModal({
  open,
  onClose,
  botOnline,
  clientId,
  guilds,
  guildsLoading,
  onRefreshGuilds,
  onLeaveGuild,
  onCopySuccess,
}: InviteModalProps) {
  const [copied, setCopied] = useState(false);
  const [serversExpanded, setServersExpanded] = useState(true);
  const [confirmKickId, setConfirmKickId] = useState<string | null>(null);
  const [kickingId, setKickingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmKickId(null);
      return;
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, onClose]);

  if (!open) return null;

  const hasClientId = /^\d{17,20}$/.test(clientId);
  const inviteUrl = hasClientId
    ? `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=8&scope=bot%20applications.commands`
    : '';
  const qrSrc = inviteUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=${encodeURIComponent(inviteUrl)}`
    : '';

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      onCopySuccess('Invite link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleConfirmLeave = async (guild: GuildSummary) => {
    setKickingId(guild.id);
    try {
      await onLeaveGuild(guild.id, guild.name);
      setConfirmKickId(null);
    } finally {
      setKickingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-[#16181c] border border-[#25282f] rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25282f] shrink-0">
          <div className="flex items-center gap-2.5">
            <IconQrcode size={20} stroke={1.75} className="text-[#949ba4]" />
            <h2 id="invite-modal-title" className="text-base font-semibold text-[#eceef2]">
              Add bot to a server
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#23262d] transition-colors cursor-pointer"
          >
            <IconX size={18} stroke={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Split QR + Link */}
          <div className="grid grid-cols-1 sm:grid-cols-[192px_1fr] gap-6 items-center">
            <div className="flex flex-col items-center gap-2.5">
              {qrSrc ? (
                <div className="w-44 h-44 bg-white rounded-xl p-2 flex items-center justify-center border border-[#25282f]">
                  <img
                    src={qrSrc}
                    alt="QR code to invite Discord bot"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-44 h-44 rounded-xl skeleton-loader border border-[#25282f] flex items-center justify-center px-4 text-center">
                  <span className="text-xs text-[#949ba4]">Start bot to generate QR</span>
                </div>
              )}
              <p className="text-xs text-[#949ba4]">Scan to invite on mobile</p>
            </div>

            <div className="space-y-4 min-w-0">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#d5d9e0]">
                  Invite link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl || 'Connect bot or set DISCORD_CLIENT_ID'}
                    className="flex-1 min-w-0 h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3 text-xs font-mono text-[#c5cad3] focus:outline-none truncate"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={!inviteUrl}
                    aria-label="Copy invite link"
                    title="Copy invite link"
                    className="h-10 w-10 shrink-0 rounded-lg bg-[#23262d] hover:bg-[#2d313a] border border-[#2c303a] text-[#eceef2] flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {copied ? (
                      <IconCheck size={16} stroke={2} className="text-[#23a55a]" />
                    ) : (
                      <IconCopy size={16} stroke={1.75} />
                    )}
                  </button>
                </div>
              </div>

              {inviteUrl ? (
                <a
                  href={inviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <IconExternalLink size={16} stroke={1.75} />
                  Invite manually
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full h-10 rounded-lg bg-[#23262d] text-[#6d737c] text-sm font-medium flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <IconExternalLink size={16} stroke={1.75} />
                  Invite manually
                </button>
              )}

              <p className="text-xs text-[#7c838e] leading-relaxed">
                Uses OAuth2 administrator permissions with bot and slash command scopes.
              </p>
            </div>
          </div>

          {/* Connected Servers Dropdown */}
          <div className="pt-5 border-t border-[#25282f] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setServersExpanded((prev) => !prev)}
                aria-expanded={serversExpanded}
                className="flex items-center gap-2 text-sm font-semibold text-[#eceef2] hover:text-white transition-colors cursor-pointer"
              >
                <IconServer2 size={16} stroke={1.75} className="text-[#949ba4]" />
                <span>Connected servers</span>
                <span className="text-xs font-mono text-[#7c838e] tabular-nums">
                  ({guilds.length})
                </span>
                <IconChevronDown
                  size={16}
                  stroke={1.75}
                  className={`text-[#949ba4] transition-transform duration-150 ${
                    serversExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {botOnline && (
                <button
                  type="button"
                  onClick={onRefreshGuilds}
                  disabled={guildsLoading}
                  className="h-8 px-2.5 rounded-lg text-xs font-medium text-[#949ba4] hover:text-[#eceef2] hover:bg-[#23262d] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <IconRefresh
                    size={14}
                    stroke={1.75}
                    className={guildsLoading ? 'animate-spin' : ''}
                  />
                  Refresh
                </button>
              )}
            </div>

            {serversExpanded && (
              <div className="rounded-xl border border-[#25282f] bg-[#111215] divide-y divide-[#25282f] max-h-60 overflow-y-auto">
                {guildsLoading ? (
                  <div className="p-3 space-y-2.5">
                    {[1, 2].map((row) => (
                      <div key={row} className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-9 h-9 rounded-lg skeleton-loader shrink-0" />
                          <div className="space-y-1.5 flex-1">
                            <div className="h-3.5 w-36 rounded skeleton-loader" />
                            <div className="h-2.5 w-20 rounded skeleton-loader" />
                          </div>
                        </div>
                        <div className="h-8 w-16 rounded-lg skeleton-loader" />
                      </div>
                    ))}
                  </div>
                ) : !botOnline ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-sm text-[#949ba4]">Bot is offline</p>
                    <p className="text-xs text-[#6d737c] mt-1">
                      Start the bot to load and manage connected servers.
                    </p>
                  </div>
                ) : guilds.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-sm text-[#949ba4]">Not in any servers yet</p>
                    <p className="text-xs text-[#6d737c] mt-1">
                      Use the invite link or QR code above to add the bot.
                    </p>
                  </div>
                ) : (
                  guilds.map((guild) => {
                    const confirming = confirmKickId === guild.id;
                    const busy = kickingId === guild.id;
                    return (
                      <div
                        key={guild.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#16181c] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {guild.icon ? (
                            <img
                              src={guild.icon}
                              alt={guild.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#25282f]"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-[#23262d] border border-[#2c303a] flex items-center justify-center text-sm font-semibold text-[#d5d9e0] shrink-0">
                              {guild.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#eceef2] truncate">
                              {guild.name}
                            </p>
                            <p className="text-xs text-[#7c838e] tabular-nums">
                              {guild.memberCount.toLocaleString()} members
                            </p>
                          </div>
                        </div>

                        {confirming ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmKickId(null)}
                              disabled={busy}
                              className="h-8 px-2.5 rounded-lg text-xs font-medium text-[#c5cad3] bg-[#23262d] hover:bg-[#2d313a] transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmLeave(guild)}
                              disabled={busy}
                              className="h-8 px-2.5 rounded-lg text-xs font-medium text-white bg-[#da373c] hover:bg-[#b82c30] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {busy ? 'Removing...' : 'Confirm'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmKickId(guild.id)}
                            className="h-8 px-2.5 rounded-lg text-xs font-medium text-[#f2787b] hover:text-white hover:bg-[#da373c] border border-[#da373c]/30 hover:border-[#da373c] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            <IconLogout size={14} stroke={1.75} />
                            Kick bot
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
