import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AuditLogEvent, Events, ModalBuilder, TextInputBuilder, TextInputStyle, PermissionsBitField } from "discord.js";
import { setupAuditLogs } from "./audit_logs";
import { startYouTubeTracker } from "./youtubeTracker";

// Prevent server crashes from unhandled discord.js exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});

async function startServer() {
  const app = express();
  const PORT = 3005;

  // --- Bot State ---
  let botStatus = "Waiting for Token...";
  let botInfo: { username?: string, tag?: string, id?: string, avatarUrl?: string | null } | null = null;
  
  // --- Discord Bot Initialization ---
  const token = process.env.DISCORD_BOT_TOKEN;
  let client: Client | null = null;
  
  if (token) {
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

    client.once("ready", () => {
      botStatus = "Online";
      botInfo = {
        username: client.user?.username,
        tag: client.user?.tag,
        id: client.user?.id,
        avatarUrl: client.user?.displayAvatarURL({ size: 1024, extension: 'png' }) || null,
      };
      console.log(`Discord bot logged in as ${client.user?.tag}`);
      setupAuditLogs(client!, "1435153706021683244");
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
      const HONEYPOT_CHANNEL_ID = "1509200738692239400";
      const VERIFIED_ROLE_ID = "1471573324302782527";
      const LOG_CHANNEL_ID = "1435153706021683244"; // Same channel for logging

      if (message.channel.id === HONEYPOT_CHANNEL_ID) {
        // Delete any message sent to the honeypot channel instantly
        try {
          await message.delete();
        } catch (e) {
          console.error("Failed to delete honeypot message:", e);
        }

        // Check for the verified role
        const member = message.member;
        if (member && !member.roles.cache.has(VERIFIED_ROLE_ID)) {
          try {
            await member.ban({ reason: "Caught in honeypot without verification role" });
            
            // Log the ban
            const logChannel = await message.guild?.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
            if (logChannel && logChannel.isTextBased()) {
              const embed = new EmbedBuilder()
                .setTitle("🚨 Honeypot Triggered")
                .setColor(0xFF0000)
                .setThumbnail(message.author.displayAvatarURL({ size: 256 }))
                .setDescription(`**${message.author.tag}** was banned for messaging in the honeypot channel without the verified role.`)
                .addFields(
                  { name: "User", value: message.author.tag, inline: true },
                  { name: "User ID", value: message.author.id, inline: true },
                  { name: "Attempted Message", value: message.content || "[No text content]", inline: false }
                )
                .setTimestamp();
              await logChannel.send({ embeds: [embed] });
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

        if (message.content.includes("!setup_verify") && message.member?.permissions.has('Administrator')) {
          const verifyChannelId = "1471572852900892787";
          const verifyChannel = await message.guild?.channels.fetch(verifyChannelId).catch(() => null);
          if (verifyChannel && verifyChannel.isTextBased()) {
            const embed = new EmbedBuilder()
              .setTitle("Are You a Human?")
              .setDescription("Go through our This small security Wall and Discover our KOP official Discord server.")
              .setColor(0x0099FF)
              .setFooter({ text: "KOP • Security CTRL", iconURL: client.user?.displayAvatarURL() || undefined });

            const row = new ActionRowBuilder<ButtonBuilder>()
              .addComponents(
                new ButtonBuilder()
                  .setCustomId('start_verification')
                  .setLabel('Start Verification 🔍')
                  .setStyle(ButtonStyle.Primary)
              );

            // @ts-ignore
            await verifyChannel.send({ embeds: [embed], components: [row] });
            await message.reply("Verification embed setup successfully in the specified channel.");
          } else {
            await message.reply("Could not find the verification channel or it's not a text channel.");
          }
          return;
        }

        message.reply("Hello! 🤖 Hosted seamlessly via Google AI Studio. Type `@BotName !setup_verify` to setup the verification embed.");
      }
    });

    const LOG_CHANNEL_ID = "1435153706021683244";

    // Handle Member Join
    client.on(Events.GuildMemberAdd, async (member) => {
      try {
        const channel = await member.guild.channels.fetch(LOG_CHANNEL_ID);
        if (!channel || !channel.isTextBased()) return;

        const embed = new EmbedBuilder()
          .setTitle("Member Joined")
          .setColor(0x0099FF) // Blue
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
          .setDescription(`**${member.user.tag}** joined the server!`)
          .addFields(
            { name: "Account Created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
            { name: "Member Count", value: `${member.guild.memberCount}`, inline: true },
            { name: "User ID", value: member.id, inline: false }
          )
          .setTimestamp();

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

        // @ts-ignore
        await channel.send({ embeds: [embed], components: [row] });
      } catch (err) {
        console.error("Error handling member join:", err);
      }

      // Welcome System
      try {
        const WELCOME_CHANNEL_ID = "1435153705157787732";
        const welcomeChannel = await member.guild.channels.fetch(WELCOME_CHANNEL_ID);
        if (welcomeChannel && welcomeChannel.isTextBased()) {
          const welcomeEmbed = new EmbedBuilder()
            .setColor("#732B78")
            .setDescription(`** <:emoji_1:1473569796523036837> Thanks for joining The official Discord server of** *👑 Kingdom of powers* <@${member.id}>  ** You can introduce yourself In front of the Other members Here <#1435153705497264204> **, **And Read the Rules To Get started here: <#1435153705157787734> **.`)
            .setFooter({ text: "KOP official", iconURL: client?.user?.displayAvatarURL() || undefined })
            .setTimestamp();
          
          await welcomeChannel.send({ embeds: [welcomeEmbed] });
        }
      } catch (err) {
        console.error("Error sending welcome message:", err);
      }

    });

    // Handle Member Leave
    client.on(Events.GuildMemberRemove, async (member) => {
      try {
        const channel = await member.guild.channels.fetch(LOG_CHANNEL_ID);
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

        const embed = new EmbedBuilder()
          .setTitle("Member Left")
          .setColor(0xFF0000) // Red
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
          .setDescription(`**${member.user.tag}** left the server.`)
          .addFields(
            { name: "Joined Server At", value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Unknown", inline: true },
            { name: "Roles", value: member.roles.cache.size > 1 ? member.roles.cache.filter(r => r.name !== '@everyone').map(r => r.name).join(', ') : "None", inline: true },
            { name: "Context", value: `Reason: ${reason}\nExecutor: ${executor}`, inline: false }
          )
          .setTimestamp();

        await channel.send({ embeds: [embed] });
      } catch (err) {
        console.error("Error handling member leave:", err);
      }
    });

    client.on(Events.InteractionCreate, async interaction => {

      // Test Welcome Command
      if (interaction.isChatInputCommand() && interaction.commandName === 'test-welcome') {
        const member = interaction.member;
        if (!member || typeof member.permissions === 'string') return; // Type check fallback
        if (!member.permissions.has(PermissionsBitField.Flags.Administrator) && !member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
           await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
           return;
        }

        const welcomeEmbed = new EmbedBuilder()
          .setColor("#732B78")
          .setDescription(`** <:emoji_1:1473569796523036837> Thanks for joining The official Discord server of** *👑 Kingdom of powers* <@${interaction.user.id}>  ** You can introduce yourself In front of the Other members Here <#1435153705497264204> **, **And Read the Rules To Get started here: <#1435153705157787734> **.`)
          .setFooter({ text: "KOP official", iconURL: client?.user?.displayAvatarURL() || undefined })
          .setTimestamp();
        
        await interaction.reply({ embeds: [welcomeEmbed] });
        return;
      }

      // Handle Verification Button
      if (interaction.isButton() && interaction.customId === 'start_verification') {
        const captcha = Math.random().toString(36).substring(2, 8).toUpperCase();
        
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
              .setStyle(ButtonStyle.Primary)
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
        const VERIFIED_ROLE_ID = "1471573324302782527";
        const LOG_CHANNEL_ID_VERIFY = "1435153706021683244"; // User requested specific channel
        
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
  } else {
    botStatus = "Missing DISCORD_BOT_TOKEN";
    console.log("No DISCORD_BOT_TOKEN provided. Bot not started. Please add it to your Secrets.");
  }

  // --- API Routes ---
  app.get("/api/status", (req, res) => {
    res.json({ 
      status: botStatus, 
      bot: botInfo, 
      hasToken: !!token,
      appUrl: process.env.APP_URL || "" 
    });
  });

  // API Route to manually trigger verification embed
  app.post("/api/send_verification", async (req, res) => {
    if (!client || !client.isReady()) {
      return res.status(400).json({ error: "Bot is not online yet." });
    }

    try {
      const verifyChannelId = "1471572852900892787";
      const channel = await client.channels.fetch(verifyChannelId).catch(() => null);
      
      if (channel && channel.isTextBased()) {
        const embed = new EmbedBuilder()
          .setTitle("Are You a Human?")
          .setDescription("Go through our This small security Wall and Discover our KOP official Discord server.")
          .setColor(0x0099FF)
          .setFooter({ text: "KOP • Security CTRL", iconURL: client.user?.displayAvatarURL() || undefined });

        const row = new ActionRowBuilder<ButtonBuilder>()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('start_verification')
              .setLabel('Start Verification 🔍')
              .setStyle(ButtonStyle.Primary)
          );

        // @ts-ignore
        await channel.send({ embeds: [embed], components: [row] });
        res.json({ success: true, message: "Verification embed sent!" });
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

  // --- Vite Middleware for Development ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
