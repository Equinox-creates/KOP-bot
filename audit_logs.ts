import { Client, Events, EmbedBuilder, AuditLogEvent, ActionRowBuilder, ButtonBuilder, ButtonStyle, TextChannel } from "discord.js";

export function setupAuditLogs(client: Client, logChannelId: string | (() => string)) {
  client.on(Events.GuildAuditLogEntryCreate, async (auditLog, guild) => {
    try {
      const targetChannelId = typeof logChannelId === "function" ? logChannelId() : logChannelId;
      if (!targetChannelId) return;
      const channel = await guild.channels.fetch(targetChannelId).catch(() => null);
      if (!channel || !channel.isTextBased()) return;

      const { action, executorId, targetId, changes, reason, executor, target } = auditLog;
      let embed = new EmbedBuilder().setTimestamp();
      let row = null;
      let handled = false;

      // Ensure we don't duplicate ban/kick logs if we already handle them in MemberLeave, 
      // but the user asked for them here so we can include them here too, but maybe with a different title.
      // Alternatively we can handle all audit events.
      
      const getTargetInfo = () => {
        if (!target) return `ID: ${targetId}`;
        if ('tag' in target) return `**${target.tag}** (\`${targetId}\`)`;
        if ('name' in target) return `**${target.name}** (\`${targetId}\`)`;
        return `\`${targetId}\``;
      };

      const getExecutorInfo = () => {
        if (!executor) return `ID: ${executorId}`;
        return `**${executor.tag}** (\`${executorId}\`)`;
      };

      switch (action) {
        case AuditLogEvent.MemberKick:
          handled = true;
          embed.setTitle("👢 Member Kicked")
               .setColor(0xFFA500) // Orange
               .setDescription(`${getTargetInfo()} was kicked by ${getExecutorInfo()}`)
               .addFields({ name: "Reason", value: reason || "No reason provided", inline: false });
          break;
        case AuditLogEvent.MemberBanAdd:
          handled = true;
          embed.setTitle("🔨 Member Banned")
               .setColor(0xFF0000) // Red
               .setDescription(`${getTargetInfo()} was banned by ${getExecutorInfo()}`)
               .addFields({ name: "Reason", value: reason || "No reason provided", inline: false });
          break;
        case AuditLogEvent.MemberBanRemove:
          handled = true;
          embed.setTitle("🔓 Member Unbanned")
               .setColor(0x00FF00) // Green
               .setDescription(`${getTargetInfo()} was unbanned by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.MemberUpdate:
          handled = true;
          embed.setTitle("📝 Member Updated")
               .setColor(0x3498DB) // Blue
               .setDescription(`${getTargetInfo()} was updated by ${getExecutorInfo()}`);
          if (changes) {
            changes.forEach(change => {
               embed.addFields({ name: `Changed: ${change.key}`, value: `**From:** ${change.old || "None"} \n**To:** ${change.new || "None"}`, inline: true });
            });
          }
          if (targetId && typeof targetId === 'string') {
             row = new ActionRowBuilder<ButtonBuilder>().addComponents(
               new ButtonBuilder().setCustomId(`kick_${targetId}`).setLabel('Kick').setStyle(ButtonStyle.Danger),
               new ButtonBuilder().setCustomId(`ban_${targetId}`).setLabel('Ban').setStyle(ButtonStyle.Danger),
               new ButtonBuilder().setCustomId(`timeout_${targetId}`).setLabel('Timeout (1h)').setStyle(ButtonStyle.Secondary)
             );
          }
          break;
        case AuditLogEvent.MemberRoleUpdate:
          handled = true;
          embed.setTitle("🎭 Member Roles Updated")
               .setColor(0x9B59B6) // Purple
               .setDescription(`${getTargetInfo()}'s roles were updated by ${getExecutorInfo()}`);
          if (changes) {
            changes.forEach(change => {
               const oldRoles = Array.isArray(change.old) ? change.old.map(r => r.name).join(", ") : "None";
               const newRoles = Array.isArray(change.new) ? change.new.map(r => r.name).join(", ") : "None";
               embed.addFields({ name: `Roles ${change.key === '$add' ? 'Added' : 'Removed'}`, value: newRoles || oldRoles || "Unknown", inline: false });
            });
          }
          if (targetId && typeof targetId === 'string') {
             row = new ActionRowBuilder<ButtonBuilder>().addComponents(
               new ButtonBuilder().setCustomId(`kick_${targetId}`).setLabel('Kick').setStyle(ButtonStyle.Danger),
               new ButtonBuilder().setCustomId(`ban_${targetId}`).setLabel('Ban').setStyle(ButtonStyle.Danger)
             );
          }
          break;
        case AuditLogEvent.ChannelCreate:
          handled = true;
          embed.setTitle("📁 Channel Created")
               .setColor(0x2ECC71) // Green
               .setDescription(`Channel ${getTargetInfo()} was created by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.ChannelDelete:
          handled = true;
          embed.setTitle("🗑️ Channel Deleted")
               .setColor(0xE74C3C) // Red
               .setDescription(`Channel ${getTargetInfo()} was deleted by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.ChannelUpdate:
          handled = true;
          embed.setTitle("⚙️ Channel Updated")
               .setColor(0xE67E22) // Orange
               .setDescription(`Channel ${getTargetInfo()} was updated by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.RoleCreate:
          handled = true;
          embed.setTitle("🛡️ Role Created")
               .setColor(0x2ECC71)
               .setDescription(`Role ${getTargetInfo()} was created by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.RoleDelete:
          handled = true;
          embed.setTitle("🗑️ Role Deleted")
               .setColor(0xE74C3C)
               .setDescription(`Role ${getTargetInfo()} was deleted by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.RoleUpdate:
          handled = true;
          embed.setTitle("⚙️ Role Updated")
               .setColor(0xE67E22)
               .setDescription(`Role ${getTargetInfo()} was updated by ${getExecutorInfo()}`);
          break;
        case AuditLogEvent.MessageDelete:
          handled = true;
          embed.setTitle("❌ Message Deleted")
               .setColor(0xE74C3C)
               .setDescription(`A message by ${getTargetInfo()} was deleted by ${getExecutorInfo()}`);
          if (targetId && typeof targetId === 'string') {
             row = new ActionRowBuilder<ButtonBuilder>().addComponents(
               new ButtonBuilder().setCustomId(`timeout_${targetId}`).setLabel('Timeout (1h)').setStyle(ButtonStyle.Secondary)
             );
          }
          break;
        default:
          handled = true;
          embed.setTitle(`📋 Audit Log: ${String(action) || 'Unknown Action'}`)
               .setColor(0x34495E) // Grey
               .setDescription(`Target: ${getTargetInfo()} \nExecutor: ${getExecutorInfo()}`);
          if (reason) embed.addFields({ name: "Reason", value: reason, inline: false });
          break;
      }

      if (handled) {
         if (row) {
            await (channel as TextChannel).send({ embeds: [embed], components: [row] });
         } else {
            await (channel as TextChannel).send({ embeds: [embed] });
         }
      }

    } catch (e) {
      console.error("Error processing audit log entry", e);
    }
  });
}
