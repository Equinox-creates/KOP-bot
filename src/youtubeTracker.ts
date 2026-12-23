import { Client, TextChannel } from 'discord.js';
import fs from 'fs';
import path from 'path';

// Define types
interface YTItem {
  id: string;
  type: 'video' | 'short' | 'post';
  title: string;
  url: string;
}

const DATA_FILE = path.join(process.cwd(), 'yt_tracker_data.json');
const CHANNEL_HANDLE = '@kopofficiai';
const DISCORD_CHANNEL_ID = '1435153706021683244'; // User requested specific channel, but wait! The user requested to send to: 1435153705497264198 !
// Ah, let me re-read the user request:
// "shear the video / post / short link will be sent here https://discord.com/channels/1435153704251560009/1435153705497264198"
