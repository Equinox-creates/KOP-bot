import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  LayoutDashboard,
  Loader2,
  Menu,
  MessageSquare,
  Pen,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Upload,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { BotImage } from './components/BotImage';
import { CreditsView } from './components/CreditsView';
import { InviteModal } from './components/InviteModal';
import { MediaModal } from './components/MediaModal';
import { ModuleEditorModal } from './components/ModuleEditorModal';
import type {
  DiscordResource,
  GuildSummary,
  ModuleConfig,
  ModuleKey,
  ModulesMap,
  MonitorData,
  ProfileData,
  ServerData,
  ToastMessage,
} from './types';

type TabId = 'dashboard' | 'general' | 'monitor' | 'actions' | 'setup' | 'credits';

interface ModuleMeta {
  key: ModuleKey;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  triggerEndpoint?: string;
  triggerMethod?: 'GET' | 'POST';
  triggerLabel?: string;
  autoLabel?: string;
}

const MODULE_LIST: ModuleMeta[] = [
  {
    key: 'verification',
    title: 'Verification',
    description: 'Posts the CAPTCHA verification wall with a button for new members.',
    icon: Shield,
    triggerEndpoint: '/api/send_verification',
    triggerMethod: 'POST',
    triggerLabel: 'Send embed',
  },
  {
    key: 'help',
    title: 'Help & Tickets',
    description: 'Posts the support desk embed that opens private ticket channels.',
    icon: MessageSquare,
    triggerEndpoint: '/api/trigger-help',
    triggerMethod: 'GET',
    triggerLabel: 'Send embed',
  },
  {
    key: 'production',
    title: 'Production Team',
    description: 'Posts the recruitment prompt that creates application channels.',
    icon: Briefcase,
    triggerEndpoint: '/api/trigger-production',
    triggerMethod: 'GET',
    triggerLabel: 'Send embed',
  },
  {
    key: 'welcome',
    title: 'Welcome Message',
    description: 'Automatically greets new members when they join the server.',
    icon: UserPlus,
    triggerEndpoint: '/api/trigger-welcome',
    triggerMethod: 'GET',
    triggerLabel: 'Send test',
  },
  {
    key: 'honeypot',
    title: 'Honeypot Log',
    description: 'Alert format posted to your log channel when an unverified user triggers the trap.',
    icon: ShieldAlert,
    autoLabel: 'Automatic on ban',
  },
  {
    key: 'member_joined_log',
    title: 'Member Joined Log',
    description: 'Log format posted with moderation actions whenever someone joins.',
    icon: UserPlus,
    autoLabel: 'Automatic on join',
  },
  {
    key: 'member_left_log',
    title: 'Member Left Log',
    description: 'Log format posted with audit context whenever someone leaves or is removed.',
    icon: UserMinus,
    autoLabel: 'Automatic on leave',
  },
];

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'general', label: 'Profile', icon: Settings },
  { id: 'monitor', label: 'Monitor', icon: Activity },
  { id: 'actions', label: 'Modules', icon: SlidersHorizontal },
  { id: 'setup', label: 'Configuration', icon: Shield },
  { id: 'credits', label: 'Credits', icon: Info },
];

const DEFAULT_PROFILE: ProfileData = {
  username: '',
  tag: '',
  avatarUrl: '',
  bannerUrl: '',
  description:
    'Manage your Discord bot identity, automated embeds, server connections, and runtime status from one place.',
};

const ENV_ROWS: Array<{
  key: keyof NonNullable<ServerData['envStatus']>;
  label: string;
  required?: boolean;
}> = [
  { key: 'DISCORD_BOT_TOKEN', label: 'Bot token for Discord login', required: true },
  { key: 'APP_URL', label: 'Public URL for keep-alive pings' },
  { key: 'DISCORD_CLIENT_ID', label: 'Fallback OAuth client ID for invites' },
  { key: 'DISCORD_LOG_CHANNEL_ID', label: 'Override default log channel ID' },
  { key: 'DISCORD_HONEYPOT_CHANNEL_ID', label: 'Override honeypot channel ID' },
  { key: 'DISCORD_VERIFIED_ROLE_ID', label: 'Override verified role ID' },
  { key: 'YOUTUBE_CHANNEL_HANDLE', label: 'Override tracked YouTube handle' },
];

const formatUptime = (seconds: number) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    return `${days}d ${hrs % 24}h`;
  }
  return `${hrs}h ${mins}m`;
};

const triggerHaptic = (pattern: number | number[] = 40) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported devices
  }
};

