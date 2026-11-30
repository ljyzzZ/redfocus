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
