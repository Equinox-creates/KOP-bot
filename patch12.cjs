const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const ticketButtonHandler = `
      if (interaction.isButton() && interaction.customId === 'create_help_ticket') {
        const guild = interaction.guild;
        if (!guild) return;
        
        let category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && (c.name.toLowerCase().includes('help') || c.name.toLowerCase().includes('ticket')));
        
        try {
          const newChannel = await guild.channels.create({
            name: \`ticket-\${interaction.user.username}\`,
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
          if (adminRole) pings.push(\`<@&\${adminRole.id}>\`);
          if (modRole) pings.push(\`<@&\${modRole.id}>\`);
          let pingText = pings.length > 0 ? pings.join(" , ") : "@Admin , @Moderator";
          
          await newChannel.send(\`<@\${interaction.user.id}> want help From \${pingText}\`);
          await interaction.reply({ content: \`Ticket created: <#\${newChannel.id}>\`, ephemeral: true });
        } catch (err) {
          console.error("Error creating ticket:", err);
          await interaction.reply({ content: "Failed to create ticket.", ephemeral: true });
        }
        return;
      }
`;

code = code.replace(/if \(interaction\.isButton\(\) && interaction\.customId === 'start_production_application'\) \{/, ticketButtonHandler + '\n      if (interaction.isButton() && interaction.customId === \'start_production_application\') {');
fs.writeFileSync('server.ts', code);
console.log("Patched create ticket handler.");
