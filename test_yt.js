fetch('https://www.youtube.com/@kopofficiai')
  .then(res => res.text())
  .then(html => {
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if(match) {
       const data = JSON.parse(match[1]);
       
       // Traverse to find videos
       const tabs = data.contents?.twoColumnBrowseResultsRenderer?.tabs;
       if (!tabs) return console.log('no tabs');
       
       let latestVideo = null;
       for(const tab of tabs) {
           if (tab.tabRenderer?.content?.richGridRenderer) {
              const contents = tab.tabRenderer.content.richGridRenderer.contents;
              for(const item of contents) {
                  const video = item.richItemRenderer?.content?.videoRenderer;
                  if (video) {
                      console.log('Video:', video.title.runs[0].text, video.videoId);
                  }
              }
           }
       }
    } else {
        console.log('No ytInitialData');
    }
  });
