import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  IconActivity,
  IconAdjustmentsHorizontal,
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowRight,
  IconBook,
  IconBriefcase,
  IconCheck,
  IconCircleCheck,
  IconDeviceFloppy,
  IconExternalLink,
  IconHelpCircle,
  IconInfoCircle,
  IconLayersIntersect,
  IconLayoutDashboard,
  IconLoader2,
  IconMenu2,
  IconMessage,
  IconPencil,
  IconPin,
  IconPlus,
  IconPower,
  IconRefresh,
  IconRotateClockwise,
  IconSend,
  IconSettings,
  IconShield,
  IconShieldExclamation,
  IconSparkles,
  IconTrash,
  IconUpload,
  IconUserMinus,
  IconUserPlus,
  IconX,
} from '@tabler/icons-react';
import { BotImage } from './components/BotImage';
import { CreditsView } from './components/CreditsView';
import { CustomModuleModal } from './components/CustomModuleModal';
import { UiCheckbox, UiNumberInput, UiSelect } from './components/FormControls';
import { InviteModal } from './components/InviteModal';
import { MediaModal } from './components/MediaModal';
import { ModuleEditorModal } from './components/ModuleEditorModal';
import { MonitorCharts } from './components/MonitorCharts';
import { WikiView } from './components/WikiView';
import {
  apiFetch,
  getSavedBackendUrl,
  isStaticHost,
  setSavedBackendUrl,
} from './lib/staticApiFallback';
import type {
  CustomModule,
  DiscordResource,
  GuildSummary,
  ModuleConfig,
  ModuleKey,
  ModulesMap,
  MonitorData,
  ProfileData,
  ServerData,
  StatusScheduleUnit,
  ToastMessage,
} from './types';

type TabId = 'dashboard' | 'general' | 'monitor' | 'actions' | 'wiki' | 'setup' | 'credits';

interface ModuleMeta {
  key: ModuleKey;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: number; stroke?: number; className?: string }>;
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
    icon: IconShield,
    triggerEndpoint: '/api/send_verification',
    triggerMethod: 'POST',
    triggerLabel: 'Send embed',
  },
  {
    key: 'help',
    title: 'Help & Tickets',
    description: 'Posts the support desk embed that opens private ticket channels.',
    icon: IconMessage,
    triggerEndpoint: '/api/trigger-help',
    triggerMethod: 'GET',
    triggerLabel: 'Send embed',
  },
  {
    key: 'help_command',
    title: 'Help Command',
    description: 'Responds to a configurable chat command (like !help) with your custom help guide embed.',
    icon: IconHelpCircle,
    triggerEndpoint: '/api/trigger-help-command',
    triggerMethod: 'POST',
    triggerLabel: 'Send preview',
  },
  {
    key: 'boost',
    title: 'Server Boost',
    description: 'Announces new server boosts, tracks boost count/tier, and optionally assigns a booster role.',
    icon: IconSparkles,
    triggerEndpoint: '/api/trigger-boost',
    triggerMethod: 'POST',
    triggerLabel: 'Send test',
  },
  {
    key: 'sticky_message',
    title: 'Sticky Messages',
    description: 'Keeps a message pinned to the bottom of a channel by deleting and reposting after chat activity.',
    icon: IconPin,
    triggerEndpoint: '/api/trigger-sticky',
    triggerMethod: 'POST',
    triggerLabel: 'Post sticky',
  },
  {
    key: 'production',
    title: 'Production Team',
    description: 'Posts the recruitment prompt that creates application channels.',
    icon: IconBriefcase,
    triggerEndpoint: '/api/trigger-production',
    triggerMethod: 'GET',
    triggerLabel: 'Send embed',
  },
  {
    key: 'welcome',
    title: 'Welcome Message',
    description: 'Automatically greets new members when they join the server.',
    icon: IconUserPlus,
    triggerEndpoint: '/api/trigger-welcome',
    triggerMethod: 'GET',
    triggerLabel: 'Send test',
  },
  {
    key: 'honeypot',
    title: 'Honeypot Log',
    description: 'Alert format posted to your log channel when an unverified user triggers the trap.',
    icon: IconShieldExclamation,
    autoLabel: 'Automatic on ban',
  },
  {
    key: 'member_joined_log',
    title: 'Member Joined Log',
    description: 'Log format posted with moderation actions whenever someone joins.',
    icon: IconUserPlus,
    autoLabel: 'Automatic on join',
  },
  {
    key: 'member_left_log',
    title: 'Member Left Log',
    description: 'Log format posted with audit context whenever someone leaves or is removed.',
    icon: IconUserMinus,
    autoLabel: 'Automatic on leave',
  },
];

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ size?: number; stroke?: number; className?: string }>;
}> = [
  { id: 'dashboard', label: 'Overview', icon: IconLayoutDashboard },
  { id: 'general', label: 'Profile', icon: IconSettings },
  { id: 'monitor', label: 'Monitor', icon: IconActivity },
  { id: 'actions', label: 'Modules', icon: IconAdjustmentsHorizontal },
  { id: 'wiki', label: 'Wiki', icon: IconBook },
  { id: 'setup', label: 'Configuration', icon: IconShield },
  { id: 'credits', label: 'Credits', icon: IconInfoCircle },
];

const RANDOM_STATUS_PRESETS = [
  'Watching over the server',
  'Guarding Kingdom of Powers',
  'Listening for commands',
  'Keeping spam out',
  'Checking verification',
  'Moderating channels',
  'Ready to assist',
  'Online and protecting KOP',
];

