# RedFocus 隐私政策 / Privacy Policy

## 简体中文

RedFocus 仅在 `https://www.xiaohongshu.com/*` 上调整网页布局和搜索建议的显示。扩展与油猴脚本均不收集、不存储、不传输任何个人身份信息、Cookie、浏览记录或搜索内容，不包含统计埋点或广告，不向外部服务发起网络请求，也不向第三方分享用户数据。

扩展仅在浏览器的 `chrome.storage.local` 中保存三个布尔设置：专注模式、屏蔽热词与搜索推荐、收起侧边栏。为让首页在首屏应用设置，同样的三个值会镜像到小红书站点的 `localStorage`，键名为 `xhs-focus:settings:v1`。油猴脚本将这三个设置保存在脚本管理器的本地存储中。管理器缺少所需的存储或同步接口时，使用站点 `localStorage` 中以 `redfocus:userscript:v1:` 开头的键。

搜索框、输入联想和已有的搜索历史由小红书网站提供和管理。RedFocus 仅检查输入框是否为空，用于控制推荐区的显示。它保留网站原有的搜索历史区域，不读取或复制其中的搜索词，也不会代替网站提交搜索请求。页面照常加载网站自己的资源，包括 RedFocus 复用的页面 Logo。

RedFocus 开源，可在 GitHub 审查源代码或通过仓库联系维护者。仓库地址为 <https://github.com/ljyzzZ/redfocus>。

## English

RedFocus only adjusts the layout and visibility of search suggestions on `https://www.xiaohongshu.com/*`. The extension and the userscript do not collect, store, or transmit personally identifiable information, cookies, browsing history, or search content. Neither version contains analytics or ads, makes requests to external services, or shares user data with third parties.

The extension saves three boolean preferences in the browser’s `chrome.storage.local`: Focus mode, hide trending terms and suggested searches, and collapse the sidebar. The same three values are mirrored to the site’s `localStorage` under `xhs-focus:settings:v1` so the homepage can apply them on first paint. The userscript stores the same three preferences in the script manager’s local storage and falls back to the site’s `localStorage` with keys prefixed by `redfocus:userscript:v1:` if the manager lacks the required storage or change notification APIs.

Xiaohongshu manages its search box, autocomplete, and existing search history. RedFocus only checks whether the search box is empty to decide when to hide recommendations. It leaves the site’s history section visible, does not read or copy the search terms it contains, and does not submit searches on the site’s behalf. The page continues to load its own resources, including the existing logo that RedFocus reuses.

RedFocus is open source. You can audit the code or contact the maintainers through the GitHub repository at <https://github.com/ljyzzZ/redfocus>.
