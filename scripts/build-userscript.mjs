import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [manifest, core, history, css, content] = await Promise.all(
  ['manifest.json', 'core.js', 'history.js', 'content.css', 'content.js']
    .map(file => readFile(new URL(file, root), 'utf8')),
);
const { name, version, description, content_scripts: [contentScript] } = JSON.parse(manifest);
const homepage = 'https://github.com/ljyzzZ/redfocus';
const download = 'https://raw.githubusercontent.com/ljyzzZ/redfocus/main/userscript/redfocus.user.js';
const metadata = [
  ['name', name],
  ['namespace', homepage],
  ['version', version],
  ['description', description],
  ['author', 'ljyzzZ'],
  ['license', 'MIT'],
  ...contentScript.matches.map(match => ['match', match]),
  ['run-at', 'document-start'],
  ['noframes'],
  ...['GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_registerMenuCommand', 'unsafeWindow']
    .map(grant => ['grant', grant]),
  ['homepageURL', homepage],
  ['supportURL', homepage + '/issues'],
  ['downloadURL', download],
  ['updateURL', download],
].map(([key, value]) => '// @' + (value === undefined ? key : key.padEnd(14) + value));

function injectStyle(css) {
  function insert() {
    if (!document.documentElement) return false;
    if (!document.getElementById('xhf-style')) {
      const style = document.createElement('style');
      style.id = 'xhf-style';
      style.textContent = css;
      (document.head || document.documentElement).append(style);
    }
    return true;
  }

  if (insert()) return;
  // 部分管理器在 HTML 根节点出现前就运行 document-start 脚本。
  const observer = new MutationObserver(() => {
    if (insert()) observer.disconnect();
  });
  observer.observe(document, { childList: true });
}

function createStorage(defaults) {
  const keys = Object.keys(defaults);
  const prefix = 'redfocus:userscript:v1:';
  const listeners = new Set();
  let values = {};
  let siteStorage;
  let useGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function'
    && typeof GM_addValueChangeListener === 'function';

  function publish(patch) {
    const changes = {};
    for (const [key, newValue] of Object.entries(patch)) {
      if (newValue === values[key]) continue;
      const oldValue = values[key];
      if (newValue === undefined) delete values[key];
      else values[key] = newValue;
      changes[key] = {
        ...(oldValue === undefined ? {} : { oldValue }),
        ...(newValue === undefined ? {} : { newValue }),
      };
    }
    if (Object.keys(changes).length) {
      for (const listener of listeners) listener(changes, 'local');
    }
  }

  if (useGM) {
    try {
      for (const key of keys) {
        const value = GM_getValue(key);
        if (typeof value === 'boolean') values[key] = value;
        GM_addValueChangeListener(key, (_key, _oldValue, newValue, remote) => {
          if (useGM && remote !== false) {
            publish({ [key]: typeof newValue === 'boolean' ? newValue : undefined });
          }
        });
      }
    } catch {
      useGM = false;
      values = {};
    }
  }

  function decode(value) {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  }

  if (!useGM) {
    try {
      siteStorage = window.localStorage;
      for (const key of keys) {
        const value = decode(siteStorage.getItem(prefix + key));
        if (value !== undefined) values[key] = value;
      }
    } catch {
      // 站点存储被禁用时，在当前页内保留设置。
    }
    window.addEventListener('storage', event => {
      if (event.storageArea !== siteStorage) return;
      if (event.key === null) {
        publish(Object.fromEntries(keys.map(key => [key, undefined])));
        return;
      }
      const key = keys.find(key => prefix + key === event.key);
      if (key) publish({ [key]: decode(event.newValue) });
    });
  }

  async function get(query = null) {
    if (query === null) return { ...values };
    const withDefaults = typeof query === 'object' && !Array.isArray(query);
    const requested = withDefaults ? Object.keys(query) : [].concat(query);
    return Object.fromEntries(requested.flatMap(key => {
      if (Object.hasOwn(values, key)) return [[key, values[key]]];
      return withDefaults ? [[key, query[key]]] : [];
    }));
  }

  async function set(patch) {
    const writes = [];
    for (const [key, value] of Object.entries(patch)) {
      if (useGM) writes.push(GM_setValue(key, value));
      else {
        try {
          siteStorage?.setItem(prefix + key, JSON.stringify(value));
        } catch {
          // 即使无法持久化，页内按钮仍可用。
        }
      }
    }
    if (writes.some(write => typeof write?.then === 'function')) await Promise.all(writes);
    publish(patch);
  }

  return {
    initial: { ...defaults, ...values },
    getCurrent: key => values[key] ?? defaults[key],
    storage: {
      local: { get, set },
      onChanged: {
        addListener: listener => { listeners.add(listener); },
        removeListener: listener => { listeners.delete(listener); },
        hasListener: listener => listeners.has(listener),
      },
    },
  };
}

function patchPageHistory(pageWindow, runPatch) {
  const prototype = pageWindow.History.prototype;
  // 先复用同一份 patch，再把生成的方法公开给 Firefox 的页面世界。
  const patched = Object.create(prototype);
  runPatch(pageWindow, { prototype: patched }, pageWindow.location, pageWindow.Event);
  for (const [name, method] of Object.entries(patched)) {
    prototype[name] = pageWindow !== window && typeof exportFunction === 'function'
      ? exportFunction(method, pageWindow)
      : method;
  }
}

function registerMenus(defaults, { storage, getCurrent }) {
  if (typeof GM_registerMenuCommand !== 'function') return;
  const labels = {
    enabled: '专注模式',
    blockSearch: '屏蔽热词与搜索推荐',
    collapseSidebar: '侧边栏收起到左下角',
  };
  for (const key of Object.keys(defaults)) {
    GM_registerMenuCommand(labels[key], () =>
      storage.local.set({ [key]: !getCurrent(key) }).catch(() => {}));
  }
}

const script = `// ==UserScript==
${metadata.join('\n')}
// ==/UserScript==

// 由 node scripts/build-userscript.mjs 生成。请编辑源文件。
(() => {
'use strict';

${injectStyle}
injectStyle(${JSON.stringify(css)});

const shared = {};
((globalThis, module) => {
${core.trimEnd()}
})(shared, undefined);
const { XhsFocus } = shared;

${createStorage}
const adapter = createStorage(XhsFocus.defaults);
const chrome = { storage: adapter.storage };
// 用已保存的偏好初始化同源内容脚本的同步镜像。
let mirror = JSON.stringify(adapter.initial);
const localStorage = {
  getItem: () => mirror,
  setItem: (_key, value) => { mirror = value; },
};

${patchPageHistory}
const pageWindow = typeof unsafeWindow === 'undefined' ? window : unsafeWindow || window;
patchPageHistory(pageWindow, (window, History, location, Event) => {
${history.trimEnd()}
});

${content.trimEnd()}

${registerMenus}
registerMenus(XhsFocus.defaults, adapter);
})();
`;

await mkdir(new URL('userscript/', root), { recursive: true });
await writeFile(new URL('userscript/redfocus.user.js', root), script);
console.log('userscript/redfocus.user.js (' + Buffer.byteLength(script) + ' bytes)');
