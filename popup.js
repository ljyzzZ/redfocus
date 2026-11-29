(() => {
  'use strict';

  const inputs = Object.keys(XhsFocus.defaults).map(id => document.getElementById(id));
  const status = document.getElementById('status');
  const settings = XhsFocus.bindSettings(chrome.storage, () => null, current => {
    for (const input of inputs) input.checked = current[input.id];
  });

  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  for (const input of inputs) {
    input.addEventListener('change', async () => {
      input.disabled = true;
      showStatus('');
      try {
        await settings.set(input.id, input.checked);
      } catch {
        showStatus('设置保存失败，请重试。');
      } finally {
        input.disabled = false;
      }
    });
  }

  settings.start().then(() => {
    for (const input of inputs) input.disabled = false;
  }).catch(() => showStatus('暂时无法读取设置。'));
})();
