function registerMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "sendToMongoDB",
      title: "Send to Moodboard",
      contexts: ["image", "video", "page"]
    });
  });
}

registerMenu();                               // when service-worker loads
chrome.runtime.onInstalled.addListener(registerMenu);
chrome.runtime.onStartup.addListener(registerMenu);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const timestamp = new Date().toISOString();
  let   mediaUrl  = info.srcUrl || info.pageUrl;
  let   mediaType = "media";
  let   linkUrl   = null;                       // ← anchor only when screenshot

  if (!info.srcUrl) {                           // right-click on the page
    if (/youtube\.com|youtu\.be/.test(info.pageUrl)) {
      mediaType = "youtube";                    // embed YT, no anchor
    } else {
      mediaType = "screenshot";                 // screenshot of site
      mediaUrl  = await chrome.tabs.captureVisibleTab(
        tab.windowId,
        { format: "jpeg", quality: 70 }
      );
      linkUrl = info.pageUrl;                   // anchor for screenshot only
    }
  } else {                                      // right-click on image / video
    mediaType = /youtube\.com|youtu\.be/.test(mediaUrl) ? "youtube" : "media";
    // linkUrl stays null → no anchor
  }

  try {
    const body = {
      imageUrl:      mediaUrl,
      dateImageAdded:timestamp,
      type:          mediaType
    };
    if (linkUrl) body.pageUrl = linkUrl;        // send only when needed

    const res = await fetch(
      "https://beforreal-jwyoip568-aidans-projects-e5f3f09f.vercel.app/add-image",
      {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body:JSON.stringify(body)
      }
    );

    chrome.notifications.create({
      type:"basic",
      iconUrl:"flag.png",
      title: res.ok ? "Saved!" : "Error",
      message: res.ok ? "Sent to your moodboard ✅" : "Could not add to moodboard ❌"
    });
  } catch (e) {
    chrome.notifications.create({
      type:"basic",
      iconUrl:"flag.png",
      title:"Error",
      message:"Could not add to moodboard ❌"
    });
  }
});
