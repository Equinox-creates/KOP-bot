const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  'const verifyChannelId = "1471572852900892787";',
  'const config = getModulesConfig().verification;\n      const verifyChannelId = config.channelId;'
);
code = code.replace(
  '.setTitle("Are You a Human?")',
  '.setTitle(config.title)'
);
code = code.replace(
  '.setDescription("Go through our This small security Wall and Discover our KOP official Discord server.")',
  '.setDescription(config.description)'
);
code = code.replace(
  '.setColor(0x0099FF)',
  '.setColor(config.color as any)'
);
code = code.replace(
  ".setLabel('Start Verification 🔍')",
  ".setLabel(config.buttonLabel)"
);

code = code.replace(
  'const helpChannelId = "1435153705874755648";',
  'const config = getModulesConfig().help;\n      const helpChannelId = config.channelId;'
);
code = code.replace(
  '.setDescription("Get help From The Server Modaretor , Admins\\n\\n⚠️ Note: Create a Help ticket only for Emergency Purpose, Do not Smap Here")',
  '.setDescription(config.description)'
);
code = code.replace(
  '.setColor("#2b2d31")',
  '.setColor(config.color as any)'
);
code = code.replace(
  ".setLabel('📃 Create Ticket')",
  ".setLabel(config.buttonLabel)"
);
code = code.replace(
  'await helpChannel.send({ content: "** Get Help **", embeds: [embed], components: [row] });',
  'await helpChannel.send({ content: config.title, embeds: [embed], components: [row] });'
);

code = code.replace(
  'const prodChannelId = "1435153705497264199";',
  'const config = getModulesConfig().production;\n      const prodChannelId = config.channelId;'
);
code = code.replace(
  '.setTitle("Join the Production Team of **KOP** !")',
  '.setTitle(config.title)'
);
code = code.replace(
  '.setDescription("Send A Request for Joining the Production Teame By clicking on the Send Request Button Billow -")',
  '.setDescription(config.description)'
);
code = code.replace(
  '.setColor("#732B78")',
  '.setColor(config.color as any)'
);
code = code.replace(
  ".setLabel('Send Request !')",
  ".setLabel(config.buttonLabel)"
);

fs.writeFileSync('server.ts', code);
