# Dainoar/SuperAutoStudy

> Spring Boot + Dubbo 的分布式刷课后端

| 项 | 值 |
| --- | --- |
| 原仓库 | https://github.com/Dainoar/SuperAutoStudy |
| Star | 913 |
| 主要语言 | Java |
| 许可协议 | Apache-2.0（LICENSE 为 Apache 2.0 全文） |
| 分类 | 协议自动化 |
| 本地镜像 | site/repos/Dainoar__SuperAutoStudy/ |

## 项目定位

把「刷课」当成一个后端系统来做：以 Spring Boot 单体起步，但按微服务方式组织——Dubbo 做服务治理、Nacos 做注册发现、RabbitMQ 做任务队列、Redis 做缓存、MySQL 存任务与用户。README 强调「高并发任务调度」「断点续学」「自研 Super 题库」。对想二次开发成多用户服务端的人来说结构比单机脚本清晰，代价是部署复杂度高。

## 实现原理

### 登录方式

`SuperStarLoginServiceImpl` 用 OkHttp `POST https://passport2.chaoxing.com/fanyalogin`，表单带 `refer`、`forbidotherlogin=0` 等字段；用自定义 `CookieJar` 收集 cookie，序列化后写入 `th_wk_user` 表（`SuperStarCookieMapper`），过期再重新登录。另有 `utils/AESCipher.java`（AES/CBC/NoPadding + 手写 PKCS7）用于参数加密，密钥来自 `application.yml` 的 `super-star.aesKey`。

### 任务点处理

- **章节任务点**：`CourseUtil` 里 `GET https://mooc1.chaoxing.com/mooc-ans/knowledge/cards?clazzid=&courseid=&knowledgeid=&cpi=&mooc2=1` 解析出任务点列表。
- **视频 / 音频**：先 `GET ananas/status/{objectid}?k=<fid>&flag=normal` 取 `dtoken` 与 `duration`，再循环 `GET mooc1.chaoxing.com/mooc-ans/multimedia/log/a/{cpi}/{dtoken}`，参数含 `clazzId`、`playingTime`、`duration`、`clipTime=0_<duration>`、`objectId`、`otherInfo`、`jobid`、`userid`、`isdrag=3`、`view=pc`、`enc`、`rt`、`dtype`、`_t`；`enc` 由 `getEnc(clazzId, jobid, objectId, playingTime, duration, uid)` 生成（同款加盐 MD5），`rt` 依次尝试 0.9 与 1，403 时重试。节奏受 `super-star.yml` 的 `study.chaoxing.speed`（默认 3）控制。
- **作业 / 测验**：`mooc-ans/api/work` 取题，`mooc-ans/work/addStudentWorkNewWeb` 提交——代码注释标注 2025/4/26 接口变更过，说明这块最容易随平台改动而失效。
- **字体混淆**：`utils/FontDecoder.java`、`TTFFileParser.java` 配合 `resources/font_map_table.json` 还原。
- **题库**：`TiKuConfig` 的 `baseUrl` 默认 `http://tk.xxtmooc.com/api/q`，可配多个 `endpoint`（`name` + `token`）。
- **调度**：`TaskScheduleManager` 管线程池（`FreeThreadPoolConfig` + `PriorityRejectPolicy`），日志经 `BlockingQueue` 批量落库，`RollBackManager` 在停机时回滚未完成任务状态。

## 使用方式

需要自备 MySQL、Redis、RabbitMQ、Nacos 与 Dubbo 环境，导入 `sql/` 下 `tihai.sql`、`th_wk_user.sql`、`th_wk_queue.sql`、`th_wk_log.sql`，再改 `application.yml`（默认 `dev` profile，端口 3030）与 `super-star.yml`（线程池、倍速、请求头、AES 密钥）。README 指向外部文档站与 Releases 的「轻量版」JAR。

## 目录结构

- `src/main/java/com/tihai/`：`common/`（Job、JobInfo、AnswerField、FontHashDAO 等 DTO）、`config/`（Rabbit、线程池、题库、Orika）、`controller/`、`domain/chaoxing/`（WkUser、SuperStarTask、SuperStarLog）、`dubbo/`、`manager/`、`mapper/`、`queue/`、`service/superstar/`、`utils/`（`CourseUtil` 核心协议、`AESCipher`、`Decode`、`FontDecoder`、`TTFFileParser`、`Query`）。
- `src/main/resources/`：`application*.yml`、`bootstrap.yml`、`super-star.yml`、`font_map_table.json`。
- `sql/`：建表脚本；`pom.xml`：依赖清单（含 `dashscope-sdk-java`）。

## 许可协议

Apache-2.0，允许商用、修改、再分发，需保留声明与 NOTICE；README 标注 Copyright 2024–2025。

## 风险提示

README 写「提供 Docker Compose 一键部署」，但仓库里并没有 docker-compose 文件（只有指向外部部署文档的链接），以代码为准：中间件要手工准备。用户 cookie 明文落库，AES 密钥写在配置文件里。题库接口是 `http://` 明文，题干外发。默认 3 倍速 + 多线程并发，风控暴露面比单机脚本大。README 的「考试系统开发中」与代码一致——`src` 内未见考试模块，只有作业/测验。项目依赖 Nacos/Dubbo，本地跑起来的成本较高，版本兼容问题需自行排查。
