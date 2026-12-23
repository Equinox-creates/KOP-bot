const fs = require('fs');
fetch('https://www.youtube.com/@kopofficiai/videos')
  .then(res => res.text())
  .then(html => {
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if(match) {
       const data = JSON.parse(match[1]);
       const tabs = data.contents.twoColumnBrowseResultsRenderer.tabs;
       const videosTab = tabs.find(t => t.tabRenderer?.title === 'Videos');
       if (videosTab && videosTab.tabRenderer.content?.richGridRenderer) {
           const items = videosTab.tabRenderer.content.richGridRenderer.contents;
           const videos = items.map(i => i.richItemRenderer?.content?.videoRenderer).filter(v => v);
           if (videos.length > 0) {
               console.log('Latest video:', videos[0].title.runs[0].text, videos[0].videoId);
           } else {
               console.log('No videos found in tab');
           }
       } else {
           console.log('No videos tab content');
       }
    }
  });
