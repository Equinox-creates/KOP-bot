import { Client, TextChannel, EmbedBuilder } from 'discord.js';
import * as fs from 'fs';
import * as path from 'path';

const DATA_FILE = path.join(process.cwd(), 'yt_tracker_data.json');
const CHANNEL_HANDLE = process.env.YOUTUBE_CHANNEL_HANDLE || '@kopofficiai';
const DISCORD_CHANNEL_ID = process.env.YOUTUBE_ANNOUNCE_CHANNEL_ID || '1435153705497264198';

interface YTData {
  lastVideoId: string | null;
  lastShortId: string | null;
  lastPostId: string | null;
}

function loadData(): YTData {
  if (fs.existsSync(DATA_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    } catch (e) {
      console.error("Error reading yt data", e);
    }
  }
  return { lastVideoId: null, lastShortId: null, lastPostId: null };
}

function saveData(data: YTData) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

async function fetchInitialData(url: string) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      }
    });
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if (match) {
      return JSON.parse(match[1]);
    }
  } catch (e) {
    console.error("Error fetching", url, e);
  }
  return null;
}

export function startYouTubeTracker(client: any) {
  const data = loadData();
  
  // We don't want to spam on first run, so if it's the first run, we just save the latest ones
  let isFirstRun = data.lastVideoId === null && data.lastShortId === null && data.lastPostId === null;

  setInterval(async () => {
    try {
      let updated = false;

      // 1. Check Videos
      const videosData = await fetchInitialData(`https://www.youtube.com/${CHANNEL_HANDLE}/videos`);
      if (videosData) {
        const tabs = videosData.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
        const vTab = tabs.find((t: any) => t.tabRenderer?.title === 'Videos');
        if (vTab && vTab.tabRenderer?.content?.richGridRenderer?.contents) {
          const contents = vTab.tabRenderer.content.richGridRenderer.contents;
          for (const item of contents) {
            const lockup = item.richItemRenderer?.content?.lockupViewModel;
            if (lockup && lockup.contentId) {
              const videoId = lockup.contentId;
              const title = lockup.metadata?.lockupMetadataViewModel?.title?.content || 'New Video';
              
              if (data.lastVideoId !== videoId) {
                if (!isFirstRun && data.lastVideoId !== null) {
                  const channel = await client.channels.fetch(DISCORD_CHANNEL_ID).catch(() => null);
                  if (channel && channel.isTextBased()) {
                     await (channel as TextChannel).send({
                       content: `**Check it out !**\nNew Video: **${title}**\nlink: https://www.youtube.com/watch?v=${videoId}`
                     });
                  }
                }
                data.lastVideoId = videoId;
                updated = true;
              }
              break; // Only check the first/latest one
            }
          }
        }
      }

      // 2. Check Shorts
      const shortsData = await fetchInitialData(`https://www.youtube.com/${CHANNEL_HANDLE}/shorts`);
      if (shortsData) {
        const tabs = shortsData.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
        const sTab = tabs.find((t: any) => t.tabRenderer?.title === 'Shorts');
        if (sTab && sTab.tabRenderer?.content?.richGridRenderer?.contents) {
          const contents = sTab.tabRenderer.content.richGridRenderer.contents;
          for (const item of contents) {
            const shortLockup = item.richItemRenderer?.content?.shortsLockupViewModel;
            if (shortLockup && shortLockup.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId) {
              const shortId = shortLockup.onTap.innertubeCommand.reelWatchEndpoint.videoId;
              const title = shortLockup.overlayMetadata?.primaryText?.content || 'New Short';
              
              if (data.lastShortId !== shortId) {
                if (!isFirstRun && data.lastShortId !== null) {
                  const channel = await client.channels.fetch(DISCORD_CHANNEL_ID).catch(() => null);
                  if (channel && channel.isTextBased()) {
                     await (channel as TextChannel).send({
                       content: `**Check it out !**\nNew Short: **${title}**\nlink: https://www.youtube.com/shorts/${shortId}`
                     });
                  }
                }
                data.lastShortId = shortId;
                updated = true;
              }
              break;
            }
          }
        }
      }

      // 3. Check Community Posts
      const postsData = await fetchInitialData(`https://www.youtube.com/${CHANNEL_HANDLE}/community`);
      if (postsData) {
        const tabs = postsData.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
        const pTab = tabs.find((t: any) => t.tabRenderer?.title === 'Posts' || t.tabRenderer?.title === 'Community');
        if (pTab && pTab.tabRenderer?.content?.sectionListRenderer?.contents) {
          const itemSections = pTab.tabRenderer.content.sectionListRenderer.contents;
          const contents = itemSections[0]?.itemSectionRenderer?.contents || [];
          for (const item of contents) {
            const post = item.backstagePostThreadRenderer?.post?.sharedPostRenderer || item.backstagePostThreadRenderer?.post?.backstagePostRenderer;
            if (post && post.postId) {
              const postId = post.postId;
              const text = post.contentText?.runs?.map((r: any) => r.text).join('') || 'New Community Post';
              
              if (data.lastPostId !== postId) {
                if (!isFirstRun && data.lastPostId !== null) {
                  const channel = await client.channels.fetch(DISCORD_CHANNEL_ID).catch(() => null);
                  if (channel && channel.isTextBased()) {
                     await (channel as TextChannel).send({
                       content: `**Check it out !**\nNew Post: *${text.substring(0, 100)}${text.length > 100 ? '...' : ''}*\nlink: https://www.youtube.com/post/${postId}`
                     });
                  }
                }
                data.lastPostId = postId;
                updated = true;
              }
              break;
            }
          }
        }
      }

      if (updated) {
        saveData(data);
      }
      isFirstRun = false;
    } catch (err) {
      console.error("Error in YouTube Tracker loop", err);
    }
  }, 60 * 1000); // Check every 60 seconds
}
