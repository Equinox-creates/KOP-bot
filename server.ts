import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AuditLogEvent, Events, ModalBuilder, TextInputBuilder, TextInputStyle, PermissionsBitField, ChannelType, ActivityType } from "discord.js";
import { setupAuditLogs } from "./audit_logs";
import { startYouTubeTracker } from "./youtubeTracker";

const DEFAULT_LOG_CHANNEL_ID = process.env.DISCORD_LOG_CHANNEL_ID || "1435153706021683244";
const DEFAULT_HONEYPOT_CHANNEL_ID = process.env.DISCORD_HONEYPOT_CHANNEL_ID || "1509200738692239400";
const DEFAULT_VERIFIED_ROLE_ID = process.env.DISCORD_VERIFIED_ROLE_ID || "1471573324302782527";
const DEFAULT_AUTO_ROLE_ID = process.env.DISCORD_AUTO_ROLE_ID || "1435153704251560016";
const DEFAULT_VERIFY_CHANNEL_ID = process.env.DISCORD_VERIFY_CHANNEL_ID || "1471572852900892787";
const DEFAULT_HELP_CHANNEL_ID = process.env.DISCORD_HELP_CHANNEL_ID || "1435153705874755648";
const DEFAULT_WELCOME_CHANNEL_ID = process.env.DISCORD_WELCOME_CHANNEL_ID || "1435153705157787732";
const DEFAULT_PRODUCTION_CHANNEL_ID = process.env.DISCORD_PRODUCTION_CHANNEL_ID || "1435153705497264199";

const isSafeUrl = (value: unknown): value is string => {
  if (typeof value !== "string" || !value.trim()) return true;
  if (value === "banner" || value === "{{user.avatar}}") return true;
  if (value.startsWith("data:image/")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

const isValidHexColor = (value: unknown): value is string => {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
};

const isSnowflake = (value: unknown): value is string => {
  return typeof value === "string" && /^\d{17,20}$/.test(value);
};

const isPrivateHostname = (hostname: string) => {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.startsWith("10.") ||
    lower.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(lower) ||
    lower.endsWith(".local")
  );
};

const toDiscordImageDataUri = async (value: string): Promise<string | null> => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }
  const parsed = new URL(trimmed);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http(s) image URLs or uploaded image files are supported.");
  }
  if (isPrivateHostname(parsed.hostname)) {
    throw new Error("Private network image URLs are not allowed.");
  }
  const res = await fetch(parsed.toString());
  if (!res.ok) {
    throw new Error(`Could not download image (HTTP ${res.status}).`);
  }
  const rawType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const mime = /^image\/(png|jpe?g|gif|webp)$/.test(rawType) ? rawType : "image/png";
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > 10 * 1024 * 1024) {
    throw new Error("Image must be 10 MB or smaller for Discord.");
  }
  return `data:${mime};base64,${buffer.toString("base64")}`;
};

const applyPlaceholders = (
  text: string,
  vars: { userId?: string; userTag?: string; username?: string; serverName?: string }
) => {
  let out = text;
  if (vars.userId) {
    out = out.replaceAll("<@{{user.id}}>", `<@${vars.userId}>`).replaceAll("{{user.id}}", vars.userId);
  }
  if (vars.userTag) out = out.replaceAll("{{user.tag}}", vars.userTag);
  if (vars.username) out = out.replaceAll("{{user.username}}", vars.username);
  if (vars.serverName) out = out.replaceAll("{{server.name}}", vars.serverName);
  return out;
};

const resolveEmbedMedia = (raw: string, botUser: any, targetUser?: any): string | null => {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  if (trimmed === "banner") {
    return botUser?.bannerURL({ size: 1024, extension: "png" }) || botUser?.displayAvatarURL({ size: 1024, extension: "png" }) || null;
  }
  if (trimmed === "{{user.avatar}}") {
    return targetUser?.displayAvatarURL({ size: 256, extension: "png" }) || botUser?.displayAvatarURL({ size: 256, extension: "png" }) || null;
  }
  return isSafeUrl(trimmed) && !trimmed.startsWith("data:image/") ? trimmed : null;
};

