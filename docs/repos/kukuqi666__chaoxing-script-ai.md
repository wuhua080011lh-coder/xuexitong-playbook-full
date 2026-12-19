# kukuqi666/chaoxing-script-ai

> 自建 AI 答题代理服务，配三套现成网课脚本

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/kukuqi666/chaoxing-script-ai |
| Star | 52 |
| 主要语言 | JavaScript（Express 服务）+ 用户脚本 |
| 许可协议 | 未声明（README 有 MIT 徽章与 LICENSE 链接，但仓库无 LICENSE 文件） |
| 分类 | 题库与答题 |
| 本地镜像 | site/repos/kukuqi666__chaoxing-script-ai/ |

## 项目定位

思路很直接：不折腾题库、也不让浏览器直连大模型，而是在本地起一个「伪题库」HTTP 服务，把各家网课脚本的查题请求统一转成 OpenAI 兼容的 chat/completions 调用，再把模型返回的选项字母翻译回选项文本。仓库同时放了三个已经改好接口地址的用户脚本（超星学习通、九九助手、ABC 网课助手），装完就能用。README 写得极长，从三步启动、七个接口、提示词示例一直讲到 Vercel/Railway 部署与故障排查，是这批仓库里文档最啰嗦的一个。

## 实现原理

### 登录方式

服务端不碰学习通账号，用户脚本也不碰——完全依赖浏览器里已有的登录态。鉴权只发生在脚本与服务之间：脚本把 `key` 放进请求体（超星脚本默认 `thtoken` 字段），服务端比对环境变量 `API_KEY`。

### 任务点处理

仓库只解决「答题」这一环，视频/文档/签到靠它内置的三个第三方脚本完成，本项目自身代码不涉及。

- **服务端**（`api-server/index.js`，Express + cors + dotenv）：用七个接口适配不同脚本的协议——`POST /search`（超星学习通，返回 `{code:200, data:{answer:[], num:'999'}}`）、`POST /api/query`（九九助手，body 为 `tm`/`type`/`options`，返回 `{code:1, data:'答案', left:999}`）、`GET /api/status`、`POST /question/accurateSearch`、`POST /question/fuzzySearch`、`POST /api/answer`（三者服务 ABC 网课）、`GET /health`。
- **AI 调用**（`callOpenAI(prompt, retries=3)`）：`fetch` 到 `${OPENAI_API_URL}/v1/chat/completions`，`temperature: 0.3`，遇 429/503 按 2/4/6 秒递增等待重试。模型默认 `gpt-4o-mini`。三个 `getAnswerFor*()` 分别构造提示词：单选/判断要「只返回选项字母」，多选要「逗号分隔」，填空/简答要纯文本；拿到字母后回查选项列表转成文本，再按各平台格式返回。
- **用户脚本**：`超星学习通.js` 是 GreasyFork 上 `isMobile` 那个「超星学习通｜知到智慧树 网课小助手」（脚本号 488083）的再打包版，`@match` 覆盖 `*.chaoxing.com`、`*.edu.cn`、`*.zhihuishu.com` 等域名，`@run-at document-start`，接口地址被改成 `http://localhost:3000/search`（第 323–327 行）；字体还原沿用 `@resource ttf = forestpolice.org/ttf/2.0/table.json` 加 `.font-cxsecret` 替换那一套。另两份分别对接 `/api/query` 与 `/question/*`。三个文件都是编译后的 bundle，200–400 KB，不含可读源码。
- **签到**：本项目代码与三个脚本均不涉及签到。

## 使用方式

Windows + Node.js（README 说 22，`package.json` 的 `engines` 写 ≥18）+ ScriptCat 浏览器扩展。双击 `启动服务.bat` 起服务，看到 `http://localhost:3000` 与接口列表即成功；`停止服务.bat` 关服务（内部是 `taskkill`）。配置在 `api-server/.env`（照 `.env.example` 改）：`PORT`、`API_KEY`、`OPENAI_API_URL`、`OPENAI_API_KEY`、`OPENAI_API_MODEL`。然后把三个 `.js` 之一粘进 ScriptCat，在脚本设置里填 Token。云端部署给了 Vercel（`vercel env add` 三个变量后 `vercel --prod`）、Railway、以及 PM2 自建三种方案，部署后要改脚本里的 API 地址。`api-server/` 下另附 `main.py`（requirements.txt）与 `main.go` 两份等价实现。

## 目录结构

- `api-server/index.js`：Express 服务，七个接口 + `callOpenAI` + 三个平台的答案格式转换。
- `api-server/{main.py,requirements.txt,main.go}`：Python 与 Go 版本的同一服务。
- `api-server/.env.example`、`package.json`：配置模板与依赖（`express`、`cors`、`dotenv`）。
- `超星学习通.js`、`学习通九九助手.js`、`ABC网课助手.js`：三套已改好接口地址的用户脚本。
- `启动服务.bat`、`停止服务.bat`：Windows 启停脚本。
- `images/`：使用截图。

## 许可协议

仓库没有 LICENSE 文件，README 里的 MIT 徽章指向一个不存在的 `LICENSE`，实际授权状态未明。三份用户脚本各自带 `@license MIT`（超星那份），但它们本身是他人作品的再分发，原作者授权情况需要单独确认。

## 风险提示

`.env.example` 与 `index.js` 里都**硬编码了同一个默认 API Key**（README 也把它当成「统一 Token」公开贴出），任何人不改配置就等于服务无鉴权，`if (key && key !== API_KEY)` 这种写法更是让「不传 key」直接通过校验。服务会把你填入的 `OPENAI_API_KEY` 转发给任意 AI 供应商，模型选错或接口被换就等于把问题与答案送到不可控的第三方。脚本侧 `@connect` 里还留着 `62.234.36.191` 这样的裸 IP 与 `api.tikuhai.com` 等付费题库，`@antifeature ads` / `payment` 标记说明原脚本带广告与付费诱导。README 自己的「禁止用途」里第一条就是「考试作弊」，而脚本功能描述里明确写着「考试自动完成」，两者互相矛盾。Vercel 部署方案会让你的 Key 与 Token 长期在线，一旦地址泄露就是别人免费的答题后端。
