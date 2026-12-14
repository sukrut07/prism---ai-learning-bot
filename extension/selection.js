chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({id: 'prism', title: 'Study selection in PRISM', contexts: ['selection']});
});
chrome.contextMenus.onClicked.addListener(async info => {
  if (info.menuItemId !== 'prism' || !info.selectionText) return;
  const { origin } = await chrome.storage.local.get({origin:'http://127.0.0.1:5173'});
  const url = new URL('/workspace', origin);
  url.hash = new URLSearchParams({clip:info.selectionText.trim().slice(0,2000)}).toString();
  chrome.tabs.create({url:url.href});
});
