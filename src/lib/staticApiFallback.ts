import type { CustomModule, ModulesMap, MonitorSample, ProfileData } from '../types';

const STORAGE_KEYS = {
  profile: 'kop_static_profile_v1',
  modules: 'kop_static_modules_v1',
  customModules: 'kop_static_custom_modules_v1',
};

const DEFAULT_PROFILE: ProfileData = {
  username: 'Discord Bot',
  tag: '',
  randomStatus: false,
  randomStatusInterval: 30,
  randomStatusUnit: 'seconds',
  avatarUrl: '',
  bannerUrl: '',
  description:
    'Manage your Discord bot identity, automated embeds, server connections, and runtime status from one place.',
};

const DEFAULT_MODULES: ModulesMap = {
  verification: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '',
    title: 'Are You a Human?',
    description:
      'Complete this quick security check to unlock full access to the Discord server.',
    color: '#0099FF',
    imageUrl: '',
    thumbnailUrl: '',
    footerText: 'KOP • Security CTRL',
    footerIcon: '',
    buttonLabel: 'Start Verification',
  },
  help: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '**Get Help**',
    title: '',
    description:
      'Get help from the server Moderators and Admins.\n\nNote: Create a help ticket only for real support requests.',
    color: '#2b2d31',
    imageUrl: '',
    thumbnailUrl: '',
    footerText: 'KOP official • Moderation Forms',
    footerIcon: '',
    buttonLabel: 'Create Ticket',
  },
  help_command: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    commandTrigger: '!help',
    cooldownSeconds: 3,
    replyInDm: false,
    deleteTrigger: false,
    buttonUrl: '',
    content: '',
    title: 'Bot Help Guide',
    description:
      'Here are the available commands and resources for **{{server.name}}**:\n\n• **!help** — Shows this help message\n• Need staff support? Open a ticket in the Help channel.',
    color: '#5865F2',
    imageUrl: '',
    thumbnailUrl: '',
    footerText: 'Requested by {{user.username}}',
    footerIcon: '',
    buttonLabel: '',
  },
  boost: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    commandTrigger: '',
    cooldownSeconds: 0,
    replyInDm: false,
    deleteTrigger: false,
    buttonUrl: '',
    content: 'Thank you for boosting <@{{user.id}}>!',
    title: 'New Server Boost',
    description:
      '**{{user.tag}}** just boosted **{{server.name}}**!\n\nWe now have **{{boost.count}}** boosts (Level {{boost.tier}}).',
    color: '#F47FFF',
    imageUrl: '',
    thumbnailUrl: '{{user.avatar}}',
    footerText: 'Thank you for supporting the server',
    footerIcon: '',
    buttonLabel: '',
  },
  sticky_message: {
    enabled: false,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    commandTrigger: '',
    cooldownSeconds: 2,
    replyInDm: false,
    deleteTrigger: false,
    buttonUrl: '',
    content: '',
    title: 'Pinned Reminder',
    description: 'Please keep this channel on topic and follow the server rules.',
    color: '#5865F2',
    imageUrl: '',
    thumbnailUrl: '',
    footerText: 'Sticky message',
    footerIcon: '',
    buttonLabel: '',
  },
  production: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '',
    title: 'Join the Production Team!',
    description:
      'Send a request to join the Production Team by clicking the button below.',
    color: '#732B78',
    imageUrl: 'banner',
    thumbnailUrl: '',
    footerText: 'KOP • Create request',
    footerIcon: '',
    buttonLabel: 'Send Request',
  },
  welcome: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '',
    title: '',
    description:
      'Welcome to **{{server.name}}**, <@{{user.id}}>! Introduce yourself and check the rules channel to get started.',
    color: '#732B78',
    imageUrl: '',
    thumbnailUrl: '',
    footerText: 'KOP official',
    footerIcon: '',
    buttonLabel: '',
  },
  honeypot: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '',
    title: 'Honeypot Triggered',
    description:
      '**{{user.tag}}** was banned for messaging in the honeypot channel without the verified role.',
    color: '#FF0000',
    imageUrl: '',
    thumbnailUrl: '{{user.avatar}}',
    footerText: '',
    footerIcon: '',
    buttonLabel: '',
  },
  member_joined_log: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '',
    title: 'Member Joined',
    description: '**{{user.tag}}** joined the server!',
    color: '#0099FF',
    imageUrl: '',
    thumbnailUrl: '{{user.avatar}}',
    footerText: '',
    footerIcon: '',
    buttonLabel: '',
  },
  member_left_log: {
    enabled: true,
    channelId: '',
    watchChannelId: '',
    logChannelId: '',
    roleId: '',
    content: '',
    title: 'Member Left',
    description: '**{{user.tag}}** left the server.',
    color: '#FF0000',
    imageUrl: '',
    thumbnailUrl: '{{user.avatar}}',
    footerText: '',
    footerIcon: '',
    buttonLabel: '',
  },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parseBody(init?: RequestInit): Record<string, any> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body);
  } catch {
    return {};
  }
}

