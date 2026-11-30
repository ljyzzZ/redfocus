'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const test = require('node:test');
const { Script, runInNewContext } = require('node:vm');
const { crc32, inflateRawSync, inflateSync } = require('node:zlib');

const {
  defaults, classifyRoute, viewState, bindSettings, setPlaceholderLock, searchSectionType,
  searchNodesToHide, drawerOnEvent,
} = require('../core');
const root = join(__dirname, '..');
const userscriptPath = 'userscript/redfocus.user.js';
const userscriptSources = ['manifest.json', 'core.js', 'history.js', 'content.css', 'content.js'];

test('Manifest V3 使用最小权限、限定站点并完整引用打包文件', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+(\.\d+){0,3}$/);
  assert.equal(manifest.name, 'RedFocus - 小红书极简搜索专注模式');
  assert.equal(manifest.short_name, 'RedFocus');
  assert.equal(manifest.description, '将小红书首页变为无推荐流的极简搜索页，屏蔽热词与猜你想搜，侧边栏收起至左下角。纯本地样式增强，零数据收集。');
  assert.ok([...manifest.description].length <= 132);
  assert.equal(manifest.action.default_title, manifest.name);
  assert.equal(manifest.minimum_chrome_version, '111');
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.background, undefined);
  assert.equal(manifest.content_scripts.length, 2);
  const [isolated, main] = manifest.content_scripts;
  assert.equal(isolated.world ?? 'ISOLATED', 'ISOLATED');
  assert.deepEqual(isolated.js, ['core.js', 'content.js']);
  assert.deepEqual(isolated.css, ['content.css']);
  assert.equal(main.world, 'MAIN');
  assert.deepEqual(main.js, ['history.js']);
  for (const script of manifest.content_scripts) {
    assert.deepEqual(script.matches, ['https://www.xiaohongshu.com/*']);
    assert.equal(script.run_at, 'document_start');
  }

  const popupPath = manifest.action.default_popup;
  const popup = readFileSync(join(root, popupPath), 'utf8');
  assert.match(popup, /<title>RedFocus<\/title>/);
  assert.match(popup, /<h1>RedFocus<\/h1>/);
  const resources = [
    popupPath, ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon),
    ...manifest.content_scripts.flatMap(script => [...script.js, ...(script.css || [])]),
    ...[...popup.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(([, file]) => file),
  ];
  for (const file of resources) {
    assert.ok(statSync(join(root, file)).isFile(), file);
    if (file.endsWith('.js')) new Script(readFileSync(join(root, file), 'utf8'));
  }
  for (const id of Object.keys(defaults)) assert.match(popup, new RegExp('id="' + id + '"'));
});

test('三张 PNG 图标有合法头和可解压的完整 RGBA 像素', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.action.default_icon, manifest.icons);
  assert.deepEqual(Object.keys(manifest.icons), ['16', '48', '128']);
  for (const [name, file] of Object.entries(manifest.icons)) {
    const data = readFileSync(join(root, file));
    const size = Number(name);
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(data.subarray(12, 16).toString(), 'IHDR');
    assert.equal(data.readUInt32BE(16), size);
    assert.equal(data.readUInt32BE(20), size);
    assert.equal(data[24], 8);
    assert.equal(data[25], 6);
    const chunks = [];
    for (let offset = 8; offset < data.length;) {
      const length = data.readUInt32BE(offset);
      const type = data.subarray(offset + 4, offset + 8).toString();
      if (type === 'IDAT') chunks.push(data.subarray(offset + 8, offset + length + 8));
      offset += length + 12;
    }
    assert.equal(data.subarray(-8, -4).toString(), 'IEND');
    const pixels = inflateSync(Buffer.concat(chunks));
    assert.equal(pixels.length, size * (size * 4 + 1));
    assert.ok(pixels.some(value => value > 0));
  }
});

test('发布文档齐全，两种商店简短描述均在 132 字符以内', () => {
  for (const file of ['LICENSE', 'PRIVACY.md', 'store/store-listing.md']) {
    assert.ok(readFileSync(join(root, file), 'utf8').trim().length > 0, file);
  }
  const listing = readFileSync(join(root, 'store/store-listing.md'), 'utf8');
  const descriptions = [...listing.matchAll(/\*\*(?:简短描述|Short description) *[（(](\d+) (?:字符|characters)[）)]\*\*\r?\n\r?\n([^\r\n]+)/g)];
  assert.equal(descriptions.length, 2);
  for (const [, declaredLength, description] of descriptions) {
    const length = [...description].length;
    assert.equal(length, Number(declaredLength));
    assert.ok(length <= 132);
  }
  const license = readFileSync(join(root, 'LICENSE'), 'utf8').trim();
  assert.ok(readFileSync(join(root, 'popup.html'), 'utf8').includes(license));
});

test('五张商店 PNG 尺寸精确，演示 GIF 具有合法头且小于 1.5 MB', () => {
  const assets = join(root, 'store', 'assets');
  for (const [file, width, height] of [
    ['icon-300.png', 300, 300],
    ['screenshot-1-before-after.png', 1280, 800],
    ['screenshot-2-search-history.png', 1280, 800],
    ['screenshot-3-controls-dark.png', 1280, 800],
    ['promo-tile-440x280.png', 440, 280],
  ]) {
    const data = readFileSync(join(assets, file));
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
    assert.equal(data.readUInt32BE(8), 13, file);
    assert.equal(data.subarray(12, 16).toString(), 'IHDR', file);
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [width, height], file);
    assert.equal(data.subarray(-8, -4).toString(), 'IEND', file);
  }
  const gif = readFileSync(join(assets, 'demo-preview.gif'));
  assert.match(gif.subarray(0, 6).toString(), /^GIF8[79]a$/);
  assert.ok(gif.readUInt16LE(6) > 0 && gif.readUInt16LE(8) > 0);
  assert.equal(gif.at(-1), 0x3b);
  assert.ok(gif.length <= 1_500_000);
});

test('小红书文案包含双平台方案，五张竖版 PNG 均为 1242 × 1656', () => {
  const promo = join(root, 'promo', 'xhs');
  const copy = readFileSync(join(promo, 'post-copy.md'), 'utf8');
  assert.ok(copy.includes('https://www.icloud.com/shortcuts/4638f3e89ee94720ba6e31d2a66aded7'));
  assert.match(copy, /Android.*搜索.*小组件.*Shortcut Maker.*Tasker/);
  const titles = [...copy.matchAll(/^\d+\. (.+)$/gm)].map(([, title]) => title);
  assert.equal(titles.length, 3);
  assert.ok(titles.every(title => [...title].length <= 20));
  for (const file of [
    '01-cover.png', '02-desktop-search.png', '03-controls-dark.png', '04-desktop-setup.png', '05-mobile-tips.png',
  ]) {
    const data = readFileSync(join(promo, 'images', file));
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
    assert.equal(data.readUInt32BE(8), 13, file);
    assert.equal(data.subarray(12, 16).toString(), 'IHDR', file);
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [1242, 1656], file);
    assert.equal(data.subarray(-8, -4).toString(), 'IEND', file);
  }
});

