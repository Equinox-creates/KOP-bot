import React, { useMemo, useState } from 'react';
import {
  IconArrowRight,
  IconCheck,
  IconCopy,
  IconSearch,
} from '@tabler/icons-react';
import type { CustomModule, ModulesMap } from '../types';

type CommandCategory = 'all' | 'slash' | 'chat' | 'mention' | 'custom' | 'interactive';

interface CommandEntry {
  id: string;
  command: string;
  category: Exclude<CommandCategory, 'all'>;
  categoryLabel: string;
  access: string;
  description: string;
  status: 'Active' | 'Paused' | 'Always on';
  copyable?: boolean;
}

interface WikiViewProps {
  modulesConfig: ModulesMap | null;
  customModules: CustomModule[];
  botName: string;
  onNavigateModules: () => void;
  onCopySuccess: (message: string) => void;
}

const CATEGORY_TABS: Array<{ id: CommandCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'slash', label: 'Slash' },
  { id: 'chat', label: 'Chat' },
  { id: 'mention', label: 'Mention' },
  { id: 'custom', label: 'Custom' },
  { id: 'interactive', label: 'Interactive' },
];

const PLACEHOLDERS: Array<{ token: string; description: string }> = [
  { token: '<@{{user.id}}>', description: 'Mentions the triggering user in Discord.' },
  { token: '{{user.id}}', description: 'Inserts the user ID.' },
  { token: '{{user.username}}', description: 'Inserts the user display username.' },
  { token: '{{user.tag}}', description: 'Inserts the user tag.' },
  { token: '{{user.avatar}}', description: 'Uses the user avatar in thumbnail or image URL fields.' },
  { token: '{{server.name}}', description: 'Inserts the current Discord server name.' },
  { token: '{{boost.count}}', description: 'Inserts the server total boost count.' },
  { token: '{{boost.tier}}', description: 'Inserts the server boost level (tier 0–3).' },
];

const CUSTOM_ACTION_LABELS: Record<CustomModule['actionType'], string> = {
  send_message: 'sends the configured embed or message',
  reply_dm: 'replies to the user via DM (falls back to the channel)',
  add_role: 'assigns the configured role and sends the message',
  delete_trigger: 'deletes the trigger message and sends the reply',
};

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const escapeMdCell = (value: string) =>
  value.replaceAll('|', '\\|').replace(/\r?\n/g, ' ').trim();

async function copyTableToClipboard(headers: string[], rows: string[][]) {
  const thead = `<thead><tr>${headers
    .map((h) => `<th>${escapeHtml(h)}</th>`)
    .join('')}</tr></thead>`;
  const tbody = `<tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('')}</tbody>`;
  const html = `<table>${thead}${tbody}</table>`;

  const mdHeader = `| ${headers.map(escapeMdCell).join(' | ')} |`;
  const mdSep = `| ${headers.map(() => '---').join(' | ')} |`;
  const mdBody = rows.map((row) => `| ${row.map(escapeMdCell).join(' | ')} |`).join('\n');
  const markdown = [mdHeader, mdSep, mdBody].join('\n');

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([markdown], { type: 'text/plain' }),
        }),
      ]);
      return;
    } catch {
      // Fall back to plain text markdown table below
    }
  }
  await navigator.clipboard.writeText(markdown);
}

