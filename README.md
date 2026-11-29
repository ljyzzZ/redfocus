# RedFocus

**把小红书首页变成极简搜索页。** 收起推荐流，屏蔽轮播热词和「猜你想搜」，保留原生搜索与搜索历史。RedFocus 是独立的[开源扩展](https://github.com/ljyzzZ/redfocus)，采用原生 Manifest V3，无构建步骤和外部 npm 依赖。

![RedFocus 示意图，左侧为原版推荐流，右侧为极简搜索首页](store/assets/screenshot-1-before-after.png)

## 核心功能

- **专注首页** · 在小红书首页和「发现」页收起推荐流、分类栏和快捷按钮，居中显示原生搜索框，随系统切换浅色和深色。
- **搜索降噪** · 聚焦空搜索框时保留站点已有的搜索历史。输入关键词后，站点原有的联想和提交方式仍可使用。
- **一键切换** · 左下角可打开「菜单」和切换「原版 / 专注」。扩展 Popup 提供专注模式、搜索降噪、侧边栏折叠三个开关，默认开启。

![RedFocus 演示，从原版推荐流切到专注首页，依次打开搜索历史与侧边栏](store/assets/demo-preview.gif)

宣传图与动图使用虚构页面内容和示例搜索词。

## 安装

| 渠道 | 入口 |
| --- | --- |
| Microsoft Edge Add-ons | [商店链接待补](#商店链接待补) |
| Chrome Web Store | [商店链接待补](#商店链接待补) |
| GitHub Releases | [下载 `redfocus-v1.0.0.zip`](https://github.com/ljyzzZ/redfocus/releases/download/v1.0.0/redfocus-v1.0.0.zip) |

### 商店链接待补

商店页面上线后将在这里更新安装链接。现在可以用源码目录或离线 ZIP 在支持 MV3 的桌面浏览器中安装，Chrome 最低版本为 111。

### 开发者模式与离线 ZIP

1. 下载 Releases 中的 `redfocus-v1.0.0.zip` 并解压，或克隆仓库并使用仓库根目录。
2. 在 Chrome 打开 `chrome://extensions/`，在 Edge 打开 `edge://extensions/`，开启「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择直接包含 `manifest.json` 的目录。
4. 在同一浏览器个人资料中刷新小红书首页。安装后请保留解压目录，浏览器会从该目录加载扩展。

## 搭配 Chrome PWA 桌面版

1. 在同一个 Chrome 个人资料中安装 RedFocus，打开 [小红书首页](https://www.xiaohongshu.com/)。
2. 在 Chrome 的「⋮」菜单中选择「投放、保存和分享」→「将网页安装为应用」。如果地址栏显示安装图标，也可以从那里安装。菜单措辞随 Chrome 版本和语言而异。 [Chrome 网页应用帮助](https://support.google.com/chrome/answer/9658361)
3. 从应用启动器打开小红书桌面窗口。已安装的 PWA 可刷新，或关闭后重新打开。
4. 在窗口左下角切换「原版 / 专注」或打开「菜单」。当 PWA 窗口没有扩展工具栏时，在同一 Chrome 个人资料的普通浏览器窗口打开 RedFocus Popup，设置会同步到网页。

PWA 仍按小红书网页的方式联网和登录。

## 隐私

RedFocus 不收集用户数据。扩展仅在浏览器本地保存三个布尔偏好，无埋点和扩展自带广告，不向扩展开发者或第三方服务发送数据。搜索历史由小红书网站管理。详见 [中英双语隐私政策](PRIVACY.md)。

## 开发与发布

使用 Node.js 22.2 或更高版本。在项目根目录执行以下命令。

```sh
node --test
node scripts/package.mjs
```

发布包输出到 `dist/redfocus-v<version>.zip`。商店文案、素材与上架步骤见 [发布指南](store/store-listing.md)。

## 许可证

[MIT License](LICENSE) © 2026 RedFocus Contributors。RedFocus 为小红书网页提供独立增强，与小红书无隶属关系。