test('从扩展源码生成可安装、可更新且语法正确的单文件油猴脚本', t => {
  const fixture = mkdtempSync(join(tmpdir(), 'redfocus-userscript-'));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const build = 'scripts/build-userscript.mjs';
  mkdirSync(join(fixture, 'scripts'));
  for (const file of [...userscriptSources, build]) cpSync(join(root, file), join(fixture, file));
  const target = join(fixture, userscriptPath);
  execFileSync(process.execPath, [join(fixture, build)], { cwd: tmpdir() });
  execFileSync(process.execPath, ['--check', target]);
  const script = readFileSync(target, 'utf8');
  assert.equal(script, readFileSync(join(root, userscriptPath), 'utf8'), '提交的脚本与最新源码同步');
  const [, header] = script.match(/^\/\/ ==UserScript==\n([\s\S]+?)\n\/\/ ==\/UserScript==\n/);
  const tags = [...header.matchAll(/^\/\/ @(\S+)[ \t]+(.+)$/gm)];
  const values = key => tags.filter(([, name]) => name === key).map(([, , value]) => value);
  const { name, description, version } = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  const repo = 'https://github.com/ljyzzZ/redfocus';
  const direct = 'https://raw.githubusercontent.com/ljyzzZ/redfocus/main/' + userscriptPath;
  for (const [key, value] of Object.entries({
    name, version, description, namespace: repo, author: 'ljyzzZ', license: 'MIT',
    match: 'https://www.xiaohongshu.com/*', 'run-at': 'document-start',
    homepageURL: repo, supportURL: repo + '/issues', downloadURL: direct, updateURL: direct,
  })) assert.deepEqual(values(key), [value], key);
  assert.deepEqual(values('grant'), [
    'GM_getValue', 'GM_setValue', 'GM_addValueChangeListener', 'GM_registerMenuCommand', 'unsafeWindow',
  ]);
  for (const source of ['core.js', 'history.js', 'content.js']) {
    assert.ok(script.includes(readFileSync(join(root, source), 'utf8').trimEnd()), source);
  }
});