const DEFAULT_PROFILE: ProfileData = {
  username: '',
  tag: '',
  randomStatus: false,
  randomStatusInterval: 30,
  randomStatusUnit: 'seconds',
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
  const [statusClock, setStatusClock] = useState(() => Date.now());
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

  // Custom Modules State
  const [customModules, setCustomModules] = useState<CustomModule[]>([]);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingCustomModule, setEditingCustomModule] = useState<CustomModule | null>(null);
  const [isSavingCustom, setIsSavingCustom] = useState(false);
  const [triggeringCustomId, setTriggeringCustomId] = useState<string | null>(null);
  const [confirmDeleteCustomId, setConfirmDeleteCustomId] = useState<string | null>(null);

  // Media Modal & Guards
  const [activeModal, setActiveModal] = useState<'avatar' | 'banner' | null>(null);
  const [tempMediaUrl, setTempMediaUrl] = useState('');
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingTab, setPendingTab] = useState<TabId | null>(null);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showOfflineDialog, setShowOfflineDialog] = useState(false);
  const [savedBackendUrl, setSavedBackendUrlState] = useState(() => getSavedBackendUrl());
  const [backendUrlInput, setBackendUrlInput] = useState(() => getSavedBackendUrl());
  const [connectingServer, setConnectingServer] = useState(false);

  // Feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);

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
      Boolean(profileData.randomStatus) !== Boolean(editForm.randomStatus) ||
      (profileData.randomStatusInterval ?? 30) !== (editForm.randomStatusInterval ?? 30) ||
      (profileData.randomStatusUnit ?? 'seconds') !== (editForm.randomStatusUnit ?? 'seconds') ||
      profileData.avatarUrl !== editForm.avatarUrl ||
      profileData.bannerUrl !== editForm.bannerUrl ||
      profileData.description !== editForm.description);

  const fetchGuilds = useCallback(async () => {
    setGuildsLoading(true);
    try {
      const res = await apiFetch('/api/guilds');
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
      const res = await apiFetch('/api/guilds/resources');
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
        const [profileRes, modulesRes, customRes] = await Promise.all([
          apiFetch('/api/profile'),
          apiFetch('/api/modules'),
          apiFetch('/api/custom-modules'),
        ]);
        const profileJson = await profileRes.json();
        const modulesJson = await modulesRes.json();
        const customJson = await customRes.json();
        if (profileJson.success && profileJson.data) {
          const merged: ProfileData = {
            username: profileJson.data.username || '',
            tag: profileJson.data.tag || '',
            randomStatus: Boolean(profileJson.data.randomStatus),
            randomStatusInterval:
              typeof profileJson.data.randomStatusInterval === 'number'
                ? profileJson.data.randomStatusInterval
                : 30,
            randomStatusUnit:
              profileJson.data.randomStatusUnit === 'minutes' ||
              profileJson.data.randomStatusUnit === 'hours'
                ? profileJson.data.randomStatusUnit
                : 'seconds',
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
        if (customJson.success && Array.isArray(customJson.data)) {
          setCustomModules(customJson.data);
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
          apiFetch('/api/status'),
          apiFetch('/api/monitor'),
        ]);
        const json: ServerData = await resStatus.json();
        const monitorJson: MonitorData = await resMonitor.json();
        setData(json);
        if (monitorJson.success) {
          setMonitorData(monitorJson);
        }

        const prev = profileRef.current;
        const currentEdit = editFormRef.current;
        if (prev.randomStatus && json.currentStatus && json.currentStatus !== prev.tag) {
          const updatedProfile: ProfileData = { ...prev, tag: json.currentStatus };
          setProfileData(updatedProfile);
          if (currentEdit.randomStatus) {
            setEditForm((cur) =>
              cur.randomStatus ? { ...cur, tag: json.currentStatus! } : cur
            );
          }
        }

        if (json.bot && !pendingOfflineSync) {
          const latestPrev = profileRef.current;
          const nextTag =
            latestPrev.randomStatus && json.currentStatus
              ? json.currentStatus
              : latestPrev.tag || (json.bot.tag ? `@${json.bot.tag}` : '');
          const next: ProfileData = {
            username: json.bot.username || latestPrev.username,
            tag: nextTag,
            randomStatus: Boolean(latestPrev.randomStatus),
            randomStatusInterval: latestPrev.randomStatusInterval ?? 30,
            randomStatusUnit: latestPrev.randomStatusUnit ?? 'seconds',
            avatarUrl: json.bot.avatarUrl || '',
            bannerUrl: json.bot.bannerUrl || '',
            description:
              json.bot.description !== undefined ? json.bot.description : latestPrev.description,
          };
          const changed =
            next.username !== latestPrev.username ||
            next.tag !== latestPrev.tag ||
            Boolean(next.randomStatus) !== Boolean(latestPrev.randomStatus) ||
            (next.randomStatusInterval ?? 30) !== (latestPrev.randomStatusInterval ?? 30) ||
            (next.randomStatusUnit ?? 'seconds') !== (latestPrev.randomStatusUnit ?? 'seconds') ||
            next.avatarUrl !== latestPrev.avatarUrl ||
            next.bannerUrl !== latestPrev.bannerUrl ||
            next.description !== latestPrev.description;
          if (changed) {
            const isClean =
              currentEdit.username === latestPrev.username &&
              currentEdit.tag === latestPrev.tag &&
              Boolean(currentEdit.randomStatus) === Boolean(latestPrev.randomStatus) &&
              (currentEdit.randomStatusInterval ?? 30) === (latestPrev.randomStatusInterval ?? 30) &&
              (currentEdit.randomStatusUnit ?? 'seconds') === (latestPrev.randomStatusUnit ?? 'seconds') &&
              currentEdit.avatarUrl === latestPrev.avatarUrl &&
              currentEdit.bannerUrl === latestPrev.bannerUrl &&
              currentEdit.description === latestPrev.description;
            setProfileData(next);
            if (isClean || (latestPrev.randomStatus && currentEdit.randomStatus && next.tag !== latestPrev.tag)) {
              setEditForm((cur) => (isClean ? next : { ...cur, tag: next.tag }));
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
    const nextAt = data?.nextStatusChangeAt;
    if (!nextAt || !profileData.randomStatus) return;
    const msUntil = nextAt - Date.now();
    if (msUntil <= 0) return;
    const timeout = setTimeout(async () => {
      try {
        const res = await apiFetch('/api/status');
        const json: ServerData = await res.json();
        setData(json);
        if (json.currentStatus && profileRef.current.randomStatus) {
          setProfileData((prev) =>
            prev.randomStatus && prev.tag !== json.currentStatus
              ? { ...prev, tag: json.currentStatus! }
              : prev
          );
          setEditForm((cur) =>
            cur.randomStatus && cur.tag !== json.currentStatus
              ? { ...cur, tag: json.currentStatus! }
              : cur
          );
        }
      } catch {
        // Next 5s poll will refresh
      }
    }, Math.min(msUntil + 400, 2_147_000_000));
    return () => clearTimeout(timeout);
  }, [data?.nextStatusChangeAt, profileData.randomStatus]);

  useEffect(() => {
    if (activeTab !== 'general' || !profileData.randomStatus || !data?.nextStatusChangeAt) return;
    setStatusClock(Date.now());
    const tick = setInterval(() => setStatusClock(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [activeTab, profileData.randomStatus, data?.nextStatusChangeAt]);

  useEffect(() => {
    const locked = Boolean(
      activeModal ||
        showUnsavedDialog ||
        showResetDialog ||
        showOfflineDialog ||
        showInviteModal ||
        activeModuleEdit ||
        customModalOpen
    );
    document.body.style.overflow = locked ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    activeModal,
    showUnsavedDialog,
    showResetDialog,
    showOfflineDialog,
    showInviteModal,
    activeModuleEdit,
    customModalOpen,
  ]);

  useEffect(() => {
    if (!showResetDialog && !showOfflineDialog) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showResetDialog && !isResetting) setShowResetDialog(false);
        if (showOfflineDialog && !toggling) setShowOfflineDialog(false);
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [showResetDialog, isResetting, showOfflineDialog, toggling]);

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
      await apiFetch('/api/bot/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const res = await apiFetch('/api/status');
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
      const res = await apiFetch(`/api/guilds/${guildId}/leave`, { method: 'POST' });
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
      const res = await apiFetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const nextProfile: ProfileData = {
          username: json.data?.username ?? editForm.username,
          tag: json.data?.tag ?? editForm.tag,
          randomStatus: Boolean(json.data?.randomStatus ?? editForm.randomStatus),
          randomStatusInterval:
            typeof json.data?.randomStatusInterval === 'number'
              ? json.data.randomStatusInterval
              : editForm.randomStatusInterval ?? 30,
          randomStatusUnit:
            json.data?.randomStatusUnit === 'minutes' ||
            json.data?.randomStatusUnit === 'hours' ||
            json.data?.randomStatusUnit === 'seconds'
              ? json.data.randomStatusUnit
              : editForm.randomStatusUnit ?? 'seconds',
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
      const res = await apiFetch('/api/profile/sync', { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const synced: ProfileData = {
          username: json.data.username || '',
          tag: json.data.tag || '',
          randomStatus: Boolean(json.data.randomStatus),
          randomStatusInterval:
            typeof json.data.randomStatusInterval === 'number'
              ? json.data.randomStatusInterval
              : 30,
          randomStatusUnit:
            json.data.randomStatusUnit === 'minutes' || json.data.randomStatusUnit === 'hours'
              ? json.data.randomStatusUnit
              : 'seconds',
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
      const res = await apiFetch('/api/modules', {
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
      const res = await apiFetch(mod.triggerEndpoint, { method: mod.triggerMethod || 'POST' });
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

  const openCreateCustomModule = () => {
    setEditingCustomModule(null);
    setCustomModalOpen(true);
    if (data?.bot) {
      fetchGuildResources();
    }
  };

  const openEditCustomModule = (mod: CustomModule) => {
    setEditingCustomModule(mod);
    setCustomModalOpen(true);
    if (data?.bot) {
      fetchGuildResources();
    }
  };

  const saveCustomModule = async (mod: CustomModule, isNew: boolean) => {
    setIsSavingCustom(true);
    try {
      const url = isNew ? '/api/custom-modules' : `/api/custom-modules/${mod.id}`;
      const method = isNew ? 'POST' : 'PUT';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mod),
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setCustomModules(json.data);
        setCustomModalOpen(false);
        setEditingCustomModule(null);
        showToast('success', isNew ? `Created "${mod.name}".` : `Updated "${mod.name}".`);
      } else {
        showToast('error', json.error || 'Could not save custom module.');
      }
    } catch {
      showToast('error', 'Could not save custom module.');
    } finally {
      setIsSavingCustom(false);
    }
  };

  const deleteCustomModule = async (mod: CustomModule) => {
    try {
      const res = await apiFetch(`/api/custom-modules/${mod.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setCustomModules(json.data);
        setConfirmDeleteCustomId(null);
        showToast('success', `Deleted "${mod.name}".`);
      } else {
        showToast('error', json.error || 'Failed to delete module.');
      }
    } catch {
      showToast('error', 'Failed to delete module.');
    }
  };

  const triggerCustomModule = async (mod: CustomModule) => {
    setTriggeringCustomId(mod.id);
    try {
      const res = await apiFetch(`/api/custom-modules/${mod.id}/trigger`, { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast('success', json.message || `Sent "${mod.name}".`);
      } else {
        showToast('error', json.error || 'Could not send custom module.');
      }
    } catch {
      showToast('error', 'Request failed.');
    } finally {
      setTriggeringCustomId(null);
    }
  };

  const handleResetDashboard = async () => {
    setIsResetting(true);
    try {
      const res = await apiFetch('/api/reset', { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.success) {
        if (json.modules) {
          setModulesConfig(json.modules);
        }
        setCustomModules(Array.isArray(json.customModules) ? json.customModules : []);
        const nextProfile: ProfileData = {
          username: json.profile?.username || '',
          tag: json.profile?.tag || '',
          randomStatus: Boolean(json.profile?.randomStatus),
          randomStatusInterval:
            typeof json.profile?.randomStatusInterval === 'number'
              ? json.profile.randomStatusInterval
              : 30,
          randomStatusUnit:
            json.profile?.randomStatusUnit === 'minutes' ||
            json.profile?.randomStatusUnit === 'hours'
              ? json.profile.randomStatusUnit
              : 'seconds',
          avatarUrl: json.profile?.avatarUrl || '',
          bannerUrl: json.profile?.bannerUrl || '',
          description:
            typeof json.profile?.description === 'string'
              ? json.profile.description
              : DEFAULT_PROFILE.description,
        };
        setProfileData(nextProfile);
        setEditForm(nextProfile);
        setPendingOfflineSync(false);
        setActiveModuleEdit(null);
        setEditModuleForm(null);
        setCustomModalOpen(false);
        setEditingCustomModule(null);
        setConfirmDeleteCustomId(null);
        if (json.bot) {
          setData((prev) => (prev ? { ...prev, bot: json.bot } : prev));
        }
        setShowResetDialog(false);
        triggerHaptic([30, 40, 30]);
        showToast('success', 'Dashboard settings reset to defaults.');
      } else {
        showToast('error', json.error || 'Could not reset dashboard data.');
      }
    } catch {
      showToast('error', 'Could not reset dashboard data.');
    } finally {
      setIsResetting(false);
    }
  };

  const reloadAllFromBackend = async () => {
    const [statusRes, monitorRes, profileRes, modulesRes, customRes] = await Promise.all([
      apiFetch('/api/status'),
      apiFetch('/api/monitor'),
      apiFetch('/api/profile'),
      apiFetch('/api/modules'),
      apiFetch('/api/custom-modules'),
    ]);
    const statusJson: ServerData = await statusRes.json();
    const monitorJson: MonitorData = await monitorRes.json();
    const profileJson = await profileRes.json();
    const modulesJson = await modulesRes.json();
    const customJson = await customRes.json();
    setData(statusJson);
    if (monitorJson.success) setMonitorData(monitorJson);
    if (profileJson.success && profileJson.data) {
      const merged: ProfileData = {
        username: profileJson.data.username || '',
        tag: profileJson.data.tag || '',
        randomStatus: Boolean(profileJson.data.randomStatus),
        randomStatusInterval:
          typeof profileJson.data.randomStatusInterval === 'number'
            ? profileJson.data.randomStatusInterval
            : 30,
        randomStatusUnit:
          profileJson.data.randomStatusUnit === 'minutes' ||
          profileJson.data.randomStatusUnit === 'hours'
            ? profileJson.data.randomStatusUnit
            : 'seconds',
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
    if (modulesJson.success && modulesJson.data) setModulesConfig(modulesJson.data);
    if (customJson.success && Array.isArray(customJson.data)) setCustomModules(customJson.data);
    return statusJson;
  };

  const handleConnectBackend = async () => {
    const saved = setSavedBackendUrl(backendUrlInput);
    if (!saved.ok) {
      showToast('error', saved.error || 'Invalid server URL.');
      return;
    }
    setConnectingServer(true);
    try {
      setSavedBackendUrlState(saved.url);
      setBackendUrlInput(saved.url);
      const statusJson = await reloadAllFromBackend();
      if (!saved.url) {
        showToast('info', 'Disconnected from remote server.');
      } else if (statusJson.staticPreview) {
        showToast(
          'error',
          'Could not reach that server yet. Make sure Render is awake and deployed with this latest code.'
        );
      } else {
        showToast(
          'success',
          statusJson.bot
            ? `Connected live to ${statusJson.bot.username || 'bot server'}.`
            : 'Connected to backend server.'
        );
      }
    } catch {
      showToast('error', 'Could not connect to that server URL.');
    } finally {
      setConnectingServer(false);
    }
  };

  const handleDisconnectBackend = async () => {
    setSavedBackendUrl('');
    setSavedBackendUrlState('');
    setBackendUrlInput('');
    try {
      await reloadAllFromBackend();
    } catch {
      // Fallback already reset
    }
    showToast('info', 'Disconnected from remote server.');
  };

  const botOnline = Boolean(data?.bot);
  const displayAvatar = !pendingOfflineSync && data?.bot ? data.bot.avatarUrl || '' : profileData.avatarUrl || data?.bot?.avatarUrl || '';
  const displayBanner = !pendingOfflineSync && data?.bot ? data.bot.bannerUrl || '' : profileData.bannerUrl || data?.bot?.bannerUrl || '';
  const displayName = !pendingOfflineSync && data?.bot?.username ? data.bot.username : profileData.username || data?.bot?.username || 'Discord Bot';
  const currentTabLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Overview';

  const statusTone = botOnline
    ? 'text-[#23a55a]'
    : data?.status?.toLowerCase().includes('connect')
      ? 'text-[#f0b232]'
      : 'text-[#949ba4]';

  const activeModuleTitle =
    MODULE_LIST.find((m) => m.key === activeModuleEdit)?.title || 'Module';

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
            <IconUpload size={14} stroke={1.75} />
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
                  <IconUpload size={20} stroke={1.75} className="text-white" />
                </span>
                <span className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-[#23262d] group-hover:bg-[#5865f2] border-2 border-[#16181c] text-[#eceef2] flex items-center justify-center transition-colors">
                  <IconUpload size={14} stroke={1.75} />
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
                <IconPlus size={16} stroke={1.75} />
                Add to Server
              </button>

              {data?.hasToken && (
                <button
                  type="button"
                  onClick={() => {
                    if (botOnline) {
                      setShowOfflineDialog(true);
                    } else {
                      toggleBot('start');
                    }
                  }}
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
                    <IconLoader2 size={16} stroke={1.75} className="animate-spin" />
                  ) : (
                    <IconPower size={16} stroke={1.75} />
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
                <IconAlertCircle size={16} stroke={1.75} className="shrink-0" />
                <span>
                  {data?.staticPreview ? (
                    <>
                      {savedBackendUrl
                        ? 'Could not reach your live server right now. Check that it is awake and deployed.'
                        : 'Static preview mode — connect your Render server URL to control the live bot from GitHub Pages.'}
                    </>
                  ) : (
                    <>
                      Set{' '}
                      <code className="font-mono text-xs text-[#eceef2]">DISCORD_BOT_TOKEN</code> in
                      Secrets or your environment to bring the bot online.
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTabClick('setup')}
                className="text-xs font-medium text-[#eceef2] hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {data?.staticPreview ? 'Connect server' : 'Open configuration'}
                <IconArrowRight size={14} stroke={1.75} />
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
              desc: 'Check required environment variables and Discord gateway intents.',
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
                  <IconArrowRight
                    size={16}
                    stroke={1.75}
                    className="text-[#6d737c] group-hover:text-[#eceef2] group-hover:translate-x-0.5 transition-all"
                  />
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
          <IconRefresh
            size={14}
            stroke={1.75}
            className={isSyncingProfile ? 'animate-spin' : ''}
          />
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
              <IconUpload size={12} stroke={1.75} />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#eceef2]">Avatar image</p>
            <p className="text-xs text-[#7c838e] mt-0.5">Click to upload or paste URL · 512x512 px</p>
          </div>
          <IconUpload
            size={16}
            stroke={1.75}
            className="text-[#7c838e] group-hover:text-[#eceef2] shrink-0 transition-colors"
          />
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
              <IconUpload size={12} stroke={1.75} />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#eceef2]">Banner image</p>
            <p className="text-xs text-[#7c838e] mt-0.5">Click to upload or paste URL · 600x240 px</p>
          </div>
          <IconUpload
            size={16}
            stroke={1.75}
            className="text-[#7c838e] group-hover:text-[#eceef2] shrink-0 transition-colors"
          />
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

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#c5cad3]">
              Custom status / role label
            </label>
            <input
              type="text"
              value={editForm.tag}
              disabled={Boolean(editForm.randomStatus)}
              onChange={(e) => setEditForm({ ...editForm, tag: e.target.value })}
              placeholder={editForm.randomStatus ? 'Rotating automatically...' : 'e.g. Watching over the server'}
              className={`w-full h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors ${
                editForm.randomStatus ? 'opacity-60 cursor-not-allowed' : ''
              }`}
            />
            <UiCheckbox
              checked={Boolean(editForm.randomStatus)}
              onChange={(nextRandom) => {
                if (nextRandom) {
                  const pool = RANDOM_STATUS_PRESETS.filter((s) => s !== editForm.tag);
                  const pick =
                    pool[Math.floor(Math.random() * pool.length)] || RANDOM_STATUS_PRESETS[0];
                  setEditForm({
                    ...editForm,
                    randomStatus: true,
                    randomStatusInterval: editForm.randomStatusInterval ?? 30,
                    randomStatusUnit: editForm.randomStatusUnit ?? 'seconds',
                    tag: pick,
                  });
                } else {
                  setEditForm({ ...editForm, randomStatus: false });
                }
              }}
              label="Random status"
              description={
                editForm.randomStatus
                  ? `Rotates randomly every ${editForm.randomStatusInterval ?? 30} ${editForm.randomStatusUnit ?? 'seconds'}`
                  : 'Automatically rotates a random status on Discord'
              }
            />
            {editForm.randomStatus && (
              <div className="rounded-lg bg-[#111215] border border-[#2c303a] p-3 space-y-2">
                <label className="block text-[11px] font-medium text-[#949ba4]">
                  Change status every
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <UiNumberInput
                    value={editForm.randomStatusInterval ?? 30}
                    min={(editForm.randomStatusUnit ?? 'seconds') === 'seconds' ? 10 : 1}
                    max={
                      (editForm.randomStatusUnit ?? 'seconds') === 'hours'
                        ? 24
                        : (editForm.randomStatusUnit ?? 'seconds') === 'minutes'
                          ? 1440
                          : 3600
                    }
                    step={1}
                    ariaLabel="Status rotation interval"
                    onChange={(next) =>
                      setEditForm({ ...editForm, randomStatusInterval: next })
                    }
                  />
                  <UiSelect
                    value={editForm.randomStatusUnit ?? 'seconds'}
                    aria-label="Status rotation unit"
                    className="h-9 text-xs"
                    onChange={(e) => {
                      const nextUnit = e.target.value as StatusScheduleUnit;
                      const prevVal = editForm.randomStatusInterval ?? 30;
                      const nextMin = nextUnit === 'seconds' ? 10 : 1;
                      const nextMax =
                        nextUnit === 'hours' ? 24 : nextUnit === 'minutes' ? 1440 : 3600;
                      const clamped = Math.min(nextMax, Math.max(nextMin, prevVal));
                      setEditForm({
                        ...editForm,
                        randomStatusUnit: nextUnit,
                        randomStatusInterval: clamped,
                      });
                    }}
                  >
                    <option value="seconds">Seconds</option>
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                  </UiSelect>
                </div>
                <p className="text-[11px] text-[#6d737c] tabular-nums">
                  {(() => {
                    const nextAt = data?.nextStatusChangeAt;
                    if (profileData.randomStatus && editForm.randomStatus && nextAt) {
                      const remaining = Math.max(0, Math.ceil((nextAt - statusClock) / 1000));
                      if (remaining >= 3600) {
                        const h = Math.floor(remaining / 3600);
                        const m = Math.floor((remaining % 3600) / 60);
                        return `Active · Next change in ${h}h ${m}m`;
                      }
                      if (remaining >= 60) {
                        const m = Math.floor(remaining / 60);
                        const s = remaining % 60;
                        return `Active · Next change in ${m}m ${s}s`;
                      }
                      return remaining > 0
                        ? `Active · Next change in ${remaining}s`
                        : 'Updating status...';
                    }
                    return 'Minimum 10 seconds, maximum 24 hours. Click Save changes to apply.';
                  })()}
                </p>
              </div>
            )}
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
              {monitorData?.bot && monitorData.bot.ping >= 0 ? `${monitorData.bot.ping} ms` : '—'}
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

        <MonitorCharts history={monitorData?.history || []} botOnline={botOnline} />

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
    <div className="space-y-8 pb-20">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Modules</h2>
          <p className="text-sm text-[#949ba4]">
            Configure built-in automation or create custom modules with triggers, embeds, and buttons.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateCustomModule}
          className="h-10 px-4 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <IconPlus size={16} stroke={1.75} />
          Add custom module
        </button>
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
                      <Icon size={18} stroke={1.75} className="text-[#c5cad3]" />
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
                    <IconPencil size={14} stroke={1.75} />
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
                      <IconLoader2 size={14} stroke={1.75} className="animate-spin" />
                    ) : (
                      <IconSend size={14} stroke={1.75} />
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

      {/* Custom Modules Section */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#eceef2]">Custom modules</h3>
            <p className="text-xs text-[#7c838e] mt-0.5">
              User-defined commands, keyword auto-responders, join/leave triggers, and embeds.
            </p>
          </div>
          {customModules.length > 0 && (
            <span className="text-xs font-mono text-[#7c838e] tabular-nums">
              {customModules.length} total
            </span>
          )}
        </div>

        {customModules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2c303a] bg-[#16181c]/60 p-8 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#111215] border border-[#2c303a] flex items-center justify-center mx-auto">
              <IconLayersIntersect size={18} stroke={1.75} className="text-[#8b929d]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#eceef2]">No custom modules yet</p>
              <p className="text-xs text-[#7c838e] max-w-md mx-auto">
                Create custom chat commands, keyword responders, welcome actions, role buttons, and rich embeds.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateCustomModule}
              className="h-9 px-3.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#eceef2] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <IconPlus size={14} stroke={1.75} />
              Create first custom module
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customModules.map((mod) => {
              const color = /^#[0-9a-fA-F]{6}$/.test(mod.color) ? mod.color : '#5865F2';
              const isSending = triggeringCustomId === mod.id;
              const confirmingDelete = confirmDeleteCustomId === mod.id;
              const triggerLabelMap: Record<CustomModule['triggerType'], string> = {
                manual: 'Manual send',
                command: mod.triggerValue ? `Command ${mod.triggerValue}` : 'Command',
                keyword: mod.triggerValue ? `Keyword "${mod.triggerValue}"` : 'Keyword',
                member_join: 'On member join',
                member_leave: 'On member leave',
              };

              return (
                <div
                  key={mod.id}
                  className="rounded-2xl bg-[#16181c] border border-[#25282f] p-5 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#111215] border border-[#2c303a] flex items-center justify-center shrink-0">
                          <IconLayersIntersect size={18} stroke={1.75} className="text-[#c5cad3]" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-[#eceef2] truncate">
                            {mod.name}
                          </h4>
                          <div className="flex items-center gap-1.5 text-xs text-[#7c838e] mt-0.5 font-mono truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/15"
                              style={{ backgroundColor: color }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{triggerLabelMap[mod.triggerType]}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCustomModule(mod)}
                          className="h-8 px-2.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#d5d9e0] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <IconPencil size={14} stroke={1.75} />
                          Edit
                        </button>
                        {confirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => deleteCustomModule(mod)}
                              className="h-8 px-2.5 rounded-lg bg-[#da373c] hover:bg-[#b82c30] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCustomId(null)}
                              aria-label="Cancel delete"
                              className="h-8 w-8 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#949ba4] flex items-center justify-center cursor-pointer"
                            >
                              <IconX size={14} stroke={1.75} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCustomId(mod.id)}
                            aria-label={`Delete ${mod.name}`}
                            className="h-8 w-8 rounded-lg bg-[#23262d] hover:bg-[#da373c]/20 text-[#949ba4] hover:text-[#f2787b] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <IconTrash size={14} stroke={1.75} />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#949ba4] leading-relaxed">
                      {mod.summary || mod.description || 'Custom Discord automation module.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#25282f] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => triggerCustomModule(mod)}
                      disabled={!botOnline || !mod.channelId || isSending}
                      title={!mod.channelId ? 'Set an output channel to send manually' : undefined}
                      className="h-9 px-3.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#eceef2] text-xs font-medium inline-flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {isSending ? (
                        <IconLoader2 size={14} stroke={1.75} className="animate-spin" />
                      ) : (
                        <IconSend size={14} stroke={1.75} />
                      )}
                      {isSending ? 'Sending...' : 'Send now'}
                    </button>

                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        mod.enabled ? 'text-[#23a55a]' : 'text-[#7c838e]'
                      }`}
                    >
                      {mod.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  const renderSetup = () => (
    <div className="space-y-6 pb-20 max-w-4xl">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold text-[#eceef2] tracking-tight">Configuration</h2>
        <p className="text-sm text-[#949ba4]">
          Environment variables and Discord gateway intents.
        </p>
      </header>

      {/* Live Bot Server Connection (shown on GitHub Pages / static preview or when linked) */}
      {(isStaticHost() || data?.staticPreview || savedBackendUrl) && (
        <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6 space-y-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-semibold text-[#eceef2]">Live bot server</h3>
              <p className="text-xs text-[#7c838e] leading-relaxed max-w-xl">
                Paste your Render server URL (for example{' '}
                <code className="font-mono text-[#c5cad3]">https://your-bot.onrender.com</code>) so
                this page connects directly to your live Discord bot. Your token stays private on
                Render.
              </p>
            </div>
            <span
              className={`text-xs font-medium shrink-0 whitespace-nowrap ${
                savedBackendUrl && !data?.staticPreview ? 'text-[#23a55a]' : 'text-[#949ba4]'
              }`}
            >
              {savedBackendUrl && !data?.staticPreview
                ? 'Connected'
                : savedBackendUrl
                  ? 'Unreachable'
                  : 'Preview mode'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="url"
              value={backendUrlInput}
              onChange={(e) => setBackendUrlInput(e.target.value)}
              placeholder="https://your-bot.onrender.com"
              className="flex-1 min-w-0 h-10 bg-[#111215] border border-[#2c303a] rounded-lg px-3.5 text-sm font-mono text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none focus:border-[#5865f2] transition-colors"
            />
            <button
              type="button"
              disabled={connectingServer}
              onClick={handleConnectBackend}
              className="h-10 px-4 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
            >
              {connectingServer && <IconLoader2 size={14} stroke={1.75} className="animate-spin" />}
              {connectingServer ? 'Connecting...' : 'Save & connect'}
            </button>
            {savedBackendUrl && (
              <button
                type="button"
                disabled={connectingServer}
                onClick={handleDisconnectBackend}
                className="h-10 px-3.5 rounded-lg bg-[#23262d] hover:bg-[#2d313a] text-[#d5d9e0] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
              >
                Disconnect
              </button>
            )}
          </div>
        </section>
      )}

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
            <IconAlertCircle size={18} stroke={1.75} className="text-[#f0b232] shrink-0 mt-0.5" />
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

      {/* Reset Dashboard Data */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h3 className="text-sm font-semibold text-[#eceef2]">Reset dashboard data</h3>
          <p className="text-xs text-[#7c838e] leading-relaxed max-w-xl">
            Restores built-in modules to defaults, removes all custom modules, and clears local
            profile overrides and monitor history. Your bot token, environment variables, and
            Discord servers are not affected.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowResetDialog(true)}
          className="h-9 px-4 rounded-lg bg-[#da373c]/15 hover:bg-[#da373c] border border-[#da373c]/40 hover:border-[#da373c] text-[#f2787b] hover:text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <IconRotateClockwise size={14} stroke={1.75} />
          Reset
        </button>
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0e0f11] text-[#eceef2] font-sans flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[60] w-60 h-[100dvh] bg-[#111215] border-r border-[#22252b] flex flex-col overflow-hidden transform transition-transform duration-200 ease-out ${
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
            <IconX size={18} stroke={1.75} />
          </button>
        </div>

        <nav className="flex-1 min-h-0 p-3 space-y-1 overflow-y-auto overscroll-contain">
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
                <Icon size={18} stroke={1.75} className="shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="px-3 py-2.5 border-t border-[#22252b] bg-[#111215] space-y-1 shrink-0">
          <a
            href="https://kop-wikis.ewps.workers.dev/bot-faq-"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-9 px-3 rounded-lg flex items-center justify-between gap-2 text-xs font-medium text-[#949ba4] hover:text-[#eceef2] hover:bg-[#181a1f] transition-colors whitespace-nowrap"
          >
            <span className="truncate">Bot Wiki</span>
            <IconExternalLink size={14} stroke={1.75} className="shrink-0 opacity-70" />
          </a>
          <a
            href="https://kop-wikis.ewps.workers.dev/service-and-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-9 px-3 rounded-lg flex items-center justify-between gap-2 text-xs font-medium text-[#949ba4] hover:text-[#eceef2] hover:bg-[#181a1f] transition-colors whitespace-nowrap"
          >
            <span className="truncate">Policy &amp; terms</span>
            <IconExternalLink size={14} stroke={1.75} className="shrink-0 opacity-70" />
          </a>
        </div>

        <div className="p-4 border-t border-[#22252b] bg-[#111215] shrink-0">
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
      <div className="flex-1 min-w-0 flex flex-col md:pl-60">
        {/* Top Bar (compact 56px, well under 15% mobile height) */}
        <header className="h-14 sticky top-0 z-[40] bg-[#0e0f11]/95 backdrop-blur-sm border-b border-[#22252b] px-4 md:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#1c1f25] cursor-pointer shrink-0"
            >
              <IconMenu2 size={20} stroke={1.75} />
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
              <IconExternalLink size={14} stroke={1.75} />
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
          {activeTab === 'wiki' && (
            <WikiView
              modulesConfig={modulesConfig}
              customModules={customModules}
              botName={displayName}
              onNavigateModules={() => handleTabClick('actions')}
              onCopySuccess={(msg) => showToast('success', msg)}
            />
          )}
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
                <IconRotateClockwise size={14} stroke={1.75} />
                Reset
              </button>
              <button
                type="button"
                onClick={saveProfile}
                disabled={isSavingProfile}
                className="h-9 px-4 rounded-lg text-xs font-medium text-white bg-[#5865f2] hover:bg-[#4752c4] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSavingProfile ? (
                  <IconLoader2 size={14} stroke={1.75} className="animate-spin" />
                ) : (
                  <IconDeviceFloppy size={14} stroke={1.75} />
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
              <IconAlertTriangle size={20} stroke={1.75} className="shrink-0" />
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

      {/* Reset Dashboard Confirmation Dialog */}
      {showResetDialog && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={() => {
              if (!isResetting) setShowResetDialog(false);
            }}
          />
          <div className="relative w-full max-w-sm bg-[#16181c] border border-[#25282f] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-[#f2787b]">
              <IconAlertTriangle size={20} stroke={1.75} className="shrink-0" />
              <h3 id="reset-dialog-title" className="text-base font-semibold text-[#eceef2]">
                Reset dashboard data?
              </h3>
            </div>
            <p className="text-sm text-[#949ba4] leading-relaxed">
              This will restore built-in modules to defaults, delete all custom modules, clear local
              profile overrides, and reset the monitor charts. This cannot be undone.
            </p>
            <p className="text-xs text-[#7c838e]">
              Your Discord bot token, environment variables, and servers remain untouched.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setShowResetDialog(false)}
                className="h-9 px-4 rounded-lg text-sm font-medium text-[#d5d9e0] bg-[#23262d] hover:bg-[#2d313a] transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isResetting}
                onClick={handleResetDashboard}
                className="h-9 px-4 rounded-lg text-sm font-medium text-white bg-[#da373c] hover:bg-[#b82c30] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isResetting ? (
                  <IconLoader2 size={14} stroke={1.75} className="animate-spin" />
                ) : (
                  <IconRotateClockwise size={14} stroke={1.75} />
                )}
                {isResetting ? 'Resetting...' : 'Reset everything'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Go Offline Confirmation Dialog */}
      {showOfflineDialog && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offline-dialog-title"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={() => {
              if (!toggling) setShowOfflineDialog(false);
            }}
          />
          <div className="relative w-full max-w-sm bg-[#16181c] border border-[#25282f] rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-[#f2787b]">
              <IconPower size={20} stroke={1.75} className="shrink-0" />
              <h3 id="offline-dialog-title" className="text-base font-semibold text-[#eceef2]">
                Take bot offline?
              </h3>
            </div>
            <p className="text-sm text-[#949ba4] leading-relaxed">
              Disconnecting will pause all automated modules, chat commands, moderation logs, and
              interactive buttons until you bring the bot back online.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={toggling}
                onClick={() => setShowOfflineDialog(false)}
                className="h-9 px-4 rounded-lg text-sm font-medium text-[#d5d9e0] bg-[#23262d] hover:bg-[#2d313a] transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={async () => {
                  await toggleBot('stop');
                  setShowOfflineDialog(false);
                }}
                className="h-9 px-4 rounded-lg text-sm font-medium text-white bg-[#da373c] hover:bg-[#b82c30] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {toggling ? (
                  <IconLoader2 size={14} stroke={1.75} className="animate-spin" />
                ) : (
                  <IconPower size={14} stroke={1.75} />
                )}
                {toggling ? 'Stopping...' : 'Go offline'}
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

      {/* Custom Module Builder Modal */}
      <CustomModuleModal
        open={customModalOpen}
        initial={editingCustomModule}
        botName={displayName}
        botAvatarUrl={displayAvatar}
        botBannerUrl={displayBanner}
        channels={channels}
        roles={roles}
        saving={isSavingCustom}
        onClose={() => {
          setCustomModalOpen(false);
          setEditingCustomModule(null);
        }}
        onSave={saveCustomModule}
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
            <IconCircleCheck size={16} stroke={1.75} className="text-[#23a55a] shrink-0" />
          ) : toast.kind === 'error' ? (
            <IconAlertCircle size={16} stroke={1.75} className="text-[#f2787b] shrink-0" />
          ) : (
            <IconCheck size={16} stroke={2} className="text-[#8e9aff] shrink-0" />
          )}
          <span className="leading-snug break-words">{toast.text}</span>
        </div>
      )}
    </div>
  );
}
