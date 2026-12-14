const field = document.querySelector('input');
chrome.storage.local.get({origin:'http://127.0.0.1:5173'}).then(({origin}) => {field.value=origin});
document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const url = new URL(field.value);
  const local = url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !local) {
    document.querySelector('[role=status]').textContent='Use HTTPS or your local development address.';
    return;
  }
  await chrome.storage.local.set({origin:url.origin});
  document.querySelector('[role=status]').textContent='Selections will open at '+url.origin;
};
