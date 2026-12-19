# xuexitong-playbook-full · 学习通 / 超星自动化知识库（完整离线镜像版）

**仓库地址：<https://github.com/wuhua080011lh-coder/xuexitong-playbook-full>**
**国内直连站点（Trae 站点，免代理 / 免镜像）：<https://37qoiypden1jqap9il8.traesite.cn/>**
**GitHub Pages 站点：<https://wuhua080011lh-coder.github.io/xuexitong-playbook-full/>**
**AI 小白入口（云端执行版）：[site/ai-guide.html](site/ai-guide.html) · [site/cloud-prompt.md](site/cloud-prompt.md)**

> 两个站点内容一致，互为镜像：**国内用户优先用 Traesite 直连**（不挂 VPN、不走镜像、访问更快）；
> 海外或需要完整源码镜像目录时用 GitHub / GitHub Pages。
> 区别：Traesite 为「精简云端版」，不包含 `site/repos/` 原始镜像目录（平台文件数限制），
> 但仓库摘要、README、内联源码查看、方法论、AI 小白云端提示词全部可用；「本地镜像」链接会跳到 GitHub 仓库。

一个**纯静态、可离线浏览、可云端执行**的知识库站点：镜像 GitHub 上 55 个「学习通 / 超星自动化」相关开源项目，
并整理一套基于**浏览器同源接口**的实操方法论。**所有站点文件与第三方仓库镜像均已包含在本仓库中。**

- 面向 **AI 小白 / 手机云电脑**：打开 `site/ai-guide.html` 一键复制完整提示词，发给豆包工作 / Trae 云电脑即可；
  AI 会先判断环境，没有云电脑会一步步引导用户打开，全程只需要点按钮 + 扫码。
- 面向 **开发者**：直接读 `site/AGENTS.md` 与 `docs/methodology/` 的浏览器同源接口路线。

- `site/`：完整的纯静态站点，双击 `site/index.html` 即可离线浏览（无 CDN、无外部字体、无外网请求）；
- `site/repos/`：55 个第三方仓库的本地完整镜像（保留原 README、LICENSE 与源码结构）；
- `site/data/repos/`：站点详情页使用的单仓库数据（摘要 + README + 源码树 + 可查看的文件内容）；
- `docs/methodology/`：8 篇公开方法论；
- `docs/repos/`：55 篇基于真实源码整理的仓库要点摘要；
- `site/AGENTS.md` / `site/llms.txt` / `site/manifest.json`：给 AI Agent 的入口文件。

> **免责声明（摘要）**：本项目**仅供学习、技术研究与技术交流使用**，与超星 / 学习通官方无任何关联。
> 严禁用于考试作弊、伪造签到、绕过监考、代刷网课、代刷牟利或任何违反法律法规、学校规定与平台协议的行为。
> 使用本项目产生的一切后果由使用者自行承担。完整条款请务必阅读 **[DISCLAIMER.md](DISCLAIMER.md)**。

---

## 目录结构

```
.
├── README.md                  # 本文件
├── LICENSE                    # MIT 协议（仅覆盖本项目原创部分）
├── DISCLAIMER.md              # 完整免责声明
├── SECURITY.md                # 安全与隐私说明 / 敏感信息反馈方式
├── THIRD_PARTY_NOTICES.md     # 55 个第三方仓库的来源与许可清单
├── fetch-report.md            # 每个仓库的下载渠道、状态、跳过内容与失败原因
├── data/
│   └── repos.json             # 仓库清单（结构化，机器可读）
├── docs/
│   ├── methodology/           # 公开方法论（8 篇）
│   └── repos/                 # 每个镜像仓库的要点摘要（55 篇）
├── site/                      # 纯静态站点（双击 index.html 即可打开）
│   ├── index.html             # 总览：搜索 / 分类 / 排序 / 筛选
│   ├── repo.html              # 仓库详情：摘要 / README / 源码树 / 文件查看 / 复制
│   ├── methodology.html       # 方法论正文
│   ├── ai-guide.html          # AI 小白云端执行版说明（可一键复制提示词）
│   ├── cloud-prompt.md        # AI 小白云端执行版完整任务书（云电脑 / 手机云电脑直接喂给 AI）
│   ├── AGENTS.md              # 给 AI Agent 的行为规则（含小白场景分流）
│   ├── llms.txt               # 站点结构索引（llms.txt 约定）
│   ├── manifest.json          # 机器可读清单
│   ├── assets/                # CSS / JS（无 CDN、无外部字体）
│   ├── data/                  # 站点内联数据（JS 变量，兼容 file://）
│   │   ├── repos.js           # 首页仓库清单
│   │   ├── repos/*.js         # 单仓库详情数据（含 README 与源码内容）
│   │   ├── docs.js            # 方法论全文
│   │   ├── cloud-prompt.js    # 云端执行提示词内联数据
│   │   └── summaries.js       # 仓库摘要（轻量回退用）
│   ├── .nojekyll              # GitHub Pages 静态托管标记
│   └── repos/                 # 第三方仓库完整镜像（保留原 LICENSE）
├── .github/workflows/
│   └── deploy-pages.yml       # 自动发布 site/ 到 GitHub Pages
├── tools/                     # 抓取 / 构建 / 自检脚本（Node.js）
```

