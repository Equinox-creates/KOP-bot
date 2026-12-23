export interface BotInfo {
  username?: string;
  tag?: string;
  id?: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  description?: string;
  syncedAt?: number;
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

export interface MonitorSample {
  timestamp: number;
  rssMb: number;
  heapUsedMb: number;
  pingMs: number | null;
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
  history?: MonitorSample[];
}

export interface ProfileData {
  username: string;
  tag: string;
  avatarUrl: string;
  bannerUrl: string;
  description: string;
}

export interface ModuleConfig {
  enabled?: boolean;
  channelId: string;
  watchChannelId?: string;
  logChannelId?: string;
  roleId?: string;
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

export interface DiscordResource {
  id: string;
  name: string;
  guildName: string;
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

export type CustomModuleTrigger =
  | 'manual'
  | 'command'
  | 'keyword'
  | 'member_join'
  | 'member_leave';

export type CustomModuleAction =
  | 'send_message'
  | 'reply_dm'
  | 'add_role'
  | 'delete_trigger';

export type CustomModuleButtonStyle =
  | 'Primary'
  | 'Secondary'
  | 'Success'
  | 'Danger'
  | 'Link';

export interface CustomEmbedField {
  name: string;
  value: string;
  inline: boolean;
}

export interface CustomModule {
  id: string;
  name: string;
  summary: string;
  enabled: boolean;
  triggerType: CustomModuleTrigger;
  triggerValue: string;
  channelId: string;
  watchChannelId: string;
  roleId: string;
  actionType: CustomModuleAction;
  cooldownSeconds: number;
  content: string;
  authorName: string;
  authorIconUrl: string;
  title: string;
  titleUrl: string;
  description: string;
  color: string;
  imageUrl: string;
  thumbnailUrl: string;
  footerText: string;
  footerIcon: string;
  timestamp: boolean;
  fields: CustomEmbedField[];
  buttonEnabled: boolean;
  buttonLabel: string;
  buttonStyle: CustomModuleButtonStyle;
  buttonUrl: string;
  buttonReply: string;
  buttonRoleId: string;
}

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}
