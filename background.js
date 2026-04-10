// background.js
chrome.runtime.onInstalled.addListener(() => {
  console.log("ChatGPT to PDF extension installed");
});

// Listen for print completion messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "printComplete") {
    if (request.printWindowId) {
      chrome.windows.remove(request.printWindowId);
    }
  }
});