> 说明：`data/_raw/`（抓取缓存）、`legacy/`（历史归档）不随仓库分发，已在 `.gitignore` 中排除。

---

## 怎么浏览站点

### 方式一：直接双击（最简单）

打开 `site/index.html`，用浏览器打开即可。

站点所有数据都以内联 JS 变量的形式提供，**不发起任何外部网络请求**，因此 `file://` 协议下也能正常工作。

### 方式二：本地起一个静态服务器（推荐）

```bash
# Python 3
python3 -m http.server 8000
# 或 Windows Python Launcher
py -3 -m http.server 8000
# 或 Node
npx serve .
```

然后访问 <http://localhost:8000/site/>。

> 站点的「本地镜像」链接指向 `site/repos/<owner>__<name>/`，用静态服务器访问时可以直接点开原始文件。

### 方式三：在线浏览（云端双入口）

| 入口 | 地址 | 适用 |
| --- | --- | --- |
| **Trae 站点（推荐国内用户）** | <https://37qoiypden1jqap9il8.traesite.cn/> | 国内直连，不挂 VPN、不走镜像，速度快 |
| **GitHub Pages** | <https://wuhua080011lh-coder.github.io/xuexitong-playbook-full/> | 海外访问 / 与 GitHub 仓库同步 |

- 两个站点均由同一份 `site/` 源文件生成：Trae 站点为精简云端版（74 个文件、约 34.8 MB，不含 `site/repos/` 原始镜像目录），GitHub 仓库与 Pages 含完整 55 个仓库镜像（约 322 MB）；
- 页面内容一致：首页仓库列表、方法论 8 篇、55 篇摘要、仓库详情（摘要 / README / 内联源码树与文件查看）、AI 小白云端版与完整提示词；
- 任何设备（含手机）打开链接即可浏览；也可以把在线站点地址直接发给豆包工作 / Trae 云电脑，让它读 `AGENTS.md`、`cloud-prompt.md` 与 `docs/methodology/` 后执行。

---

## 方法论目录

| 文件 | 内容 |
| --- | --- |
| [01-原理总览](docs/methodology/01-原理总览.md) | 两条主流路线、整体流程、能力边界 |
| [02-环境与登录](docs/methodology/02-环境与登录.md) | 浏览器准备、登录态、课程定位、公共参数 |
| [03-数据结构与任务点](docs/methodology/03-数据结构与任务点.md) | `cards` 页、`mArg`、`job` 字段判定 |
| [04-章节测验全流程](docs/methodology/04-章节测验全流程.md) | 取卷、字体解码、选项 `data` 字母、提交与镜像节点 |
| [05-投票与问卷](docs/methodology/05-投票与问卷.md) | 活动定位、`doQuestion` 字段、已结束活动处理 |
| [06-视频与文档任务点](docs/methodology/06-视频与文档任务点.md) | 播放心跳、`enc` 校验、文档阅读 |
| [07-风控与合规](docs/methodology/07-风控与合规.md) | 频率纪律、验证码、合规边界 |
| [08-常见问题](docs/methodology/08-常见问题.md) | 报错对照与排查顺序 |

一句话版本：

> **`job` 有值 = 未完成；`job` 消失 = 已完成。** 提交类操作一次只做一项，做完立刻回查；状态不明就停，绝不重放。

---

## 给 AI Agent 用

### 场景一：AI 小白 / 手机云电脑 / 豆包工作 / Trae 云电脑（推荐入口）

直接打开 **[site/ai-guide.html](site/ai-guide.html)**，点击「复制完整提示词」，
连同本页链接一起发给 AI 即可。对应完整任务书是 **[site/cloud-prompt.md](site/cloud-prompt.md)**：

1. AI 先自己判断环境（终端/云电脑 + 联网 + 浏览器自动化/Python）；
2. 没有云电脑或无法联网时，进入「新手引导」：一次只让用户做一步（选云电脑 → 开权限 → 选模型 → 回继续）；
3. 云电脑就绪后按 Part B 执行：环境准备 → 等用户扫码登录 → 拉课程 → 扫描任务点 → 执行 work/vote/video → 收尾报告；
4. 全程串行、遇验证码/登录失效立刻停、写操作后回查、不重复提交。

