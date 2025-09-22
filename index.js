require("dotenv").config();
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require("discord.js");
const { Client: NotionClient } = require("@notionhq/client");

// Discord client
const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// Notion client
const notion = new NotionClient({ auth: process.env.NOTION_TOKEN });

// Slash command
const commands = [
  new SlashCommandBuilder()
    .setName("notion")
    .setDescription("Καταχωρεί ένα task στο Notion")
    .addStringOption(option =>
      option.setName("title")
        .setDescription("Τίτλος του task")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("date")
        .setDescription("Ημερομηνία του task (YYYY-MM-DD)")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("priority")
        .setDescription("Προτεραιότητα του task")
        .setRequired(true)
        .addChoices(
          { name: "High 🔴", value: "High" },
          { name: "Medium 🟡", value: "Medium" },
          { name: "Low 🟢", value: "Low" }
        )
    )
    .addStringOption(option =>
      option.setName("details")
        .setDescription("Πρόσθετες λεπτομέρειες")
    )
].map(cmd => cmd.toJSON());

// Register slash command
const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log("⚡ Registering slash command...");
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log("✅ Slash command registered!");
  } catch (error) {
    console.error("❌ Error registering command:", error);
  }
})();

// Discord ready
client.on("ready", () => {
  console.log(`🤖 Logged in as ${client.user.tag}`);
});

// Interaction handler
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "notion") {
    const title = interaction.options.getString("title");
    const date = interaction.options.getString("date");
    const priority = interaction.options.getString("priority");
    const details = interaction.options.getString("details") || "—";

    try {
      // Δημιουργία page στο Notion
      await notion.pages.create({
        parent: { database_id: process.env.NOTION_DATABASE_ID },
        properties: {
          "Task name": {
            title: [
              {
                text: { content: title }
              }
            ]
          },
          "Due date": {
            date: { start: date }
          },
          "Priority": {
            select: { name: priority }
          },
          "Description": {
            rich_text: [
              { text: { content: details } }
            ]
          }
        }
      });

      await interaction.reply(`✅ Task καταχωρήθηκε στο Notion!\n📝 ${title}`);
    } catch (error) {
      console.error("❌ Σφάλμα στο Notion:", error);
      await interaction.reply("❌ Υπήρξε σφάλμα κατά την καταχώρηση στο Notion.");
    }
  }
});

// Discord login
client.login(process.env.DISCORD_TOKEN);