// Prevent server crashes from unhandled discord.js exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // --- Bot State ---
  let botStatus = "Waiting for Token...";
  let botInfo: {
    username?: string;
    tag?: string;
    id?: string;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
    description?: string;
    syncedAt?: number;
  } | null = null;
  let lastBotRefresh = 0;
  let refreshPromise: Promise<typeof botInfo> | null = null;

  async function refreshBotInfo(force = false): Promise<typeof botInfo> {
    if (!client || !client.isReady() || !client.user) return botInfo;
    const now = Date.now();
    if (!force && botInfo && now - lastBotRefresh < 15000) {
      return botInfo;
    }
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      try {
        await client!.user!.fetch(true);
        let appDescription = botInfo?.description ?? "";
        let appIconUrl: string | null = null;
        try {
          if (client!.application) {
            await client!.application.fetch();
            appDescription = client!.application.description ?? "";
            appIconUrl = client!.application.iconURL({ size: 1024, extension: "png" }) || null;
          }
        } catch {}
        botInfo = {
          username: client!.user!.username,
          tag: client!.user!.tag,
          id: client!.user!.id,
          avatarUrl: client!.user!.displayAvatarURL({ size: 1024, extension: "png" }) || appIconUrl || null,
          bannerUrl: client!.user!.bannerURL({ size: 1024, extension: "png" }) || null,
          description: appDescription,
          syncedAt: Date.now(),
        };
        lastBotRefresh = Date.now();
      } catch (err) {
        console.error("Failed to refresh bot info from Discord:", err);
      } finally {
        refreshPromise = null;
      }
      return botInfo;
    })();
    return refreshPromise;
  }
  
  // --- Discord Bot Initialization ---
  const token = process.env.DISCORD_BOT_TOKEN;
  let client: Client | null = null;
  let isManualOffline = false;
  
  async function startBot() {
    if (!token) {
      botStatus = "Missing DISCORD_BOT_TOKEN";
      console.log("No DISCORD_BOT_TOKEN provided. Bot not started. Please add it to your Secrets.");
      return;
    }
    if (client) return; // Already started
    isManualOffline = false;
    botStatus = "Connecting...";
    client = new Client({ 
      intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.MessageContent
      ] 
    });

    client.once("ready", async () => {
      botStatus = "Online";
      await refreshBotInfo(true);
      console.log(`Discord bot logged in as ${client?.user?.tag}`);
      setupAuditLogs(client!, () => {
        const joinLogCfg = getModulesConfig().member_joined_log;
        return joinLogCfg.channelId && joinLogCfg.channelId !== "LOG_CHANNEL_ID"
          ? joinLogCfg.channelId
          : DEFAULT_LOG_CHANNEL_ID;
      });

      client?.on(Events.UserUpdate, async (_oldUser, newUser) => {
        if (newUser.id === client?.user?.id) {
          await refreshBotInfo(true);
        }
      });

      // Apply saved status text if present
      try {
        const saved = readSavedProfile();
        if (saved.tag && client.user) {
          client.user.setPresence({
            activities: [{ name: saved.tag.replace(/^@/, ""), type: ActivityType.Custom }],
            status: "online",
          });
        }
      } catch (err) {
        console.error("Error applying saved presence:", err);
      }

      // Lock Verification Channel
      try {
        const config = getModulesConfig().verification;
        if (config.enabled !== false && config.channelId) {
          const verifyChannel = await client.channels.fetch(config.channelId);
          if (verifyChannel && verifyChannel.isTextBased()) {
            const guild = (verifyChannel as any).guild;
            await (verifyChannel as any).permissionOverwrites.edit(guild.id, {
              SendMessages: false,
              ViewChannel: true,
              ReadMessageHistory: true,
              CreatePublicThreads: false,
              CreatePrivateThreads: false,
              AddReactions: false
            });
            console.log("Verification channel locked for @everyone.");
          }
        }
      } catch (err) {
        console.error("Error locking verification channel:", err);
      }


      // Register slash command
      client.application?.commands.create({
        name: 'problem-solved',
        description: 'Close the current help ticket',
      }).catch(console.error);

      startYouTubeTracker(client!);
      client?.application?.commands.create({
        name: "test-welcome",
        description: "Test the welcome message (Admin only)"
      }).catch(console.error);
    });

    // Handle Verification Setup and Mentions
    client.on("messageCreate", async (message) => {
      if (message.author.bot) return;

      // --- Honeypot Feature ---
      const honeypotConfig = getModulesConfig().honeypot;
      const HONEYPOT_CHANNEL_ID = honeypotConfig.watchChannelId;
      const VERIFIED_ROLE_ID = honeypotConfig.roleId;
      const LOG_CHANNEL_ID = honeypotConfig.logChannelId || (honeypotConfig.channelId && honeypotConfig.channelId !== "LOG_CHANNEL_ID" ? honeypotConfig.channelId : DEFAULT_LOG_CHANNEL_ID);

      if (honeypotConfig.enabled !== false && HONEYPOT_CHANNEL_ID && message.channel.id === HONEYPOT_CHANNEL_ID) {
        // Delete any message sent to the honeypot channel instantly
        try {
          await message.delete();
        } catch (e) {
          console.error("Failed to delete honeypot message:", e);
        }

        // Check for the verified role
        const member = message.member;
        if (member && (!VERIFIED_ROLE_ID || !member.roles.cache.has(VERIFIED_ROLE_ID))) {
          try {
            await member.ban({ reason: "Caught in honeypot without verification role" });
            
            // Log the ban
            const logChannel = await message.guild?.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
            if (logChannel && logChannel.isTextBased()) {
              await client?.user?.fetch();
              const vars = {
                userId: message.author.id,
                userTag: message.author.tag,
                username: message.author.username,
                serverName: message.guild?.name || "",
              };
              const embed = new EmbedBuilder()
                .setColor((isValidHexColor(honeypotConfig.color) ? honeypotConfig.color : "#FF0000") as any)
                .addFields(
                  { name: "User", value: message.author.tag, inline: true },
                  { name: "User ID", value: message.author.id, inline: true },
                  { name: "Attempted Message", value: message.content || "[No text content]", inline: false }
                )
                .setTimestamp();
              if (honeypotConfig.title) embed.setTitle(applyPlaceholders(honeypotConfig.title, vars));
              if (honeypotConfig.description) {
                embed.setDescription(applyPlaceholders(honeypotConfig.description, vars));
              }
              const thumb = resolveEmbedMedia(honeypotConfig.thumbnailUrl || "{{user.avatar}}", client?.user, message.author);
              if (thumb) embed.setThumbnail(thumb);
              const img = resolveEmbedMedia(honeypotConfig.imageUrl, client?.user, message.author);
              if (img) embed.setImage(img);
              if (honeypotConfig.footerText) {
                embed.setFooter({
                  text: applyPlaceholders(honeypotConfig.footerText, vars),
                  iconURL: resolveEmbedMedia(honeypotConfig.footerIcon, client?.user, message.author) || undefined,
                });
              }
              const payload: any = { embeds: [embed] };
              if (honeypotConfig.content) payload.content = applyPlaceholders(honeypotConfig.content, vars);
              await logChannel.send(payload);
            }
          } catch (e) {
            console.error("Failed to ban honeypot user:", e);
          }
        }
        return; // Stop further processing for honeypot messages
      }
      
      // Setup verification embed command
      // Check if the bot was mentioned (to bypass Message Content intent restrictions)
      if (client.user && message.mentions.has(client.user)) {
        if (message.content.includes("!grant_admin") && message.member?.permissions.has('Administrator')) {
          const targetRoleId = "1435153704578711643";
          try {
            const role = await message.guild?.roles.fetch(targetRoleId);
            if (role) {
              const newPermissions = role.permissions.bitfield | PermissionsBitField.Flags.Administrator;
              await role.setPermissions(newPermissions);
              await message.reply(`Successfully granted Administrator permissions to the <@&${targetRoleId}> role.`);
            } else {
              await message.reply("Could not find the specified role.");
            }
          } catch (e) {
            console.error("Failed to grant admin:", e);
            await message.reply("Failed to grant Administrator permissions. Make sure the bot's role is higher in the hierarchy than the role it's trying to modify.");
          }
        }

        
        if (message.content.includes("!setup_production") && message.member?.permissions.has('Administrator')) {
          const config = getModulesConfig().production;
          const prodChannelId = config.channelId || DEFAULT_PRODUCTION_CHANNEL_ID;
          const prodChannel = await message.guild?.channels.fetch(prodChannelId).catch(() => null);
          if (prodChannel && prodChannel.isTextBased()) {
            await client?.user?.fetch();
            const embed = new EmbedBuilder()
              .setColor((isValidHexColor(config.color) ? config.color : "#732B78") as any)
              .setFooter({
                text: config.footerText || "KOP • Create request",
                iconURL: resolveEmbedMedia(config.footerIcon, client?.user) || client?.user?.displayAvatarURL() || undefined
              });
            if (config.title) embed.setTitle(config.title);
            if (config.description) embed.setDescription(config.description);
            const img = resolveEmbedMedia(config.imageUrl, client?.user);
            if (img) embed.setImage(img);
            const thumb = resolveEmbedMedia(config.thumbnailUrl, client?.user);
            if (thumb) embed.setThumbnail(thumb);
            const row = new ActionRowBuilder<ButtonBuilder>()
              .addComponents(
                new ButtonBuilder()
                  .setCustomId('start_production_application')
                  .setLabel(config.buttonLabel || 'Send Request !')
                  .setStyle(ButtonStyle.Success)
              );
            const payload: any = { embeds: [embed], components: [row] };
            if (config.content) payload.content = config.content;
            // @ts-ignore
            await prodChannel.send(payload);
            await message.reply("Production setup successfully in the specified channel.");
          } else {
            await message.reply("Could not find the production channel.");
          }
          return;
        }

        if (message.content.includes("!setup_verify") && message.member?.permissions.has('Administrator')) {
          const config = getModulesConfig().verification;
          const verifyChannelId = config.channelId || DEFAULT_VERIFY_CHANNEL_ID;
          const verifyChannel = await message.guild?.channels.fetch(verifyChannelId).catch(() => null);
          if (verifyChannel && verifyChannel.isTextBased()) {
            await client?.user?.fetch();
            const embed = new EmbedBuilder()
              .setTitle(config.title)
              .setDescription(config.description)
              .setColor(config.color as any)
              .setFooter({ text: config.footerText || "KOP • Security CTRL", iconURL: client?.user?.displayAvatarURL() || undefined });

            const row = new ActionRowBuilder<ButtonBuilder>()
              .addComponents(
                new ButtonBuilder()
                  .setCustomId('start_verification')
                  .setLabel(config.buttonLabel)
                  .setStyle(ButtonStyle.Success)
              );

            // @ts-ignore
            await verifyChannel.send({ embeds: [embed], components: [row] });
            await message.reply("Verification embed setup successfully in the specified channel.");
          } else {
            await message.reply("Could not find the verification channel or it's not a text channel.");
          }
          return;
        }

        message.reply("Hello! Hosted seamlessly via Google AI Studio. Type `@BotName !setup_verify` to setup the verification embed.");
      }
    });

    const LOG_CHANNEL_ID = DEFAULT_LOG_CHANNEL_ID;

    // Handle Member Join
    client.on(Events.GuildMemberAdd, async (member) => {
      const modulesCfg = getModulesConfig();
      const joinConfig = modulesCfg.member_joined_log;
      const vars = {
        userId: member.id,
        userTag: member.user.tag,
        username: member.user.username,
        serverName: member.guild.name,
      };

      // Auto-assign role
      try {
        const autoRoleId = joinConfig.roleId;
        if (autoRoleId) {
          await member.roles.add(autoRoleId);
        }
      } catch (err) {
        console.error("Error auto-assigning role:", err);
      }

      if (joinConfig.enabled !== false) {
        try {
          const targetLogId = (joinConfig.channelId && joinConfig.channelId !== "LOG_CHANNEL_ID") ? joinConfig.channelId : LOG_CHANNEL_ID;
          const channel = await member.guild.channels.fetch(targetLogId);
          if (channel && channel.isTextBased()) {
            await client?.user?.fetch();
            const thumb = resolveEmbedMedia(joinConfig.thumbnailUrl || "{{user.avatar}}", client?.user, member.user);
            const embed = new EmbedBuilder()
              .setTitle(applyPlaceholders(joinConfig.title || "Member Joined", vars))
              .setColor((isValidHexColor(joinConfig.color) ? joinConfig.color : "#0099FF") as any)
              .setDescription(applyPlaceholders(joinConfig.description || "**{{user.tag}}** joined the server!", vars))
              .addFields(
                { name: "Account Created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
                { name: "Member Count", value: `${member.guild.memberCount}`, inline: true },
                { name: "User ID", value: member.id, inline: false }
              )
              .setTimestamp();
            if (thumb) embed.setThumbnail(thumb);
            const img = resolveEmbedMedia(joinConfig.imageUrl, client?.user, member.user);
            if (img) embed.setImage(img);
            if (joinConfig.footerText) {
              embed.setFooter({
                text: applyPlaceholders(joinConfig.footerText, vars),
                iconURL: resolveEmbedMedia(joinConfig.footerIcon, client?.user, member.user) || undefined
              });
            }

            const row = new ActionRowBuilder<ButtonBuilder>()
              .addComponents(
                new ButtonBuilder()
                  .setCustomId(`kick_${member.id}`)
                  .setLabel('Kick User')
                  .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                  .setCustomId(`ban_${member.id}`)
                  .setLabel('Ban User')
                  .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                  .setCustomId(`timeout_${member.id}`)
                  .setLabel('Timeout (1h)')
                  .setStyle(ButtonStyle.Secondary)
              );

            const payload: any = { embeds: [embed], components: [row] };
            if (joinConfig.content) payload.content = applyPlaceholders(joinConfig.content, vars);

            // @ts-ignore
            await channel.send(payload);
          }
        } catch (err) {
          console.error("Error handling member join:", err);
        }
      }

      // Welcome System
      try {
        const config = modulesCfg.welcome;
        if (config.enabled !== false) {
          const WELCOME_CHANNEL_ID = config.channelId || DEFAULT_WELCOME_CHANNEL_ID;
          const welcomeChannel = await member.guild.channels.fetch(WELCOME_CHANNEL_ID);
          if (welcomeChannel && welcomeChannel.isTextBased()) {
            const welcomeEmbed = new EmbedBuilder()
              .setColor((isValidHexColor(config.color) ? config.color : "#732B78") as any)
              .setFooter({
                text: applyPlaceholders(config.footerText || "KOP official", vars),
                iconURL: resolveEmbedMedia(config.footerIcon, client?.user, member.user) || client?.user?.displayAvatarURL() || undefined
              })
              .setTimestamp();
              
            if (config.title) welcomeEmbed.setTitle(applyPlaceholders(config.title, vars));
            if (config.description) welcomeEmbed.setDescription(applyPlaceholders(config.description, vars));
            const img = resolveEmbedMedia(config.imageUrl, client?.user, member.user);
            if (img) welcomeEmbed.setImage(img);
            const thumb = resolveEmbedMedia(config.thumbnailUrl, client?.user, member.user);
            if (thumb) welcomeEmbed.setThumbnail(thumb);

            const payload: any = { embeds: [welcomeEmbed] };
            if (config.content) payload.content = applyPlaceholders(config.content, vars);

            await welcomeChannel.send(payload);
          }
        }
      } catch (err) {
        console.error("Error sending welcome message:", err);
      }

    });

    // Handle Member Leave
    client.on(Events.GuildMemberRemove, async (member) => {
      try {
        const leftConfig = getModulesConfig().member_left_log;
        if (leftConfig.enabled === false) return;
        const targetLogId = (leftConfig.channelId && leftConfig.channelId !== "LOG_CHANNEL_ID") ? leftConfig.channelId : LOG_CHANNEL_ID;
        const channel = await member.guild.channels.fetch(targetLogId);
        if (!channel || !channel.isTextBased()) return;

        let reason = "Left voluntarily or kicked/banned.";
        let executor = "Unknown";
        
        // Try to fetch audit logs to see if they were kicked or banned
        try {
           const fetchedLogs = await member.guild.fetchAuditLogs({
              limit: 1,
              type: AuditLogEvent.MemberKick,
           });
           const kickLog = fetchedLogs.entries.first();
           if (kickLog && kickLog.target?.id === member.id && kickLog.createdAt > new Date(Date.now() - 5000)) {
               reason = "Kicked by moderator";
               executor = kickLog.executor?.tag || "Unknown";
           } else {
               const banLogs = await member.guild.fetchAuditLogs({
                  limit: 1,
                  type: AuditLogEvent.MemberBanAdd,
               });
               const banLog = banLogs.entries.first();
               if (banLog && banLog.target?.id === member.id && banLog.createdAt > new Date(Date.now() - 5000)) {
                   reason = "Banned by moderator";
                   executor = banLog.executor?.tag || "Unknown";
               }
           }
        } catch (e) {
            console.log("Could not fetch audit logs (maybe missing permissions)");
        }

        await client?.user?.fetch();
        const thumb = leftConfig.thumbnailUrl === "{{user.avatar}}"
          ? member.user.displayAvatarURL({ size: 256 })
          : (isSafeUrl(leftConfig.thumbnailUrl) && leftConfig.thumbnailUrl ? leftConfig.thumbnailUrl : member.user.displayAvatarURL({ size: 256 }));
        const embed = new EmbedBuilder()
          .setTitle(leftConfig.title || "Member Left")
          .setColor((isValidHexColor(leftConfig.color) ? leftConfig.color : "#FF0000") as any)
          .setThumbnail(thumb)
          .setDescription((leftConfig.description || "**{{user.tag}}** left the server.").replace("{{user.tag}}", member.user.tag).replace("<@{{user.id}}>", `<@${member.id}>`))
          .addFields(
            { name: "Joined Server At", value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Unknown", inline: true },
            { name: "Roles", value: member.roles.cache.size > 1 ? member.roles.cache.filter(r => r.name !== '@everyone').map(r => r.name).join(', ') : "None", inline: true },
            { name: "Context", value: `Reason: ${reason}\nExecutor: ${executor}`, inline: false }
          )
          .setTimestamp();
        if (leftConfig.imageUrl && isSafeUrl(leftConfig.imageUrl)) embed.setImage(leftConfig.imageUrl);
        if (leftConfig.footerText) {
          embed.setFooter({ text: leftConfig.footerText, iconURL: isSafeUrl(leftConfig.footerIcon) && leftConfig.footerIcon ? leftConfig.footerIcon : undefined });
        }

        const payload: any = { embeds: [embed] };
        if (leftConfig.content) payload.content = leftConfig.content.replace("{{user.tag}}", member.user.tag).replace("<@{{user.id}}>", `<@${member.id}>`);

        await channel.send(payload);
      } catch (err) {
        console.error("Error handling member leave:", err);
      }
    });

    client.on(Events.InteractionCreate, async interaction => {

      // Test Welcome Command
      
      if (interaction.isChatInputCommand() && interaction.commandName === 'problem-solved') {
        const member = interaction.member;
        if (!member || typeof member.permissions === 'string') return;
        
        // Only allow admins or users with manage messages (moderators)
        if (!member.permissions.has(PermissionsBitField.Flags.Administrator) && !member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
           await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
           return;
        }
        
        const channel = interaction.channel;
        if (!channel || channel.type !== ChannelType.GuildText || !channel.name.startsWith('ticket-')) {
           await interaction.reply({ content: 'This command can only be used in a ticket channel.', ephemeral: true });
           return;
        }
        
        await interaction.reply({ content: 'Closing ticket in 3 seconds...' });
        setTimeout(async () => {
          try {
            await channel.delete('Ticket closed by moderator.');
          } catch (err) {
            console.error('Failed to delete ticket channel:', err);
          }
        }, 3000);
        return;
      }

      if (interaction.isChatInputCommand() && interaction.commandName === 'test-welcome') {
        const member = interaction.member;
        if (!member || typeof member.permissions === 'string') return;
        if (!member.permissions.has(PermissionsBitField.Flags.Administrator) && !member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
           await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
           return;
        }

        const config = getModulesConfig().welcome;
        const vars = {
          userId: interaction.user.id,
          userTag: interaction.user.tag,
          username: interaction.user.username,
          serverName: interaction.guild?.name || "",
        };
        const welcomeEmbed = new EmbedBuilder()
          .setColor((isValidHexColor(config.color) ? config.color : "#732B78") as any)
          .setFooter({
            text: applyPlaceholders(config.footerText || "KOP official", vars),
            iconURL: resolveEmbedMedia(config.footerIcon, client?.user, interaction.user) || client?.user?.displayAvatarURL() || undefined
          })
          .setTimestamp();
        if (config.title) welcomeEmbed.setTitle(applyPlaceholders(config.title, vars));
        if (config.description) welcomeEmbed.setDescription(applyPlaceholders(config.description, vars));
        const img = resolveEmbedMedia(config.imageUrl, client?.user, interaction.user);
        if (img) welcomeEmbed.setImage(img);
        const thumb = resolveEmbedMedia(config.thumbnailUrl, client?.user, interaction.user);
        if (thumb) welcomeEmbed.setThumbnail(thumb);

        const payload: any = { embeds: [welcomeEmbed] };
        if (config.content) payload.content = applyPlaceholders(config.content, vars);
        await interaction.reply(payload);
        return;
      }

      // Handle Verification Button
      
      
      if (interaction.isButton() && interaction.customId === 'create_help_ticket') {
        const guild = interaction.guild;
        if (!guild) return;
        
        let category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && (c.name.toLowerCase().includes('help , ticket') || c.name.toLowerCase().includes('help, ticket') || (c.name.toLowerCase().includes('help') && c.name.toLowerCase().includes('ticket'))));
        if (!category) category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase().includes('help'));
        
        try {
          const newChannel = await guild.channels.create({
            name: `ticket-${interaction.user.username}`,
            type: ChannelType.GuildText,
            parent: category ? category.id : null,
            permissionOverwrites: [
              {
                id: guild.id,
                deny: [PermissionsBitField.Flags.ViewChannel],
              },
              {
                id: interaction.user.id,
                allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
              },
              {
                id: client.user!.id,
                allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
              }
            ]
          });
          
          let adminRole = guild.roles.cache.find(r => r.name.toLowerCase().includes('admin'));
          let modRole = guild.roles.cache.find(r => r.name.toLowerCase().includes('moderator') || r.name.toLowerCase().includes('modaretor'));
          
          if (adminRole) {
            newChannel.permissionOverwrites.create(adminRole.id, { ViewChannel: true, SendMessages: true });
          }
          if (modRole) {
            newChannel.permissionOverwrites.create(modRole.id, { ViewChannel: true, SendMessages: true });
          }
          
          let pings = [];
          if (adminRole) pings.push(`<@&${adminRole.id}>`);
          if (modRole) pings.push(`<@&${modRole.id}>`);
          let pingText = pings.length > 0 ? pings.join(" , ") : "@Admin , @Moderator";
          
          await newChannel.send(`<@${interaction.user.id}> want help From ${pingText}`);
          await interaction.reply({ content: `Ticket created: <#${newChannel.id}>`, ephemeral: true });
        } catch (err) {
          console.error("Error creating ticket:", err);
          await interaction.reply({ content: "Failed to create ticket.", ephemeral: true });
        }
        return;
      }

      if (interaction.isButton() && interaction.customId === 'start_production_application') {
        const guild = interaction.guild;
        if (!guild) return;
        
        let category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase().includes('production teame joining'));
        
        try {
          const newChannel = await guild.channels.create({
            name: `${interaction.user.username}-Requested`,
            type: ChannelType.GuildText,
            parent: category ? category.id : null,
            permissionOverwrites: [
              {
                id: guild.id,
                deny: [PermissionsBitField.Flags.ViewChannel],
              },
              {
                id: interaction.user.id,
                allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory],
              }
            ],
          });

          await client.user?.fetch();
            const embed = new EmbedBuilder()
            .setColor("#732B78")
            .setDescription(`<@${guild.ownerId}> , <@${interaction.user.id}> Have Requested to join the Production Team.`)
            .setFooter({ text: "KOP • Production application", iconURL: client.user?.displayAvatarURL() || undefined });

          // @ts-ignore
          await newChannel.send({ content: `<@${guild.ownerId}> <@${interaction.user.id}>`, embeds: [embed] });
          await interaction.reply({ content: `Your request channel has been created: <#${newChannel.id}>`, ephemeral: true });
        } catch (err) {
          console.error(err);
          await interaction.reply({ content: 'There was an error creating your request channel.', ephemeral: true });
        }
        return;
      }

      if (interaction.isButton() && interaction.customId === 'start_verification') {
        const captcha = Math.random().toString(36).substring(2, 8).toUpperCase();
        
        await client.user?.fetch();
            const embed = new EmbedBuilder()
          .setTitle("Security CAPTCHA")
          .setDescription("Please solve the CAPTCHA below to verify you are human.")
          .setImage(`https://dummyimage.com/250x100/2b2d31/ffffff.png&text=${captcha}`)
          .setColor(0x0099FF);

        const row = new ActionRowBuilder<ButtonBuilder>()
          .addComponents(
            new ButtonBuilder()
              .setCustomId(`open_verify_modal_${captcha}`)
              .setLabel('Enter CAPTCHA')
              .setStyle(ButtonStyle.Success)
          );

        await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
        return;
      }

      if (interaction.isButton() && interaction.customId.startsWith('open_verify_modal_')) {
        const captcha = interaction.customId.replace('open_verify_modal_', '');
        const modal = new ModalBuilder()
          .setCustomId(`verify_modal_${captcha}`)
          .setTitle('Security CAPTCHA Verification');
        
        const captchaInput = new TextInputBuilder()
          .setCustomId('captcha_input')
          .setLabel(`Type the characters from the image`)
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const firstActionRow = new ActionRowBuilder<TextInputBuilder>().addComponents(captchaInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
        return;
      }

      // Handle Verification Modal Submit
      if (interaction.isModalSubmit() && interaction.customId.startsWith('verify_modal_')) {
        const expectedCaptcha = interaction.customId.replace('verify_modal_', '');
        const providedCaptcha = interaction.fields.getTextInputValue('captcha_input');
        const verifyConfig = getModulesConfig().verification;
        const VERIFIED_ROLE_ID = verifyConfig.roleId || DEFAULT_VERIFIED_ROLE_ID;
        const LOG_CHANNEL_ID_VERIFY = verifyConfig.logChannelId || DEFAULT_LOG_CHANNEL_ID;
        
        const member = interaction.member as any; // Cast for simpler access
        if (!member) return;

        const isSuccess = providedCaptcha.trim().toUpperCase() === expectedCaptcha;
        const hasRole = member.roles.cache.has(VERIFIED_ROLE_ID);

        let statusText = "";
        let color = 0;

        if (hasRole) {
           statusText = "Verification Attempt: Already Verified";
           color = 0xFFFF00; // Yellow for already verified
        } else if (isSuccess) {
           statusText = "Verification Successful";
           color = 0x0099FF;
           try {
             await member.roles.add(VERIFIED_ROLE_ID);
           } catch (e) {
             console.error("Failed to add role", e);
           }
        } else {
           statusText = "Verification Failed (Incorrect CAPTCHA)";
           color = 0xFF0000;
        }

        await client.user?.fetch();
            const embed = new EmbedBuilder()
          .setTitle(statusText)
          .setColor(color)
          .setThumbnail(interaction.user.displayAvatarURL({ size: 256 }))
          .addFields(
            { name: "User", value: interaction.user.tag, inline: true },
            { name: "User ID", value: interaction.user.id, inline: true },
            { name: "Attempted CAPTCHA", value: providedCaptcha, inline: false },
            { name: "Expected CAPTCHA", value: expectedCaptcha, inline: false }
          )
          .setTimestamp();

        // Send DM to user
        try {
          await interaction.user.send({ embeds: [embed] });
        } catch (e) {
          console.log("Could not send DM to user.");
        }

        // Log to channel
        try {
          const logChannel = await interaction.guild?.channels.fetch(LOG_CHANNEL_ID_VERIFY);
          if (logChannel && logChannel.isTextBased()) {
             await logChannel.send({ embeds: [embed] });
          }
        } catch (e) {
          console.log("Could not send verify log.");
        }

        if (hasRole) {
           await interaction.reply({ content: "You are already verified!", ephemeral: true });
        } else if (isSuccess) {
           await interaction.reply({ content: "You have successfully verified and gained access!", ephemeral: true });
        } else {
           await interaction.reply({ content: "Verification failed. Please try again.", ephemeral: true });
        }
        return;
      }

      if (!interaction.isButton()) return;
      
      const memberId = interaction.customId.split('_')[1];
      const action = interaction.customId.split('_')[0];
      
      // Ensure the person clicking the button has mod perms
      // @ts-ignore
      if (!interaction.memberPermissions?.has('ModerateMembers') && !interaction.memberPermissions?.has('KickMembers')) {
         return interaction.reply({ content: "You don't have permission to use these moderation buttons.", ephemeral: true });
      }

      const targetMember = await interaction.guild?.members.fetch(memberId).catch(() => null);
      if (!targetMember) {
         return interaction.reply({ content: "That user is no longer in the server.", ephemeral: true });
      }

      try {
          if (action === 'kick') {
              await targetMember.kick("Kicked via Join Log button");
              await interaction.reply({ content: `Successfully kicked ${targetMember.user.tag}.`, ephemeral: true });
          } else if (action === 'ban') {
              await targetMember.ban({ reason: "Banned via Join Log button" });
              await interaction.reply({ content: `Successfully banned ${targetMember.user.tag}.`, ephemeral: true });
          } else if (action === 'timeout') {
              await targetMember.timeout(60 * 60 * 1000, "Timeout via Join Log button"); // 1 hour timeout
              await interaction.reply({ content: `Successfully timed out ${targetMember.user.tag} for 1 hour.`, ephemeral: true });
          }
      } catch (e: any) {
          await interaction.reply({ content: `Failed to perform action: ${e.message}`, ephemeral: true });
      }
    });

    client.login(token).catch(err => {
      console.error("Failed to login to Discord:", err);
      if (err.message && err.message.toLowerCase().includes('intent')) {
        botStatus = "Error: Disallowed Intents (Enable in Discord Portal)";
      } else {
        botStatus = `Error: ${err.message || "Invalid Token or Connection Issue"}`;
      }
    });
  }
  
  function stopBot() {
    isManualOffline = true;
    if (client) {
      client.destroy();
      client = null;
    }
    botStatus = "Offline";
    botInfo = null;
  }

  // Auto-start by default
  startBot();

  // --- API Routes ---
  
  app.post("/api/bot/toggle", express.json(), (req, res) => {
    const { action } = req.body;
    if (action === 'start') {
      startBot();
      res.json({ success: true, status: botStatus });
    } else if (action === 'stop') {
      stopBot();
      res.json({ success: true, status: botStatus });
    } else {
      res.status(400).json({ error: "Invalid action" });
    }
  });
  
  // --- Profile Management ---
  const profileFile = path.join(process.cwd(), 'profile.json');
  const readSavedProfile = (): Record<string, any> => {
    try {
      if (fs.existsSync(profileFile)) {
        return JSON.parse(fs.readFileSync(profileFile, 'utf8'));
      }
    } catch {}
    return {};
  };

  app.get("/api/profile", async (req, res) => {
    try {
      const saved = readSavedProfile();
      const isOnline = Boolean(client && client.isReady() && client.user);
      if (isOnline && !saved._pendingSync) {
        const live = await refreshBotInfo(false);
        return res.json({
          success: true,
          botOnline: true,
          pendingSync: false,
          data: {
            username: live?.username || saved.username || "",
            tag: typeof saved.tag === "string" ? saved.tag : (live?.tag ? `@${live.tag}` : ""),
            avatarUrl: live?.avatarUrl || "",
            bannerUrl: live?.bannerUrl || "",
            description: live?.description ?? saved.description ?? "",
          },
          bot: live,
        });
      }
      res.json({
        success: true,
        botOnline: isOnline,
        pendingSync: Boolean(saved._pendingSync),
        data: {
          username: saved.username || "",
          tag: saved.tag || "",
          avatarUrl: saved.avatarUrl || "",
          bannerUrl: saved.bannerUrl || "",
          description: saved.description || "",
        },
        bot: botInfo,
      });
    } catch (err) {
      res.json({ success: false, error: "Failed to read profile" });
    }
  });

  app.post("/api/profile/sync", async (req, res) => {
    try {
      if (!client || !client.isReady() || !client.user) {
        return res.status(400).json({ success: false, error: "Bot is offline. Bring it online to sync from Discord." });
      }
      const saved = readSavedProfile();
      const live = await refreshBotInfo(true);
      const syncedData = {
        username: live?.username || "",
        tag: typeof saved.tag === "string" ? saved.tag : (live?.tag ? `@${live.tag}` : ""),
        avatarUrl: live?.avatarUrl || "",
        bannerUrl: live?.bannerUrl || "",
        description: live?.description ?? "",
      };
      fs.writeFileSync(profileFile, JSON.stringify({ ...syncedData, _pendingSync: false }, null, 2));
      res.json({ success: true, bot: live, data: syncedData });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || "Failed to sync from Discord." });
    }
  });

  app.post("/api/profile", express.json({ limit: "10mb" }), async (req, res) => {
    try {
      const body = req.body || {};
      const previous = readSavedProfile();
      const avatarUrl = typeof body.avatarUrl === "string" ? body.avatarUrl.trim() : "";
      const bannerUrl = typeof body.bannerUrl === "string" ? body.bannerUrl.trim() : "";
      if (!isSafeUrl(avatarUrl) || !isSafeUrl(bannerUrl)) {
        return res.status(400).json({ success: false, error: "Invalid image URL scheme." });
      }
      const requested = {
        username: typeof body.username === "string" ? body.username.trim().slice(0, 32) : "",
        tag: typeof body.tag === "string" ? body.tag.trim().slice(0, 64) : "",
        avatarUrl,
        bannerUrl,
        description: typeof body.description === "string" ? body.description.slice(0, 400) : "",
      };

      const synced: string[] = [];
      const warnings: string[] = [];
      const isOnline = Boolean(client && client.isReady() && client.user);

      if (isOnline && client?.user) {
        // Pull fresh state from Discord so comparisons are always against live truth
        const liveBefore = await refreshBotInfo(true);
        const currentAvatar = liveBefore?.avatarUrl || "";
        const currentBanner = liveBefore?.bannerUrl || "";
        const currentDescription = liveBefore?.description ?? "";

        // 1. Sync bot username to Discord (rate-limited by Discord to ~2/hour)
        if (requested.username && requested.username !== client.user.username) {
          try {
            await client.user.setUsername(requested.username);
            synced.push("username");
          } catch (err: any) {
            warnings.push(`Username: ${err.message || "Discord rejected rename (rate limited)."}`);
          }
        }

        // 2. Sync avatar (Bot User avatar + Developer Portal Application icon)
        if (avatarUrl !== currentAvatar) {
          try {
            const imgData = await toDiscordImageDataUri(avatarUrl);
            await client.user.setAvatar(imgData);
            synced.push("avatar");
            try {
              await client.application?.edit({ icon: imgData });
            } catch (appErr: any) {
              console.warn("Application icon sync warning:", appErr?.message || appErr);
            }
          } catch (err: any) {
            warnings.push(`Avatar: ${err.message || "Discord rejected avatar update."}`);
          }
        }

        // 3. Sync banner (Bot User profile banner)
        if (bannerUrl !== currentBanner) {
          try {
            const imgData = await toDiscordImageDataUri(bannerUrl);
            await client.user.setBanner(imgData);
            synced.push("banner");
          } catch (err: any) {
            warnings.push(`Banner: ${err.message || "Discord rejected banner update."}`);
          }
        }

        // 4. Sync application Description (Developer Portal -> General Information)
        if (requested.description !== currentDescription) {
          try {
            await client.application?.edit({ description: requested.description });
            synced.push("description");
          } catch (err: any) {
            warnings.push(`Description: ${err.message || "Discord rejected description update."}`);
          }
        }

        // 5. Sync custom status / role text to Discord presence
        if (requested.tag !== (previous.tag || "") || Boolean(previous._pendingSync)) {
          try {
            const statusText = requested.tag.replace(/^@/, "").trim();
            client.user.setPresence({
              activities: statusText ? [{ name: statusText, type: ActivityType.Custom }] : [],
              status: "online",
            });
            synced.push("status");
          } catch (err: any) {
            warnings.push(`Status: ${err.message || "Could not update presence."}`);
          }
        }

        // Always return the real live state directly from Discord
        const liveAfter = await refreshBotInfo(true);
        const authoritative = {
          username: liveAfter?.username || requested.username,
          tag: requested.tag,
          avatarUrl: liveAfter?.avatarUrl || "",
          bannerUrl: liveAfter?.bannerUrl || "",
          description: liveAfter?.description ?? requested.description,
        };
        fs.writeFileSync(profileFile, JSON.stringify({ ...authoritative, _pendingSync: false }, null, 2));

        return res.json({
          success: true,
          botOnline: true,
          synced,
          warnings,
          bot: liveAfter,
          data: authoritative,
        });
      }

      fs.writeFileSync(profileFile, JSON.stringify({ ...requested, _pendingSync: true }, null, 2));
      res.json({ success: true, botOnline: false, synced, warnings, bot: botInfo, data: requested });
    } catch (err: any) {
      console.error("Profile save error:", err);
      res.status(500).json({ success: false, error: err.message || "Failed to save profile" });
    }
  });

  // --- Modules Management ---
  const modulesFile = path.join(process.cwd(), 'modules.json');
  const defaultModules = {
    verification: {
      enabled: true,
      channelId: DEFAULT_VERIFY_CHANNEL_ID,
      watchChannelId: "",
      logChannelId: DEFAULT_LOG_CHANNEL_ID,
      roleId: DEFAULT_VERIFIED_ROLE_ID,
      content: "",
      title: "Are You a Human?",
      description: "Go through our This small security Wall and Discover our KOP official Discord server.",
      color: "#0099FF",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "KOP • Security CTRL",
      footerIcon: "",
      buttonLabel: "Start Verification 🔍"
    },
    help: {
      enabled: true,
      channelId: DEFAULT_HELP_CHANNEL_ID,
      watchChannelId: "",
      logChannelId: "",
      roleId: "",
      content: "** Get Help **",
      title: "",
      description: "Get help From The Server Modaretor , Admins\n\n⚠️ Note: Create a Help ticket only for Emergency Purpose, Do not Smap Here",
      color: "#2b2d31",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "KOP official • Modaretion Forms",
      footerIcon: "",
      buttonLabel: "📃 Create Ticket"
    },
    member_joined_log: {
      enabled: true,
      channelId: DEFAULT_LOG_CHANNEL_ID,
      watchChannelId: "",
      logChannelId: "",
      roleId: DEFAULT_AUTO_ROLE_ID,
      content: "",
      title: "Member Joined",
      description: "**{{user.tag}}** joined the server!",
      color: "#0099FF",
      imageUrl: "",
      thumbnailUrl: "{{user.avatar}}",
      footerText: "",
      footerIcon: "",
      buttonLabel: ""
    },
    member_left_log: {
      enabled: true,
      channelId: DEFAULT_LOG_CHANNEL_ID,
      watchChannelId: "",
      logChannelId: "",
      roleId: "",
      content: "",
      title: "Member Left",
      description: "**{{user.tag}}** left the server.",
      color: "#FF0000",
      imageUrl: "",
      thumbnailUrl: "{{user.avatar}}",
      footerText: "",
      footerIcon: "",
      buttonLabel: ""
    },
    honeypot: {
      enabled: true,
      channelId: DEFAULT_LOG_CHANNEL_ID,
      watchChannelId: DEFAULT_HONEYPOT_CHANNEL_ID,
      logChannelId: DEFAULT_LOG_CHANNEL_ID,
      roleId: DEFAULT_VERIFIED_ROLE_ID,
      content: "",
      title: "Honeypot Triggered",
      description: "**{{user.tag}}** was banned for messaging in the honeypot channel without the verified role.",
      color: "#FF0000",
      imageUrl: "",
      thumbnailUrl: "{{user.avatar}}",
      footerText: "",
      footerIcon: "",
      buttonLabel: ""
    },
    welcome: {
      enabled: true,
      channelId: DEFAULT_WELCOME_CHANNEL_ID,
      watchChannelId: "",
      logChannelId: "",
      roleId: "",
      content: "",
      title: "",
      description: "** <:emoji_1:1473569796523036837> Thanks for joining The official Discord server of** *👑 Kingdom of powers* <@{{user.id}}>  ** You can introduce yourself In front of the Other members Here <#1435153705497264204> **, **And Read the Rules To Get started here: <#1435153705157787734> **.",
      color: "#732B78",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "KOP official",
      footerIcon: "",
      buttonLabel: ""
    },
    production: {
      enabled: true,
      channelId: DEFAULT_PRODUCTION_CHANNEL_ID,
      watchChannelId: "",
      logChannelId: "",
      roleId: "",
      content: "",
      title: "Join the Production Team of **KOP** !",
      description: "Send A Request for Joining the Production Teame By clicking on the Send Request Button Billow -",
      color: "#732B78",
      imageUrl: "banner",
      thumbnailUrl: "",
      footerText: "KOP • Create request",
      footerIcon: "",
      buttonLabel: "Send Request !"
    }
  };

  const getModulesConfig = () => {
    try {
      if (fs.existsSync(modulesFile)) {
        const saved = JSON.parse(fs.readFileSync(modulesFile, 'utf8'));
        const merged: any = {};
        for (const key of Object.keys(defaultModules) as Array<keyof typeof defaultModules>) {
          merged[key] = { ...defaultModules[key], ...(saved?.[key] || {}) };
        }
        return merged as typeof defaultModules;
      }
    } catch (e) {}
    return defaultModules;
  };

  app.get("/api/modules", (req, res) => {
    res.json({ success: true, data: getModulesConfig() });
  });

  app.post("/api/modules", express.json(), (req, res) => {
    try {
      const incoming = req.body;
      if (!incoming || typeof incoming !== "object") {
        return res.status(400).json({ success: false, error: "Invalid modules payload." });
      }
      const allowedKeys = Object.keys(defaultModules) as Array<keyof typeof defaultModules>;
      const current = getModulesConfig();
      const sanitized: Record<string, any> = { ...current };
      for (const key of allowedKeys) {
        const mod = incoming[key];
        if (!mod || typeof mod !== "object") continue;
        const imageUrl = typeof mod.imageUrl === "string" ? mod.imageUrl.trim() : "";
        const thumbnailUrl = typeof mod.thumbnailUrl === "string" ? mod.thumbnailUrl.trim() : "";
        const footerIcon = typeof mod.footerIcon === "string" ? mod.footerIcon.trim() : "";
        if (!isSafeUrl(imageUrl) || !isSafeUrl(thumbnailUrl) || !isSafeUrl(footerIcon)) {
          return res.status(400).json({ success: false, error: `Invalid URL in module "${key}".` });
        }
        const rawChannelId = typeof mod.channelId === "string" ? mod.channelId.trim().slice(0, 64) : current[key].channelId;
        const rawLogChannelId = typeof mod.logChannelId === "string" ? mod.logChannelId.trim().slice(0, 64) : current[key].logChannelId;
        const channelId = key === "honeypot" ? (rawLogChannelId || rawChannelId) : rawChannelId;
        const logChannelId = key === "honeypot" ? (rawLogChannelId || rawChannelId) : rawLogChannelId;
        sanitized[key] = {
          enabled: typeof mod.enabled === "boolean" ? mod.enabled : current[key].enabled,
          channelId,
          watchChannelId: typeof mod.watchChannelId === "string" ? mod.watchChannelId.trim().slice(0, 64) : current[key].watchChannelId,
          logChannelId,
          roleId: typeof mod.roleId === "string" ? mod.roleId.trim().slice(0, 64) : current[key].roleId,
          content: typeof mod.content === "string" ? mod.content.slice(0, 2000) : "",
          title: typeof mod.title === "string" ? mod.title.slice(0, 256) : "",
          description: typeof mod.description === "string" ? mod.description.slice(0, 4000) : "",
          color: isValidHexColor(mod.color) ? mod.color : current[key].color,
          imageUrl,
          thumbnailUrl,
          footerText: typeof mod.footerText === "string" ? mod.footerText.slice(0, 256) : "",
          footerIcon,
          buttonLabel: typeof mod.buttonLabel === "string" ? mod.buttonLabel.slice(0, 80) : ""
        };
      }
      fs.writeFileSync(modulesFile, JSON.stringify(sanitized, null, 2));
      res.json({ success: true, data: sanitized });
    } catch (err) {
      res.status(500).json({ success: false, error: "Failed to save modules" });
    }
  });

  app.get("/api/guilds/resources", async (req, res) => {
    try {
      if (!client || !client.isReady()) {
        return res.json({ success: true, channels: [], roles: [] });
      }
      const channels: Array<{ id: string; name: string; guildName: string }> = [];
      const roles: Array<{ id: string; name: string; guildName: string }> = [];
      for (const guild of client.guilds.cache.values()) {
        for (const ch of guild.channels.cache.values()) {
          if (ch.type === ChannelType.GuildText || ch.type === ChannelType.GuildAnnouncement) {
            channels.push({ id: ch.id, name: ch.name, guildName: guild.name });
          }
        }
        for (const role of guild.roles.cache.values()) {
          if (role.name !== "@everyone" && !role.managed) {
            roles.push({ id: role.id, name: role.name, guildName: guild.name });
          }
        }
      }
      channels.sort((a, b) => a.guildName.localeCompare(b.guildName) || a.name.localeCompare(b.name));
      roles.sort((a, b) => a.guildName.localeCompare(b.guildName) || a.name.localeCompare(b.name));
      res.json({ success: true, channels, roles });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  
  app.get("/api/guilds", async (req, res) => {
    try {
      if (!client || !client.isReady()) {
        return res.status(400).json({ error: "Bot is not ready" });
      }
      const guilds = client.guilds.cache.map(g => ({
        id: g.id,
        name: g.name,
        icon: g.iconURL(),
        memberCount: g.memberCount
      }));
      res.json({ success: true, guilds });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/guilds/:id/leave", async (req, res) => {
    try {
      if (!isSnowflake(req.params.id)) {
        return res.status(400).json({ error: "Invalid server ID" });
      }
      if (!client || !client.isReady()) {
        return res.status(400).json({ error: "Bot is not ready" });
      }
      const guild = client.guilds.cache.get(req.params.id);
      if (guild) {
        await guild.leave();
        res.json({ success: true, message: "Left guild" });
      } else {
        res.status(404).json({ error: "Guild not found" });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/status", async (req, res) => {
    if (client && client.isReady()) {
      await refreshBotInfo(false);
    }
    res.json({ 
      status: botStatus, 
      bot: botInfo, 
      hasToken: !!token,
      clientId: botInfo?.id || process.env.DISCORD_CLIENT_ID || "",
      appUrl: process.env.APP_URL || "",
      envStatus: {
        DISCORD_BOT_TOKEN: !!process.env.DISCORD_BOT_TOKEN,
        APP_URL: !!process.env.APP_URL,
        DISCORD_CLIENT_ID: !!process.env.DISCORD_CLIENT_ID,
        DISCORD_LOG_CHANNEL_ID: !!process.env.DISCORD_LOG_CHANNEL_ID,
        DISCORD_HONEYPOT_CHANNEL_ID: !!process.env.DISCORD_HONEYPOT_CHANNEL_ID,
        DISCORD_VERIFIED_ROLE_ID: !!process.env.DISCORD_VERIFIED_ROLE_ID,
        YOUTUBE_CHANNEL_HANDLE: !!process.env.YOUTUBE_CHANNEL_HANDLE,
      }
    });
  });

  app.get("/api/monitor", (req, res) => {
    const memoryUsage = process.memoryUsage();
    res.json({
      success: true,
      uptime: process.uptime(),
      memory: {
        rss: memoryUsage.rss,
        heapTotal: memoryUsage.heapTotal,
        heapUsed: memoryUsage.heapUsed,
      },
      bot: client ? {
        ping: client.ws.ping,
        guilds: client.guilds.cache.size,
        users: client.users.cache.size,
        channels: client.channels.cache.size
      } : null
    });
  });

  app.post("/api/send_verification", async (req, res) => {
    if (!client || !client.isReady()) {
      return res.status(400).json({ error: "Bot is not online yet." });
    }
    try {
      const config = getModulesConfig().verification;
      const verifyChannelId = config.channelId || DEFAULT_VERIFY_CHANNEL_ID;
      const channel = await client.channels.fetch(verifyChannelId).catch(() => null);
      
      if (channel && channel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor((isValidHexColor(config.color) ? config.color : "#0099FF") as any)
          .setFooter({ 
             text: config.footerText || "KOP • Security CTRL", 
             iconURL: resolveEmbedMedia(config.footerIcon, client.user) || client.user?.displayAvatarURL() || undefined 
          });
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description);
        const img = resolveEmbedMedia(config.imageUrl, client.user);
        if (img) embed.setImage(img);
        const thumb = resolveEmbedMedia(config.thumbnailUrl, client.user);
        if (thumb) embed.setThumbnail(thumb);

        const row = new ActionRowBuilder<ButtonBuilder>()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('start_verification')
              .setLabel(config.buttonLabel || 'Start Verification')
              .setStyle(ButtonStyle.Success)
          );

        const payload: any = { embeds: [embed], components: [row] };
        if (config.content) payload.content = config.content;

        // @ts-ignore
        await channel.send(payload);
        res.json({ success: true, message: "Verification embed sent." });
      } else {
        res.status(400).json({ error: "Could not find verification channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // Keep-alive endpoint for uptime monitors
  app.get("/api/keepalive", (req, res) => {
    res.status(200).send("Alive");
  });

  app.get("/api/trigger-help", async (req, res) => {
    if (!client || !client.isReady()) {
      return res.status(400).json({ error: "Bot is not online yet." });
    }
    try {
      const config = getModulesConfig().help;
      const helpChannelId = config.channelId || DEFAULT_HELP_CHANNEL_ID;
      const helpChannel = await client.channels.fetch(helpChannelId).catch(() => null);
      if (helpChannel && helpChannel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor((isValidHexColor(config.color) ? config.color : "#2b2d31") as any)
          .setFooter({ 
             text: config.footerText || "KOP official • Modaretion Forms", 
             iconURL: resolveEmbedMedia(config.footerIcon, client.user) || client.user?.displayAvatarURL() || undefined 
          });
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description);
        const img = resolveEmbedMedia(config.imageUrl, client.user);
        if (img) embed.setImage(img);
        const thumb = resolveEmbedMedia(config.thumbnailUrl, client.user);
        if (thumb) embed.setThumbnail(thumb);

        const row = new ActionRowBuilder<ButtonBuilder>()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('create_help_ticket')
              .setLabel(config.buttonLabel || "Create Ticket")
              .setStyle(ButtonStyle.Secondary)
          );
          
        const payload: any = { embeds: [embed], components: [row] };
        if (config.content) payload.content = config.content;

        // @ts-ignore
        await helpChannel.send(payload);
        res.json({ success: true, message: "Help embed sent." });
      } else {
        res.status(400).json({ error: "Could not find help channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/trigger-production", async (req, res) => {
    if (!client || !client.isReady()) {
      return res.status(400).json({ error: "Bot is not online yet." });
    }
    try {
      const config = getModulesConfig().production;
      const prodChannelId = config.channelId || DEFAULT_PRODUCTION_CHANNEL_ID;
      const prodChannel = await client.channels.fetch(prodChannelId).catch(() => null);
      if (prodChannel && prodChannel.isTextBased()) {
        await client.user?.fetch();
        const embed = new EmbedBuilder()
          .setColor((isValidHexColor(config.color) ? config.color : "#732B78") as any)
          .setFooter({ 
             text: config.footerText || "KOP • Create request", 
             iconURL: resolveEmbedMedia(config.footerIcon, client.user) || client.user?.displayAvatarURL() || undefined 
          });
          
        if (config.title) embed.setTitle(config.title);
        if (config.description) embed.setDescription(config.description);
        const thumb = resolveEmbedMedia(config.thumbnailUrl, client.user);
        if (thumb) embed.setThumbnail(thumb);
        const img = resolveEmbedMedia(config.imageUrl, client.user);
        if (img) embed.setImage(img);

        const row = new ActionRowBuilder<ButtonBuilder>()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('start_production_application')
              .setLabel(config.buttonLabel || 'Send Request !')
              .setStyle(ButtonStyle.Success)
          );
          
        const payload: any = { embeds: [embed], components: [row] };
        if (config.content) payload.content = config.content;

        // @ts-ignore
        await prodChannel.send(payload);
        res.json({ success: true, message: "Production embed sent." });
      } else {
        res.status(400).json({ error: "Could not find production channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/trigger-welcome", async (req, res) => {
    if (!client || !client.isReady()) {
      return res.status(400).json({ error: "Bot is not online yet." });
    }
    try {
      const config = getModulesConfig().welcome;
      const channelId = config.channelId || DEFAULT_WELCOME_CHANNEL_ID;
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (channel && channel.isTextBased()) {
        await client.user?.fetch();
        const vars = {
          userId: client.user?.id || "123456789",
          userTag: client.user?.tag || "SampleUser#0000",
          username: client.user?.username || "SampleUser",
          serverName: (channel as any).guild?.name || "Your Server",
        };
        const embed = new EmbedBuilder()
          .setColor((isValidHexColor(config.color) ? config.color : "#732B78") as any)
          .setFooter({ 
             text: applyPlaceholders(config.footerText || "KOP official", vars), 
             iconURL: resolveEmbedMedia(config.footerIcon, client.user) || client.user?.displayAvatarURL() || undefined 
          })
          .setTimestamp();
          
        if (config.title) embed.setTitle(applyPlaceholders(config.title, vars));
        if (config.description) embed.setDescription(applyPlaceholders(config.description, vars));
        const img = resolveEmbedMedia(config.imageUrl, client.user);
        if (img) embed.setImage(img);
        const thumb = resolveEmbedMedia(config.thumbnailUrl, client.user);
        if (thumb) embed.setThumbnail(thumb);

        const payload: any = { embeds: [embed] };
        if (config.content) payload.content = applyPlaceholders(config.content, vars);

        // @ts-ignore
        await channel.send(payload);
        res.json({ success: true, message: "Welcome test embed sent." });
      } else {
        res.status(400).json({ error: "Could not find welcome channel." });
      }
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // --- Vite Middleware for Development ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result) return next();
        res.type("application/javascript");
        res.send(
          result.code.replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR WebSocket disabled */"
          )
        );
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    // Production static file serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  
  // Keep-alive self-ping driven by environment variables (no hardcoded URLs in repo)
  setInterval(() => {
    const extraUrls = (process.env.KEEPALIVE_URLS || "")
      .split(",")
      .map(u => u.trim())
      .filter(u => /^https?:\/\//i.test(u));
    const appUrl = process.env.APP_URL?.trim();
    const urls = [
      ...(appUrl && /^https?:\/\//i.test(appUrl) ? [`${appUrl.replace(/\/$/, "")}/api/keepalive`] : []),
      ...extraUrls,
      `http://localhost:${PORT}/api/keepalive`
    ];
    urls.forEach(url => {
      try {
        fetch(url).catch(() => {});
      } catch (e) {}
    });
  }, 2 * 60 * 1000); // 2 minutes

  
  // --- Built-in Cronjob Machine ---
  let cronCounter = 0;
  setInterval(async () => {
    cronCounter++;
    console.log(`[Internal Cronjob] Tick ${cronCounter} - Executing background tasks...`);
    
    // Self-ping to prevent sleep if APP_URL is set
    const appUrl = process.env.APP_URL;
    if (appUrl) {
      try {
        await fetch(`${appUrl}/api/keepalive`);
      } catch (err) {
        // Silently ignore ping fails
      }
    }
    
    // Here you can add other recurring bot tasks (e.g., checking for unbans, timed events, database cleanup)
    if (client && client.isReady()) {
      // Execute bot-specific cron tasks here
    }
  }, 60000); // Runs every 60 seconds

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
