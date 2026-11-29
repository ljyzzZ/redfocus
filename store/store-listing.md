# RedFocus 商店文案与审核资料

`v1.0.0` 的名称与简短描述由当前 ZIP 的 `manifest.json` 提供。Chrome 与 Edge 的多语言商店页面依赖 ZIP 声明的语言。本包使用固定的中文名称与简短描述，中文为本次上架的主文案，英文文案可用于英文审核、GitHub 或将来增加清单本地化时使用。在后台有独立输入框的字段，可直接复制相应文案。 [Chrome 商店本地化说明](https://developer.chrome.com/docs/webstore/cws-dashboard-listing#localize-your-listing) · [Edge 商店字段说明](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension#step-7-enter-store-listing-details-for-each-language)

## 简体中文

**名称**

RedFocus - 小红书极简搜索专注模式

**简短描述（53 字符）**

将小红书首页变为无推荐流的极简搜索页，屏蔽热词与猜你想搜，侧边栏收起至左下角。纯本地样式增强，零数据收集。

**详细描述**

RedFocus 将小红书网页的首页改为极简搜索页。关闭推荐流后，首页只留下居中的原生搜索和左下角的操作条。你可以从搜索开始，直接找自己想看的内容。

• 专注首页。收起首页的推荐卡片、分类栏与浮动快捷按钮。浅色与深色主题跟随系统设置。专注首页适用于小红书网页版的首页和发现页，也可在同一 Chrome 个人资料下安装的小红书桌面网页应用中使用。

• 搜索降噪。屏蔽搜索框的轮播热词与「猜你想搜」推荐，保留小红书网站已有的搜索历史。输入关键词后仍可使用网站原生联想和搜索提交。

• 随时切换。点左下角的「原版」或「专注」即可切换首页；点「菜单」可展开收起的导航抽屉。扩展设置提供专注模式、搜索降噪和侧边栏折叠三个开关。

RedFocus 是独立开源扩展，与小红书无隶属关系。它在浏览器本地保存三个开关，不收集用户数据。商店配图使用虚构的示例内容。

**分类建议**

Chrome 选「生产力」下的「工作流程与规划」（Workflow & Planning），Edge 优先选「生产力」（Productivity），以后台的可选分类为准。

**搜索关键词**

小红书搜索、专注模式、极简首页、搜索降噪、隐藏推荐流。Edge 有搜索词字段时逐项填写。Chrome 用自然措辞写入描述。

## English

**Name**

RedFocus - Minimal Search for Xiaohongshu

**Short description (123 characters)**

A minimal Xiaohongshu search homepage. Hide the feed, trending terms, and suggestions. Local-only, with no data collection.

**Detailed description**

RedFocus turns the Xiaohongshu web homepage into a minimal place to search. It hides the recommendation feed and puts the site’s native search box in the center, so you can start with the topic you came to find.

• A focused homepage. Hide recommendation cards, category navigation, and floating shortcuts from the homepage. The layout follows your system’s light or dark theme and also works in the Xiaohongshu desktop web app installed in the same Chrome profile.

• A quieter search box. Hide rotating trending terms and suggested searches while keeping the history section already provided by the site. The site’s native autocomplete and search submission work when you type.

• Switching and navigation. Use the bottom-left controls to switch between Original (原版) and Focus (专注), or open the navigation drawer with Menu (菜单). The RedFocus popup has three switches for Focus mode, search suggestions, and sidebar collapse.

RedFocus is an independent, open-source extension and is not affiliated with Xiaohongshu. It saves three preferences locally and collects no user data. Store illustrations use fictional examples.

**Suggested categories**

Chrome: Productivity → Workflow & Planning. Edge: Productivity, if offered in Partner Center.

**Search terms**

Xiaohongshu search, focus mode, minimal homepage, hide trending searches, hide recommendation feed.

## Chrome / Edge 隐私与权限审核

打开 Chrome 的 **Privacy practices** 或 Edge 的 **Privacy**，使用下面的对应模板。 [Chrome 隐私字段](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) · [Edge 隐私字段](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension#step-6-enter-privacy-information)

| 字段 / Field | 简体中文 | English |
| --- | --- | --- |
| Single Purpose Description | RedFocus 的单一用途是在小红书网页上提供更专注的搜索体验。它将首页改为极简搜索页，隐藏轮播热词和搜索推荐，并提供切回原版和打开站点导航的控件。 | RedFocus has one purpose: to provide a focused search experience on the Xiaohongshu website. It simplifies the homepage, hides trending terms and suggested searches, and provides controls to restore the original layout or open site navigation. |
| Permission Justification · `storage` | `storage` 用于在 `chrome.storage.local` 保存专注模式、搜索降噪与侧边栏折叠三个布尔型偏好，并在设置弹窗和站点页面之间同步开关。站点 `localStorage` 只镜像这三个值，用于首屏布局。 | The `storage` permission saves three booleans in `chrome.storage.local`: Focus mode, hiding trending terms and suggested searches, and collapsing the sidebar. It keeps settings consistent between the popup and matching pages. Site `localStorage` mirrors these same values for the initial layout. |
| Host / Content Script Match | 内容脚本仅匹配 `https://www.xiaohongshu.com/*`，在首页首屏应用布局，并识别站点单页应用的路由变化，以便在进入或离开首页时切换样式。清单没有额外的 `host_permissions`。 | Content scripts match only `https://www.xiaohongshu.com/*`. They apply the initial layout and detect navigation within the site’s single-page app, allowing the extension to update the layout as users enter or leave the homepage. The manifest declares no additional `host_permissions`. |
| Remote Code | 选择「否」。扩展运行逻辑随 ZIP 提供，不下载或执行远程托管代码。 | Select **No**. All extension logic ships inside the ZIP. The extension never downloads or executes remotely hosted code. |
| Privacy Policy URL | 填写 [RedFocus 隐私政策](https://github.com/ljyzzZ/redfocus/blob/main/PRIVACY.md)。 | Enter the [RedFocus privacy policy URL](https://github.com/ljyzzZ/redfocus/blob/main/PRIVACY.md). |

### 数据收集勾选 / Data collection

两家商店的数据类别均留空。若后台以总开关询问是否收集用户数据，选择「否」。确认后勾选后台要求的合规认证项，认证项与数据收集类别是不同的字段。 / Leave all collection categories unchecked in both stores. Select **No** if asked whether you collect any user data. Review and check the required policy certifications separately.

| 数据类别 / Data category | Chrome / Edge |
| --- | --- |
| 个人身份信息 / Personally identifiable information | 不勾选 / Unchecked |
| 健康信息 / Health information | 不勾选 / Unchecked |
| 财务及支付信息 / Financial and payment information | 不勾选 / Unchecked |
| 身份验证信息与 Cookie / Authentication information and cookies | 不勾选 / Unchecked |
| 个人通信 / Personal communications | 不勾选 / Unchecked |
| 位置 / Location | 不勾选 / Unchecked |
| 网页历史记录 / Web history | 不勾选 / Unchecked |
| 用户活动 / User activity | 不勾选 / Unchecked |
| 网站内容和搜索内容 / Website and search content | 不勾选 / Unchecked |

### 审核测试说明 / Certification testing notes

**简体中文**

刷新 `https://www.xiaohongshu.com/explore`。默认开启专注模式，检查首页是否显示居中的搜索框以及左下角的「菜单」「原版」「专注」。选择「原版」确认恢复推荐流，再选「专注」。点击空搜索框：如当前站点会话已有历史，原生历史区保留，「猜你想搜」隐藏。点击「菜单」检查侧边栏抽屉，再按 Esc 关闭。打开浏览器工具栏上的 RedFocus Popup 核对三个开关。扩展无自建账号或登录要求，站点自己的登录提示按站点流程处理。

**English**

Reload `https://www.xiaohongshu.com/explore` with the extension installed. Focus is enabled by default. Check the centered search box and the bottom-left controls. Select 原版 (Original) to restore the feed, then select 专注 (Focus). Click the empty search box. Existing native history appears when the site session has any, and the suggested-search section is hidden. Click 菜单 (Menu) to open the navigation drawer and press Esc to close it. Open the RedFocus toolbar popup to review the three settings. The extension has no account of its own. The website’s usual sign-in prompts may still appear.

## 三渠道发布清单

### 发布前

1. 发布 [GitHub 仓库](https://github.com/ljyzzZ/redfocus) 的默认分支 `main` 后，在未登录状态打开[隐私政策](https://github.com/ljyzzZ/redfocus/blob/main/PRIVACY.md)，核对可读性。
2. 在项目根目录运行 `node --test`、`node scripts/package.mjs` 和 `unzip -l dist/redfocus-v1.0.0.zip`。确认 `manifest.json` 位于 ZIP 根层，且仅有 11 个运行时文件。
3. 用离线包解压加载并按审核测试说明复核。确保可复现时提供必要的站点条件和步骤。切勿在公开描述、附件或截图中放入真实账号信息、Cookie 或搜索历史。

| 后台素材 | Chrome Web Store | Microsoft Edge Add-ons |
| --- | --- | --- |
| 扩展图标 | ZIP 内的 `icons/icon128.png` | [icon-300.png](assets/icon-300.png)，300 × 300 |
| 截图，按建议顺序上传 | [前后对比](assets/screenshot-1-before-after.png)、[搜索历史](assets/screenshot-2-search-history.png)、[深色设置](assets/screenshot-3-controls-dark.png)，各 1280 × 800 | 同一套 PNG |
| 小宣传图 | [440 × 280 PNG](assets/promo-tile-440x280.png) | 同一张 PNG |
| 动图 | [演示 GIF](assets/demo-preview.gif) 用于 GitHub README 或社交媒体 | 同左 |

### Microsoft Edge Add-ons

1. 用 Microsoft 账户注册 Edge 扩展开发者。注册费为零。中国大陆用户可先尝试直连 [Edge 外接程序商店](https://microsoftedge.microsoft.com/addons/) 和 [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview)，实际访问视网络与账户地区而定。 [Microsoft 注册说明](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/create-dev-account)
2. 在 Edge 扩展页面新建项目，上传 `dist/redfocus-v1.0.0.zip`。在 Availability 选择可见性与市场。
3. 在 Properties 选择分类与支持方式，在 Privacy 填单一用途、权限、远程代码、数据使用与公开隐私政策 URL。
4. 在 Store listings 填详细描述和可用的搜索词字段，上传 300 × 300 图标、三张截图和小宣传图。
5. 在 Certification notes 粘贴审核测试说明，核对发布信息后提交认证。通过后查看实际商店页并回填 README。 [Microsoft 发布说明](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)

### Chrome Web Store

1. 登录 [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole/)，注册后支付一次性 US$5 开发者注册费，以页面账单为准。启用 Google 账号两步验证。 [Chrome 注册说明](https://developer.chrome.com/docs/webstore/register) · [Chromium 费用公告](https://blog.chromium.org/2020/03/new-developer-dashboard-and.html)
2. 新建项目并上传同一个 ZIP，确认 Package 页读取到正确的版本、品牌和图标。
3. 在 Store listing 选择简体中文和分类，粘贴详细描述，上传三张截图和小宣传图。填写公开仓库或支持入口。
4. 完成 Privacy practices、Distribution 以及必要的 Test instructions。发行范围按目标用户选择。
5. 提交审核。需要协调三渠道时间时选择审核通过后手动发布，通过后核对实际商店页并回填 README。 [Chrome 发布说明](https://developer.chrome.com/docs/webstore/publish)

### GitHub Releases

1. 在 GitHub 创建公开仓库，用 Git 推送源码、MIT License、隐私政策与商店媒体。公开隐私政策链接可先于商店审核准备完成。
2. 在 Releases 创建草稿，从包含发布代码的分支或提交创建 `v1.0.0` 标签，Release 标题填 `RedFocus v1.0.0`。
3. 上传实际生成的 `dist/redfocus-v1.0.0.zip` 作为独立 Release Asset。在发行说明注明「下载 ZIP、解压、开启开发者模式、加载包含 manifest.json 的目录」。用户应选择这个附件，GitHub 自动生成的 Source code ZIP 是源码快照。
4. 核对标签、附件和说明再发布。从公开页面下载附件并确认可解压。两家商店页面上线后补 README 的商店链接。 [GitHub Releases 官方说明](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

### 常见拒审点

- **品牌** · 保持 RedFocus 为品牌主体。小红书为兼容站点名称，勿使用「官方」「授权」或站点商标作为扩展图标。
- **Chrome 图标** · 当前 ZIP 沿用现有 128 × 128 图标，四边各留 4 像素。Chrome 的方形图标指南建议图形为 96 × 96，四边各留 16 像素。若审核要求调整，在保持图案的基础上增加透明留白。 [Chrome 图标指南](https://developer.chrome.com/docs/webstore/images#icon)
- **权限与隐私** · 对唯一站点的内容脚本匹配作出说明，权限、远程代码选择、数据勾选与公开隐私政策保持一致。
- **商店媒体** · 使用与功能一致的界面示意图和虚构示例，上传要求尺寸的静态素材，并保持文案和搜索词与功能相关。
- **审核复现** · 说明已有搜索历史时才会出现历史区。更新重提时提高 manifest 的版本号，重新生成 ZIP。