const sessionStartedAt = Date.now();
const staticHistory: MonitorSample[] = [];

function recordStaticMonitorSample() {
  const perfMem = (performance as Performance & {
    memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number };
  }).memory;
  const heapUsed = perfMem?.usedJSHeapSize ?? 0;
  const heapTotal = perfMem?.totalJSHeapSize ?? 0;
  const rss = perfMem?.totalJSHeapSize ?? 0;

  staticHistory.push({
    timestamp: Date.now(),
    rssMb: Number((rss / 1024 / 1024).toFixed(1)),
    heapUsedMb: Number((heapUsed / 1024 / 1024).toFixed(1)),
    pingMs: null,
  });
  if (staticHistory.length > 60) {
    staticHistory.shift();
  }
  return { rss, heapUsed, heapTotal };
}

function loadProfile(): ProfileData {
  const saved = readStorage<Partial<ProfileData>>(STORAGE_KEYS.profile, {});
  return {
    username: typeof saved.username === 'string' ? saved.username : DEFAULT_PROFILE.username,
    tag: typeof saved.tag === 'string' ? saved.tag : DEFAULT_PROFILE.tag,
    randomStatus: Boolean(saved.randomStatus),
    randomStatusInterval:
      typeof saved.randomStatusInterval === 'number' ? saved.randomStatusInterval : 30,
    randomStatusUnit:
      saved.randomStatusUnit === 'minutes' || saved.randomStatusUnit === 'hours'
        ? saved.randomStatusUnit
        : 'seconds',
    avatarUrl: typeof saved.avatarUrl === 'string' ? saved.avatarUrl : '',
    bannerUrl: typeof saved.bannerUrl === 'string' ? saved.bannerUrl : '',
    description:
      typeof saved.description === 'string' ? saved.description : DEFAULT_PROFILE.description,
  };
}

function loadModules(): ModulesMap {
  const saved = readStorage<Partial<ModulesMap>>(STORAGE_KEYS.modules, {});
  return {
    ...DEFAULT_MODULES,
    ...saved,
  };
}

function loadCustomModules(): CustomModule[] {
  const saved = readStorage<unknown>(STORAGE_KEYS.customModules, []);
  return Array.isArray(saved) ? (saved as CustomModule[]) : [];
}

const STATIC_STATUS_POOL = [
  'Watching over the server',
  'Guarding Kingdom of Powers',
  'Listening for commands',
  'Keeping spam out',
  'Checking verification',
  'Moderating channels',
  'Ready to assist',
  'Online and protecting KOP',
];

let staticLastRotatedAt = 0;

function getStaticScheduleMs(profile: ProfileData): number {
  const unit = profile.randomStatusUnit ?? 'seconds';
  const raw = typeof profile.randomStatusInterval === 'number' ? profile.randomStatusInterval : 30;
  const min = unit === 'seconds' ? 10 : 1;
  const max = unit === 'hours' ? 24 : unit === 'minutes' ? 1440 : 3600;
  const interval = Math.min(max, Math.max(min, Math.floor(raw)));
  const mult = unit === 'hours' ? 3_600_000 : unit === 'minutes' ? 60_000 : 1_000;
  return Math.min(86_400_000, Math.max(10_000, interval * mult));
}

