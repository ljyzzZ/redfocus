# RedFocus

**打开小红书，直接搜索。** RedFocus 是 GitHub 上的开源项目。电脑端把小红书网页版变成极简搜索页，手机端用系统快捷入口直达官方 App 的搜索页。

![原版推荐流与 RedFocus 极简搜索首页对比](store/assets/screenshot-1-before-after.png)

![演示如何打开原生搜索历史、侧边栏，以及切换原版和专注模式](store/assets/demo-preview.gif)

## 电脑端安装（两种方式任选）

### 方式一 · 油猴脚本（推荐，自动更新）

1. Chrome、Edge、Firefox 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/get-it/)。Safari 可用 Tampermonkey 或 [Stay](https://github.com/shenruisi/Stay/blob/main/README-EN.md)。
2. [一键安装 RedFocus](https://raw.githubusercontent.com/ljyzzZ/redfocus/main/userscript/redfocus.user.js)，在脚本管理器里确认安装。
3. 打开或刷新 [小红书网页版](https://www.xiaohongshu.com/)。脚本管理器会按其更新设置检查 GitHub 上的新版本，三个开关在管理器的 RedFocus 菜单中。

### 方式二 · GitHub 离线扩展（无需油猴）

1. 在 [GitHub Releases](https://github.com/ljyzzZ/redfocus/releases/latest) 下载 `redfocus-v1.0.1.zip` 并解压。
2. 在 Chrome 打开 `chrome://extensions/`，在 Edge 打开 `edge://extensions/`，开启「开发者模式」。
3. 点击「加载已解压的扩展程序」，选中包含 `manifest.json` 的目录，再刷新小红书。请保留解压目录。

### 配合 Chrome / Edge 添加桌面 App（PWA）

1. 在已启用 RedFocus 的浏览器个人资料里打开小红书网页版。
2. 点击页面左下角 **「≡ 更多」→「访问方式」→「添加小红书到桌面」**，按弹窗确认即可生成独立桌面快捷方式（PWA）。如果未看到该入口，也可通过 Chrome 地址栏安装图标或「⋮ → 投放、保存和分享 → 将网页安装为应用」（Edge 为「⋯ → 应用 → 将此站点安装为应用」）完成添加。 [Chrome 帮助](https://support.google.com/chrome/answer/9658361) · [Edge 帮助](https://support.microsoft.com/en-us/edge/install-manage-or-uninstall-apps-in-microsoft-edge)
3. 从桌面或应用启动器打开小红书。独立窗口仍使用同一浏览器个人资料，左下角随时切换「原版 / 专注」。

### 与官方「小红书搜索插件」的区别

小红书网页版左下角「更多 → 访问方式」里，在「添加小红书到桌面」上方还有一个官方「小红书搜索插件」，两者定位不同，可按使用习惯选择：

| 对比项 | 官方「小红书搜索插件」 | RedFocus |
|---|---|---|
| **浏览器新建标签页** | 默认将所有新建标签页替换为小红书搜索页（适合习惯新标签页直接搜小红书；如习惯新建 Google 等页面会受影响） | **保留原有新建标签页**，仅作用于 `xiaohongshu.com` 页面本身 |
| **桌面独立窗口（PWA）** | 暂不支持在 PWA 独立窗口内使用 | **同时支持桌面 PWA 独立窗口**与普通标签页 |
| **首页展示与切换** | 通过新标签页提供独立搜索入口，不改造原首页 | 直接将小红书首页变为极简搜索页，屏蔽热词与「猜你想搜」，左下角一键切回「原版」 |

## 手机端直达搜索（使用官方 App）

- **iOS** · 添加 [小红书搜索快捷指令](https://www.icloud.com/shortcuts/4638f3e89ee94720ba6e31d2a66aded7)。运行时输入关键词，直接打开小红书搜索结果页。把快捷指令添加到主屏幕或控制中心，作为日常搜索入口。
- **Android 桌面小组件** · 长按桌面空白处，打开「小组件」，选择小红书的「搜索」并添加到主屏。可以把原 App 图标收进应用抽屉。小组件是否可用取决于 App 版本和桌面启动器。
- **Android 桌面快捷方式** · 用 Shortcut Maker 或 Tasker 创建「打开 URI」的快捷方式。每次手动输入用 `xhsdiscover://search/recommend`，固定关键词用 `xhsdiscover://search/result?keyword=coffee`。中文关键词需要做 URL 编码。 [小红书官方跳转文档](https://pages.xiaohongshu.com/activity/deeplink#搜索)
- **Android 网页版** · 手机浏览器支持脚本管理器时，也可安装上面的油猴脚本。Firefox 可装 Violentmonkey，Edge Canary 与 Lemur 可按各自版本的扩展支持情况安装。 [Firefox Android 扩展页](https://addons.mozilla.org/en-US/android/addon/violentmonkey/)

## 核心功能

- **专注首页** · 收起首页和「发现」页的推荐流，居中显示原生搜索框，随系统切换浅色和深色。
- **原生搜索** · 聚焦空搜索框时屏蔽轮播热词和「猜你想搜」，保留已有搜索历史。开始输入后，可继续使用原生联想和提交方式。
- **随时切换** · 左下角「菜单」可打开侧边栏，也可切换「原版 / 专注」。三个开关独立设置，默认开启。

## 更新与修复日志

### v1.0.1（2026-11-30）

- **修复站内打开/关闭帖子时侧边栏反复弹出与页面重排**：在搜索落地页（`/search_result`）、首页或个人页等站内页面（含桌面 PWA 窗口）打开、连续切换和关闭笔记弹层时，持续保留侧边栏收起与热词屏蔽状态，避免底层页面频繁重排；直接打开独立笔记链接时仍保留完整原生布局。
- **修复「专注 → 原版」切换后瀑布流图层重叠**：专注首页隐藏瀑布流时改为保留布局盒测量，防止冷启动卡片坐标归零导致切回原版后重叠。
- **完善桌面版指引与方案对比**：在文档与配图中补充小红书左下角「更多 → 访问方式 → 添加小红书到桌面」的 PWA 安装入口，以及与官方「小红书搜索插件」的中性差异对比。

### v1.0.0（2026-11-29）

- 首个开源版本上线，提供浏览器离线扩展与同源油猴脚本（支持自动更新）。
- 实现首页零闪烁极简居中搜索、原版一体化搜索展开、屏蔽轮播热词与「猜你想搜」、深浅色模式自适应、左下角「菜单｜原版 · 专注」控制条，以及 iOS / Android 手机端直达搜索方案。

## 隐私

RedFocus 只在本地保存三个开关，不收集数据、无埋点。搜索和搜索历史由小红书管理。预览和推广配图使用虚构示例。 [隐私政策](PRIVACY.md)

## 开发与发布

扩展可直接加载源码目录。油猴脚本复用扩展源码，无需安装 npm 依赖。使用 Node.js 22.2 或更高版本，在项目根目录运行：

```sh
node scripts/build-userscript.mjs
node --test
node scripts/package.mjs
```

生成的脚本位于 `userscript/redfocus.user.js`。发布新版时更新 `manifest.json` 的版本号，重新生成脚本并提交。扩展包位于 `dist/redfocus-v<version>.zip`。 [发布指南](store/store-listing.md)

## 许可证

RedFocus 是小红书网页的独立增强项目。 [MIT License](LICENSE) © 2026 RedFocus Contributors。
