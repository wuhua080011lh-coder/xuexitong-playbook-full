# ColdThunder11/ChaoXingDownload

> 学习通课件与视频直链下载脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/ColdThunder11/ChaoXingDownload |
| Star | 489 |
| 主要语言 | JavaScript（油猴脚本，单文件） |
| 许可协议 | GPL-3.0（LICENSE 为 GPLv3 全文） |
| 分类 | 资源下载 |
| 本地镜像 | site/repos/ColdThunder11__ChaoXingDownload/ |

## 项目定位

给网页版学习通加「下载」按钮的油猴脚本：在课程小节页与课程资料页识别 ppt(x)、doc(x)、pdf、mp4、flv、mp3、avi 等资源，插入直链下载入口，并支持整节课批量下载。它不刷课、不签到，价值在于把播放器与资料列表里藏着的真实资源地址还原出来。README 坦承两件事：2022.7.11 后批量下载与 mp3 下载「懒得修」；超星已针对本脚本启用检测，为绕过检测做了混淆，因此不能在 Greasy Fork 上架。

## 实现原理

### 登录方式

无登录逻辑，直接使用浏览器当前的已登录会话：脚本 `@match` 学习通的 `mycourse/studentstudy?chapterId=*&courseId=*&clazzid=*&enc=*`、`coursedata`、`coursedata/search` 以及 PDF 阅读器 `/ananas/modules/pdf/index.html*`（同时匹配 `*.chaoxing.com` 与 `*.edu.cn` 两类域），`@run-at document-start`、`@grant unsafeWindow`。

### 任务点处理

不发任何学习进度请求，只做资源地址解析：

- **XHR hook 取直链**：在 iframe 内重写 `unsafeWindow.XMLHttpRequest.prototype.open`，监听响应体，若含 `d0.ananas.chaoxing.com/download/` 就解析并把 `objectid → download` 写进 `top.decdata` 跨窗口共享；跨域读 `top.location` 抛错时直接 `location.reload()` 规避 http 页面的跨域问题。
- **小节页注入按钮**：每 3 秒扫描两层 iframe，读 `<iframe data="...">` 里的 JSON，按 `type` 判断资源类型；视频类直接取 `video.currentSrc` 作为下载地址，其他类型用 `unsafeWindow.decdata[objectid]` 并把 `http://` 换成 `https://`，失败则 `alert("资源解析失败")`；`.mp3` 走 `cs-ans.chaoxing.com/download/<objectid>`。按钮插在 iframe 的父节点上，样式类 `ct11_dl`。
- **资料页**：在 `coursedata` 页遍历 `ZYCon` 文件列表，跳过 `type="afolder"` 的目录项，拼 `/coursedata/downloadData?dataId=&classId=&cpi=&courseId=&ut=s` 生成「下载」按钮。
- **混淆**：关键 DOM 操作写成 `eval("\x64\x6f...")` 形式的十六进制转义字符串（如 `document.createElement("div")`），用于降低被平台特征检测命中的概率，也是 Greasy Fork 拒绝收录的原因（整节批量下载代码已整体注释掉）。

## 使用方式

直接安装 `cxdownload.user.js`：README 给了 GitHub raw 与 jsdelivr 两个地址，国内访问 GitHub 困难时用后者。安装后进入课程小节或资料页即可看到按钮。浏览器需允许多文件下载，Chrome 有并发上限，后续文件会排队，README 明确说不是 bug。

## 目录结构

- `cxdownload.user.js`：全部逻辑（v0.37，约 200 行）。
- `README.md`：安装说明与已知限制；`LICENSE`：GPLv3 全文。

## 许可协议

GPL-3.0，允许商用与再分发，但衍生分发必须以同协议开源并提供源码。混淆后的单文件仍受 GPL 约束。

## 风险提示

代码经过混淆，无法逐行审计，务必只从仓库原始文件或 jsdelivr 安装，不要用第三方转载版本。作者自己说明超星已启用针对性检测，说明该行为已被平台关注。批量下载会因浏览器并发限制排队，也可能触发限流。下载的课件、视频版权归教师或学校，二次传播有侵权风险。脚本改写 DOM 并 hook XHR，与其它刷课脚本同页运行时可能互相干扰。README 的更新记录停在 2022.7.11，脚本版本 0.37，此后未见新功能，页面改版后大概率失效。
