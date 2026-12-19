# miraitowa/zhihuishu-chaoxingerya-shuake

> 刷课项目链接清单（无代码）

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/miraitowa/zhihuishu-chaoxingerya-shuake |
| Star | 202 |
| 主要语言 | 未标注（仓库内只有 README） |
| 许可协议 | 未声明（仓库内无 LICENSE 文件） |
| 分类 | 资料汇总 |
| 本地镜像 | site/repos/miraitowa__zhihuishu-chaoxingerya-shuake/ |

## 项目定位

这是一份「刷课平台汇总」清单，不是工具。README 开宗明义说作者自己也写脚本，但收集到的这些项目「和我收集的这些大佬不能相比」，于是把智慧树与超星尔雅方向的仓库链接整理成两节列表，欢迎 issue 补充与 PR。对做知识库的价值在于：它是 2018–2020 年间这一领域的项目索引，可以据此反查同类实现。

## 实现原理

### 登录方式

README 未说明，源码中未见明确实现——仓库内除 README 外没有任何文件，所有实现细节都在被链接的第三方仓库里。

### 任务点处理

仓库本身不处理任何任务点：

- 视频、文档、章节测验、作业/考试、签到：README 未说明，源码中未见明确实现。

清单中可核对的分类线索如下（均为链接目标项目的方向，非本仓库实现）：

- 智慧树一节列了约 26 个链接，包括被广泛引用的 `CodFrm/cxmooc-tools`、`jerryshell/fuck-zhihuishu`、`TGSAN/ZHSFastDone`、`wsxq2/zhihuishu_script` 等，方向集中在视频自动播放、章节完成。
- 超星尔雅一节列了约 17 个链接，包括 `CodFrm/cxmooc-tools`、本清单里也出现的 `lifegpc/fuckchaoxing`、`sxwxs/chaoxing_shuake`、`Montaro2017/chaoxing-AutoScript`、`LeoChen98/chaoxing`、`xSandie/pyKillCourse` 等。
- 两节有重复项（`CodFrm/cxmooc-tools`、`lifegpc/fuckchaoxing`、`klskeleton/OnlineCourseScript` 各出现两次），说明是随手追加而未去重。
- 少数链接缺少 `https://` 前缀（如 `Unixeno/Erya-Exam-Helper`、`bankroft/Fefs`、`lyh-ADT/ShuaKe`），在 GitHub 的 Markdown 渲染里会变成相对路径。

## 使用方式

无需安装。按需点开链接，逐个阅读目标仓库的 README 与 LICENSE，再决定是否使用；本仓库不提供运行脚本、配置项或依赖说明。

## 目录结构

- `README.md`：唯一的文件，含「智慧树」与「超星尔雅」两个链接列表，以及作者的求 star 与征集 PR 说明。
- 无 `LICENSE`、无源码、无配置、无截图目录。

## 许可协议

未声明（无 LICENSE 文件）。清单文本本身默认保留所有权利；清单里指向的第三方项目各有自己的许可（例如 GPL-3.0、MIT 等），使用时必须逐个核对，不能因为「被这个仓库收录」就视为可直接复制。

## 风险提示

- 只有链接，没有任何代码或验证，收录即代表「当时存在」，不代表可用。数据里该仓库最后更新时间是 2020 年 12 月，清单中绝大多数项目早已停止维护，接口大概率失效。
- 链接未去重、部分缺协议头，直接照抄容易点进 404 或错误页面。
- 无许可协议意味着不能把这份清单当作可再分发的内容整体搬运；引用时建议只保留目标仓库的原始地址。
- 清单混入了考试辅助类项目（如名称含 Exam 的条目），使用时注意区分「刷课」与「考试作弊」，后者风险完全不同。
