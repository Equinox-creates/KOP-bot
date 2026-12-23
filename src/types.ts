export interface BotInfo {
  username?: string;
  tag?: string;
  id?: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
}

export interface EnvStatus {
  DISCORD_BOT_TOKEN: boolean;
  APP_URL: boolean;
  DISCORD_CLIENT_ID: boolean;
  DISCORD_LOG_CHANNEL_ID: boolean;
  DISCORD_HONEYPOT_CHANNEL_ID: boolean;
  DISCORD_VERIFIED_ROLE_ID: boolean;
  YOUTUBE_CHANNEL_HANDLE: boolean;
}

export interface ServerData {
  status: string;
  bot: BotInfo | null;
  hasToken: boolean;
  clientId?: string;
  appUrl: string;
  envStatus?: EnvStatus;
}

export interface MonitorData {
  success: boolean;
  uptime: number;
  memory: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
  };
  bot: {
    ping: number;
    guilds: number;
    users: number;
    channels: number;
  } | null;
}

export interface ProfileData {
  username: string;
  tag: string;
  avatarUrl: string;
  bannerUrl: string;
  description: string;
}

export interface ModuleConfig {
  channelId: string;
  content: string;
  title: string;
  description: string;
  color: string;
  imageUrl: string;
  thumbnailUrl: string;
  footerText: string;
  footerIcon: string;
  buttonLabel: string;
}

export type ModuleKey =
  | 'verification'
  | 'help'
  | 'production'
  | 'welcome'
  | 'honeypot'
  | 'member_joined_log'
  | 'member_left_log';

export type ModulesMap = Record<ModuleKey, ModuleConfig>;

export interface GuildSummary {
  id: string;
  name: string;
  icon: string | null;
  memberCount: number;
}

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}
