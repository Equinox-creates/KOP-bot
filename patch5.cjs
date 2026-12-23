const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Import ChannelType
if (!code.includes('ChannelType')) {
    code = code.replace(/PermissionsBitField \}/, 'PermissionsBitField, ChannelType }');
}

// 1. Add setup_production
const setupProductionCode = `
        if (message.content.includes("!setup_production") && message.member?.permissions.has('Administrator')) {
          const prodChannelId = "1435153705497264199";
          const prodChannel = await message.guild?.channels.fetch(prodChannelId).catch(() => null);
          if (prodChannel && prodChannel.isTextBased()) {
            const embed = new EmbedBuilder()
              .setTitle("Join the Production Team of **KOP** !")
              .setDescription("Send A Request for Joining the Production Teame By clicking on the Send Request Button Billow -")
              .setColor("#732B78")
              .setImage(client.user?.bannerURL({ size: 1024, extension: 'png' }) || "https://dummyimage.com/1024x300/732B78/ffffff.png&text=KOP+Production")
              .setFooter({ text: "KOP • Create request", iconURL: client.user?.displayAvatarURL() || undefined });
            const row = new ActionRowBuilder()
              .addComponents(
                new ButtonBuilder()
                  .setCustomId('start_production_application')
                  .setLabel('Send Request !')
                  .setStyle(ButtonStyle.Primary)
              );
            // @ts-ignore
            await prodChannel.send({ embeds: [embed], components: [row] });
            await message.reply("Production setup successfully in the specified channel.");
          } else {
            await message.reply("Could not find the production channel.");
          }
          return;
        }
`;

code = code.replace(/if \(message\.content\.includes\("!setup_verify"\) && message\.member\?\.permissions\.has\('Administrator'\)\) \{/, setupProductionCode + '\n        if (message.content.includes("!setup_verify") && message.member?.permissions.has(\'Administrator\')) {');

// 2. Add interaction handler for start_production_application
const prodInteractionCode = `
      if (interaction.isButton() && interaction.customId === 'start_production_application') {
        const guild = interaction.guild;
        if (!guild) return;
        
        let category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase().includes('production teame joining'));
        
        try {
          const newChannel = await guild.channels.create({
            name: \`\${interaction.user.username}-Requested\`,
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

          const embed = new EmbedBuilder()
            .setColor("#732B78")
            .setDescription(\`<@\${guild.ownerId}> , <@\${interaction.user.id}> Have Requested to join the Production Team.\`)
            .setFooter({ text: "KOP • Production application", iconURL: client.user?.displayAvatarURL() || undefined });

          // @ts-ignore
          await newChannel.send({ content: \`<@\${guild.ownerId}> <@\${interaction.user.id}>\`, embeds: [embed] });
          await interaction.reply({ content: \`Your request channel has been created: <#\${newChannel.id}>\`, ephemeral: true });
        } catch (err) {
          console.error(err);
          await interaction.reply({ content: 'There was an error creating your request channel.', ephemeral: true });
        }
        return;
      }
`;

code = code.replace(/if \(interaction\.isButton\(\) && interaction\.customId === 'start_verification'\) \{/, prodInteractionCode + '\n      if (interaction.isButton() && interaction.customId === \'start_verification\') {');

fs.writeFileSync('server.ts', code);
console.log("Patched production system.");