export default function App() {
  const [data, setData] = useState<ServerData | null>(null);
  const [monitorData, setMonitorData] = useState<MonitorData | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Invite Hub & Guilds
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [guilds, setGuilds] = useState<GuildSummary[]>([]);
  const [guildsLoading, setGuildsLoading] = useState(false);

  // Profile State
  const [profileData, setProfileData] = useState<ProfileData>(DEFAULT_PROFILE);
  const [editForm, setEditForm] = useState<ProfileData>(DEFAULT_PROFILE);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSyncingProfile, setIsSyncingProfile] = useState(false);
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);
  const [pendingOfflineSync, setPendingOfflineSync] = useState(false);
  const profileRef = useRef<ProfileData>(DEFAULT_PROFILE);
  const editFormRef = useRef<ProfileData>(DEFAULT_PROFILE);
  useEffect(() => {
    profileRef.current = profileData;
  }, [profileData]);
  useEffect(() => {
    editFormRef.current = editForm;
  }, [editForm]);

  // Modules State
  const [modulesConfig, setModulesConfig] = useState<ModulesMap | null>(null);
  const [activeModuleEdit, setActiveModuleEdit] = useState<ModuleKey | null>(null);
  const [editModuleForm, setEditModuleForm] = useState<ModuleConfig | null>(null);
  const [isSavingModule, setIsSavingModule] = useState(false);
  const [triggeringKey, setTriggeringKey] = useState<ModuleKey | null>(null);
  const [channels, setChannels] = useState<DiscordResource[]>([]);
  const [roles, setRoles] = useState<DiscordResource[]>([]);

  // Media Modal & Guards
  const [activeModal, setActiveModal] = useState<'avatar' | 'banner' | null>(null);
  const [tempMediaUrl, setTempMediaUrl] = useState('');
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingTab, setPendingTab] = useState<TabId | null>(null);

  // Feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [copiedKeepalive, setCopiedKeepalive] = useState(false);

  const showToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = Date.now();
    setToast({ id, kind, text });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const hasUnsavedChanges =
    isProfileLoaded &&
    (profileData.username !== editForm.username ||
      profileData.tag !== editForm.tag ||
      profileData.avatarUrl !== editForm.avatarUrl ||
      profileData.bannerUrl !== editForm.bannerUrl ||
      profileData.description !== editForm.description);

  const fetchGuilds = useCallback(async () => {
    setGuildsLoading(true);
    try {
      const res = await fetch('/api/guilds');
      const json = await res.json();
      if (json.success && Array.isArray(json.guilds)) {
        setGuilds(json.guilds);
      } else {
        setGuilds([]);
      }
    } catch {
      setGuilds([]);
    } finally {
      setGuildsLoading(false);
    }
  }, []);

  const fetchGuildResources = useCallback(async () => {
    try {
      const res = await fetch('/api/guilds/resources');
      const json = await res.json();
      if (json.success) {
        setChannels(Array.isArray(json.channels) ? json.channels : []);
        setRoles(Array.isArray(json.roles) ? json.roles : []);
      }
    } catch {
      // Leave existing options intact
    }
  }, []);

  useEffect(() => {
    const loadInit = async () => {
      try {
        const [profileRes, modulesRes] = await Promise.all([
          fetch('/api/profile'),
          fetch('/api/modules'),
        ]);
        const profileJson = await profileRes.json();
        const modulesJson = await modulesRes.json();
        if (profileJson.success && profileJson.data) {
          const merged: ProfileData = {
            username: profileJson.data.username || '',
            tag: profileJson.data.tag || '',
            avatarUrl: profileJson.data.avatarUrl || '',
            bannerUrl: profileJson.data.bannerUrl || '',
            description:
              typeof profileJson.data.description === 'string'
                ? profileJson.data.description
                : DEFAULT_PROFILE.description,
          };
          setPendingOfflineSync(Boolean(profileJson.pendingSync));
          setProfileData(merged);
          setEditForm(merged);
        }
        if (modulesJson.success && modulesJson.data) {
          setModulesConfig(modulesJson.data);
        }
      } catch (err) {
        console.error('Failed to load initial data', err);
      } finally {
        setIsProfileLoaded(true);
      }
    };
    loadInit();
  }, []);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const [resStatus, resMonitor] = await Promise.all([
          fetch('/api/status'),
          fetch('/api/monitor'),
        ]);
        const json: ServerData = await resStatus.json();
        const monitorJson: MonitorData = await resMonitor.json();
        setData(json);
        if (monitorJson.success) {
          setMonitorData(monitorJson);
        }

        if (json.bot && !pendingOfflineSync) {
          const prev = profileRef.current;
          const currentEdit = editFormRef.current;
          const next: ProfileData = {
            username: json.bot.username || prev.username,
            tag: prev.tag || (json.bot.tag ? `@${json.bot.tag}` : ''),
            avatarUrl: json.bot.avatarUrl || '',
            bannerUrl: json.bot.bannerUrl || '',
            description:
              json.bot.description !== undefined ? json.bot.description : prev.description,
          };
          const changed =
            next.username !== prev.username ||
            next.tag !== prev.tag ||
            next.avatarUrl !== prev.avatarUrl ||
            next.bannerUrl !== prev.bannerUrl ||
            next.description !== prev.description;
          if (changed) {
            const isClean =
              currentEdit.username === prev.username &&
              currentEdit.tag === prev.tag &&
              currentEdit.avatarUrl === prev.avatarUrl &&
              currentEdit.bannerUrl === prev.bannerUrl &&
              currentEdit.description === prev.description;
            setProfileData(next);
            if (isClean) {
              setEditForm(next);
            }
          }
        }
      } catch {
        // Silently retry on next interval
      } finally {
        setStatusLoading(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, [pendingOfflineSync]);

  useEffect(() => {
    const locked = Boolean(activeModal || showUnsavedDialog || showInviteModal || activeModuleEdit);
    document.body.style.overflow = locked ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeModal, showUnsavedDialog, showInviteModal, activeModuleEdit]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        triggerHaptic(30);
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleTabClick = (tabId: TabId) => {
    if (hasUnsavedChanges && tabId !== activeTab) {
      setPendingTab(tabId);
      setShowUnsavedDialog(true);
      triggerHaptic(30);
    } else {
      setActiveTab(tabId);
      setMobileMenuOpen(false);
    }
  };

  const toggleBot = async (action: 'start' | 'stop') => {
    triggerHaptic(45);
    setToggling(true);
    try {
      await fetch('/api/bot/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const res = await fetch('/api/status');
      const json: ServerData = await res.json();
      setData(json);
      showToast('info', action === 'start' ? 'Starting bot connection.' : 'Bot stopped.');
    } catch {
      showToast('error', 'Could not update bot state.');
    } finally {
      setToggling(false);
    }
  };

  const openInviteModal = () => {
    setShowInviteModal(true);
    if (data?.bot) {
      fetchGuilds();
    } else {
      setGuilds([]);
    }
  };

  const handleLeaveGuild = async (guildId: string, guildName: string) => {
    try {
      const res = await fetch(`/api/guilds/${guildId}/leave`, { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', `Removed bot from ${guildName}.`);
        await fetchGuilds();
      } else {
        showToast('error', json.error || `Failed to leave ${guildName}.`);
      }
    } catch {
      showToast('error', `Failed to leave ${guildName}.`);
    }
  };

  const saveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const nextProfile: ProfileData = {
          username: json.data?.username ?? editForm.username,
          tag: json.data?.tag ?? editForm.tag,
          avatarUrl: json.data?.avatarUrl ?? editForm.avatarUrl,
          bannerUrl: json.data?.bannerUrl ?? editForm.bannerUrl,
          description: json.data?.description ?? editForm.description,
        };
        setProfileData(nextProfile);
        setEditForm(nextProfile);
        setPendingOfflineSync(!json.botOnline);
        if (json.bot) {
          setData((prev) => (prev ? { ...prev, bot: json.bot } : prev));
        }
        const warnings: string[] = Array.isArray(json.warnings) ? json.warnings : [];
        const synced: string[] = Array.isArray(json.synced) ? json.synced : [];
        if (warnings.length > 0) {
          showToast('error', warnings.join(' | '));
        } else if (!json.botOnline) {
          showToast('info', 'Saved locally. Bring bot online and save again to sync to Discord.');
        } else if (synced.length > 0) {
          showToast('success', `Synced to Discord: ${synced.join(', ')}.`);
        } else {
          showToast('success', 'Already matches Discord.');
        }
      } else {
        showToast('error', json.error || 'Failed to save profile.');
      }
    } catch {
      showToast('error', 'Failed to save profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const syncFromDiscord = async () => {
    setIsSyncingProfile(true);
    try {
      const res = await fetch('/api/profile/sync', { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const synced: ProfileData = {
          username: json.data.username || '',
          tag: json.data.tag || '',
          avatarUrl: json.data.avatarUrl || '',
          bannerUrl: json.data.bannerUrl || '',
          description: json.data.description ?? '',
        };
        setProfileData(synced);
        setEditForm(synced);
        setPendingOfflineSync(false);
        if (json.bot) {
          setData((prev) => (prev ? { ...prev, bot: json.bot } : prev));
        }
        showToast('success', 'Pulled latest profile from Discord.');
      } else {
        showToast('error', json.error || 'Could not sync from Discord.');
      }
    } catch {
      showToast('error', 'Could not sync from Discord.');
    } finally {
      setIsSyncingProfile(false);
    }
  };

  const openModuleEdit = (key: ModuleKey) => {
    if (!modulesConfig) return;
    setActiveModuleEdit(key);
    setEditModuleForm({ ...modulesConfig[key] });
    if (data?.bot) {
      fetchGuildResources();
    }
  };

  const saveModuleChanges = async () => {
    if (!activeModuleEdit || !editModuleForm || !modulesConfig) return;
    setIsSavingModule(true);
    try {
      const nextConfig: ModulesMap = {
        ...modulesConfig,
        [activeModuleEdit]: editModuleForm,
      };
      const res = await fetch('/api/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setModulesConfig(json.data || nextConfig);
        setActiveModuleEdit(null);
        setEditModuleForm(null);
        showToast('success', 'Module configuration saved.');
      } else {
        showToast('error', json.error || 'Failed to save module configuration.');
      }
    } catch {
      showToast('error', 'Failed to save module configuration.');
    } finally {
      setIsSavingModule(false);
    }
  };

  const triggerModule = async (mod: ModuleMeta) => {
    if (!mod.triggerEndpoint) return;
    setTriggeringKey(mod.key);
    try {
      const res = await fetch(mod.triggerEndpoint, { method: mod.triggerMethod || 'POST' });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', json.message || `${mod.title} sent.`);
      } else {
        showToast('error', json.error || json.message || 'Action failed.');
      }
    } catch {
      showToast('error', 'Request failed.');
    } finally {
      setTriggeringKey(null);
    }
  };

  const botOnline = Boolean(data?.bot);
  const displayAvatar = !pendingOfflineSync && data?.bot ? data.bot.avatarUrl || '' : profileData.avatarUrl || data?.bot?.avatarUrl || '';
  const displayBanner = !pendingOfflineSync && data?.bot ? data.bot.bannerUrl || '' : profileData.bannerUrl || data?.bot?.bannerUrl || '';
  const displayName = !pendingOfflineSync && data?.bot?.username ? data.bot.username : profileData.username || data?.bot?.username || 'Discord Bot';
  const currentTabLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Overview';
  const keepaliveUrl = data?.appUrl
    ? `${data.appUrl.replace(/\/$/, '')}/api/keepalive`
    : 'https://your-host.example/api/keepalive';

  const statusTone = botOnline
    ? 'text-[#23a55a]'
    : data?.status?.toLowerCase().includes('connect')
      ? 'text-[#f0b232]'
      : 'text-[#949ba4]';

  const activeModuleTitle =
    MODULE_LIST.find((m) => m.key === activeModuleEdit)?.title || 'Module';

  const copyKeepalive = async () => {
    try {
      await navigator.clipboard.writeText(keepaliveUrl);
      setCopiedKeepalive(true);
      showToast('success', 'Keep-alive URL copied.');
      setTimeout(() => setCopiedKeepalive(false), 2000);
    } catch {
      showToast('error', 'Could not copy URL.');
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6 pb-20">
      {/* Main Bot Identity Card */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] overflow-hidden">
        <div className="h-36 sm:h-44 w-full bg-[#111215] relative group">
          <BotImage
            src={displayBanner}
            alt="Bot profile banner"
            className="w-full h-full object-cover"
            skeletonClassName="w-full h-full"
          />
          {displayBanner && (
            <div className="absolute inset-0 bg-gradient-to-t from-[#16181c]/80 via-transparent to-transparent" />
          )}
          <button
            type="button"
            onClick={() => {
              setActiveModal('banner');
              setTempMediaUrl(editForm.bannerUrl || displayBanner);
            }}
            aria-label="Upload or change bot banner"
            title="Change banner"
            className="absolute top-3 right-3 h-8 px-2.5 rounded-lg bg-[#0e0f11]/80 hover:bg-[#16181c] border border-white/15 backdrop-blur-sm text-[#eceef2] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Change banner</span>
          </button>
        </div>

        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="flex items-end gap-4 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setActiveModal('avatar');
                  setTempMediaUrl(editForm.avatarUrl || displayAvatar);
                }}
                aria-label="Upload or change bot avatar"
                title="Change avatar"
                className="group relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-[#16181c] bg-[#1c1f25] shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#5865f2]"
              >
                <div className="w-full h-full rounded-full overflow-hidden">
                  <BotImage
                    src={displayAvatar}
                    alt="Bot avatar"
                    className="w-full h-full object-cover"
                    skeletonClassName="w-full h-full"
                  />
                </div>
                <span className="absolute inset-0 rounded-full bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Upload className="w-5 h-5 text-white" />
                </span>
                <span className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-[#23262d] group-hover:bg-[#5865f2] border-2 border-[#16181c] text-[#eceef2] flex items-center justify-center transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                </span>
              </button>

              <div className="pb-1.5 min-w-0">
                <h2 className="text-xl sm:text-2xl font-semibold text-[#eceef2] tracking-tight truncate">
                  {displayName}
                </h2>
                <div className="flex items-center gap-2 text-xs text-[#949ba4] mt-0.5 flex-wrap">
                  <span className={statusTone}>
                    {statusLoading ? 'Checking status...' : data?.status || 'Offline'}
                  </span>
                  {profileData.tag && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#7c838e] truncate">{profileData.tag}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={openInviteModal}
                className="h-10 px-4 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add to Server
              </button>

              {data?.hasToken && (
                <button
                  type="button"
                  onClick={() => toggleBot(botOnline ? 'stop' : 'start')}
                  disabled={toggling || statusLoading}
                  title={botOnline ? 'Take bot offline' : 'Bring bot online'}
                  aria-label={botOnline ? 'Take bot offline' : 'Bring bot online'}
                  className={`h-10 px-3.5 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                    botOnline
                      ? 'bg-[#1c1f25] border-[#343942] text-[#f2787b] hover:bg-[#da373c]/15 hover:border-[#da373c]/40'
                      : 'bg-[#1c1f25] border-[#343942] text-[#4ec87f] hover:bg-[#23a55a]/15 hover:border-[#23a55a]/40'
                  }`}
                >
                  {toggling ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Power className="w-4 h-4" />
                  )}
                  <span>{botOnline ? 'Go offline' : 'Go online'}</span>
                </button>
              )}
            </div>
          </div>

          <p className="mt-5 text-sm text-[#a6acb5] max-w-2xl leading-relaxed whitespace-pre-wrap">
            {profileData.description}
          </p>

          {!data?.hasToken && !statusLoading && (
            <div className="mt-5 pt-4 border-t border-[#25282f] flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2.5 text-sm text-[#f0b232]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Set <code className="font-mono text-xs text-[#eceef2]">DISCORD_BOT_TOKEN</code> in
                  Secrets or your environment to bring the bot online.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTabClick('setup')}
                className="text-xs font-medium text-[#eceef2] hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Open configuration
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Summary Strip */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#25282f]">
        <div className="p-5 space-y-1">
          <p className="text-xs text-[#7c838e]">Gateway latency</p>
          <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
            {monitorData?.bot ? `${monitorData.bot.ping} ms` : '—'}
          </p>
          <p className="text-xs text-[#6d737c]">
            {monitorData ? `Process uptime ${formatUptime(monitorData.uptime)}` : 'Waiting for metrics'}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs text-[#7c838e]">Servers connected</p>
          <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
            {monitorData?.bot ? monitorData.bot.guilds.toLocaleString() : '—'}
          </p>
          <p className="text-xs text-[#6d737c] tabular-nums">
            {monitorData?.bot
              ? `${monitorData.bot.users.toLocaleString()} cached users`
              : 'Bot currently offline'}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs text-[#7c838e]">Configured modules</p>
          <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
            {MODULE_LIST.length}
          </p>
          <p className="text-xs text-[#6d737c]">Verification, tickets, welcome & logs</p>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-[#949ba4]">Workspace</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              id: 'general' as TabId,
              title: 'Profile & Branding',
              desc: 'Edit the display name, role text, avatar, banner, and about copy.',
            },
            {
              id: 'actions' as TabId,
              title: 'Bot Modules',
              desc: 'Customize embeds, colors, channels, and trigger server prompts.',
            },
            {
              id: 'setup' as TabId,
              title: 'Configuration',
              desc: 'Check required environment variables, intents, and keep-alive URL.',
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabClick(item.id)}
              className="group text-left rounded-2xl bg-[#16181c] border border-[#25282f] hover:border-[#343942] p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-1.5">
                <h4 className="text-sm font-semibold text-[#eceef2] flex items-center justify-between gap-2">
                  <span>{item.title}</span>
                  <ArrowRight className="w-4 h-4 text-[#6d737c] group-hover:text-[#eceef2] group-hover:translate-x-0.5 transition-all" />
                </h4>
                <p className="text-xs text-[#949ba4] leading-relaxed">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );

  const renderGeneral = () => (
    <div className="space-y-6 pb-28 max-w-4xl">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Profile</h2>
          <p className="text-sm text-[#949ba4]">
            Two-way synced with your Discord bot and Developer Portal when online.
          </p>
        </div>
        <button
          type="button"
          onClick={syncFromDiscord}
          disabled={!botOnline || isSyncingProfile}
          className="h-9 px-3.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] border border-[#2c303a] text-[#eceef2] text-xs font-medium inline-flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncingProfile ? 'animate-spin' : ''}`} />
          {isSyncingProfile ? 'Syncing...' : 'Sync from Discord'}
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => {
            setActiveModal('avatar');
            setTempMediaUrl(editForm.avatarUrl);
          }}
          className="group rounded-2xl bg-[#16181c] border border-[#25282f] hover:border-[#343942] p-5 flex items-center gap-4 text-left transition-colors cursor-pointer"
        >
          <div className="relative w-16 h-16 shrink-0">
            <div className="w-full h-full rounded-full border border-[#2c303a] overflow-hidden bg-[#111215]">
              <BotImage
                src={editForm.avatarUrl}
                alt="Bot avatar"
                className="w-full h-full object-cover"
                skeletonClassName="w-full h-full"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#23262d] group-hover:bg-[#5865f2] border-2 border-[#16181c] text-[#eceef2] flex items-center justify-center transition-colors">
              <Upload className="w-3 h-3" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#eceef2]">Avatar image</p>
            <p className="text-xs text-[#7c838e] mt-0.5">Click to upload or paste URL · 512x512 px</p>
          </div>
          <Upload className="w-4 h-4 text-[#7c838e] group-hover:text-[#eceef2] shrink-0 transition-colors" />
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveModal('banner');
            setTempMediaUrl(editForm.bannerUrl);
          }}
          className="group rounded-2xl bg-[#16181c] border border-[#25282f] hover:border-[#343942] p-5 flex items-center gap-4 text-left transition-colors cursor-pointer"
        >
          <div className="relative w-28 h-16 shrink-0">
            <div className="w-full h-full rounded-lg border border-[#2c303a] overflow-hidden bg-[#111215]">
              <BotImage
                src={editForm.bannerUrl}
                alt="Bot banner"
                className="w-full h-full object-cover"
                skeletonClassName="w-full h-full"
              />
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#23262d] group-hover:bg-[#5865f2] border-2 border-[#16181c] text-[#eceef2] flex items-center justify-center transition-colors">
              <Upload className="w-3 h-3" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#eceef2]">Banner image</p>
            <p className="text-xs text-[#7c838e] mt-0.5">Click to upload or paste URL · 600x240 px</p>
          </div>
          <Upload className="w-4 h-4 text-[#7c838e] group-hover:text-[#eceef2] shrink-0 transition-colors" />
        </button>
      </div>

      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#c5cad3]">
              Display name (Discord username)
            </label>
            <input
              type="text"
              value={editForm.username}
              onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
              className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-sm text-[#eceef2] focus:outline-none focus:border-[#5865f2] transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#c5cad3]">
              Custom status / role label
            </label>
            <input
              type="text"
              value={editForm.tag}
              onChange={(e) => setEditForm({ ...editForm, tag: e.target.value })}
              className="w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-sm font-mono text-[#eceef2] focus:outline-none focus:border-[#5865f2] transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#c5cad3]">
            About Me (Discord description)
          </label>
          <textarea
            rows={4}
            value={editForm.description}
            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            className="w-full bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 py-2.5 text-sm text-[#eceef2] focus:outline-none focus:border-[#5865f2] transition-colors resize-none leading-relaxed"
          />
        </div>
      </section>
    </div>
  );

  const renderMonitor = () => {
    const rssMb = monitorData ? monitorData.memory.rss / 1024 / 1024 : 0;
    const heapTotalMb = monitorData ? monitorData.memory.heapTotal / 1024 / 1024 : 0;
    const heapUsedMb = monitorData ? monitorData.memory.heapUsed / 1024 / 1024 : 0;
    const rssPct = Math.min(100, (rssMb / 512) * 100);

    return (
      <div className="space-y-6 pb-20">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Monitor</h2>
            <p className="text-sm text-[#949ba4]">
              Runtime memory and Discord gateway metrics. Refreshes every 5 seconds.
            </p>
          </div>
        </header>

        <section className="rounded-2xl bg-[#16181c] border border-[#25282f] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#25282f]">
          <div className="p-5 space-y-1 border-r border-[#25282f] lg:border-r-0">
            <p className="text-xs text-[#7c838e]">Uptime</p>
            <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
              {monitorData ? formatUptime(monitorData.uptime) : '—'}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#7c838e]">Gateway ping</p>
            <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
              {monitorData?.bot ? `${monitorData.bot.ping} ms` : '—'}
            </p>
          </div>
          <div className="p-5 space-y-1 border-r border-[#25282f] lg:border-r-0">
            <p className="text-xs text-[#7c838e]">Servers</p>
            <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
              {monitorData?.bot ? monitorData.bot.guilds.toLocaleString() : '—'}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#7c838e]">Cached users</p>
            <p className="text-2xl font-semibold text-[#eceef2] font-mono tabular-nums">
              {monitorData?.bot ? monitorData.bot.users.toLocaleString() : '—'}
            </p>
          </div>
        </section>

        <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#eceef2]">Memory allocation</h3>
              <p className="text-xs text-[#7c838e] mt-0.5">
                Against a 512 MB soft baseline
              </p>
            </div>
            <span className="text-sm font-mono text-[#eceef2] tabular-nums">
              {monitorData ? `${rssMb.toFixed(1)} MB` : '—'}
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-[#111215] border border-[#25282f] overflow-hidden">
            <div
              className="h-full bg-[#5865f2] transition-all duration-500 ease-out"
              style={{ width: `${rssPct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#25282f]">
            <div>
              <p className="text-xs text-[#7c838e]">RSS</p>
              <p className="text-base font-medium text-[#eceef2] font-mono tabular-nums mt-0.5">
                {monitorData ? `${rssMb.toFixed(1)} MB` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c838e]">Heap total</p>
              <p className="text-base font-medium text-[#eceef2] font-mono tabular-nums mt-0.5">
                {monitorData ? `${heapTotalMb.toFixed(1)} MB` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c838e]">Heap used</p>
              <p className="text-base font-medium text-[#eceef2] font-mono tabular-nums mt-0.5">
                {monitorData ? `${heapUsedMb.toFixed(1)} MB` : '—'}
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  };

  const renderActions = () => (
    <div className="space-y-6 pb-20">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Modules</h2>
        <p className="text-sm text-[#949ba4]">
          Configure every automated message, embed color, media asset, and event log.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MODULE_LIST.map((mod) => {
          const Icon = mod.icon;
          const cfg = modulesConfig?.[mod.key];
          const color =
            cfg?.color && /^#[0-9a-fA-F]{6}$/.test(cfg.color) ? cfg.color : '#5865F2';
          const isSending = triggeringKey === mod.key;

          return (
            <div
              key={mod.key}
              className="rounded-2xl bg-[#16181c] border border-[#25282f] p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#111215] border border-[#2c303a] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#c5cad3]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#eceef2] truncate">
                        {mod.title}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-[#7c838e] mt-0.5 font-mono truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/15"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span>{color.toUpperCase()}</span>
                        {cfg?.channelId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">#{cfg.channelId.slice(-6)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openModuleEdit(mod.key)}
                    disabled={!modulesConfig}
                    className="h-8 px-2.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#d5d9e0] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-40 whitespace-nowrap"
                  >
                    <Pen className="w-3.5 h-3.5" />
                    Configure
                  </button>
                </div>

                <p className="text-xs text-[#949ba4] leading-relaxed">{mod.description}</p>
              </div>

              <div className="pt-3 border-t border-[#25282f] flex items-center justify-between gap-3">
                {mod.triggerEndpoint ? (
                  <button
                    type="button"
                    onClick={() => triggerModule(mod)}
                    disabled={!botOnline || isSending}
                    className="h-9 px-3.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#eceef2] text-xs font-medium inline-flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {isSending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    {isSending ? 'Sending...' : mod.triggerLabel}
                  </button>
                ) : (
                  <span className="text-xs text-[#7c838e]">{mod.autoLabel}</span>
                )}

                {mod.triggerEndpoint && !botOnline ? (
                  <span className="text-xs text-[#6d737c]">Bot offline</span>
                ) : (
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      cfg?.enabled === false ? 'text-[#7c838e]' : 'text-[#23a55a]'
                    }`}
                  >
                    {cfg?.enabled === false ? 'Paused' : 'Active'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderSetup = () => (
    <div className="space-y-6 pb-20 max-w-4xl">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Configuration</h2>
        <p className="text-sm text-[#949ba4]">
          Environment variables, Discord gateway intents, and uptime endpoint.
        </p>
      </header>

      {/* Environment Variables Status (no secret values ever exposed) */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#25282f]">
          <h3 className="text-sm font-semibold text-[#eceef2]">Environment variables</h3>
          <p className="text-xs text-[#7c838e] mt-0.5">
            Values stay strictly on the server and are never committed to GitHub.
            Reference <code className="font-mono text-[#c5cad3]">.env.example</code> when syncing
            your repository or configuring secrets.
          </p>
        </div>

        <div className="divide-y divide-[#25282f]">
          {ENV_ROWS.map((row) => {
            const set = data?.envStatus?.[row.key] ?? false;
            return (
              <div
                key={row.key}
                className="px-6 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-mono text-[#eceef2] truncate">{row.key}</p>
                  <p className="text-xs text-[#7c838e] mt-0.5">{row.label}</p>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 whitespace-nowrap ${
                    set
                      ? 'text-[#23a55a]'
                      : row.required
                        ? 'text-[#f0b232]'
                        : 'text-[#6d737c]'
                  }`}
                >
                  {set ? 'Configured' : row.required ? 'Missing' : 'Default'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privileged Intents */}
      {!botOnline && (
        <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6 space-y-4">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#f0b232] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-[#eceef2]">
                Enable Privileged Gateway Intents
              </h3>
              <p className="text-xs text-[#949ba4] mt-0.5">
                If your token is set but the bot stays offline, confirm these toggles in the Discord
                Developer Portal.
              </p>
            </div>
          </div>

          <ol className="list-decimal list-inside space-y-2 text-sm text-[#c5cad3] pl-1">
            <li>
              Open the{' '}
              <a
                href="https://discord.com/developers/applications"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8e9aff] hover:underline font-medium"
              >
                Discord Developer Portal
              </a>
              .
            </li>
            <li>Select your application and open the Bot tab.</li>
            <li>
              Enable Server Members Intent, Presence Intent, and Message Content Intent.
            </li>
            <li>
              Add your bot token to <code className="font-mono text-xs text-[#eceef2]">DISCORD_BOT_TOKEN</code> in
              Secrets or your host environment.
            </li>
          </ol>
        </section>
      )}

      {/* Keep-alive Endpoint */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#eceef2]">Keep-alive endpoint</h3>
          <p className="text-xs text-[#949ba4] mt-0.5">
            Ping this URL every 5 minutes from your uptime monitor to prevent idle shutdowns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={keepaliveUrl}
            className="flex-1 min-w-0 h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-xs font-mono text-[#c5cad3] focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={copyKeepalive}
            aria-label="Copy keep-alive URL"
            className="h-10 w-10 shrink-0 rounded-lg bg-[#23262d] hover:bg-[#2d313a] border border-[#2c303a] text-[#eceef2] flex items-center justify-center transition-colors cursor-pointer"
          >
            {copiedKeepalive ? (
              <Check className="w-4 h-4 text-[#23a55a]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0e0f11] text-[#eceef2] font-sans flex">
      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-[60] w-60 bg-[#111215] border-r border-[#22252b] flex flex-col transform transition-transform duration-200 ease-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="h-14 px-5 border-b border-[#22252b] flex items-center justify-between shrink-0">
          <span className="text-sm font-semibold tracking-tight text-[#eceef2] whitespace-nowrap">
            KOP Bot
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#1f2228] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id)}
                className={`w-full h-10 px-3 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1f2228] text-[#eceef2]'
                    : 'text-[#949ba4] hover:text-[#eceef2] hover:bg-[#181a1f]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#22252b] shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#7c838e]">Status</span>
            <span className={`font-medium ${statusTone}`}>
              {botOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-[55] md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (compact 56px, well under 15% mobile height) */}
        <header className="h-14 sticky top-0 z-[40] bg-[#0e0f11]/95 backdrop-blur-sm border-b border-[#22252b] px-4 md:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#1c1f25] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-[#eceef2] whitespace-nowrap truncate">
              {currentTabLabel}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href="https://discord.com/app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#949ba4] hover:text-[#eceef2] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              Open Discord
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <div className="w-8 h-8 rounded-full border border-[#2c303a] overflow-hidden bg-[#1c1f25] shrink-0">
              <BotImage
                src={displayAvatar}
                alt={displayName}
                className="w-full h-full object-cover"
                skeletonClassName="w-full h-full"
              />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'general' && renderGeneral()}
          {activeTab === 'monitor' && renderMonitor()}
          {activeTab === 'actions' && renderActions()}
          {activeTab === 'setup' && renderSetup()}
          {activeTab === 'credits' && <CreditsView />}
        </main>
      </div>

      {/* Unsaved Profile Save Bar */}
      {hasUnsavedChanges && !activeModal && (
        <div className="fixed bottom-4 left-4 right-4 md:left-[264px] md:right-8 z-[65] max-w-4xl mx-auto">
          <div className="rounded-xl bg-[#1a1d23] border border-[#343942] px-4 py-3 shadow-2xl flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-[#eceef2] font-medium">You have unsaved profile changes.</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditForm(profileData)}
                className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#c5cad3] bg-[#25282f] hover:bg-[#31353f] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={saveProfile}
                disabled={isSavingProfile}
                className="h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#5865f2] hover:bg-[#4752c4] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSavingProfile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {isSavingProfile ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Confirmation Dialog */}
      {showUnsavedDialog && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={() => setShowUnsavedDialog(false)}
          />
          <div className="relative w-full max-w-sm bg-[#16181c] border border-[#25282f] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-[#f0b232]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-semibold text-[#eceef2]">Discard unsaved changes?</h3>
            </div>
            <p className="text-sm text-[#949ba4] leading-relaxed">
              Leaving this tab will reset any profile changes you have not saved yet.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUnsavedDialog(false)}
                className="h-9 px-4 rounded-lg text-sm font-medium text-[#d5d9e0] bg-[#23262d] hover:bg-[#2d313a] transition-colors cursor-pointer"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditForm(profileData);
                  setShowUnsavedDialog(false);
                  if (pendingTab) {
                    setActiveTab(pendingTab);
                    setPendingTab(null);
                    setMobileMenuOpen(false);
                  }
                }}
                className="h-9 px-4 rounded-lg text-sm font-medium text-white bg-[#da373c] hover:bg-[#b82c30] transition-colors cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Editor Modal */}
      <MediaModal
        type={activeModal}
        value={tempMediaUrl}
        onChange={setTempMediaUrl}
        onClose={() => setActiveModal(null)}
        onConfirm={() => {
          if (activeModal) {
            setEditForm((prev) => ({
              ...prev,
              [activeModal === 'avatar' ? 'avatarUrl' : 'bannerUrl']: tempMediaUrl,
            }));
          }
          setActiveModal(null);
        }}
      />

      {/* Module Editor Modal */}
      <ModuleEditorModal
        moduleKey={activeModuleEdit}
        moduleTitle={activeModuleTitle}
        botName={displayName}
        botAvatarUrl={displayAvatar}
        botBannerUrl={displayBanner}
        channels={channels}
        roles={roles}
        form={editModuleForm}
        saving={isSavingModule}
        onChange={setEditModuleForm}
        onClose={() => {
          setActiveModuleEdit(null);
          setEditModuleForm(null);
        }}
        onSave={saveModuleChanges}
      />

      {/* Invite Bot & Server Manager Modal */}
      <InviteModal
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        botOnline={botOnline}
        clientId={data?.clientId || data?.bot?.id || ''}
        guilds={guilds}
        guildsLoading={guildsLoading}
        onRefreshGuilds={fetchGuilds}
        onLeaveGuild={handleLeaveGuild}
        onCopySuccess={(msg) => showToast('success', msg)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-[120] rounded-xl bg-[#1a1d23] border border-[#343942] px-4 py-3 shadow-xl flex items-center gap-2.5 text-sm text-[#eceef2] max-w-sm"
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#23a55a] shrink-0" />
          ) : toast.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#f2787b] shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-[#8e9aff] shrink-0" />
          )}
          <span className="leading-snug break-words">{toast.text}</span>
        </div>
      )}
    </div>
  );
}
