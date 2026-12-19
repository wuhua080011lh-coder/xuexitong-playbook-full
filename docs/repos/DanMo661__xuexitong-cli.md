# DanMo661/xuexitong-cli

> 只读学习通 MCP Server 与命令行

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/DanMo661/xuexitong-cli |
| Star | 44 |
| 主要语言 | Python |
| 许可协议 | MIT |
| 分类 | AI 与 MCP |
| 本地镜像 | site/repos/DanMo661__xuexitong-cli/ |

## 项目定位

把学习通变成 agent 可读的数据源：一个 MCP Server（16 个工具）+ 一个 `xxt` 命令行 + 一个 Windows 桌面常驻小助手。作者刻意划了红线——只查询、只下载，不做签到、刷课、答题、提交。对「想让 AI 帮忙盯作业 DDL、查课表、找资料」但不希望脚本改学习记录的人是差异化选择；在仓库描述里也写明 Read-only。

## 实现原理

### 登录方式

- 账号密码：`xuexitong_mcp/client.py` 的 `login()`，`aes_encrypt()` 加密后 POST `https://passport2.chaoxing.com/fanyalogin`，成功即把 cookie 落盘；`ensure_login()` 带 TTL 缓存，探测到跳转 `passport2.chaoxing.com/login` 或出现「用户登录」字样才重登。
- 凭据三来源：工具参数 → 环境变量 `CHAOXING_PHONE` / `CHAOXING_PASSWORD` → `config.json`（查找顺序 `XXT_HOME` → 仓库根 → 包目录 → 当前目录）。
- 不支持扫码，也没有验证码识别；触发 9010 反爬时退出码 3。

### 任务点处理

全部只读，没有任务点写入。

- 课程与章节：`mooc2-ans.chaoxing.com/mooc2-ans/visit/courselistdata`、`.../coursedata/stu-datalist`、`.../mycourse/studentcourse`（`client.py` 顶部常量）。任务点进度只解析页面结构，不做上报。
- 课表：`get_schedule` 按教学周还原真实日期；`export_schedule_ics` 生成 .ics（含课前 30 分钟提醒）。
- 作业与考试：`list_homework`、`get_homework_detail`、`get_homework_deadlines`（逐份查详情后按 DDL 排序）、`list_exams`。
- 资料与云盘：`list_materials` 支持文件夹下钻，`find_materials` 关键词递归（默认 2 层），`download_material` 流式写盘；`list_pan_files` 查个人云盘。
- 通知：`list_notices` 支持未读过滤与关键词，正文摘要 160 字。
- 签到 / 测验 / 提交：源码中不存在对应实现，README 与 CLI 帮助里都写明不做。

## 使用方式

```bash
pip install -r requirements.txt   # requests / pycryptodome / mcp / PySide6 / windows-toasts / pywin32
pip install -e .                  # 可选：得到 xxt / xuexitong-mcp 等入口
copy config.example.json config.json   # 填 phone / password
```

MCP 客户端里把 `command` 写成本机 python 的绝对路径、`args` 指向 `xuexitong_server.py` 最稳（README 特别提醒别用 `pythonw.exe`、别用 Store 版 python 占位程序）。桌面助手用 `pythonw -m assistant.app`，或双击 `学习通小助手.bat`。命令行示例：`xxt today`、`xxt week --grid`、`xxt hw`、`xxt chapters 课程名`、`xxt download 课程名 --find 实验 --dir D:\dst`。

## 目录结构

- `xuexitong_server.py`：兼容旧 MCP 配置的直连入口。
- `xuexitong_mcp/client.py`：协议与数据解析层；`server.py`：16 个 `@mcp.tool()`；`cli.py`：`xxt` 子命令。
- `xuexitong_mcp/weekgrid.py`、`widget.py`：终端课表网格与旧版 tkinter 悬浮窗。
- `assistant/`：桌面助手（`snapshot.py` 巡检、`store.py` 基线、`notify.py` Toast、`reminders.py` DDL 分级、`app.py` PySide6 UI、`watch.py` 无 GUI 轮询）。
- `tools/`、`tests/`、`docs/`、`pyproject.toml`、`XuexitongAssistant.spec`（PyInstaller）。

## 许可协议

MIT。允许商用、修改、再分发，需保留版权与许可声明。README 强调只读定位，并建议用环境变量而非落盘 `config.json` 保管凭据。

## 风险提示

`config.json` 里是明文的手机号与密码；README 也承认把凭据当工具参数传会进客户端对话历史。桌面助手会在后台每 30 分钟巡检一轮（另有 0.8s 节流），账号仍会持续产生请求，存在触发风控与异常登录提醒的可能。下载接口会被重定向到人机验证页，需要人工输入验证码。依赖 PySide6 / pywin32 / windows-toasts，跨平台能力有限；`pip install .` 非 editable 安装时找不到 `config.json` 是已知坑。