test('一键打包仅包含 11 个运行时文件，并保持文件内容完整', () => {
  const files = [
    'manifest.json', 'core.js', 'history.js', 'content.js', 'content.css',
    'popup.html', 'popup.js', 'popup.css', 'icons/icon16.png', 'icons/icon48.png', 'icons/icon128.png',
  ];
  const fixture = mkdtempSync(join(tmpdir(), 'redfocus-package-'));
  try {
    for (const file of [...files, 'scripts/package.mjs']) {
      const target = join(fixture, file);
      mkdirSync(dirname(target), { recursive: true });
      cpSync(join(root, file), target);
    }
    for (const file of [
      userscriptPath, 'scripts/build-userscript.mjs', 'promo/xhs/post-copy.md', 'promo/xhs/images/01-cover.png',
      'tests/example.js', 'store/example.md', 'dist/old.zip', 'README.md', 'PRIVACY.md', 'LICENSE', '.hidden',
    ]) {
      const target = join(fixture, file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, 'exclude this file');
    }
    const { version } = JSON.parse(readFileSync(join(fixture, 'manifest.json'), 'utf8'));
    const filename = `redfocus-v${version}.zip`;
    const output = execFileSync(process.execPath, [join(fixture, 'scripts/package.mjs')], { cwd: tmpdir(), encoding: 'utf8' });
    assert.ok(output.includes(filename));
    const zip = readFileSync(join(fixture, 'dist', filename));
    const end = zip.length - 22;
    assert.equal(zip.readUInt32LE(end), 0x06054b50);
    assert.equal(zip.readUInt16LE(end + 10), files.length);
    const start = zip.readUInt32LE(end + 16);
    assert.equal(start + zip.readUInt32LE(end + 12), end);
    const found = [];
    let localEnd = 0;
    for (let pos = start; pos < end;) {
      assert.equal(zip.readUInt32LE(pos), 0x02014b50);
      const checksum = zip.readUInt32LE(pos + 16);
      const compressedLength = zip.readUInt32LE(pos + 20);
      const centralNameLength = zip.readUInt16LE(pos + 28);
      const name = zip.subarray(pos + 46, pos + 46 + centralNameLength).toString();
      assert.ok(files.includes(name), name);
      found.push(name);

      const local = zip.readUInt32LE(pos + 42);
      assert.equal(local, localEnd);
      assert.equal(zip.readUInt32LE(local), 0x04034b50);
      const localNameLength = zip.readUInt16LE(local + 26);
      const nameEnd = local + 30 + localNameLength;
      assert.equal(zip.subarray(local + 30, nameEnd).toString(), name);
      const dataStart = nameEnd + zip.readUInt16LE(local + 28);
      localEnd = dataStart + compressedLength;
      const data = inflateRawSync(zip.subarray(dataStart, localEnd));
      assert.equal(crc32(data), checksum, name);
      assert.deepEqual(data, readFileSync(join(fixture, name)), name);
      pos += 46 + centralNameLength + zip.readUInt16LE(pos + 30) + zip.readUInt16LE(pos + 32);
      assert.ok(pos <= end);
    }
    assert.equal(localEnd, start);
    assert.deepEqual(found.sort(), files.sort());
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test('按 pathname 区分首页、搜索、笔记与其余路由', () => {
  const routes = {
    '/': 'home',
    '/explore': 'home',
    '/explore?m_source=pwa': 'home',
    '/explore/?foo=bar#test': 'home',
    '/explore/67890abc': 'note',
    '/discovery/item/67890abc': 'note',
    '/search_result?keyword=咖啡': 'search',
    '/search_result/extra': 'search',
    '/search_result_other': 'other',
    '/user/profile/123': 'other',
    '/notification': 'other',
  };
  for (const [url, expected] of Object.entries(routes)) assert.equal(classifyRoute(url), expected, url);
});

test('笔记弹层保留来源页的专注布局，独立笔记使用完整原生布局', () => {
  const initial = { home: true, homeNote: false, folded: true, drawer: false, searchMuted: true };
  const native = { home: false, homeNote: false, folded: false, drawer: false, searchMuted: false };
  const off = { ...defaults, enabled: false };
  for (const origin of ['home', 'search', 'other']) {
    assert.deepEqual(viewState(defaults, origin, null, false), { ...initial, home: origin === 'home' });
    assert.deepEqual(viewState(defaults, 'note', origin, true), {
      ...initial, home: false, homeNote: origin === 'home',
    });
    assert.deepEqual(viewState(off, origin, null, true), native);
    assert.deepEqual(viewState(off, 'note', origin, true), native);
  }
  assert.deepEqual(viewState(defaults, 'note', null, true), native);
  assert.deepEqual(viewState({ ...defaults, collapseSidebar: false }, 'note', 'search', true), {
    ...native, searchMuted: true,
  });
  assert.deepEqual(viewState({ ...defaults, blockSearch: false }, 'note', 'home', true), {
    ...native, folded: true, homeNote: true,
  });
});

test('主世界 History 补丁通知 URL 变更且保留原方法的行为', () => {
  const location = { href: 'https://www.xiaohongshu.com/explore?m_source=pwa' };
  const window = new EventTarget();
  const calls = [];
  class History {
    pushState(data, title, url) {
      calls.push({ method: 'push', data, title, receiver: this });
      location.href = url;
      return 'push-result';
    }
    replaceState(data, title, url) {
      calls.push({ method: 'replace', data, title, receiver: this });
      location.href = url;
    }
  }
  const seen = [];
  window.addEventListener('xhs-focus:location', () => seen.push(location.href));
  runInNewContext(readFileSync(join(root, 'history.js'), 'utf8'), { location, window, History, Event });
  const history = new History();
  const search = 'https://www.xiaohongshu.com/search_result?keyword=咖啡';
  const note = 'https://www.xiaohongshu.com/explore/67890abc';
  assert.equal(history.pushState({ page: 2 }, '', search), 'push-result');
  history.replaceState(null, '', search);
  history.replaceState(null, '', note);
  assert.deepEqual(seen, [search, note]);
  assert.deepEqual(calls.map(call => call.receiver), [history, history, history]);
  assert.deepEqual(calls[0].data, { page: 2 });
});

function fakeStorage(saved = {}) {
  const listeners = [];
  const data = { ...saved };
  function emit(changes, area = 'local') {
    for (const listener of listeners) listener(changes, area);
  }
  return {
    onChanged: { addListener: listener => listeners.push(listener) },
    local: {
      get: async fallbacks => ({ ...fallbacks, ...data }),
      set: async patch => {
        const changes = {};
        for (const [key, value] of Object.entries(patch)) {
          if (data[key] !== value) changes[key] = { newValue: value };
        }
        Object.assign(data, patch);
        emit(changes);
      },
    },
    emit,
  };
}

test('同步读缓存，Popup 与页内按钮双向同步并刷新缓存', async () => {
  const storage = fakeStorage({ enabled: false, blockSearch: true });
  const data = new Map([['xhs-focus:settings:v1', '{"enabled":false}']]);
  const mirror = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const page = bindSettings(storage, () => mirror, () => {});
  const popup = bindSettings(storage, () => null, () => {});
  assert.deepEqual(page.current, { ...defaults, enabled: false });
  await Promise.all([page.start(), popup.start()]);
  await popup.set('enabled', true);
  assert.equal(page.current.enabled, true);
  await Promise.all([page.set('enabled', false), popup.set('blockSearch', false)]);
  assert.deepEqual(popup.current, { ...defaults, enabled: false, blockSearch: false });
  assert.deepEqual(page.current, popup.current);
  assert.deepEqual(JSON.parse(data.get('xhs-focus:settings:v1')), popup.current);
  storage.emit({ blockSearch: { newValue: true } }, 'sync');
  assert.equal(page.current.blockSearch, false);
  storage.emit({ blockSearch: {} });
  assert.equal(page.current.blockSearch, true);
});

test('异步初始化期间收到的新配置优先，读取坏缓存和写入失败可恢复', async () => {
  const storage = fakeStorage();
  const { promise, resolve } = Promise.withResolvers();
  storage.local.get = () => promise;
  const channel = bindSettings(storage, () => ({ getItem: () => '{' }), () => {});
  assert.deepEqual(channel.current, defaults);
  const ready = channel.start();
  storage.emit({ enabled: { newValue: false } });
  resolve({ ...defaults, collapseSidebar: false });
  await ready;
  assert.deepEqual(channel.current, { ...defaults, enabled: false, collapseSidebar: false });
  storage.local.set = async () => { throw new Error('write failed'); };
  await assert.rejects(channel.set('enabled', true), /write failed/);
  assert.equal(channel.current.enabled, false);
});

test('placeholder 多次改写后仍锁定，关闭时恢复最后的原生值或空属性', () => {
  const values = new Map([['placeholder', '搜索小红书']]);
  const input = {
    getAttribute: key => values.get(key) ?? null,
    setAttribute: (key, value) => values.set(key, value),
    removeAttribute: key => values.delete(key),
  };
  const originals = new WeakMap();
  setPlaceholderLock(input, true, originals);
  assert.equal(values.get('placeholder'), '搜索你想查的内容…');
  values.set('placeholder', '今日热词');
  setPlaceholderLock(input, true, originals);
  setPlaceholderLock(input, true, originals);
  assert.equal(values.get('placeholder'), '搜索你想查的内容…');
  setPlaceholderLock(input, false, originals);
  assert.equal(values.get('placeholder'), '今日热词');
  values.delete('placeholder');
  setPlaceholderLock(input, true, originals);
  setPlaceholderLock(input, false, originals);
  assert.equal(values.has('placeholder'), false);
});

class Element {
  constructor(tag, attrs = {}, ...contents) {
    this.tag = tag;
    this.attrs = attrs;
    this.contents = contents;
    this.children = contents.filter(item => item instanceof Element);
    for (const child of this.children) child.parentElement = this;
  }

  get textContent() { return this.contents.map(item => item.textContent ?? item).join(''); }
  get firstElementChild() { return this.children[0]; }
  get nextElementSibling() {
    const siblings = this.parentElement.children;
    return siblings[siblings.indexOf(this) + 1];
  }

  matches(selectors) {
    return selectors.split(',').some(selector => {
      const value = selector.trim();
      const attr = value.match(/^\[([\w-]+)(\*?)="([^"]+)"\]$/);
      if (attr) return attr[2]
        ? this.attrs[attr[1]]?.includes(attr[3])
        : this.attrs[attr[1]] === attr[3];
      if (value.startsWith('.')) return this.attrs.class?.split(/\s+/).includes(value.slice(1));
      return this.tag === value;
    });
  }

  querySelectorAll(selectors) {
    return this.children.flatMap(node => [
      ...(node.matches(selectors) ? [node] : []), ...node.querySelectorAll(selectors),
    ]);
  }

  querySelector(selectors) { return this.querySelectorAll(selectors)[0] ?? null; }
}

test('搜索过滤按标题移除推荐分组并保护历史记录和正常联想', () => {
  const history = new Element('div', { class: 'search-history' },
    new Element('h3', {}, '历史记录'), new Element('div', {}, '之前的查询'));
  const guess = new Element('div', { class: 'recommend-words' },
    new Element('div', { class: 'title-row' },
      new Element('span', {}, '猜你想搜'), new Element('button', {}, '换一换')),
    new Element('div', {}, '热词一', '热词二'));
  const hotspot = new Element('section', {}, new Element('h3', {}, '小红书热点'),
    new Element('div', {}, '热点标题'));
  const suggestions = new Element('ul', { role: 'listbox' },
    new Element('li', { role: 'option' }, '热点'), new Element('li', { role: 'option' }, '咖啡推荐'));
  const panel = new Element('div', {}, history, guess, hotspot, suggestions);
  assert.deepEqual(searchNodesToHide(panel, false), new Set([guess, hotspot]));
  assert.deepEqual(searchNodesToHide(panel, true), new Set([guess, hotspot]));
  assert.equal(searchSectionType('大家 都在搜：刷新'), 'recommendation');
  assert.equal(searchSectionType('历史记录'), 'history');
  assert.equal(searchSectionType('咖啡热点'), null);
});

test('同级推荐标题与列表只在空输入时一起收起', () => {
  const title = new Element('div', { class: 'title' }, '大家都在搜');
  const recommendations = new Element('ul', {}, new Element('li', {}, '热词一'));
  const history = new Element('div', { class: 'title' }, '历史记录');
  const panel = new Element('div', {}, title, recommendations, history);
  assert.deepEqual(searchNodesToHide(panel, false), new Set([title, recommendations]));
  assert.deepEqual(searchNodesToHide(panel, true), new Set([title]));
});

test('有关键词时，文本恰好等于“热点”的普通联想词依然可见', () => {
  const textOnly = new Element('div', {}, '热点');
  const namedOption = new Element('div', { class: 'suggest-item-title' }, '猜你想搜');
  const panel = new Element('div', {}, textOnly, namedOption);
  assert.deepEqual(searchNodesToHide(panel, true), new Set());
});

test('宽版搜索的混合面板保留历史和输入联想，仅隐藏空输入的原生推荐分区', () => {
  const history = new Element('div', { class: 'history-section' }, '历史记录');
  const recommendation = new Element('div', { class: 'suggestion-section' },
    new Element('div', { class: 'suggestion-header' },
      new Element('span', { class: 'suggestion-title' }, '猜你想搜')),
    new Element('div', { class: 'suggestion-list' }, '热词'));
  const panel = new Element('div', { class: 'ai-dropdown-panel' },
    new Element('div', { class: 'ai-sug-history-container' }, history, recommendation));
  assert.deepEqual(searchNodesToHide(panel, false), new Set([recommendation]));
  assert.deepEqual(searchNodesToHide(panel, true), new Set());
});

test('抽屉默认关闭，按钮、外部点击、Esc 和路由变化可收起', () => {
  assert.equal(viewState(defaults, 'home', null, false).drawer, false);
  assert.equal(drawerOnEvent(false, 'toggle'), true);
  assert.equal(viewState(defaults, 'search', null, true).drawer, true);
  assert.equal(drawerOnEvent(true, 'pointer', true), true);
  for (const event of ['toggle', 'pointer', 'escape', 'route']) {
    assert.equal(drawerOnEvent(true, event, false), false, event);
  }
  assert.equal(viewState({ ...defaults, collapseSidebar: false }, 'home', null, true).drawer, false);
});

function setupContent({
  storage = fakeStorage(), sidebar: withSidebar = true, source = 'content.js', rootReady = true,
  initialPath = '/explore?m_source=pwa', extraGlobals = () => ({}),
} = {}) {
  const events = new Map();
  const classes = new Set();
  const frames = [];
  const observers = new Map();
  const cache = new Map([['xhs-focus:settings:v1', '{"enabled":true}']]);
  const location = { href: new URL(initialPath, 'https://www.xiaohongshu.com').href };
  let sidebar;
  let modal;
  let nativeLogo;
  let inputs = [];
  const makeElement = tag => ({
    tag,
    attributes: {},
    children: [],
    hidden: false,
    disabled: false,
    isConnected: true,
    visible: true,
    textContent: '',
    setAttribute(key, value) { this.attributes[key] = String(value); },
    getAttribute(key) { return this.attributes[key] ?? null; },
    removeAttribute(key) { delete this.attributes[key]; },
    append(...elements) {
      for (const element of elements) {
        const siblings = element.parentElement?.children;
        if (siblings) siblings.splice(siblings.indexOf(element), 1);
        element.parentElement = this;
        this.children.push(element);
      }
    },
    contains(element) { return this === element || this.children.some(child => child.contains(element)); },
    getBoundingClientRect() { return { width: 100, height: this.visible ? 40 : 0 }; },
    matches() { return false; },
    closest() { return null; },
    focus() { document.activeElement = this; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    click() { if (!this.disabled) this.on_click?.(); },
    addEventListener(name, callback) { this['on_' + name] = callback; },
  });
  if (withSidebar) sidebar = makeElement('aside');
  const html = Object.assign(makeElement('html'), {
    classList: { toggle: (name, on) => on ? classes.add(name) : classes.delete(name) },
  });
  const head = makeElement('head');
  const body = makeElement('body');
  html.append(head, body);
  const document = {
    documentElement: rootReady ? html : null,
    head: rootReady ? head : null,
    body: rootReady ? body : null,
    activeElement: null,
    createElement: makeElement,
    getElementById: id => head.children.find(node => node.id === id),
    querySelector(selector) {
      if (selector.includes('#global .side-bar')) return sidebar;
      if (selector === 'img.header-logo[src]' && nativeLogo?.getAttribute('src')) return nativeLogo;
      return null;
    },
    querySelectorAll(selector) {
      if (selector.includes('textarea#search-input-in-feeds')) return inputs;
      if (selector.includes('.note-detail-mask')) return modal ? [modal] : [];
      return [];
    },
    addEventListener: (name, listener) => events.set(name, listener),
  };
  const localStorage = {
    getItem: key => cache.get(key),
    setItem: (key, value) => cache.set(key, value),
  };
  const window = {
    location,
    localStorage,
    History: class {
      pushState(_state, _unused, path) { location.href = new URL(path, location.href).href; }
      replaceState(...args) { return this.pushState(...args); }
    },
    Event: class { constructor(type) { this.type = type; } },
    addEventListener: (name, listener) => events.set(name, listener),
    dispatchEvent: event => events.get(event.type)?.(event),
    setInterval: listener => events.set('poll', listener),
  };
  class MutationObserver {
    constructor(callback) { this.callback = callback; }
    observe(target, options) { if (target === document) observers.set(this, options); }
    disconnect() { observers.delete(this); }
  }
  runInNewContext(readFileSync(join(root, source), 'utf8'), {
    XhsFocus: require('../core'), chrome: { storage }, document, window, location, localStorage,
    URL, MutationObserver, getComputedStyle: () => ({ visibility: 'visible' }),
    requestAnimationFrame: callback => frames.push(callback),
    ...extraGlobals({ window, cache, document }),
  });
  return {
    events, classes, document, sidebar, makeElement, cache, storage, window,
    frame() { frames.shift()?.(); },
    mountRoot() {
      Object.assign(document, { documentElement: html, head, body });
      for (const [observer, options] of [...observers]) {
        if (options.childList) observer.callback([{ type: 'childList' }]);
      }
    },
    setInputs(...next) { inputs = next; },
    setModal(next) { modal = next; },
    setNativeLogo(next) { nativeLogo = next; },
    mutate(attributeName) {
      const record = attributeName ? { type: 'attributes', attributeName } : { type: 'childList' };
      for (const [observer, options] of observers) {
        if (attributeName ? options.attributeFilter?.includes(attributeName) : options.childList) {
          observer.callback([record]);
        }
      }
    },
    navigate(path, event = 'xhs-focus:location') {
      location.href = new URL(path, location.href).href;
      events.get(event)();
    },
  };
}

test('油猴脚本注入同源 CSS，三项菜单与页内按钮跨标签同步，并监听页面 History', async () => {
  const saved = new Map([['enabled', false]]);
  const subscriptions = [];
  function startTab() {
    const menus = new Map();
    const exported = [];
    const listeners = new Map();
    subscriptions.push(listeners);
    let pageHistory;
    const page = setupContent({
      source: userscriptPath,
      extraGlobals({ window }) {
        const unsafeWindow = { ...window, History: class extends window.History {} };
        pageHistory = new unsafeWindow.History();
        return {
          unsafeWindow,
          exportFunction(method, target) { exported.push(target); return method; },
          GM_getValue: key => saved.get(key),
          GM_setValue(key, value) {
            const previous = saved.get(key);
            saved.set(key, value);
            for (const tab of subscriptions) tab.get(key)?.(key, previous, value, tab !== listeners);
          },
          GM_addValueChangeListener: (key, callback) => listeners.set(key, callback),
          GM_registerMenuCommand: (label, callback) => menus.set(label, callback),
        };
      },
    });
    return { ...page, menus, pageHistory, exported };
  }

  const first = startTab();
  const second = startTab();
  assert.equal(first.exported.length, 2);
  assert.equal(first.exported[0].History, first.pageHistory.constructor);
  assert.equal(first.classes.size, 0, '首帧直接使用已保存的关闭状态');
  const style = first.document.getElementById('xhf-style');
  assert.equal(style.tag, 'style');
  assert.equal(style.textContent, readFileSync(join(root, 'content.css'), 'utf8'));
  await Promise.resolve();
  first.frame();
  second.frame();
  const labels = ['专注模式', '屏蔽热词与搜索推荐', '侧边栏收起到左下角'];
  assert.deepEqual([...first.menus.keys()], labels);
  const [toggleFocus, toggleSearch, toggleSidebar] = labels.map(label => first.menus.get(label));
  const buttons = first.document.body.children[0].children;
  const [menu, original, focus] = buttons;
  assert.deepEqual(buttons.map(button => button.textContent), ['菜单', '原版', '专注']);

  const focusChange = toggleFocus();
  assert.ok(first.classes.has('xhf-home'));
  assert.ok(second.classes.has('xhf-home'));
  await focusChange;
  const search = addSearchFixture(first);
  assert.equal(search.box.getAttribute('data-xhf-hero-search'), '');
  assert.equal(search.input.getAttribute('placeholder'), '搜索你想查的内容…');
  await toggleSearch();
  assert.equal(saved.get('blockSearch'), false);
  assert.equal(search.input.getAttribute('placeholder'), null);
  assert.equal(second.classes.has('xhf-search-muted'), false);
  await second.menus.get(labels[1])();
  assert.equal(search.input.getAttribute('placeholder'), '搜索你想查的内容…');
  assert.equal(menu.disabled, false);
  menu.click();
  assert.equal(menu.getAttribute('aria-expanded'), 'true');
  await toggleSidebar();
  assert.equal(saved.get('collapseSidebar'), false);
  assert.equal(menu.disabled, true);
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  assert.equal(second.classes.has('xhf-folded'), false);

  original.click();
  assert.equal(saved.get('enabled'), false);
  assert.equal(second.classes.size, 0);
  focus.click();
  assert.equal(saved.get('enabled'), true);
  assert.ok(second.classes.has('xhf-home'));
  first.pageHistory.pushState({}, '', '/search_result?keyword=coffee');
  assert.equal(first.classes.has('xhf-home'), false);
  first.pageHistory.replaceState({}, '', '/explore');
  assert.ok(first.classes.has('xhf-home'));
});

test('油猴缺少 GM 同步接口时使用 localStorage，并在根节点出现时注入样式', async () => {
  const prefix = 'redfocus:userscript:v1:';
  const page = setupContent({
    source: userscriptPath,
    rootReady: false,
    extraGlobals({ cache }) {
      cache.set(prefix + 'enabled', 'false');
      return {
        GM_getValue() { assert.fail('缺少同步接口时使用 localStorage'); },
        GM_setValue() { assert.fail('缺少同步接口时使用 localStorage'); },
      };
    },
  });
  assert.equal(page.document.getElementById('xhf-style'), undefined);
  page.mountRoot();
  assert.equal(page.document.head.children.length, 1);
  assert.equal(page.document.getElementById('xhf-style').tag, 'style');
  assert.equal(page.classes.size, 0);
  await Promise.resolve();
  page.frame();
  const [, original, focus] = page.document.body.children[0].children;
  focus.click();
  assert.equal(page.cache.get(prefix + 'enabled'), 'true');
  assert.ok(page.classes.has('xhf-home'));
  const storageArea = page.window.localStorage;
  storageArea.setItem(prefix + 'enabled', 'false');
  page.events.get('storage')({ storageArea, key: prefix + 'enabled', newValue: 'false' });
  assert.equal(original.getAttribute('aria-pressed'), 'true');
  assert.equal(page.classes.size, 0);
  focus.click();
  new page.window.History().pushState({}, '', '/search_result?keyword=coffee');
  assert.equal(page.classes.has('xhf-home'), false);
  assert.equal(page.classes.has('xhf-search-muted'), true);
});

test('内容脚本在配置响应前设置首页类，并接通菜单按钮、Esc 与 SPA 路由事件', async () => {
  const storage = fakeStorage();
  const { promise, resolve } = Promise.withResolvers();
  storage.local.get = () => promise;
  const page = setupContent({ storage });
  const { classes, document, events } = page;
  assert.deepEqual([...classes], ['xhf-home', 'xhf-folded', 'xhf-search-muted']);
  page.frame();
  const { children } = document.body.children[0];
  const [menu, original, focus] = children;
  assert.deepEqual(children.map(button => button.textContent), ['菜单', '原版', '专注']);
  assert.equal(menu.hidden, false);
  assert.equal(menu.disabled, false);
  assert.equal(focus.getAttribute('aria-pressed'), 'true');
  assert.equal(original.getAttribute('aria-pressed'), 'false');
  assert.equal(page.sidebar.getAttribute('data-xhf-sidebar'), '');
  const firstLink = page.makeElement('a');
  page.sidebar.append(firstLink);
  page.sidebar.querySelectorAll = () => [firstLink];
  menu.click();
  assert.ok(classes.has('xhf-drawer'));
  assert.equal(menu.getAttribute('aria-expanded'), 'true');
  assert.equal(document.activeElement, firstLink);
  events.get('pointerdown')({ target: firstLink });
  assert.equal(menu.getAttribute('aria-expanded'), 'true');
  menu.click();
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  menu.click();
  let prevented = false;
  const escape = {
    key: 'Escape', preventDefault: () => { prevented = true; }, stopPropagation() {},
  };
  page.setModal(page.makeElement('div'));
  events.get('keydown')(escape);
  assert.equal(prevented, false);
  assert.equal(menu.getAttribute('aria-expanded'), 'true');
  page.setModal(null);
  events.get('keydown')(escape);
  assert.ok(prevented);
  assert.equal(document.activeElement, menu);
  assert.equal(classes.has('xhf-drawer'), false);
  menu.click();
  events.get('pointerdown')({ target: document.body });
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  menu.click();
  page.navigate('/explore/67890abc');
  assert.deepEqual(classes, new Set(['xhf-note', 'xhf-home-note', 'xhf-folded', 'xhf-search-muted']));
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  page.navigate('/search_result?keyword=咖啡', 'popstate');
  assert.deepEqual([...classes], ['xhf-folded', 'xhf-search-muted']);
  original.click();
  assert.equal(original.getAttribute('aria-pressed'), 'true');
  assert.equal(focus.getAttribute('aria-pressed'), 'false');
  assert.equal(menu.disabled, true);
  assert.equal(menu.hidden, false);
  assert.equal(menu.title, '当前侧边栏已展开');
  menu.click();
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  assert.equal(classes.size, 0);
  resolve(defaults);
  await promise;
  assert.equal(classes.size, 0);
});

for (const [origin, initialPath] of Object.entries({
  home: '/explore?m_source=pwa',
  search: '/search_result?keyword=咖啡',
  other: '/user/profile/123',
})) {
  test(`${origin} 打开、切换和关闭笔记弹层时保持侧边栏绑定和热词屏蔽`, () => {
    const page = setupContent({ initialPath });
    page.frame();
    const { input } = addSearchFixture(page, 'search-input');
    const [menu] = page.document.body.children[0].children;
    assert.equal(page.sidebar.getAttribute('data-xhf-sidebar'), '');
    assert.equal(input.getAttribute('placeholder'), '搜索你想查的内容…');
    for (const method of ['setAttribute', 'removeAttribute']) {
      page.sidebar[method] = () => assert.fail('侧边栏应保留原绑定');
      input[method] = () => assert.fail('搜索框应保留当前 placeholder');
    }
    const pageClasses = new Set(['xhf-folded', 'xhf-search-muted']);
    const noteClasses = new Set([...pageClasses, 'xhf-note']);
    if (origin === 'home') {
      pageClasses.add('xhf-home');
      noteClasses.add('xhf-home-note');
    }

    menu.click();
    assert.equal(menu.getAttribute('aria-expanded'), 'true');
    for (const path of ['/explore/abc', '/discovery/item/def']) {
      page.navigate(path);
      assert.deepEqual(page.classes, noteClasses);
      page.frame();
      assert.deepEqual(page.classes, noteClasses);
      assert.equal(menu.getAttribute('aria-expanded'), 'false');
      assert.equal(menu.disabled, true);
    }
    page.navigate(initialPath, 'popstate');
    assert.deepEqual(page.classes, pageClasses);
    page.frame();
    assert.deepEqual(page.classes, pageClasses);
    assert.equal(menu.getAttribute('aria-expanded'), 'false');
    assert.equal(menu.disabled, false);
  });
}

test('直接打开两种独立笔记地址时保持原生布局，之后进入站内页面可正常打开弹层', () => {
  for (const initialPath of ['/explore/abc', '/discovery/item/abc']) {
    const page = setupContent({ initialPath });
    assert.deepEqual([...page.classes], ['xhf-note']);
    const { input } = addSearchFixture(page, 'search-input');
    page.navigate('/explore/def');
    page.frame();
    assert.deepEqual([...page.classes], ['xhf-note']);
    assert.equal(page.sidebar.getAttribute('data-xhf-sidebar'), null);
    assert.equal(input.getAttribute('placeholder'), null);

    page.navigate('/search_result?keyword=咖啡');
    page.frame();
    page.navigate(initialPath);
    page.frame();
    assert.deepEqual(page.classes, new Set(['xhf-note', 'xhf-folded', 'xhf-search-muted']));
  }
});

test('关闭专注模式后进入笔记弹层保持原版，在弹层内重新打开专注时恢复来源页状态', async () => {
  const page = setupContent();
  await Promise.resolve();
  page.frame();
  const { input } = addSearchFixture(page);
  await page.storage.local.set({ enabled: false });
  page.navigate('/explore/abc');
  page.frame();
  assert.deepEqual([...page.classes], ['xhf-note']);
  assert.equal(page.sidebar.getAttribute('data-xhf-sidebar'), null);
  assert.equal(input.getAttribute('placeholder'), null);

  await page.storage.local.set({ enabled: true });
  assert.deepEqual(page.classes, new Set(['xhf-note', 'xhf-home-note', 'xhf-folded', 'xhf-search-muted']));
  assert.equal(page.sidebar.getAttribute('data-xhf-sidebar'), '');
  assert.equal(input.getAttribute('placeholder'), '搜索你想查的内容…');
});

test('三个控制按钮与 Popup 和本地缓存实时联动，菜单始终保留位置', async () => {
  const page = setupContent();
  const { document, storage, classes, cache } = page;
  page.frame();
  const popupElements = Object.fromEntries([...Object.keys(defaults), 'status'].map(id =>
    [id, { ...page.makeElement('input'), id }]));
  runInNewContext(readFileSync(join(root, 'popup.js'), 'utf8'), {
    XhsFocus: require('../core'), chrome: { storage },
    document: { getElementById: id => popupElements[id] },
  });
  const buttons = document.body.children[0].children;
  const [menu, original, focus] = buttons;
  await Promise.resolve();

  original.click();
  original.click();
  assert.equal(popupElements.enabled.checked, false);
  assert.equal(JSON.parse(cache.get('xhs-focus:settings:v1')).enabled, false);
  focus.click();
  focus.click();
  assert.equal(popupElements.enabled.checked, true);
  assert.equal(focus.getAttribute('aria-pressed'), 'true');
  assert.equal(menu.disabled, false);
  menu.click();
  assert.ok(classes.has('xhf-drawer'));
  popupElements.collapseSidebar.checked = false;
  await popupElements.collapseSidebar.on_change();
  assert.equal(menu.disabled, true);
  assert.equal(menu.title, '当前侧边栏已展开');
  assert.equal(menu.hidden, false);
  assert.equal(menu.getAttribute('aria-expanded'), 'false');
  assert.ok(!classes.has('xhf-drawer'));

  popupElements.enabled.checked = false;
  await popupElements.enabled.on_change();
  assert.equal(original.getAttribute('aria-pressed'), 'true');
  assert.equal(focus.getAttribute('aria-pressed'), 'false');
  assert.deepEqual(document.body.children[0].children, buttons);
  assert.equal(JSON.parse(cache.get('xhs-focus:settings:v1')).enabled, false);

  const noSidebar = setupContent({ sidebar: false });
  noSidebar.frame();
  const [unavailable] = noSidebar.document.body.children[0].children;
  assert.equal(unavailable.disabled, true);
  assert.equal(unavailable.hidden, false);
});

function addSearchFixture(page, id = 'search-input-in-feeds') {
  const wide = id === 'search-input-in-feeds';
  const box = page.makeElement('div');
  const input = page.makeElement(wide ? 'textarea' : 'input');
  const global = page.makeElement('div');
  const container = page.makeElement('div');
  const layout = page.makeElement(wide ? 'div' : 'header');
  Object.assign(input, {
    id, value: '',
    closest(selector) {
      if (selector === '.search-area') return wide ? box : null;
      if (selector.includes('.input-box')) return box;
      return this.modal && selector.includes('.note-detail-mask') ? this.modal : null;
    },
  });
  box.append(input);
  layout.append(box);
  container.append(layout);
  global.append(container);
  page.document.body.append(global);
  page.setInputs(input);
  page.mutate();
  page.frame();
  return { input, box, ancestors: [layout, container, global] };
}


test('两种首页搜索框标记完整祖先链，切换布局、原版和路由时清理', () => {
  const page = setupContent();
  page.frame();
  const standard = addSearchFixture(page, 'search-input');
  const wide = addSearchFixture(page);
  const assertMarkers = ({ box, ancestors }, value) => {
    assert.equal(box.getAttribute('data-xhf-hero-search'), value);
    for (const node of ancestors) assert.equal(node.getAttribute('data-xhf-hero-ancestor'), value);
  };
  assertMarkers(wide, '');
  assertMarkers(standard, null);
  assert.equal(page.document.body.getAttribute('data-xhf-hero-ancestor'), null);
  assert.equal(page.document.documentElement.getAttribute('data-xhf-hero-ancestor'), null);

  const originalRect = standard.input.getBoundingClientRect;
  standard.input.getBoundingClientRect = function () {
    return wide.box.getAttribute('data-xhf-hero-search') === ''
      ? { width: 0, height: 0 }
      : originalRect.call(this);
  };
  const modal = addSearchFixture(page);
  modal.input.modal = modal.ancestors[0];
  page.setInputs(modal.input, standard.input, wide.input);
  page.mutate('class');
  page.frame();
  assertMarkers(wide, '');
  assertMarkers(modal, null);
  wide.input.visible = false;
  page.mutate('style');
  page.frame();
  assertMarkers(wide, null);
  assertMarkers(standard, '');

  const nextParent = page.makeElement('div');
  page.document.body.append(nextParent);
  nextParent.append(standard.box);
  page.mutate('class');
  page.frame();
  for (const node of standard.ancestors) assert.equal(node.getAttribute('data-xhf-hero-ancestor'), null);
  standard.ancestors = [nextParent];
  assertMarkers(standard, '');

  const [controls] = page.document.body.children;
  const [, original, focus] = controls.children;
  original.click();
  assertMarkers(standard, null);
  focus.click();
  assertMarkers(standard, '');

  for (const path of ['/search_result?keyword=咖啡', '/explore/67890abc', '/user/profile/123']) {
    page.navigate(path);
    assertMarkers(standard, null);
    page.frame();
    page.navigate('/explore');
    page.frame();
    assertMarkers(standard, '');
  }

  page.events.get('pagehide')();
  assertMarkers(standard, null);
  page.events.get('pageshow')();
  page.frame();
  assertMarkers(standard, '');
});

test('首页优先复用原生 Logo，缺失或加载失败时显示红色徽标', () => {
  const page = setupContent();
  page.frame();
  assert.deepEqual(page.document.body.children.map(node => node.id), ['xhf-controls', 'xhf-brand']);
  addSearchFixture(page);
  assert.equal(page.document.activeElement, null);
  const [, brand] = page.document.body.children;
  assert.equal(brand.getAttribute('aria-label'), '小红书');
  const [image, badge] = brand.children;
  assert.equal(badge.textContent, '小红书');
  assert.equal(badge.hidden, false);
  assert.equal(image.hidden, true);

  const logo = page.makeElement('img');
  const src = 'data:image/png;base64,c21hbGwtZml4dHVyZQ==';
  logo.setAttribute('src', src);
  page.setNativeLogo(logo);
  page.mutate('src');
  page.frame();
  assert.equal(image.tag, 'img');
  assert.equal(image.getAttribute('src'), src);
  assert.equal(image.hidden, false);
  assert.equal(badge.hidden, true);

  image.on_error();
  page.mutate('hidden');
  page.frame();
  assert.equal(image.hidden, true);
  assert.equal(badge.hidden, false);

  logo.setAttribute('src', '/assets/updated-logo.png');
  page.mutate('src');
  page.frame();
  assert.equal(image.getAttribute('src'), '/assets/updated-logo.png');
  assert.equal(image.hidden, false);
  assert.equal(badge.hidden, true);

  page.setNativeLogo(null);
  page.mutate('class');
  page.frame();
  assert.equal(image.getAttribute('src'), null);
  assert.equal(image.hidden, true);
  assert.equal(badge.hidden, false);
});

test('CSS 将搜索组件整体居中并保留原生外观和过渡', () => {
  const css = readFileSync(join(root, 'content.css'), 'utf8');
  const rule = selector => {
    const start = css.indexOf(selector + ' {');
    assert.ok(start >= 0, selector);
    return css.slice(start, css.indexOf('}', start));
  };

  const ancestors = rule('html.xhf-home [data-xhf-hero-ancestor]');
  for (const property of ['transform', 'filter', 'backdrop-filter', 'perspective', 'contain']) {
    assert.match(ancestors, new RegExp('\\n  ' + property + ': none !important;'));
  }
  assert.match(ancestors, /will-change: auto !important;/);
  const search = rule('html.xhf-home [data-xhf-hero-search]');
  assert.match(search, /position: fixed !important;/);
  assert.match(search, /inset: var\(--xhf-search-y\) auto auto 50% !important;/);
  assert.match(search, /transform: translateX\(-50%\) !important;/);
  assert.match(search, /width: var\(--xhf-search-width\) !important;/);
  assert.match(rule('#xhf-brand'), /var\(--xhf-logo-gap\)\) 50%/);
  assert.match(
    rule('html.xhf-home .search-area[data-xhf-hero-search] > .search-box-in-content'),
    /width: 100%;/,
  );
  const narrow = rule('html.xhf-home .header-dual-narrow header > .input-box:has(> #search-input)');
  assert.match(narrow, /display: block !important;/);
  const searchRules = css.replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, selector, declarations] of searchRules) {
    if (/\[data-xhf-hero-search\]/.test(selector) && !selector.includes(':has([data-xhf-hero-search])')) {
      assert.doesNotMatch(declarations, /(?:border[\w-]*|background[\w-]*|box-shadow|transition[\w-]*|animation[\w-]*|(?:min-|max-)?height|padding[\w-]*|overflow[\w-]*)\s*:/);
    }
    assert.doesNotMatch(selector, /\[data-xhf-hero-input\]|\.(?:textarea-container|single-line-row|ai-dropdown-panel|sug-container|input-button)[\w-]*/);
  }

  assert.doesNotMatch(css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)')), /\[data-xhf-hero-search\]/);
});

test('专注首页保留瀑布流测量，切回原版时恢复可见性与滚动', () => {
  const css = readFileSync(join(root, 'content.css'), 'utf8');
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  for (const feed of ['#exploreFeeds', '.feeds-container', '.feeds-content__feed-layer']) {
    const matchingRules = rules.filter(([, selector]) => selector.includes(feed));
    assert.equal(matchingRules.length, 1, feed);
    const [, selector, declarations] = matchingRules[0];
    assert.match(selector, /^\s*html:is\(\.xhf-home, \.xhf-home-note\) /);
    assert.match(declarations, /visibility: hidden !important;/);
    assert.match(declarations, /opacity: 0 !important;/);
    assert.match(declarations, /pointer-events: none !important;/);
    assert.doesNotMatch(declarations, /\b(?:display|content-visibility|contain|position|width|height|transform)\s*:/);
  }
  for (const target of ['html.xhf-home', 'html.xhf-home :is(body, #mfContainer)']) {
    const rule = rules.find(([, selector]) => selector.trim() === target);
    assert.match(rule?.[2] || '', /overflow: clip !important;/, target);
    if (target.includes('body')) assert.match(rule[2], /max-height: 100dvh;/);
  }

  const page = setupContent();
  assert.ok(page.classes.has('xhf-home'), '首次绘制前已启用隐藏规则');
  page.frame();
  const [, original, focus] = page.document.body.children[0].children;
  for (let i = 0; i < 2; i++) {
    original.click();
    assert.equal(page.classes.has('xhf-home'), false);
    assert.equal(page.classes.has('xhf-home-note'), false);
    focus.click();
    assert.equal(page.classes.has('xhf-home'), true);
  }
});

test('CSS 保留侧边抽屉和控制按钮的属性级过渡', () => {
  const css = readFileSync(join(root, 'content.css'), 'utf8');
  const rule = selector => {
    const start = css.indexOf(selector + ' {');
    assert.ok(start >= 0, selector);
    return css.slice(start, css.indexOf('}', start));
  };
  const closed = css.match(/html\.xhf-folded :is\(:where\(#global \.side-bar[^{}]+\{([^}]+)\}/)[1];
  assert.match(closed, /position: fixed !important;/);
  assert.match(closed, /opacity: 0 !important;\s+visibility: hidden !important;\s+pointer-events: none !important;/);
  assert.doesNotMatch(closed, /display:\s*none/);
  assert.match(closed, /transform: translateY\(8px\) scale\(0\.985\) !important;/);
  assert.match(closed, /transition: opacity 200ms cubic-bezier\(0\.22, 1, 0\.36, 1\), transform 220ms cubic-bezier\(0\.22, 1, 0\.36, 1\), visibility 220ms linear !important;/);
  const open = rule('html.xhf-folded.xhf-drawer [data-xhf-sidebar]');
  assert.match(open, /opacity: 1 !important;\s+visibility: visible !important;\s+pointer-events: auto !important;/);
  assert.match(open, /transform: translateY\(0\) scale\(1\) !important;/);
  const foldedContent = rule('html.xhf-folded .main-container > .main-content.with-side-bar');
  assert.match(foldedContent, /padding-left: 0 !important;\s+margin-inline: auto !important;/);
  const modalControls = rule(`body:has(:is(.note-detail-mask, .note-detail-modal):not([hidden], [aria-hidden="true"])) #xhf-controls`);
  assert.match(modalControls, /display: none;/);
  assert.match(rule('#xhf-controls'), /backdrop-filter: blur\(14px\);/);
  assert.match(rule('#xhf-controls button'), /transition: background-color 160ms ease, color 160ms ease, opacity 160ms ease, transform 120ms ease;/);
  assert.match(rule('#xhf-controls button:active:enabled'), /transform: scale\(0\.97\);/);
  assert.match(rule('@media (prefers-reduced-motion: reduce)'), /transition: none !important;/);
  assert.doesNotMatch(css, /#xhf-search-actions|transition:\s*all/);
});
