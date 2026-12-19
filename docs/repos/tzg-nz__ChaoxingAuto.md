# tzg-nz/ChaoxingAuto

> 单文件纯协议，LLM 全自动刷课与考试

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/tzg-nz/ChaoxingAuto |
| Star | 28 |
| 主要语言 | Python |
| 许可协议 | 未声明（仓库无 LICENSE 文件） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/tzg-nz__ChaoxingAuto/ |

## 项目定位

一个 18 万字节的单文件脚本 `chaoxing.py`，把「登录 → 列课程 → 扫章节 → 刷视频/图文 → 答测验 → 考考试 → 做作业 → 结课后补考」串成一条命令，配套 `slider_gap.py` 做滑块缺口识别。与同类最大的差异是全流程接大模型答题，并把「闯关章节解锁」「9010 风控自愈」「keep-alive 断连重发」「已结束课程补考」都处理了。README 写得极细，参数表与常见问题完整。

## 实现原理

### 登录方式

先 `GET https://passport2.chaoxing.com/login` 抓隐藏域 `fid`/`refer`/`t`/`forbidotherlogin`/`doubleFactorLogin`/`independentId`，再用 AES-CBC 加密账号密码（`get_aes_encrypt()`，固定 key、`iv=key`、Pkcs7、Base64），最后 `POST https://passport2.chaoxing.com/fanyalogin`。登录成功后访问 `i.mooc.chaoxing.com/space/index` 抓昵称。触发 9010 风控时 `__resolve_9010()` 会走 `__verify_captcha()` + `__ocr_read()`（ddddocr）自动过码。

### 任务点处理

- 章节与任务点：`get_cards_url()` 拼 `mooc1.chaoxing.com/mooc-ans/knowledge/cards?...&cpi=`，`__parse_marg()` 解析 `mArg`；`studentcourse` 页一次拿全章节状态与总进度，`refresh_chapter_status()` 复查。
- 视频：`__make_enc()` 生成 MD5(`[clazzId][userid][jobid][objectid][playingTime*1000][d_yHJ!$pdA~5][duration*1000][clip_time]`)，`__send_log()` 打心跳（README 写每 60 秒一次，按服务端记录的播放位置续播）；`__secs()` 统一秒/毫秒量级（≥36000 视为毫秒），`__rt_from_other_info()` 从 `otherInfo` 的 `rt_d`/`rt_1` 推 `rt`；Referer 固定为 `mooc1.chaoxing.com/ananas/modules/video/index.html?v=...`。
- 图文：自动完成；闯关课程会自动进上一章触发解锁。
- 章节测验：`finish_quiz()` → `__do_quiz()` 客观题（单选/多选/判断）交大模型，多选提交前按字母排序；简答/填空主观题留空直接交卷；`__grade_quiz()` 判分，`full_score=True` 时 `__redo_quiz()` 带错题重问，最多 `QUIZ_MAX_ROUNDS=3` 轮，仍未满分写 `错题报告/`。
- 考试：`get_exam_list()` / `start_exam()` / `__do_exam()`，试卷字体反爬用 `fonts/SourceHanSansCN-Normal.otf` 作基准做字形比对（fontTools）；`EXAM_CAPTCHA_VERSION = "1.1.22"` 对应 `cx_captcha` 滑块，`__slide_captcha_validate()` 配合 `slider_gap.py` 过验证；只考没做过的，重考需 `exam_id` 点名。
- 作业：`__do_work()` 逐题作答后自动提交，填空由模型按 `##答案##` 格式输出解析；`mode='homework'` 或 `homework_id` 单独跑。
- 签到：源码中未见签到活动接口（`mobilelearn` / `stuSignajax`），README 也未宣称支持。

## 使用方式

```bash
pip install requests pycryptodome beautifulsoup4 numpy fonttools pillow opencv-python ddddocr
python chaoxing.py <用户名> <密码> ls        # 列课程，行首序号即 index
python chaoxing.py <用户名> <密码> 1         # 刷第 1 门
```

也可 `from chaoxing import ChaoXing` 调用 `courses/progress/main/get_over_courses/do_over_exam`，`main()` 支持 `mode=all|course|watch|test|exam|homework`、`chapter_id`、`homework_id`、`exam_id`、`no_submit`、`full_score`、`save_log`、`show_prompt` 等参数。README 提醒 Python 不要用 3.15（ddddocr 尚不支持）。

## 目录结构

- `chaoxing.py`：全部逻辑（登录、课程、章节、视频、测验、考试、作业、CLI）。
- `slider_gap.py`：滑块缺口识别（算法源自作者的 SliderCaptchaOcr，已内化）。
- `fonts/`：字形比对基准字体；`img/`：README 示例图；`requirements.txt`。

## 许可协议

仓库没有 LICENSE 文件，视为未授权，默认不可复制、修改、再分发与商用。README 只有「仅供学习交流，勿用于商业用途或大规模使用」的免责声明。

## 风险提示

源码 `LLM_MODELS` 里硬编码了第三方模型平台的 API Key（作者本人在注释里表达了被白嫖的不满），直接用会共享额度、随时可能失效或欠费，建议自己申请并替换。测验与考试全自动作答、作业自动提交，属于明确的学术不端范畴。`full_score` 模式会重做提交，取最高分规则虽说不亏，但多次提交被平台记录。无许可证意味着任何二次发布都不合法。单文件 18 万字节，改动风险集中。
