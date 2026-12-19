# SocialSisterYi/xuexiaoyi-to-xuexitong-tampermonkey-proxy

> 学小易搜题 + 字体解密的本地代理

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/SocialSisterYi/xuexiaoyi-to-xuexitong-tampermonkey-proxy |
| Star | 209 |
| 主要语言 | Python（Flask） |
| 许可协议 | MIT |
| 分类 | 题库与答题 |
| 本地镜像 | site/repos/SocialSisterYi__xuexiaoyi-to-xuexitong-tampermonkey-proxy/ |

## 项目定位

一个不自带刷课能力的「后端补丁」。它只提供两个 HTTP 接口：一个把题干转发给「学小易」微信小程序接口取答案，一个把学习通用 CSS 自定义字体混淆的题干还原成明文。用户需要自己找一份现成的油猴刷课/答题脚本，把脚本里的题库地址改成这个本地服务，再注入字体解密函数。仓库已被作者归档，2022 年 11 月后无更新。

## 实现原理

### 登录方式

服务端不需要学习通账号，接口完全匿名（因此也没有 cookie 传递）。真正需要凭据的是学小易侧：`xuexiaoyi_API.py` 调用 `https://xxy.51xuexiaoyi.com/el/wx/app/code2session` 换取/刷新 session，再带 `wx-open-id` 请求头访问 `https://xxy.51xuexiaoyi.com/el/wx/sou/search`；`wx-open-id` 需要用户自己抓包微信小程序请求头取得，写进 `config.yaml` 的 `xxy_open_id`。UA 也伪装成微信小程序内置浏览器。

### 任务点处理

- 搜题（`POST /v1/cx`）：接收表单 `question`，先清洗掉「题型说明」「【单选题】」等前缀，命中缓存直接返回，否则 `XxyWxAPI.search()` 拿 `question_plain_text` 与 `answer_plain_text`；答案是字母时反查选项原文，多选用 `#` 连接，最后统一清掉「正确答案：」「参考答案：」「<p>」、`√`/`×` 等噪声，返回 `{code, message, data, hit}`。
- 字体解密（`POST /decrypt`）：入参 `secFont`（页面 `style[type='text/css']` 里那段 `data:application/font-ttf;base64,...`）与 `dstText`。`cxsecret_font.py` 用 fontTools 打开 ttf，`hash_glyph()` 把每个字形的坐标与 flag 位拼成字符串取 md5 当指纹，再用仓库自带的 `font_map.json`（字符 → 指纹）反查出真实汉字；`KX_RADICALS_TAB` 处理康熙部首字形差异，`font2map()` 兼容「带 `data:` 前缀」与裸 base64 两种输入。
- 视频、文档、章节测验提交、作业/考试提交、签到：README 未说明，源码中未见实现——本仓库不碰学习通接口，只被前端脚本调用。

## 使用方式

1. `pip install -r requirement.txt`（`requests`、`pydantic`、`colorama`、`PyYAML`、`flask`、`fonttools`）；
2. 改 `config.yaml`：`host`（默认 `0.0.0.0`）、`port`（默认 88）、`enable_cache`、`xxy_open_id`；
3. `python3 app.py` 启动 Flask；
4. 改造油猴脚本：把 `setting.tiku` 指向 `http://<你的IP>:88/`，注释掉原公共题库地址，`@connect` 加上该 host；再注入 README 给的 `getSecFont()` 与 `decryptAll()` 两个函数，在脚本初始化处调用 `decryptAll()`。

## 目录结构

- `app.py`：Flask 应用，含 `CacheDAO`（`cache.json` 缓存）、`/v1/cx` 与 `/decrypt` 两个路由。
- `xuexiaoyi_API.py`：`XxyWxAPI` 类，封装 code2session、search、get。
- `cxsecret_font.py`：字体指纹计算与反查（`FontHashDAO`、`hash_glyph`、`font2map`、`decrypt`）。
- `font_map.json`：预置的字符→字形指纹映射表，解密准确率上限由它决定。
- `config.yaml`、`requirement.txt`（文件名就是这样拼的）、`LICENSE`。

## 许可协议

MIT（Copyright (c) 2022）。允许使用、修改、分发与商业使用，需保留版权与许可声明。README 没有任何额外限制性声明。

## 风险提示

- `config.yaml` 里直接带着一个真实格式的 `xxy_open_id`，属于别人的会话，**不要照抄使用**，应填自己抓包得到的值（示例占位即可）。
- 学小易接口靠抓包微信小程序取得，随时可能下线或改鉴权；仓库已归档（archived），不会再适配。
- 题干会被发到学小易服务器，等于把课程题目外传；`font_map.json` 是静态表，学习通换字体即整体失准。
- 接入方式是「手改别人的油猴脚本 + 手动插入两个函数」，无版本管理，脚本更新后改动会被覆盖；Flask 默认开发服务器，README 自己也警告不要直接用于生产。