export const WikiView: React.FC<WikiViewProps> = ({
  modulesConfig,
  customModules,
  botName,
  onNavigateModules,
  onCopySuccess,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CommandCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);

  const mentionPrefix = `@${botName && botName !== 'Discord Bot' ? botName : 'Bot'}`;
  const helpCmd = modulesConfig?.help_command;
  const helpTrigger = (helpCmd?.commandTrigger || '!help').trim() || '!help';

  const entries = useMemo<CommandEntry[]>(() => {
    const helpDetails: string[] = [];
    if (helpCmd?.replyInDm) helpDetails.push('sent in DM');
    else helpDetails.push('sent in the channel');
    if (helpCmd?.deleteTrigger) helpDetails.push('deletes the trigger message');
    if (helpCmd?.buttonLabel) helpDetails.push(`includes "${helpCmd.buttonLabel}" link button`);

    const builtIn: CommandEntry[] = [
      {
        id: 'slash-help',
        command: '/help',
        category: 'slash',
        categoryLabel: 'Slash',
        access: helpCmd?.roleId ? 'Required role' : 'Everyone',
        description:
          'Displays the configured Help Command guide embed and optional link button (ephemeral when DM reply mode is enabled).',
        status: helpCmd?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'slash-problem-solved',
        command: '/problem-solved',
        category: 'slash',
        categoryLabel: 'Slash',
        access: 'Admin / Moderator',
        description:
          'Closes and deletes the active ticket-* channel after a 3-second countdown.',
        status: 'Always on',
        copyable: true,
      },
      {
        id: 'slash-test-welcome',
        command: '/test-welcome',
        category: 'slash',
        categoryLabel: 'Slash',
        access: 'Admin / Moderator',
        description:
          'Replies in the current channel with a live preview of the configured Welcome Message embed.',
        status: modulesConfig?.welcome?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'slash-setup-verify',
        command: '/setup-verify',
        category: 'slash',
        categoryLabel: 'Slash',
        access: 'Administrator',
        description:
          'Posts the CAPTCHA verification wall embed and button into the configured verification channel.',
        status: modulesConfig?.verification?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'slash-setup-production',
        command: '/setup-production',
        category: 'slash',
        categoryLabel: 'Slash',
        access: 'Administrator',
        description:
          'Posts the Production Team recruitment embed and request button into the configured production channel.',
        status: modulesConfig?.production?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'slash-grant-admin',
        command: '/grant-admin',
        category: 'slash',
        categoryLabel: 'Slash',
        access: 'Administrator',
        description:
          'Grants Administrator permissions to the configured target role (the bot role must sit above it).',
        status: 'Always on',
        copyable: true,
      },
      {
        id: 'chat-help-command',
        command: helpTrigger,
        category: 'chat',
        categoryLabel: 'Chat',
        access: helpCmd?.roleId ? 'Required role' : 'Everyone',
        description: `Replies with your configurable Help Command guide embed (${helpDetails.join(', ')}).`,
        status: helpCmd?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'mention-setup-verify',
        command: `${mentionPrefix} !setup_verify`,
        category: 'mention',
        categoryLabel: 'Mention',
        access: 'Administrator',
        description:
          'Posts the CAPTCHA verification wall embed and Verify button into the configured verification channel.',
        status: modulesConfig?.verification?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'mention-setup-production',
        command: `${mentionPrefix} !setup_production`,
        category: 'mention',
        categoryLabel: 'Mention',
        access: 'Administrator',
        description:
          'Posts the Production Team recruitment embed and request button into the configured production channel.',
        status: modulesConfig?.production?.enabled === false ? 'Paused' : 'Active',
        copyable: true,
      },
      {
        id: 'mention-grant-admin',
        command: `${mentionPrefix} !grant_admin`,
        category: 'mention',
        categoryLabel: 'Mention',
        access: 'Administrator',
        description:
          'Grants Administrator permissions to the configured target role (the bot role must sit above it).',
        status: 'Always on',
        copyable: true,
      },
    ];

    const customEntries: CommandEntry[] = [];
    for (const mod of customModules) {
      if (mod.triggerType === 'command' || mod.triggerType === 'keyword') {
        const triggerText = mod.triggerValue?.trim() || '(unset trigger)';
        const isCommand = mod.triggerType === 'command';
        const roleNote = mod.roleId
          ? isCommand
            ? 'Required role'
            : 'Exempts role'
          : 'Everyone';
        const actionDesc = CUSTOM_ACTION_LABELS[mod.actionType] || 'runs the configured response';
        const modeText = isCommand ? 'command' : 'keyword';
        customEntries.push({
          id: `custom-${mod.id}`,
          command: triggerText,
          category: 'custom',
          categoryLabel: isCommand ? 'Custom cmd' : 'Keyword',
          access: roleNote,
          description: `${mod.name}: ${modeText} trigger that ${actionDesc}.`,
          status: mod.enabled ? 'Active' : 'Paused',
          copyable: Boolean(mod.triggerValue?.trim()),
        });
      }
      if (mod.buttonLabel?.trim()) {
        customEntries.push({
          id: `custom-btn-${mod.id}`,
          command: mod.buttonLabel.trim(),
          category: 'interactive',
          categoryLabel: 'Button',
          access: 'Everyone',
          description: mod.buttonRoleId
            ? `${mod.name}: toggles the configured role and sends an ephemeral reply.`
            : `${mod.name}: sends the configured ephemeral button reply.`,
          status: mod.enabled ? 'Active' : 'Paused',
          copyable: false,
        });
      }
    }

    const interactiveBuiltIn: CommandEntry[] = [
      {
        id: 'btn-verify',
        command: modulesConfig?.verification?.buttonLabel || 'Verify',
        category: 'interactive',
        categoryLabel: 'Button',
        access: 'Everyone',
        description:
          'Opens a CAPTCHA image challenge and modal, grants the verified role on success, and logs the result.',
        status: modulesConfig?.verification?.enabled === false ? 'Paused' : 'Active',
        copyable: false,
      },
      {
        id: 'btn-ticket',
        command: modulesConfig?.help?.buttonLabel || 'Create Ticket',
        category: 'interactive',
        categoryLabel: 'Button',
        access: 'Everyone',
        description:
          'Creates a private ticket-<username> channel accessible to the requester, Admins, and Moderators.',
        status: modulesConfig?.help?.enabled === false ? 'Paused' : 'Active',
        copyable: false,
      },
      {
        id: 'btn-production',
        command: modulesConfig?.production?.buttonLabel || 'Send Request !',
        category: 'interactive',
        categoryLabel: 'Button',
        access: 'Everyone',
        description:
          'Creates a private <username>-Requested channel and notifies the server owner.',
        status: modulesConfig?.production?.enabled === false ? 'Paused' : 'Active',
        copyable: false,
      },
      {
        id: 'btn-join-mod',
        command: 'Kick / Ban / Timeout',
        category: 'interactive',
        categoryLabel: 'Button',
        access: 'Moderator / Admin',
        description:
          'Moderation action buttons attached to Member Joined logs to kick, ban, or time out a member for 1 hour.',
        status: modulesConfig?.member_joined_log?.enabled === false ? 'Paused' : 'Active',
        copyable: false,
      },
    ];

    return [...builtIn, ...customEntries, ...interactiveBuiltIn];
  }, [modulesConfig, customModules, mentionPrefix, helpCmd, helpTrigger]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.command.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.access.toLowerCase().includes(q) ||
        entry.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [entries, query, category]);

  const automaticTriggers = useMemo(
    () => [
      {
        name: 'Server Boost',
        desc: 'Detects new boosts, announces count/tier, and optionally grants a booster role.',
        enabled: modulesConfig?.boost?.enabled !== false,
      },
      {
        name: 'Sticky Messages',
        desc: 'Deletes the previous sticky message and reposts it after chat activity.',
        enabled: modulesConfig?.sticky_message?.enabled !== false,
      },
      {
        name: 'Welcome Message',
        desc: 'Greets new members automatically when they join the server.',
        enabled: modulesConfig?.welcome?.enabled !== false,
      },
      {
        name: 'Honeypot Trap',
        desc: 'Deletes messages in the trap channel and bans unverified accounts.',
        enabled: modulesConfig?.honeypot?.enabled !== false,
      },
      {
        name: 'Member Join & Leave Logs',
        desc: 'Posts member arrival (with mod buttons) and departure logs with audit context.',
        enabled:
          modulesConfig?.member_joined_log?.enabled !== false ||
          modulesConfig?.member_left_log?.enabled !== false,
      },
    ],
    [modulesConfig]
  );

  const handleCopy = async (entry: CommandEntry) => {
    try {
      await navigator.clipboard.writeText(entry.command);
      setCopiedId(entry.id);
      onCopySuccess(`Copied "${entry.command}".`);
      setTimeout(() => {
        setCopiedId((current) => (current === entry.id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleCopyTable = async (
    tableId: string,
    label: string,
    headers: string[],
    rows: string[][]
  ) => {
    if (rows.length === 0) return;
    try {
      await copyTableToClipboard(headers, rows);
      setCopiedTableId(tableId);
      onCopySuccess(`Copied ${label} as a table.`);
      setTimeout(() => {
        setCopiedTableId((current) => (current === tableId ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const renderCopyTableButton = (
    tableId: string,
    label: string,
    headers: string[],
    rows: string[][]
  ) => {
    const isCopied = copiedTableId === tableId;
    return (
      <button
        type="button"
        disabled={rows.length === 0}
        onClick={() => handleCopyTable(tableId, label, headers, rows)}
        title={`Copy ${label} as a table`}
        className="h-8 px-2.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] border border-[#2c303a] text-[#d5d9e0] hover:text-[#eceef2] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
      >
        {isCopied ? (
          <IconCheck size={14} stroke={2} className="text-[#23a55a]" />
        ) : (
          <IconCopy size={14} stroke={1.75} />
        )}
        <span>{isCopied ? 'Copied' : 'Copy table'}</span>
      </button>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Wiki</h2>
          <p className="text-sm text-[#949ba4]">
            Reference table of available bot commands, interactive buttons, and how they work.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateModules}
          className="h-9 px-3.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] border border-[#2c303a] text-[#eceef2] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          Configure modules
          <IconArrowRight size={14} stroke={1.75} />
        </button>
      </header>

      {/* Search & Category Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:max-w-xs">
          <IconSearch
            size={15}
            stroke={1.75}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6d737c] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands or actions..."
            className="w-full h-9 bg-[#16181c] border border-[#25282f] rounded-lg pl-9 pr-3 text-xs text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#23262d] text-[#eceef2] border border-[#343942]'
                    : 'text-[#8b929d] hover:text-[#eceef2] hover:bg-[#16181c] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Commands Table */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] overflow-hidden">
        <div className="px-5 py-3 border-b border-[#25282f] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h3 className="text-sm font-semibold text-[#eceef2] whitespace-nowrap">
              Commands &amp; triggers
            </h3>
            <span className="text-xs text-[#6d737c] font-mono tabular-nums">
              {filtered.length}
            </span>
          </div>
          {renderCopyTableButton(
            'commands',
            'commands table',
            ['Command / Trigger', 'Type', 'Access', 'How it works', 'Status'],
            filtered.map((entry) => [
              entry.command,
              entry.categoryLabel,
              entry.access,
              entry.description,
              entry.status,
            ])
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#25282f] bg-[#111215]/70">
                <th className="py-3 px-5 text-xs font-medium text-[#7c838e] whitespace-nowrap">
                  Command / Trigger
                </th>
                <th className="py-3 px-4 text-xs font-medium text-[#7c838e] whitespace-nowrap">
                  Type
                </th>
                <th className="py-3 px-4 text-xs font-medium text-[#7c838e] whitespace-nowrap">
                  Access
                </th>
                <th className="py-3 px-4 text-xs font-medium text-[#7c838e]">
                  How it works
                </th>
                <th className="py-3 px-5 text-xs font-medium text-[#7c838e] text-right whitespace-nowrap">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25282f]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-sm text-[#7c838e]">
                    No commands match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const isCopied = copiedId === entry.id;
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-[#1a1d23]/60 transition-colors align-top"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <code className="text-xs font-mono text-[#eceef2] bg-[#111215] border border-[#25282f] px-2 py-1 rounded-md">
                            {entry.command}
                          </code>
                          {entry.copyable && (
                            <button
                              type="button"
                              onClick={() => handleCopy(entry)}
                              aria-label={`Copy ${entry.command}`}
                              title="Copy command"
                              className="w-7 h-7 rounded-md flex items-center justify-center text-[#6d737c] hover:text-[#eceef2] hover:bg-[#23262d] transition-colors cursor-pointer"
                            >
                              {isCopied ? (
                                <IconCheck size={14} stroke={2} className="text-[#23a55a]" />
                              ) : (
                                <IconCopy size={14} stroke={1.75} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#949ba4] whitespace-nowrap">
                        {entry.categoryLabel}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#c5cad3] whitespace-nowrap">
                        {entry.access}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#a6acb5] leading-relaxed">
                        {entry.description}
                      </td>
                      <td className="py-3.5 px-5 text-xs font-medium text-right whitespace-nowrap">
                        <span
                          className={
                            entry.status === 'Paused' ? 'text-[#7c838e]' : 'text-[#23a55a]'
                          }
                        >
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-[#25282f] bg-[#111215]/40 flex items-center justify-between gap-2 text-xs text-[#6d737c]">
          <span className="tabular-nums">
            Showing {filtered.length} of {entries.length} entries
          </span>
          <span>Live synced with your Modules configuration</span>
        </div>
      </section>

      {/* Automated Events & Placeholders */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#16181c] border border-[#25282f] p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-sm font-semibold text-[#eceef2]">Automatic module triggers</h3>
              <p className="text-xs text-[#7c838e]">
                These modules run without a typed command when enabled.
              </p>
            </div>
            {renderCopyTableButton(
              'triggers',
              'automatic triggers table',
              ['Module', 'How it works', 'Status'],
              automaticTriggers.map((item) => [
                item.name,
                item.desc,
                item.enabled ? 'Active' : 'Paused',
              ])
            )}
          </div>
          <div className="divide-y divide-[#25282f] text-xs">
            {automaticTriggers.map((item) => (
              <div key={item.name} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#eceef2]">{item.name}</p>
                  <p className="text-[#8b929d] mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
                <span
                  className={`shrink-0 font-medium ${
                    item.enabled ? 'text-[#23a55a]' : 'text-[#7c838e]'
                  }`}
                >
                  {item.enabled ? 'Active' : 'Paused'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#16181c] border border-[#25282f] p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-sm font-semibold text-[#eceef2]">Template placeholders</h3>
              <p className="text-xs text-[#7c838e]">
                Use these variables inside module messages, embeds, and custom responders.
              </p>
            </div>
            {renderCopyTableButton(
              'placeholders',
              'placeholders table',
              ['Placeholder', 'Description'],
              PLACEHOLDERS.map((item) => [item.token, item.description])
            )}
          </div>
          <div className="divide-y divide-[#25282f] text-xs">
            {PLACEHOLDERS.map((item) => (
              <div key={item.token} className="py-2.5 flex items-center justify-between gap-3">
                <code className="font-mono text-[#eceef2] shrink-0">{item.token}</code>
                <span className="text-[#8b929d] text-right leading-snug">{item.description}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