function handleStaticApiRequest(pathname: string, init?: RequestInit): Response {
  const method = (init?.method || 'GET').toUpperCase();

  if (pathname === '/api/status') {
    const profile = loadProfile();
    let currentStatus = profile.tag || '';
    let nextStatusChangeAt: number | null = null;
    if (profile.randomStatus) {
      const ms = getStaticScheduleMs(profile);
      const now = Date.now();
      if (!staticLastRotatedAt) {
        staticLastRotatedAt = now;
      }
      if (now - staticLastRotatedAt >= ms) {
        const pool = STATIC_STATUS_POOL.filter((s) => s !== currentStatus);
        currentStatus = pool[Math.floor(Math.random() * pool.length)] || STATIC_STATUS_POOL[0];
        staticLastRotatedAt = now;
        writeStorage(STORAGE_KEYS.profile, { ...profile, tag: currentStatus });
      }
      nextStatusChangeAt = staticLastRotatedAt + ms;
    }
    return jsonResponse({
      status: 'Offline',
      hasToken: false,
      bot: null,
      clientId: '',
      appUrl: window.location.origin,
      currentStatus,
      nextStatusChangeAt,
      staticPreview: true,
      envStatus: {
        DISCORD_BOT_TOKEN: false,
        APP_URL: false,
        DISCORD_CLIENT_ID: false,
        DISCORD_LOG_CHANNEL_ID: false,
        DISCORD_HONEYPOT_CHANNEL_ID: false,
        DISCORD_VERIFIED_ROLE_ID: false,
        YOUTUBE_CHANNEL_HANDLE: false,
      },
    });
  }

  if (pathname === '/api/monitor') {
    const memory = recordStaticMonitorSample();
    return jsonResponse({
      success: true,
      uptime: Math.floor((Date.now() - sessionStartedAt) / 1000),
      memory,
      bot: null,
      history: staticHistory,
    });
  }

  if (pathname === '/api/profile' && method === 'GET') {
    return jsonResponse({
      success: true,
      botOnline: false,
      pendingSync: false,
      data: loadProfile(),
      bot: null,
    });
  }

  if (pathname === '/api/profile' && method === 'POST') {
    const body = parseBody(init);
    const current = loadProfile();
    const next: ProfileData = {
      username: typeof body.username === 'string' ? body.username.trim().slice(0, 32) : current.username,
      tag: typeof body.tag === 'string' ? body.tag.trim().slice(0, 64) : current.tag,
      randomStatus: Boolean(body.randomStatus),
      randomStatusInterval:
        typeof body.randomStatusInterval === 'number' && Number.isFinite(body.randomStatusInterval)
          ? body.randomStatusInterval
          : 30,
      randomStatusUnit:
        body.randomStatusUnit === 'minutes' || body.randomStatusUnit === 'hours'
          ? body.randomStatusUnit
          : 'seconds',
      avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl.trim() : '',
      bannerUrl: typeof body.bannerUrl === 'string' ? body.bannerUrl.trim() : '',
      description: typeof body.description === 'string' ? body.description.slice(0, 400) : '',
    };
    if (next.randomStatus) {
      staticLastRotatedAt = Date.now();
    } else {
      staticLastRotatedAt = 0;
    }
    writeStorage(STORAGE_KEYS.profile, next);
    return jsonResponse({
      success: true,
      botOnline: false,
      synced: [],
      warnings: [],
      bot: null,
      data: next,
    });
  }

  if (pathname === '/api/profile/sync' && method === 'POST') {
    return jsonResponse(
      { success: false, error: 'Live bot server required to sync from Discord.' },
      400
    );
  }

  if (pathname === '/api/modules' && method === 'GET') {
    return jsonResponse({ success: true, data: loadModules() });
  }

  if (pathname === '/api/modules' && method === 'POST') {
    const body = parseBody(init);
    const next = { ...loadModules(), ...body } as ModulesMap;
    writeStorage(STORAGE_KEYS.modules, next);
    return jsonResponse({ success: true, data: next });
  }

  if (pathname === '/api/custom-modules' && method === 'GET') {
    return jsonResponse({ success: true, data: loadCustomModules() });
  }

  if (pathname === '/api/custom-modules' && method === 'POST') {
    const body = parseBody(init) as CustomModule;
    const list = loadCustomModules();
    const id = body.id || `mod_${Date.now().toString(36)}`;
    const nextMod: CustomModule = { ...body, id };
    const next = [...list, nextMod];
    writeStorage(STORAGE_KEYS.customModules, next);
    return jsonResponse({ success: true, data: next });
  }

  if (pathname.startsWith('/api/custom-modules/')) {
    const rest = pathname.replace('/api/custom-modules/', '');
    if (rest.endsWith('/trigger') && method === 'POST') {
      return jsonResponse(
        { success: false, error: 'Connect a live bot server to send messages to Discord.' },
        400
      );
    }
    const id = decodeURIComponent(rest);
    const list = loadCustomModules();
    if (method === 'PUT') {
      const body = parseBody(init) as CustomModule;
      const next = list.map((item) => (item.id === id ? { ...item, ...body, id } : item));
      writeStorage(STORAGE_KEYS.customModules, next);
      return jsonResponse({ success: true, data: next });
    }
    if (method === 'DELETE') {
      const next = list.filter((item) => item.id !== id);
      writeStorage(STORAGE_KEYS.customModules, next);
      return jsonResponse({ success: true, data: next });
    }
  }

  if (pathname === '/api/guilds') {
    return jsonResponse({ success: true, guilds: [] });
  }

  if (pathname === '/api/guilds/resources') {
    return jsonResponse({ success: true, channels: [], roles: [] });
  }

  if (pathname === '/api/reset' && method === 'POST') {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.profile);
      window.localStorage.removeItem(STORAGE_KEYS.modules);
      window.localStorage.removeItem(STORAGE_KEYS.customModules);
    } catch {
      // Ignore storage errors
    }
    staticHistory.length = 0;
    return jsonResponse({
      success: true,
      botOnline: false,
      bot: null,
      modules: DEFAULT_MODULES,
      customModules: [],
      profile: DEFAULT_PROFILE,
    });
  }

  return jsonResponse(
    { success: false, error: 'Connect a live bot server to perform Discord actions.' },
    400
  );
}