### 场景二：开发者 / 浏览器控制台路线

把站点地址或本地目录交给 AI，并要求它：

1. 先读 `site/AGENTS.md`（行为规则与红线，内含小白场景分流）；
2. 再读 `site/llms.txt`（站点结构）；
3. 然后按 `docs/methodology/` 的 01 → 08 顺序建立完整认知；
4. 动手前**只读**确认登录态与任务点状态，把未完成清单交给你确认；
5. 一次只处理一项，做完回查；遇登录失效 / 验证码 / 页面异常立刻暂停。

---

## 仓库镜像说明

`data/repos.json` 记录了 55 个仓库的元数据：`full_name`、`owner`、`name`、`description`、`stars`、
`language`、`license`、`updated_at`、`html_url`、`category`、`local_path`、`fetch_status`、`commit`。

- **完整源码已入库**：位于 `site/repos/<owner>__<name>/`，共约 300+ MB、6700+ 个文件；
- 下载时按“优先 `git clone --depth 1`，失败回退 `codeload` zip，再回退镜像加速站”的顺序尝试，全部成功；
- 已删除 `.git` 目录，跳过 `node_modules`、`dist`、`build` 等非必要目录与单文件超过 10 MB 的二进制（详见 [fetch-report.md](fetch-report.md)）；
- 原仓库的 `README`、`LICENSE` 与主要源码保持原样；
- 每个仓库的要点摘要见 `docs/repos/<owner>__<name>.md`，均基于真实 README 与源码撰写。

**第三方内容的许可与版权**见 **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)**（含 55 个仓库的许可分布、
未声明许可的仓库清单、原仓库链接与本地路径）。简要来说：

- 宽松许可（MIT / Apache / ISC 等）：按原许可使用，保留原版权声明；
- GPL / AGPL 等 Copyleft 许可：按原许可使用，保留源码与许可；
- **未声明许可的仓库**：原仓库没有 `LICENSE`，所有权利仍归原作者，本仓库仅作技术索引归档，不赋予额外使用许可；
- 本项目的 MIT 协议**不适用于** `site/repos/` 与 `site/data/repos/` 中的第三方内容。

---

## 本地重建

抓取与生成脚本位于 `tools/`，需要 Node.js 18+ 与 git：

```bash
node tools/fetch-meta.mjs   # 抓取元数据与搜索结果（GitHub API，未认证 60 次/小时）
node tools/mirror.mjs       # 多渠道镜像仓库到 site/repos/
node tools/report.mjs       # 生成 fetch-report.md
node tools/build.mjs        # 生成 data/repos.json 与站点数据
node tools/gen-notices.mjs  # 生成 THIRD_PARTY_NOTICES.md
node tools/qa.mjs           # 站点自检（数据一致性 / 外链 / 404 / 敏感信息扫描）
```

GitHub API 未认证配额为 60 次/小时，因此仓库内容下载全程走 `git clone` / `codeload` / 镜像加速站，
只有元数据与搜索使用 API。

---

## 许可

| 范围 | 许可 |
| --- | --- |
| 本项目原创内容（`site/` 站点代码、`docs/methodology/` 方法论、`docs/repos/` 摘要、`tools/` 脚本、README 等） | **[MIT License](LICENSE)** —— 最宽松的开源许可，可自由使用、修改、分发、商用，仅需保留版权与许可声明 |
| `site/repos/`、`site/data/repos/` 中的第三方仓库源码与 README | 版权归原作者所有，遵循各自原仓库的 `LICENSE`，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) |

请注意：MIT 许可授予的是本项目原创部分的宽松权利，**不改变**第三方内容的版权归属与许可条件。
对于未声明许可的第三方仓库，请勿在未获原作者授权的情况下使用、复制或再分发。

---

## 免责声明与安全

- 完整免责声明：[DISCLAIMER.md](DISCLAIMER.md)
- 安全与隐私说明 / 敏感信息反馈：[SECURITY.md](SECURITY.md)
- 站点内默认不包含任何真实账号凭据、Cookie、密码、手机号、学号、学校等个人隐私信息。

> **再次提醒**：本项目仅供学习与技术交流，请遵守所在学校的规定、平台用户协议与法律法规，
> 不得用于考试作弊、伪造签到、绕过监考、代刷牟利或任何其他违规用途。

---

## 致谢

感谢所有把实现开源出来的作者。方法论中的接口细节、字体解码思路与 `enc` 校验方式，
均来自 `site/repos/` 中这些公开项目的阅读与实测。如果原项目对你有帮助，请到原仓库点一个 Star。
