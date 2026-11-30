// ==UserScript==
// @name          RedFocus - 小红书极简搜索专注模式
// @namespace     https://github.com/ljyzzZ/redfocus
// @version       1.0.1
// @description   将小红书首页变为无推荐流的极简搜索页，屏蔽热词与猜你想搜，侧边栏收起至左下角。纯本地样式增强，零数据收集。
// @author        ljyzzZ
// @license       MIT
// @match         https://www.xiaohongshu.com/*
// @run-at        document-start
// @noframes
// @grant         GM_getValue
// @grant         GM_setValue
// @grant         GM_addValueChangeListener
// @grant         GM_registerMenuCommand
// @grant         unsafeWindow
// @homepageURL   https://github.com/ljyzzZ/redfocus
// @supportURL    https://github.com/ljyzzZ/redfocus/issues
// @downloadURL   https://raw.githubusercontent.com/ljyzzZ/redfocus/main/userscript/redfocus.user.js
// @updateURL     https://raw.githubusercontent.com/ljyzzZ/redfocus/main/userscript/redfocus.user.js
// ==/UserScript==

// 由 node scripts/build-userscript.mjs 生成。请编辑源文件。
(() => {
'use strict';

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
injectStyle(":root {\n  --xhf-page: #fafaf9;\n  --xhf-surface: #ffffff;\n  --xhf-ink: #1f1f24;\n  --xhf-muted: #6b6b76;\n  --xhf-line: rgba(24, 24, 28, 0.09);\n  --xhf-accent: #d91b38;\n  --xhf-selected: #fff0f2;\n  --xhf-hover: #f4f3f2;\n  --xhf-glass: rgb(255 255 255 / 82%);\n  --xhf-shadow: 0 6px 24px rgb(24 24 28 / 8%);\n  --xhf-left: max(18px, env(safe-area-inset-left));\n  --xhf-bottom: max(18px, env(safe-area-inset-bottom));\n  --xhf-search-y: clamp(188px, 40vh, 360px);\n  --xhf-search-width: min(560px, calc(100vw - 40px));\n  --xhf-logo-gap: 28px;\n}\n\n@media (prefers-color-scheme: dark) {\n  :root {\n    --xhf-page: #161618;\n    --xhf-surface: #202024;\n    --xhf-ink: #f3f3f5;\n    --xhf-muted: #a0a0ab;\n    --xhf-line: rgba(255, 255, 255, 0.10);\n    --xhf-accent: #ff6b81;\n    --xhf-selected: rgba(255, 36, 66, 0.16);\n    --xhf-hover: #2a2a30;\n    --xhf-glass: rgb(32 32 36 / 82%);\n    --xhf-shadow: 0 6px 24px rgb(0 0 0 / 28%);\n  }\n}\n\nhtml:is(.xhf-home, .xhf-home-note),\nhtml:is(.xhf-home, .xhf-home-note) :is(body, #app, #global, .main-container, .main-content, #mfContainer, .feeds-content) {\n  background: var(--xhf-page) !important;\n  color: var(--xhf-ink);\n}\n\nhtml.xhf-home :is(.header-container, header.mask-paper, .header-dual-narrow header) {\n  background: transparent !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n}\n\n/* 瀑布流初始化需要测量真实的卡片高度，隐藏时仍保留布局盒。 */\nhtml:is(.xhf-home, .xhf-home-note) :is(#exploreFeeds, .feeds-container, .feeds-content__feed-layer):not(\n  :is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container, #login-container, [class*=\"login\" i][class*=\"modal\" i], [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"]),\n  :is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container, #login-container, [class*=\"login\" i][class*=\"modal\" i], [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"]) *,\n  :has(:is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container, #login-container, [class*=\"login\" i][class*=\"modal\" i], [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"]))\n) {\n  visibility: hidden !important;\n  opacity: 0 !important;\n  pointer-events: none !important;\n}\n\n/* 宽版使用独立的滚动容器，标准版使用页面滚动。 */\nhtml.xhf-home {\n  overflow: clip !important;\n}\n\nhtml.xhf-home :is(body, #mfContainer) {\n  max-height: 100dvh;\n  overflow: clip !important;\n}\n\n/* 顶栏和快捷操作的隐藏规则共享原生弹层保护。 */\n:is(\n  html:is(.xhf-home, .xhf-home-note) :is(\n    .channel-container, .channel-tabs, .explore-tabs,\n    .home-recommendations, .explore-recommendations,\n    #mfContainer .xhs-ai-overlay, #mfContainer .feeds-content__overlay\n  ),\n  html.xhf-home:has([data-xhf-hero-search]) :is(header.mask-paper, .header-dual-narrow header, header:has([data-xhf-hero-search]))\n    > :not([data-xhf-hero-search], :has([data-xhf-hero-search])),\n  html.xhf-home :is(.floating-btn-sets, .back-top, .bottom-menu-ai),\n  html.xhf-folded .main-container > .bottom-menu-ai\n):not(\n  :is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container, #login-container, [class*=\"login\" i][class*=\"modal\" i], [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"]),\n  :is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container, #login-container, [class*=\"login\" i][class*=\"modal\" i], [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"]) *,\n  :has(:is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container, #login-container, [class*=\"login\" i][class*=\"modal\" i], [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"]))\n) {\n  display: none !important;\n}\n\nhtml.xhf-home-note #mfContainer > .feeds-content > .search-area {\n  visibility: hidden;\n}\n\nhtml.xhf-home [data-xhf-hero-ancestor] {\n  transform: none !important;\n  filter: none !important;\n  -webkit-backdrop-filter: none !important;\n  backdrop-filter: none !important;\n  perspective: none !important;\n  contain: none !important;\n  will-change: auto !important;\n}\n\n/* 移动整个搜索组件，保留站点输入框和面板的布局及过渡。 */\nhtml.xhf-home [data-xhf-hero-search] {\n  position: fixed !important;\n  z-index: 12 !important;\n  inset: var(--xhf-search-y) auto auto 50% !important;\n  transform: translateX(-50%) !important;\n  width: var(--xhf-search-width) !important;\n  margin: 0 !important;\n}\n\n/* 覆盖宽版的原生固定宽度和响应式缩进，内层本身已占满可用宽度。 */\nhtml.xhf-home .search-area[data-xhf-hero-search] > .search-box-in-content {\n  width: 100%;\n}\n\nhtml.xhf-search-muted [data-xhf-hide-search] {\n  display: none !important;\n}\n\n#xhf-brand {\n  display: none;\n  position: fixed;\n  z-index: 11;\n  inset: auto auto calc(100% - var(--xhf-search-y) + var(--xhf-logo-gap)) 50%;\n  transform: translateX(-50%);\n  margin: 0;\n  white-space: nowrap;\n  pointer-events: none;\n}\n\nhtml.xhf-home:has([data-xhf-hero-search]) #xhf-brand {\n  display: grid;\n  justify-items: center;\n}\n\n#xhf-brand img {\n  height: 40px;\n  width: auto;\n  border-radius: 8px;\n}\n\n#xhf-brand .xhf-brand-badge {\n  padding-inline: 12px;\n  border-radius: 10px;\n  background: #ff2442;\n  color: #fff;\n  font: 650 19px/40px system-ui, sans-serif;\n  letter-spacing: 0.02em;\n}\n\nhtml.xhf-folded .main-container > .main-content.with-side-bar {\n  padding-left: 0 !important;\n  margin-inline: auto !important;\n}\n\nhtml.xhf-folded :is(:where(#global .side-bar, .main-container > .side-bar, #app aside[role=\"navigation\"]), [data-xhf-sidebar]):not(:where(:has(\n  :is(.note-detail-mask, .note-detail-modal, .login-modal, .login-dialog, .login-mask, .login-container,\n    #login-container, [class*=\"captcha\" i], [id*=\"captcha\" i], iframe[src*=\"captcha\" i], dialog, [role=\"dialog\"], [aria-modal=\"true\"])\n))) {\n  box-sizing: border-box;\n  display: flex !important;\n  flex-direction: column;\n  position: fixed !important;\n  z-index: 36 !important;\n  inset: auto auto calc(var(--xhf-bottom) + 53px) var(--xhf-left) !important;\n  width: min(230px, calc(100vw - 36px)) !important;\n  height: auto !important;\n  min-height: 0 !important;\n  max-height: calc(100vh - 100px) !important;\n  margin: 0 !important;\n  padding: 9px !important;\n  overflow: auto !important;\n  background: var(--xhf-surface) !important;\n  color: var(--xhf-ink);\n  border: 1px solid var(--xhf-line);\n  border-radius: 17px;\n  box-shadow: var(--xhf-shadow);\n  opacity: 0 !important;\n  visibility: hidden !important;\n  pointer-events: none !important;\n  transform: translateY(8px) scale(0.985) !important;\n  transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1), visibility 220ms linear !important;\n}\n\nhtml.xhf-folded.xhf-drawer [data-xhf-sidebar] {\n  opacity: 1 !important;\n  visibility: visible !important;\n  pointer-events: auto !important;\n  transform: translateY(0) scale(1) !important;\n  /* 展开时先恢复可见性，菜单点击后可立即聚焦第一个入口。 */\n  transition-duration: 200ms, 220ms, 0ms !important;\n}\n\n#xhf-controls {\n  box-sizing: border-box;\n  position: fixed;\n  z-index: 37;\n  inset: auto auto var(--xhf-bottom) var(--xhf-left);\n  display: flex;\n  align-items: center;\n  gap: 3px;\n  padding: 4px;\n  background: var(--xhf-glass);\n  backdrop-filter: blur(14px);\n  border: 1px solid var(--xhf-line);\n  border-radius: 999px;\n  box-shadow: var(--xhf-shadow);\n  color: var(--xhf-ink);\n  font: 500 13px/1.3 system-ui, sans-serif;\n}\n\n/* 原生笔记遮罩接管交互时，让控制条退出视野。 */\nbody:has(:is(.note-detail-mask, .note-detail-modal):not([hidden], [aria-hidden=\"true\"])) #xhf-controls {\n  display: none;\n}\n\n#xhf-controls::before {\n  content: \"\";\n  order: 1;\n  width: 1px;\n  height: 18px;\n  margin-inline: 1px;\n  background: var(--xhf-line);\n}\n\n#xhf-controls button {\n  appearance: none;\n  margin: 0;\n  min-height: 34px;\n  padding: 0 12px;\n  border: 0;\n  border-radius: 999px;\n  background: transparent;\n  color: var(--xhf-muted);\n  font: inherit;\n  cursor: pointer;\n  transition: background-color 160ms ease, color 160ms ease, opacity 160ms ease, transform 120ms ease;\n}\n\n#xhf-controls button[aria-pressed] {\n  order: 2;\n}\n\n#xhf-controls button:disabled {\n  opacity: .6;\n  cursor: default;\n}\n\n#xhf-controls button:hover:enabled {\n  background: var(--xhf-hover);\n  color: var(--xhf-ink);\n}\n\n#xhf-controls button:is([aria-pressed=\"true\"], [aria-expanded=\"true\"]) {\n  background: var(--xhf-selected);\n  color: var(--xhf-accent);\n}\n\n#xhf-controls button:active:enabled {\n  transform: scale(0.97);\n}\n\n#xhf-controls button:focus-visible {\n  outline: 2px solid var(--xhf-accent);\n  outline-offset: -2px;\n}\n\n@media (max-width: 695px) {\n  html.xhf-home .header-dual-narrow header > .input-box:has(> #search-input) {\n    display: block !important;\n  }\n\n  html.xhf-home .header-dual-narrow header #search-input {\n    display: block !important;\n  }\n}\n\n@media (max-height: 480px) {\n  :root {\n    --xhf-search-y: max(108px, 40vh);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  html.xhf-folded :is(:where(#global .side-bar, .main-container > .side-bar, #app aside[role=\"navigation\"]), [data-xhf-sidebar]),\n  html.xhf-folded.xhf-drawer [data-xhf-sidebar],\n  #xhf-controls button {\n    transition: none !important;\n  }\n}\n");

const shared = {};
((globalThis, module) => {
(() => {
  'use strict';

  const defaults = Object.freeze({
    enabled: true,
    blockSearch: true,
    collapseSidebar: true,
  });
  const keys = Object.keys(defaults);
  const mirrorKey = 'xhs-focus:settings:v1';
  const neutralPlaceholder = '搜索你想查的内容…';
  const recommendationHeading = /^(?:猜你想搜|小红书热点|大家都在搜|热门搜索|热搜榜|搜索热榜|热点)(?:[·：:]?(?:换一换|刷新|实时更新|查看更多))?$/;
  const historyHeading = /^历史记录(?:[·：:]?(?:清空|删除|管理|查看更多))?$/;
  const sectionHeading = 'h1,h2,h3,h4,h5,h6,[role="heading"],[class*="title"],[class*="heading"]';
  const recommendationGroup = 'section, [role="group"], [class*="recommend"], [class*="trending"], [class*="guess"], [class*="hot-list"], [class*="hot-search"]';
  const preservedGroup = '[role="listbox"], [role="option"], [class*="history"], [class*="suggestion-list"], [class*="suggestion-item"], [class*="suggest-item"], [class*="autocomplete"], [class*="associate"]';

  function classifyRoute(url) {
    const path = new URL(url, 'https://www.xiaohongshu.com').pathname.replace(/\/+$/, '') || '/';
    if (path === '/' || path === '/explore') return 'home';
    if (/^\/search_result(?:\/|$)/.test(path)) return 'search';
    if (/^\/(?:explore|discovery\/item)\/[^/]+/.test(path)) return 'note';
    return 'other';
  }

  function viewState(settings, route, noteOrigin, drawerOpen) {
    const isNote = route === 'note';
    const focusLayout = settings.enabled && (!isNote || noteOrigin !== null);
    const folded = focusLayout && settings.collapseSidebar;
    return {
      home: focusLayout && route === 'home',
      homeNote: focusLayout && isNote && noteOrigin === 'home',
      folded,
      drawer: folded && !isNote && drawerOpen,
      searchMuted: focusLayout && settings.blockSearch,
    };
  }

  function readMirror(storage) {
    const result = { ...defaults };
    try {
      const saved = JSON.parse(storage()?.getItem(mirrorKey) || 'null');
      for (const key of keys) {
        if (typeof saved?.[key] === 'boolean') result[key] = saved[key];
      }
    } catch {
      // 出站存储受限或缓存损坏时，使用默认值完成首屏。
    }
    return result;
  }

  function bindSettings(storage, mirror, onChange) {
    let current = readMirror(mirror);
    const versions = Object.fromEntries(keys.map(key => [key, 0]));
    let lastMirrored;
    let ready;

    function publish(patch) {
      current = { ...current, ...patch };
      const serialized = JSON.stringify(current);
      if (serialized !== lastMirrored) {
        try {
          mirror()?.setItem(mirrorKey, serialized);
          lastMirrored = serialized;
        } catch {
          // chrome.storage.local 仍是配置来源。
        }
      }
      onChange(current);
    }

    function onStorageChange(changes, area) {
      if (area !== 'local') return;
      const patch = {};
      for (const key of keys) {
        if (!Object.hasOwn(changes, key)) continue;
        versions[key]++;
        const value = changes[key].newValue;
        patch[key] = typeof value === 'boolean' ? value : defaults[key];
      }
      if (Object.keys(patch).length) publish(patch);
    }

    function start() {
      if (ready) return ready;
      storage.onChanged.addListener(onStorageChange);
      const startingVersions = { ...versions };
      ready = storage.local.get(defaults).then(saved => {
        const patch = {};
        for (const key of keys) {
          if (versions[key] !== startingVersions[key]) continue;
          patch[key] = typeof saved[key] === 'boolean' ? saved[key] : defaults[key];
        }
        publish(patch);
      });
      return ready;
    }

    async function set(key, value) {
      const previous = current[key];
      const version = ++versions[key];
      publish({ [key]: value });
      try {
        await storage.local.set({ [key]: value });
      } catch (error) {
        if (versions[key] === version) publish({ [key]: previous });
        throw error;
      }
    }

    return { get current() { return current; }, start, set };
  }

  function setPlaceholderLock(input, locked, originals) {
    const value = input.getAttribute('placeholder');
    if (locked) {
      // 保存站点最近一次写入的值，关闭屏蔽时还给原生输入框。
      if (value !== neutralPlaceholder || !originals.has(input)) originals.set(input, value);
      if (value !== neutralPlaceholder) input.setAttribute('placeholder', neutralPlaceholder);
    } else if (originals.has(input)) {
      const original = originals.get(input);
      originals.delete(input);
      if (value !== neutralPlaceholder) return;
      if (original === null) input.removeAttribute('placeholder');
      else input.setAttribute('placeholder', original);
    }
  }

  function searchSectionType(text) {
    const label = text.replace(/[\s\u200b]+/g, '');
    if (recommendationHeading.test(label)) return 'recommendation';
    if (historyHeading.test(label)) return 'history';
    return null;
  }

  function searchNodesToHide(root, typing) {
    const hidden = new Set();
    const visit = node => {
      if (node.matches('.ai-sug-history-container')) {
        // 宽版共用历史容器，空输入时只收起带推荐标题的分区。
        if (typing) return;
        for (const section of node.children) {
          if (section.matches('.suggestion-section')
            && searchSectionType(section.querySelector('.suggestion-title')?.textContent || '') === 'recommendation') {
            hidden.add(section);
          }
        }
        return;
      }
      if (node.matches('svg, style, script, template, button, a, input, textarea') || node.matches(preservedGroup)) {
        return;
      }

      const label = node.textContent || '';
      const isHeading = searchSectionType(label) === 'recommendation'
        && !Array.from(node.children).some(child => searchSectionType(child.textContent || '') === 'recommendation');
      if (!isHeading) {
        for (const child of node.children) visit(child);
        return;
      }

      // 优先隐藏独立分区。标题与列表是同级时，只处理空输入下紧跟的列表。
      let heading = node;
      while (heading.parentElement !== root
        && searchSectionType(heading.parentElement?.textContent || '') === 'recommendation') {
        heading = heading.parentElement;
      }
      const group = heading.parentElement;
      if (typing && !node.matches(sectionHeading) && !heading.matches(sectionHeading)
        && !group?.matches(recommendationGroup)) return;
      const hasPreservedContent = element => element.matches(preservedGroup)
        || Boolean(element.querySelector(preservedGroup))
        || Array.from(element.querySelectorAll(sectionHeading)).some(item => searchSectionType(item.textContent || '') === 'history');
      if (group && group !== root && !hasPreservedContent(group)) {
        const standaloneGroup = group.matches(recommendationGroup)
          || (!typing && group.firstElementChild === heading && group.children.length <= 3
            && !Array.from(group.children).some(child => child !== heading && searchSectionType(child.textContent || '')));
        if (standaloneGroup) {
          hidden.add(group);
          return;
        }
      }
      hidden.add(heading);
      if (typing) return;
      const next = heading.nextElementSibling;
      if (next && !searchSectionType(next.textContent || '') && !hasPreservedContent(next)
        && !next.matches(sectionHeading)) {
        hidden.add(next);
      }
    };
    for (const child of root.children) visit(child);
    return hidden;
  }

  function drawerOnEvent(open, event, inside) {
    if (event === 'toggle') return !open;
    if (event === 'escape' || event === 'route' || (event === 'pointer' && !inside)) return false;
    return open;
  }

  const api = {
    defaults, classifyRoute, viewState, bindSettings, setPlaceholderLock, searchSectionType,
    searchNodesToHide, drawerOnEvent,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.XhsFocus = api;
})();
})(shared, undefined);
const { XhsFocus } = shared;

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
const adapter = createStorage(XhsFocus.defaults);
const chrome = { storage: adapter.storage };
// 用已保存的偏好初始化同源内容脚本的同步镜像。
let mirror = JSON.stringify(adapter.initial);
const localStorage = {
  getItem: () => mirror,
  setItem: (_key, value) => { mirror = value; },
};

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
const pageWindow = typeof unsafeWindow === 'undefined' ? window : unsafeWindow || window;
patchPageHistory(pageWindow, (window, History, location, Event) => {
(() => {
  'use strict';

  // Vue 运行在页面的主世界，隔离世界里的 History 补丁收不到它的调用。
  for (const method of ['pushState', 'replaceState']) {
    const original = History.prototype[method];
    History.prototype[method] = function (...args) {
      const previousUrl = location.href;
      const result = Reflect.apply(original, this, args);
      if (location.href !== previousUrl) {
        window.dispatchEvent(new Event('xhs-focus:location'));
      }
      return result;
    };
  }
})();
});

(() => {
  'use strict';

  const {
    classifyRoute, viewState, bindSettings, setPlaceholderLock, searchNodesToHide, drawerOnEvent,
  } = XhsFocus;
  const inputSelectors = [
    '#search-input:is(input, textarea)', 'textarea#search-input-in-feeds',
    'input.search-input', '.search-input :is(input, textarea)',
    ':is(.search-area, .search-container, .search-wrapper, header) input[type="search"]',
    ':is(.search-area, .search-container, .search-wrapper, [role="search"]) :is(input[type="text"], input:not([type]), textarea)',
  ].join(', ');
  const searchBoxSelector = '.search-area, .search-container, .search-wrapper, .search-box, .input-box, [role="search"]';
  const searchPanelSelector = [
    '.search-suggest', '.search-suggest-container', '.search-suggestion', '.search-suggestions',
    '.search-dropdown', '.search-dropdown-container', '.search-dropdown-panel', '.ai-dropdown-panel',
    '.search-popover', '.search-panel',
    '.search-recommend-container', '.search-history-container', '[role="listbox"]',
  ].join(', ');
  const sidebarSelector = '#global .side-bar, .main-container > .side-bar, #app aside[role="navigation"]';
  const modalSelector = [
    '.note-detail-mask', '.note-detail-modal', '.login-modal', '.login-dialog', '.login-mask',
    '.login-container', '#login-container', '.captcha-modal', '.captcha-dialog', '#captcha-container',
    '[class*="captcha" i]:is([class*="modal" i], [class*="mask" i])', '[id*="captcha" i]',
    'iframe[src*="captcha" i]', '[class*="login" i][class*="modal" i]',
    'dialog[open]', '[role="dialog"]', '[aria-modal="true"]',
  ].join(', ');

  let href = location.href;
  let route = classifyRoute(href);
  let noteOrigin = null;
  let drawerOpen = false;
  let frame = 0;
  let sidebar;
  let heroSearch;
  let heroAncestors = new Set();
  let brandImage;
  let brandBadge;
  let controls;
  let menuButton;
  let originalButton;
  let focusButton;
  let view;
  let trackedInputs = new Set();
  let hiddenSearchNodes = new Set();
  const originalPlaceholders = new WeakMap();
  const placeholderObserver = new MutationObserver(records => {
    if (!view.searchMuted) return;
    for (const { target } of records) {
      if (trackedInputs.has(target)) setPlaceholderLock(target, true, originalPlaceholders);
    }
  });

  const settings = bindSettings(chrome.storage, () => localStorage, () => {
    renderState();
    refresh();
  });

  function renderState() {
    if (!sidebar) drawerOpen = false;
    view = viewState(settings.current, route, noteOrigin, drawerOpen);
    if (!view.folded) drawerOpen = false;
    if (!view.home) setHero(null);
    const root = document.documentElement;
    if (!root) return;
    root.classList.toggle('xhf-home', view.home);
    root.classList.toggle('xhf-note', route === 'note');
    root.classList.toggle('xhf-home-note', view.homeNote);
    root.classList.toggle('xhf-folded', view.folded);
    root.classList.toggle('xhf-drawer', view.drawer);
    root.classList.toggle('xhf-search-muted', view.searchMuted);
    if (controls) {
      const sidebarUnavailable = !view.folded || !sidebar;
      menuButton.disabled = route === 'note' || sidebarUnavailable;
      menuButton.title = sidebarUnavailable ? '当前侧边栏已展开' : '';
      menuButton.setAttribute('aria-expanded', String(view.drawer));
      originalButton.setAttribute('aria-pressed', String(!settings.current.enabled));
      focusButton.setAttribute('aria-pressed', String(settings.current.enabled));
    }
  }

  function isVisible(element) {
    const { width, height } = element.getBoundingClientRect();
    return width > 0 && height > 0 && getComputedStyle(element).visibility === 'visible';
  }

  function hasVisibleModal() {
    return Array.from(document.querySelectorAll(modalSelector)).some(modal =>
      !modal.closest('[hidden], [aria-hidden="true"]') && isVisible(modal));
  }

  function findSearchBox(input) {
    return input.closest('.search-area') || input.closest(searchBoxSelector) || input;
  }

  function setHero(input) {
    const next = input ? findSearchBox(input) : null;
    if (heroSearch !== next) {
      heroSearch?.removeAttribute('data-xhf-hero-search');
      heroSearch = next;
      heroSearch?.setAttribute('data-xhf-hero-search', '');
    }
    const nextAncestors = new Set();
    for (let node = next?.parentElement; node && node !== document.body && node !== document.documentElement;
      node = node.parentElement) {
      if (!node.matches(modalSelector)) nextAncestors.add(node);
    }
    for (const node of heroAncestors) {
      if (!nextAncestors.has(node)) node.removeAttribute('data-xhf-hero-ancestor');
    }
    for (const node of nextAncestors) {
      if (!heroAncestors.has(node)) node.setAttribute('data-xhf-hero-ancestor', '');
    }
    heroAncestors = nextAncestors;
  }

  function findSidebar() {
    const known = document.querySelector(sidebarSelector);
    if (known) return known;
    for (const candidate of document.querySelectorAll('#app :is(aside, nav, [class*="side-bar"])')) {
      if (candidate.matches('.with-side-bar, .main-content') || candidate.closest(modalSelector)) continue;
      if (candidate.querySelector('a[href^="/explore"]') && candidate.querySelector('a[href^="/notification"]')) {
        return candidate;
      }
    }
    return null;
  }

  function setDrawer(next, restoreFocus = false) {
    if (next === drawerOpen || (next && (route === 'note' || !view.folded || !sidebar))) return;
    drawerOpen = next;
    renderState();
    if (next && sidebar) {
      const firstLink = Array.from(sidebar.querySelectorAll('a[href], button, [tabindex="0"]')).find(isVisible);
      firstLink?.focus({ preventScroll: true });
    }
    if (restoreFocus) menuButton?.focus({ preventScroll: true });
  }

  function makeControls() {
    if (!document.body) return;
    if (controls?.isConnected) return;
    const container = document.createElement('div');
    container.id = 'xhf-controls';
    container.setAttribute('role', 'group');
    container.setAttribute('aria-label', '小红书专注模式');
    menuButton = makeButton('菜单', () => setDrawer(drawerOnEvent(drawerOpen, 'toggle')));
    originalButton = makeButton('原版', () => settings.set('enabled', false).catch(() => {}));
    focusButton = makeButton('专注', () => settings.set('enabled', true).catch(() => {}));
    container.append(menuButton, originalButton, focusButton);
    controls = container;

    const brand = document.createElement('h1');
    brand.id = 'xhf-brand';
    brand.setAttribute('aria-label', '小红书');
    const image = document.createElement('img');
    image.alt = '';
    image.hidden = true;
    const badge = document.createElement('span');
    badge.className = 'xhf-brand-badge';
    badge.textContent = '小红书';
    badge.setAttribute('aria-hidden', 'true');
    image.addEventListener('error', () => {
      image.hidden = true;
      badge.hidden = false;
    });
    brand.append(image, badge);
    brandImage = image;
    brandBadge = badge;
    document.body.append(container, brand);
    renderState();
  }

  function makeButton(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    return button;
  }

  function updateBrand() {
    const src = document.querySelector('img.header-logo[src]')?.getAttribute('src')?.trim() || '';
    if ((brandImage.getAttribute('src') || '') === src) return;
    if (src) brandImage.setAttribute('src', src);
    else brandImage.removeAttribute('src');
    brandImage.hidden = !src;
    brandBadge.hidden = Boolean(src);
  }

  function updatePlaceholders(inputs) {
    const next = new Set(view.searchMuted ? inputs : []);
    if (trackedInputs.size !== next.size || [...trackedInputs].some(input => !next.has(input))) {
      placeholderObserver.disconnect();
      for (const input of trackedInputs) {
        if (!next.has(input)) setPlaceholderLock(input, false, originalPlaceholders);
      }
      trackedInputs = next;
      for (const input of trackedInputs) {
        setPlaceholderLock(input, true, originalPlaceholders);
        placeholderObserver.observe(input, { attributes: true, attributeFilter: ['placeholder'] });
      }
    }
  }

  function updateSearchPanels(inputs) {
    const panels = new Map();
    if (view.searchMuted) {
      for (const input of inputs.filter(isVisible)) {
        const typing = Boolean(input.value.trim());
        const box = findSearchBox(input);
        if (box !== input) panels.set(box, typing);
        for (const attribute of ['aria-controls', 'aria-owns']) {
          for (const id of (input.getAttribute(attribute) || '').split(/\s+/).filter(Boolean)) {
            const panel = document.getElementById(id);
            if (panel && !panel.closest(modalSelector)) panels.set(panel, typing);
          }
        }
        // 站点可能把搜索浮层渲染在输入框容器外，按搜索专用结构回退。
        if (document.activeElement === input) {
          for (const panel of document.querySelectorAll(searchPanelSelector)) {
            if (!panel.closest(modalSelector)) panels.set(panel, typing);
          }
        }
      }
    }
    const next = new Set();
    for (const [panel, typing] of panels) {
      for (const node of searchNodesToHide(panel, typing)) {
        if (!node.closest(modalSelector) && !node.querySelector(modalSelector + ', input, textarea')) next.add(node);
      }
    }
    for (const node of hiddenSearchNodes) {
      if (!next.has(node)) node.removeAttribute('data-xhf-hide-search');
    }
    for (const node of next) {
      if (!hiddenSearchNodes.has(node)) node.setAttribute('data-xhf-hide-search', '');
    }
    hiddenSearchNodes = next;
  }

  function refresh() {
    makeControls();
    if (view.folded || sidebar) {
      const nextSidebar = view.folded ? findSidebar() : null;
      if (sidebar !== nextSidebar) {
        sidebar?.removeAttribute('data-xhf-sidebar');
        sidebar = nextSidebar;
        sidebar?.setAttribute('data-xhf-sidebar', '');
        renderState();
      }
    }

    const inputs = view.home || view.searchMuted
      ? Array.from(document.querySelectorAll(inputSelectors)).filter(input => !input.closest(modalSelector))
      : [];
    let visibleInputs = view.home ? inputs.filter(isVisible) : [];
    if (heroSearch && !visibleInputs.length) {
      // 宽版卸载或隐藏时，先恢复原顶栏，才能测到标准版搜索框。
      setHero(null);
      visibleInputs = inputs.filter(isVisible);
    }
    const primaryInput = visibleInputs.find(input => input.id === 'search-input-in-feeds') || visibleInputs[0];
    setHero(primaryInput);
    if (primaryInput && brandImage) updateBrand();
    updatePlaceholders(inputs);
    updateSearchPanels(inputs);
  }

  function scheduleRefresh() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      refresh();
    });
  }

  function syncRoute() {
    const nextHref = location.href;
    if (href === nextHref) return;
    href = nextHref;
    const next = classifyRoute(href);
    if (next !== 'note') noteOrigin = null;
    else if (route !== 'note') noteOrigin = route;
    route = next;
    drawerOpen = drawerOnEvent(drawerOpen, 'route');
    renderState();
    scheduleRefresh();
  }

  // 在等 chrome.storage.local 之前用同步缓存更新根节点，静态 CSS 可先隐藏推荐流。
  renderState();
  settings.start().catch(() => {});
  function maintainRootClasses() {
    const root = document.documentElement;
    if (!root) return;
    rootObserver.disconnect();
    renderState();
    rootObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  const rootObserver = new MutationObserver(maintainRootClasses);
  if (document.documentElement) maintainRootClasses();
  else rootObserver.observe(document, { childList: true });

  window.addEventListener('xhs-focus:location', syncRoute);
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('pagehide', () => setHero(null));
  window.addEventListener('pageshow', () => {
    syncRoute();
    scheduleRefresh();
  });
  window.addEventListener('resize', scheduleRefresh);
  window.setInterval(syncRoute, 400);
  document.addEventListener('DOMContentLoaded', scheduleRefresh, { once: true });
  document.addEventListener('visibilitychange', scheduleRefresh);
  document.addEventListener('focusin', scheduleRefresh);
  document.addEventListener('focusout', scheduleRefresh);
  document.addEventListener('input', event => {
    if (trackedInputs.has(event.target)) scheduleRefresh();
  });
  document.addEventListener('pointerdown', event => {
    if (!drawerOpen) return;
    const inside = controls?.contains(event.target) || sidebar?.contains(event.target);
    setDrawer(drawerOnEvent(drawerOpen, 'pointer', inside));
  }, true);
  document.addEventListener('keydown', event => {
    if (!drawerOpen || event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
    if (hasVisibleModal()) return;
    setDrawer(drawerOnEvent(drawerOpen, 'escape'), true);
    event.preventDefault();
    event.stopPropagation();
  }, true);
  new MutationObserver(records => {
    if (view.home || records.some(record => record.type !== 'attributes')) scheduleRefresh();
  }).observe(document, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['class', 'style', 'src', 'hidden', 'aria-hidden', 'aria-modal', 'open', 'role'],
  });
  scheduleRefresh();
})();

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
registerMenus(XhsFocus.defaults, adapter);
})();