const BACKEND_URL_KEY = 'kop_backend_url_v1';

export function isStaticHost(): boolean {
  return typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');
}

export function normalizeBackendUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getSavedBackendUrl(): string {
  try {
    return window.localStorage.getItem(BACKEND_URL_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedBackendUrl(raw: string): { ok: boolean; url: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    try {
      window.localStorage.removeItem(BACKEND_URL_KEY);
    } catch {
      // Ignore storage error
    }
    staticMode = isStaticHost();
    return { ok: true, url: '' };
  }
  const normalized = normalizeBackendUrl(trimmed);
  if (!normalized) {
    return {
      ok: false,
      url: '',
      error: 'Enter a valid https:// or http:// server URL (for example https://your-bot.onrender.com).',
    };
  }
  try {
    window.localStorage.setItem(BACKEND_URL_KEY, normalized);
  } catch {
    // Ignore storage error
  }
  staticMode = false;
  return { ok: true, url: normalized };
}

let staticMode: boolean | null = null;

function isStaticMode(): boolean {
  if (getSavedBackendUrl()) return false;
  if (staticMode !== null) return staticMode;
  staticMode = isStaticHost();
  return staticMode;
}

export async function apiFetch(
  input: string | URL,
  init?: RequestInit
): Promise<Response> {
  const rawUrl = typeof input === 'string' ? input : input.toString();

  let pathname = '';
  let search = '';
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/')) {
      pathname = parsed.pathname;
      search = parsed.search;
    }
  } catch {
    pathname = '';
  }

  if (!pathname) {
    return window.fetch(input, init);
  }

  const remoteBase = getSavedBackendUrl();
  if (remoteBase) {
    try {
      const target = `${remoteBase}${pathname}${search}`;
      const res = await window.fetch(target, { ...init, mode: 'cors' });
      const contentType = res.headers.get('content-type') || '';
      if (res.status === 404 && !contentType.includes('application/json')) {
        return handleStaticApiRequest(pathname, init);
      }
      return res;
    } catch {
      return handleStaticApiRequest(pathname, init);
    }
  }

  if (isStaticMode()) {
    return handleStaticApiRequest(pathname, init);
  }

  try {
    const res = await window.fetch(input, init);
    const contentType = res.headers.get('content-type') || '';
    if (res.status === 404 && !contentType.includes('application/json')) {
      staticMode = true;
      return handleStaticApiRequest(pathname, init);
    }
    return res;
  } catch {
    staticMode = true;
    return handleStaticApiRequest(pathname, init);
  }
}
