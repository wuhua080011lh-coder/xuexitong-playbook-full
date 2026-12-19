# sxwxs/chaoxing_shuake

> Selenium 挂机刷视频并自动答弹题

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/sxwxs/chaoxing_shuake |
| Star | 26 |
| 主要语言 | Python |
| 许可协议 | MIT |
| 分类 | 浏览器脚本 |
| 本地镜像 | site/repos/sxwxs__chaoxing_shuake/ |

## 项目定位

一个早期（Selenium 时代）的学习通刷课脚本，只有三个文件：`main.py` 启动 Chrome 并遍历章节，`utils.py` 负责播放控制与弹题作答。定位很朴素——「把视频刷完」，README 直接写明「该程序只能刷完视频，无法做作业」。差异化在于它不做协议逆向，全部靠浏览器 DOM 操作，因此不需要懂加密，但要求 Chrome 与 chromedriver 版本严格对应。

## 实现原理

### 登录方式

不做自动登录。`main.py` 打开 `http://passport2.chaoxing.com/login?fid=...&refer=http://i.mooc.chaoxing.com`，由用户手动输入账号、密码、验证码登录，然后进入课程并点开视频播放页，回到终端按回车继续。脚本再在 `driver.window_handles` 里找 `title == '学习进度页面'` 的窗口切过去。

### 任务点处理

- 视频：唯一的任务点类型。`switch_to_video_frame()` 连续两次 `switch_to.frame` 进入播放器 iframe，`start_play()` 点 `//*[@id="video"]/button`，`play_loop()` 每 10 秒读一次 `#video_html5_api` 的 `currentTime` 与 `duration`，打印百分比；`cur_time + 1 >= cur_duration` 判定看完并返回。
- 暂停恢复：若 10 秒内进度没有推进，先尝试 `reseum()` 点控制面板第一个按钮；再没反应就认定是弹题。
- 弹题：`ans_question()` 读 `.ans-videoquiz-title` 与 `.ans-videoquiz-opts` 的选项文本，用裸 socket 连 `as.codeplot.top:1507` 查询答案（一行题干发过去、一行答案编号读回来）；查不到就依次点每个选项、提交、看是否弹 alert，成功后把「题干 + 选项 + 正确序号」以 JSON 回传给同一服务器。每答一题都会追加写 `question.jsonl`。
- 文档 / 测验 / 作业 / 考试 / 签到：均未实现，源码里没有对应代码，README 也承认做不到作业。

## 使用方式

需要 Python 3（作者只在 3.6+ 上测过）、Chrome、与 Chrome 版本匹配的 chromedriver（放代码目录，Linux 需进 PATH），然后 `pip install selenium`，`python main.py`。流程是：手登 → 打开课程视频页 → 终端回车 → 脚本列出 `.ncells` 章节编号 → 输入起始编号 → 开始刷，播完自动点下一节。

## 目录结构

- `main.py`：驱动启动、登录跳转、章节列表打印与遍历。
- `utils.py`：iframe 切换、播放/恢复、弹题作答与题库 socket 通信、进度读取。
- `requirement.txt`：仅 `selenium`；`LICENSE`：MIT；`README.md`：安装与使用说明。

## 许可协议

MIT（LICENSE 为 MIT 全文），允许商用与再分发，保留版权声明即可。README 另外留了作者邮箱作为反馈渠道，没有额外资限制。

## 风险提示

最要紧的是它把题干与答案上传到作者的私人服务器（`as.codeplot.top:1507`），该服务大概率早已下线，脚本会退化成「穷举选项」模式并可能弹出干扰窗口；同时 `question.jsonl` 会把题目落盘。代码使用 `find_element_by_*`、`chrome_options=` 等 Selenium 3 写法，在 Selenium 4 上会直接 AttributeError，README 未提示这一点。依赖具体 DOM（`#video`、`.x-container`），学习通改版即失效。项目多年未更新，属历史参考价值大于实用价值。
