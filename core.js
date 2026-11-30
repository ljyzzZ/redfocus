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
