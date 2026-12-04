# 站主访问统计

本站 GoatCounter 接入代码位于 `assets/js/analytics.js`，已配置 `https://bbsh.goatcounter.com/count`。发布到 GitHub Pages 后开始统计；真实入库和后台私有设置仍需验证。

## 启用与查看私有后台

1. 在 https://www.goatcounter.com/ 注册站点。
2. 在 GoatCounter 设置中确认统计面板为私有（不要启用公开统计），并保持公开访客计数功能关闭。
3. `assets/js/analytics.js` 的 `endpoint` 已配置为 `https://bbsh.goatcounter.com/count`。这个地址是公开的收集标识，不是密码。
4. 修改所有 HTML 的 analytics.js 版本参数，然后按原有流程发布到 GitHub Pages。
5. 登录 `https://bbsh.goatcounter.com` 查看访问趋势、页面浏览量、访客估计和来源。退出登录或用无痕窗口访问同一地址，确认看不到统计数据。

后台权限由 GoatCounter 账号认证控制。本站没有本地密码页、公开统计 API 或嵌入报表；静态 HTML 不能保护私有数据。请勿将密码或 API 密钥加入仓库。

## 加载与验证

- 每页仅引入一个小型本地 defer 脚本；未配置时无第三方统计请求。
- 配置有效时在浏览器空闲期（最长等待约 2 秒）异步加载官方脚本，不等待统计服务完成，不影响现有事件处理。
- 本地预览、file 协议和旧 gallery.html 跳转入口不统计。禁止脚本或拦截统计服务时内容和普通链接仍可访问。
- 统计服务失败后不重试；不会弹窗或覆盖页面。启用后仍会增加一次脚本下载及统计网络请求，不能称为零性能成本。
- 发布后使用真实站点做一次访问，检查后台收到记录；使用拦截统计域名的浏览器检查语言切换、导航和视频播放入口。
- 可依官方说明排除站主自身访问：https://www.goatcounter.com/help/start（Prevent tracking my own pageviews）
- 数据从启用后开始收集，不能补回过去访问；广告拦截、网络条件和访客识别方法会影响计数精度。

官方接入说明：https://www.goatcounter.com/help/start

## 本次本地验证

在 390px 和 1440px 宽度下检查首页、视频馆、联系页，覆盖中英文切换。未配置时无统计请求；通过浏览器拦截注入测试配置并模拟统计脚本网络失败后，页面无 JavaScript 异常、无横向溢出，视频点击后仅创建一个播放器。未发送联系表单，未验证第三方视频实际播放或真实统计入库。`node --check` 与 `git diff --check` 通过。
