# -*- coding: utf-8 -*-
import json
import os
import sys
import traceback
from concurrent.futures.thread import ThreadPoolExecutor

if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
from dataclasses import dataclass
from enum import Enum
from queue import PriorityQueue, ShutDown
from threading import RLock

from tqdm import tqdm

from api.answer import Tiku
from api.base import Chaoxing, Account, StudyResult, request_stop, clear_stop, is_stop_requested
from api.exceptions import LoginError, InputFormatError
from api.logger import logger
from mouse_input import click_select, click_select_multi


class ChapterResult(Enum):
    SUCCESS = 0
    ERROR = 1
    NOT_OPEN = 2
    PENDING = 3


def format_time(num, suffix='', divisor=''):
    total_time = round(num)
    sec = total_time % 60
    mins = (total_time % 3600) // 60
    hrs = total_time // 3600
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{sec:02d}"
    return f"{mins:02d}:{sec:02d}"


def get_timestamp():
    import time
    return str(int(time.time() * 1000))


def log_error(func):
    import threading
    def wrapper(*args, **kwargs):
        try:
            func(*args, **kwargs)
        except BaseException as e:
            logger.error(f"Error in thread {threading.current_thread().name}: {e}")
            traceback.print_exception(type(e), e, e.__traceback__)
            raise
    return wrapper


def get_project_dir():
    if getattr(sys, 'frozen', False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))


def create_default_configs():
    proj_dir = get_project_dir()
    accounts_path = os.path.join(proj_dir, "accounts.json")
    if not os.path.exists(accounts_path):
        with open(accounts_path, "w", encoding="utf-8") as f:
            json.dump({"accounts": []}, f, ensure_ascii=False, indent=2)
        print(f"  已创建 accounts.json，请填写账号信息后重启")

    config_path = os.path.join(proj_dir, "config.ini")
    if not os.path.exists(config_path):
        import configparser
        config = configparser.ConfigParser()
        config["common"] = {"speed": "1.0", "jobs": "4", "notopen_action": "continue"}
        config["tiku"] = {
            "provider": "TikuLocal",
            "submit": "true",
            "cover_rate": "0.5",
            "min_interval_seconds": "3",
        }
        with open(config_path, "w", encoding="utf-8") as f:
            config.write(f)
        print(f"  已创建 config.ini，请确认配置后重启")


def load_accounts():
    accounts_path = os.path.join(get_project_dir(), "accounts.json")
    if not os.path.exists(accounts_path):
        create_default_configs()
        sys.exit(0)
    with open(accounts_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    accounts = data.get("accounts", [])
    if not accounts:
        print("\n  accounts.json 中无账号，请先填写账号信息")
        sys.exit(0)
    return accounts


def load_config():
    import configparser
    config = configparser.ConfigParser()
    config_path = os.path.join(get_project_dir(), "config.ini")
    if os.path.exists(config_path):
        config.read(config_path, encoding="utf8")
    return config


def show_accounts(accounts):
    print("\n  ===================================")
    print("    超星学习通刷课工具")
    print("  ===================================")
    print("  编号  姓名          账号")
    print("  -----------------------------------")
    for acc in accounts:
        print(f"  [{acc['id']}]   {acc['name']:<8}  {acc['username']}")
    print("  -----------------------------------")
    print("  [T]   题库管理")
    print("  [0]   退出")
    print("  -----------------------------------")


def select_account(accounts):
    options = []
    for a in accounts:
        options.append((str(a["id"]), f"[{a['id']}]   {a['name']:<8}  {a['username']}"))
    options.append(("T", "[T]  题库管理"))
    options.append(("0", "[0]  退出"))
    while True:
        val = click_select(
            "超星学习通刷课工具 - 账号选择",
            options,
            prompt="  请选择账号: ",
        )
        if val is None or val == "0":
            sys.exit(0)
        if val.upper() == "T":
            tiku_management()
            continue
        try:
            num = int(val)
            for acc in accounts:
                if acc["id"] == num:
                    return acc
            print("\n  [!] 无效的账号编号")
        except ValueError:
            print("\n  [!] 输入无效（仅支持编号或 T）")


def show_menu(account):
    print(f"\n  > 已选择: {account['name']} ({account['username']})")
    print("  -----------------------------------")
    print("  [1] 查看课程列表")
    print("  [2] 开始刷课（全部课程）")
    print("  [3] 指定课程刷课")
    print("  [4] 导入 cookies")
    print("  [5] 签到监控")
    print("  [6] 导出题目到 Word/Excel")
    print("  [7] 爬取题库（遍历章节，AI 搜题并存入本地库）")
    print("  [0] 返回上级")
    print("  -----------------------------------")


def init_chaoxing(account, config):
    username = account.get("username", "")
    password = account.get("password", "")
    use_cookies = account.get("cookies", "")

    tiku = Tiku()
    tiku_config = {}
    if config.has_section("tiku"):
        tiku_config = dict(config.items("tiku"))
    tiku.config_set(tiku_config)
    tiku = tiku.get_tiku_from_config()
    tiku.init_tiku()

    if use_cookies and not tiku.DISABLE:
        pass

    acc = Account(username, password)
    speed = float(config.get("common", "speed", fallback="1.0"))
    speed = min(2.0, max(1.0, speed))
    jobs = int(config.get("common", "jobs", fallback="4"))
    # 章节内视频并发, 默认跟随 jobs
    video_jobs = int(config.get("common", "video_jobs", fallback=str(jobs)))
    notopen_action = config.get("common", "notopen_action", fallback="retry")

    chaoxing = Chaoxing(account=acc, tiku=tiku)
    return chaoxing, {"speed": speed, "jobs": jobs, "video_jobs": video_jobs, "notopen_action": notopen_action}


def process_job(chaoxing, course, job, job_info, speed):
    if job["type"] == "video":
        logger.trace(f"识别到视频任务, 任务章节: {course['title']} 任务ID: {job['jobid']}")
        video_result = chaoxing.study_video(course, job, job_info, _speed=speed, _type="Video")
        if video_result.is_failure():
            logger.warning("当前任务非视频任务, 正在尝试音频任务解码")
            video_result = chaoxing.study_video(course, job, job_info, _speed=speed, _type="Audio")
        if video_result.is_failure():
            logger.warning(f"出现异常任务 -> 任务章节: {course['title']} 任务ID: {job['jobid']}, 已跳过")
        return video_result
    elif job["type"] == "document":
        logger.trace(f"识别到文档任务, 任务章节: {course['title']} 任务ID: {job['jobid']}")
        return chaoxing.study_document(course, job)
    elif job["type"] == "workid":
        logger.trace(f"识别到章节检测任务, 任务章节: {course['title']}")
        return chaoxing.study_work(course, job, job_info)
    elif job["type"] == "read":
        logger.trace(f"识别到阅读任务, 任务章节: {course['title']}")
        return chaoxing.study_read(course, job, job_info)
    elif job["type"] == "live":
        logger.trace(f"识别到直播任务, 任务章节: {course['title']} 任务ID: {job['jobid']}")
        try:
            from api.live import Live
            from api.live_process import LiveProcessor
            import threading
            defaults = {
                "userid": chaoxing.get_uid(),
                "clazzId": course.get("clazzId"),
                "knowledgeid": job_info.get("knowledgeid")
            }
            live = Live(
                attachment=job,
                defaults=defaults,
                course_id=course.get("courseId"),
                session_manager=chaoxing.session_manager
            )
            thread = threading.Thread(
                target=LiveProcessor.run_live,
                args=(live, speed),
                daemon=True
            )
            thread.start()
            thread.join()
            return StudyResult.SUCCESS
        except Exception as e:
            logger.error(f"处理直播任务时出错: {str(e)}")
            return StudyResult.ERROR
    logger.error(f"未知任务类型: {job['type']}")
    return StudyResult.ERROR


def process_chapter(chaoxing, course, point, speed, worker_num=1):
    logger.info(f'当前章节: {point["title"]}')
    if point.get("has_finished"):
        logger.info(f'章节：{point["title"]} 已完成所有任务点')
        return ChapterResult.SUCCESS

    chaoxing.rate_limiter.limit_rate(random_time=True, random_min=0, random_max=0.2)

    jobs, job_info = chaoxing.get_job_list(course, point)

    if job_info.get("notOpen", False):
        return ChapterResult.NOT_OPEN

    if not jobs:
        pass

    job_results = []
    # 章节内任务点并发数跟随 config 的 jobs, 不再硬编码 5
    with ThreadPoolExecutor(max_workers=max(1, worker_num)) as executor:
        for result in executor.map(lambda j: process_job(chaoxing, course, j, job_info, speed), jobs):
            job_results.append(result)

    for result in job_results:
        if result.is_failure():
            return ChapterResult.ERROR

    return ChapterResult.SUCCESS


@dataclass(order=True)
class ChapterTask:
    index: int
    point: dict
    result: ChapterResult = ChapterResult.PENDING
    tries: int = 0


class JobProcessor:
    def __init__(self, chaoxing, course, tasks, config):
        if "jobs" not in config or not config["jobs"]:
            config["jobs"] = 4
        self.chaoxing = chaoxing
        self.course = course
        self.speed = config["speed"]
        self.max_tries = 5
        self.tasks = tasks
        self.failed_tasks = []
        self.task_queue = PriorityQueue()
        self.retry_queue = PriorityQueue()
        self.threads = []
        # 章节并发与章节内视频并发分开控制
        self.worker_num = max(1, config["jobs"])
        self.video_worker_num = max(1, config.get("video_jobs", config["jobs"]))
        self.config = config
        import time
        self.time = time

    def run(self):
        clear_stop()
        for task in self.tasks:
            self.task_queue.put(task)
        for i in range(self.worker_num):
            import threading
            thread = threading.Thread(target=self.worker_thread, daemon=True)
            self.threads.append(thread)
            thread.start()
        import threading
        threading.Thread(target=self.retry_thread, daemon=True).start()
        try:
            # 轮询替代 join(): Windows 上主线程卡在 join() 的锁等待时,
            # Ctrl+C 的 KeyboardInterrupt 无法打断; 改用 sleep 轮询让主线程
            # 周期性回到字节码, 从而能响应中断。
            while True:
                with self.task_queue.mutex:
                    if self.task_queue.unfinished_tasks == 0:
                        break
                self.time.sleep(0.2)
        except KeyboardInterrupt:
            logger.warning("收到中断，正在停止刷课...")
            self._stop_workers()
            raise
        self.time.sleep(0.5)
        self._stop_workers()

    def _stop_workers(self):
        # 置位全局停止标志, 让正在跑的 study_* 循环提前退出; 再关闭队列停止 worker 取新任务
        request_stop()
        for q in (self.task_queue, self.retry_queue):
            try:
                q.shutdown(immediate=True)
            except Exception:
                pass

    @log_error
    def worker_thread(self):
        tqdm.set_lock(tqdm.get_lock())
        while True:
            try:
                task = self.task_queue.get()
            except ShutDown:
                logger.info("Queue shut down")
                return
            try:
                task.result = process_chapter(self.chaoxing, self.course, task.point, self.speed, self.video_worker_num)
            except Exception as e:
                # 章节处理异常(网络/解析等)必须 task_done, 否则 unfinished_tasks 不归零,
                # run() 的轮询会死循环等待, 整个刷课卡住
                logger.error(f"处理章节异常: {task.point['title']} -> {e}")
                self.failed_tasks.append(task)
                try:
                    self.task_queue.task_done()
                except ValueError:
                    pass
                continue
            # 中断后不再进入重试分支, 优雅退出线程, 避免向已关闭队列 put 抛 ShutDown
            if is_stop_requested():
                try:
                    self.task_queue.task_done()
                except ValueError:
                    pass
                return
            match task.result:
                case ChapterResult.SUCCESS:
                    logger.debug("Task success: {}", task.point["title"])
                    self.task_queue.task_done()
                case ChapterResult.NOT_OPEN:
                    if self.config["notopen_action"] == "continue":
                        logger.warning("章节未开启: {}, 正在跳过", task.point["title"])
                        self.task_queue.task_done()
                        continue
                    if task.tries >= self.max_tries:
                        logger.error(
                            "章节未开启: {} 可能由于上一章节的章节检测未完成, 也可能由于该章节因为时效已关闭，请手动检查完成并提交再重试。",
                            task.point["title"]
                        )
                        self.task_queue.task_done()
                        continue
                    self.retry_queue.put(task)
                case ChapterResult.ERROR:
                    task.tries += 1
                    logger.warning("Retrying task {} ({}/{} attempts)", task.point["title"], task.tries, self.max_tries)
                    if task.tries >= self.max_tries:
                        logger.error("Max retries reached for task: {}", task.point["title"])
                        self.failed_tasks.append(task)
                        self.task_queue.task_done()
                        continue
                    self.retry_queue.put(task)
                case _:
                    logger.error("Invalid task state {} for task {}", task.result, task.point["title"])
                    self.failed_tasks.append(task)
                    self.task_queue.task_done()

    @log_error
    def retry_thread(self):
        try:
            while True:
                task = self.retry_queue.get()
                self.task_queue.put(task)
                self.task_queue.task_done()
                self.time.sleep(1)
        except ShutDown:
            pass


def process_course(chaoxing, course, config):
    logger.info(f"开始学习课程: {course['title']}")
    point_list = chaoxing.get_course_point(course["courseId"], course["clazzId"], course["cpi"])

    _old_format_sizeof = tqdm.format_sizeof
    tqdm.format_sizeof = format_time
    tqdm.set_lock(RLock())

    tasks = []
    for i, point in enumerate(point_list["points"]):
        task = ChapterTask(point=point, index=i)
        tasks.append(task)

    p = JobProcessor(chaoxing, course, tasks, config)
    p.run()

    tqdm.format_sizeof = _old_format_sizeof


def filter_courses(all_course, course_list):
    if not course_list:
        selected = click_select_multi(
            "课程列表",
            [(str(i + 1), f"ID: {course['courseId']}  课程名: {course['title']}") for i, course in enumerate(all_course)],
            prompt="请选择课程（点击切换勾选，回车=全部/确认，Esc 取消）: ",
        )
        if selected is None:
            return []
        if not selected:
            return all_course
        return [all_course[int(idx) - 1] for idx in selected if 1 <= int(idx) <= len(all_course)]

    course_task = []
    course_ids = []
    for course in all_course:
        if course["courseId"] in course_list and course["courseId"] not in course_ids:
            course_task.append(course)
            course_ids.append(course["courseId"])
    if not course_task:
        course_task = all_course
    return course_task


def brush_courses(account, config, course_ids=None):
    chaoxing, common_config = init_chaoxing(account, config)

    use_cookies = account.get("cookies", "")
    if use_cookies:
        import tempfile
        cookie_path = os.path.join(tempfile.gettempdir(), "chaoxing_cookies.txt")
        with open(cookie_path, "w") as f:
            f.write(use_cookies)
        from api.config import GlobalConst as gc
        old_path = gc.COOKIES_PATH
        gc.COOKIES_PATH = cookie_path

    _login_state = chaoxing.login(login_with_cookies=bool(use_cookies))
    if not _login_state["status"]:
        raise LoginError(_login_state["msg"])

    all_course = chaoxing.get_course_list()
    course_task = filter_courses(all_course, course_ids)

    logger.info(f"课程列表过滤完毕, 当前课程任务数量: {len(course_task)}")
    for course in course_task:
        process_course(chaoxing, course, common_config)

    logger.info("所有课程学习任务已完成")


def view_courses(account, config, verbose=True):
    chaoxing, _ = init_chaoxing(account, config)
    use_cookies = account.get("cookies", "")
    _login_state = chaoxing.login(login_with_cookies=bool(use_cookies))
    if not _login_state["status"]:
        raise LoginError(_login_state["msg"])

    all_course = chaoxing.get_course_list()
    if verbose:
        print("\n" + "=" * 50)
        print(f"  {account['name']} 的课程列表")
        print("=" * 50)
        for i, course in enumerate(all_course):
            print(f"  [{i + 1}] {course['title']} (ID: {course['courseId']})")
        print("=" * 50)
    return all_course


def import_cookies(account):
    print("\n  粘贴 cookies 字符串 (按回车确认):")
    cookies = input("  > ").strip()
    if not cookies:
        print("  [!] cookies 为空，已取消")
        return

    accounts_path = os.path.join(get_project_dir(), "accounts.json")
    with open(accounts_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    for acc in data["accounts"]:
        if acc["id"] == account["id"]:
            acc["cookies"] = cookies
            break

    with open(accounts_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    account["cookies"] = cookies
    print(f"  [OK] cookies 已保存")


def start_sign_monitor(account, config):
    from api.base import Account, Chaoxing
    from api.answer import Tiku
    from api.sign import SignIn

    username = account.get("username", "")
    password = account.get("password", "")
    use_cookies = account.get("cookies", "")

    tiku = Tiku()
    tiku_config = {}
    if config.has_section("tiku"):
        tiku_config = dict(config.items("tiku"))
    tiku.config_set(tiku_config)
    tiku = tiku.get_tiku_from_config()
    tiku.init_tiku()

    acc = Account(username, password)
    chaoxing = Chaoxing(account=acc, tiku=tiku)
    _login_state = chaoxing.login(login_with_cookies=bool(use_cookies))
    if not _login_state["status"]:
        logger.error(f"登录失败: {_login_state['msg']}")
        return

    courses = chaoxing.get_course_list()
    sign_config = {
        "latitude": account.get("latitude", "30.1234"),
        "longitude": account.get("longitude", "120.5678"),
        "address": account.get("address", ""),
        "photo_object_id": account.get("photo_object_id", ""),
    }

    sign = SignIn(chaoxing.session_manager.get_session(), chaoxing.get_uid(), chaoxing.get_fid())
    sign.monitor(courses, sign_config)


def tiku_management():
    from api.answer import TikuLocal
    config = load_config()
    tiku_config = {}
    if config.has_section("tiku"):
        tiku_config = dict(config.items("tiku"))
    tiku = TikuLocal()
    tiku.config_set(tiku_config)
    tiku.init_tiku()

    while True:
        stats = tiku.stats()
        print("\n  ===================================")
        print("    题库管理")
        print("  ===================================")
        print(f"  总题目数: {stats['total']}")
        for t, c in stats.get('by_type', {}).items():
            print(f"  {t}: {c}")
        print("  -----------------------------------")
        print("  [1] 导出题库到 JSON")
        print("  [2] 从 JSON 导入题库")
        print("  [0] 返回")
        print("  -----------------------------------")
        choice = click_select(
            "题库管理",
            [("1", "导出题库到 JSON"), ("2", "从 JSON 导入题库"), ("0", "返回")],
            prompt="  请选择: ",
        )
        if choice is None:
            choice = "0"
        if choice == "0":
            tiku.close()
            break
        elif choice == "1":
            filepath = input("  导出文件名 (默认 tiku_export.json): ").strip()
            if not filepath:
                filepath = "tiku_export.json"
            count = tiku.export_json(filepath)
            print(f"  [OK] 已导出 {count} 题到 {filepath}")
        elif choice == "2":
            filepath = input("  导入文件路径: ").strip()
            if not filepath or not os.path.exists(filepath):
                print("  [!] 文件不存在")
                continue
            count = tiku.import_json(filepath)
            print(f"  [OK] 已导入 {count} 题")
        else:
            print("  [!] 无效选项")


def export_questions(account, config):
    from api.base import Account, Chaoxing
    from api.answer import Tiku

    username = account.get("username", "")
    password = account.get("password", "")
    use_cookies = account.get("cookies", "")

    tiku = Tiku()
    tiku.DISABLE = True
    acc = Account(username, password)
    chaoxing = Chaoxing(account=acc, tiku=tiku)
    _login_state = chaoxing.login(login_with_cookies=bool(use_cookies))
    if not _login_state["status"]:
        logger.error(f"登录失败: {_login_state['msg']}")
        return

    courses = chaoxing.get_course_list()
    selected = click_select_multi(
        "选择要导出的课程",
        [(str(i + 1), f"{course['title']} (ID: {course['courseId']})") for i, course in enumerate(courses)],
        prompt="请选择课程（点击切换勾选，回车=全部/确认，Esc 取消）: ",
    )
    if selected is None:
        return
    if selected:
        courses = [courses[int(idx) - 1] for idx in selected if 1 <= int(idx) <= len(courses)]

    all_questions = []
    for course in courses:
        logger.info(f"正在获取课程: {course['title']}")
        point_list = chaoxing.get_course_point(course["courseId"], course["clazzId"], course["cpi"])
        for point in point_list["points"]:
            jobs, job_info = chaoxing.get_job_list(course, point)
            if job_info.get("notOpen", False):
                continue
            for job in jobs:
                if job["type"] != "workid":
                    continue
                try:
                    from api.decode import decode_questions_info
                    session = chaoxing.session_manager.get_session()
                    _url = "https://mooc1.chaoxing.com/mooc-ans/api/work"
                    resp = session.get(_url, params={
                        "api": "1", "workId": job["jobid"].replace("work-", ""),
                        "jobid": job["jobid"], "originJobId": job["jobid"],
                        "needRedirect": "true", "skipHeader": "true",
                        "knowledgeid": str(job_info["knowledgeid"]),
                        "ktoken": job_info["ktoken"], "cpi": job_info["cpi"],
                        "ut": "s", "clazzId": course["clazzId"],
                        "enc": job["enc"], "mooc2": "1", "courseid": course["courseId"],
                    })
                    if resp.status_code != 200:
                        continue
                    questions = decode_questions_info(resp.text)
                    for q in questions.get("questions", []):
                        q["course"] = course["title"]
                        q["chapter"] = point["title"]
                        all_questions.append(q)
                    logger.info(f"  {point['title']}: 提取 {len(questions.get('questions', []))} 题")
                except Exception as e:
                    logger.debug(f"提取失败: {e}")

    if not all_questions:
        print("  [!] 未找到题目")
        return

    fmt = click_select("导出格式", [("2", "JSON"), ("1", "Excel")], prompt="  导出格式 ([1] Excel [2] JSON): ")
    if fmt is None:
        return
    if fmt == "2":
        filepath = input("  文件名 (默认 questions.json): ").strip() or "questions.json"
        import json
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(all_questions, f, ensure_ascii=False, indent=2)
        print(f"  [OK] 已导出 {len(all_questions)} 题到 {filepath}")
    else:
        try:
            import openpyxl
            filepath = input("  文件名 (默认 questions.xlsx): ").strip() or "questions.xlsx"
            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "题目"
            ws.append(["课程", "章节", "题型", "题目", "选项", "答案"])
            for q in all_questions:
                ws.append([
                    q.get("course", ""), q.get("chapter", ""),
                    q.get("type", ""), q.get("title", ""),
                    q.get("options", ""), ""
                ])
            wb.save(filepath)
            print(f"  [OK] 已导出 {len(all_questions)} 题到 {filepath}")
        except ImportError:
            print("  [!] 需要安装 openpyxl: pip install openpyxl")
            filepath = input("  文件名 (默认 questions.json): ").strip() or "questions.json"
            import json
            with open(filepath, "w", encoding="utf-8") as f:
                json.dump(all_questions, f, ensure_ascii=False, indent=2)
            print(f"  [OK] 已导出 {len(all_questions)} 题到 {filepath}")


def crawl_tiku(account, config):
    from api.answer import TikuLocal
    import requests
    from lxml import etree
    from requests.cookies import cookiejar_from_dict

    print("\n  ===================================")
    print("    爬取题库")
    print("  ===================================")
    print("  [1] 自测爬取（从自测结果拿官方答案，最准）")
    print("  [2] AI 爬取（遍历章节，AI 搜题并存入本地库）")
    print("  [3] 提交后回溯批改（先提交，再从批改结果提取正确答案）")
    print("  [0] 返回")
    print("  -----------------------------------")
    mode = click_select(
        "爬取题库",
        [("1", "自测爬取（官方答案，最准）"), ("2", "AI 爬取（遍历章节 AI 搜题）"), ("3", "提交后回溯批改"), ("0", "返回")],
        prompt="  请选择: ",
    )
    if mode is None:
        return

    if mode == "0":
        return
    elif mode == "1":
        crawl_selftest(account, config)
    elif mode == "2":
        crawl_by_ai(account, config)
    elif mode == "3":
        crawl_review(account, config)
    else:
        print("  [!] 无效选项")


def crawl_selftest(account, config):
    from api.answer import TikuLocal
    import requests
    from lxml import etree
    from requests.cookies import cookiejar_from_dict
    import re

    username = account.get("username", "")
    password = account.get("password", "")
    use_cookies = account.get("cookies", "")

    tiku_config = {}
    if config.has_section("tiku"):
        tiku_config = dict(config.items("tiku"))
    local = TikuLocal()
    local.config_set(tiku_config)
    local.init_tiku()

    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0"
    })

    if use_cookies:
        cookies_dict = {}
        for item in use_cookies.split(";"):
            if "=" not in item:
                continue
            k, v = item.strip().split("=", 1)
            cookies_dict[k] = v
        session.cookies = cookiejar_from_dict(cookies_dict)

    fid = session.cookies.get("fid", "")
    if not fid:
        logger.error("Cookie 中缺少 fid，请重新登录或导入 Cookie")
        return

    resp = session.get(f"https://exm-mayuan-ans.chaoxing.com/selftest/courses?fid={fid}")
    if resp.status_code != 200:
        logger.error("获取自测课程列表失败")
        return
    html = etree.HTML(resp.text)
    course_ids = html.xpath('//ul[@class="infoList"]/li/@id')
    course_names = html.xpath('//ul[@class="infoList"]/li/div/p/span/text()')

    if not course_ids:
        print("  [!] 未找到有自测入口的课程")
        return

    selected_idx = click_select_multi(
        "有自测入口的课程",
        [(str(i + 1), cname) for i, cname in enumerate(course_names)],
        prompt="请选择课程（点击切换勾选，回车=全部/确认，Esc 取消）: ",
    )
    if selected_idx is None:
        return
    if selected_idx:
        selected = [(course_ids[int(idx) - 1], course_names[int(idx) - 1]) for idx in selected_idx if 1 <= int(idx) <= len(course_ids)]
    else:
        selected = list(zip(course_ids, course_names))

    import time
    total = 0
    for course_id, course_name in selected:
        logger.info(f"正在爬取自测: {course_name}")
        resp = session.get(f"https://exm-mayuan-ans.chaoxing.com/selftest/mode?courseId={course_id}")
        if resp.status_code != 200:
            continue
        html = etree.HTML(resp.text)
        class_ids = html.xpath('//input[@name="classId"]/@value')
        cpis = html.xpath('//input[@name="cpi"]/@value')
        if not class_ids or not cpis:
            continue
        class_id, cpi = class_ids[0], cpis[0]

        resp = session.get(
            f"https://exm-mayuan-ans.chaoxing.com/selftest/chapter-test"
            f"?courseId={course_id}&classId={class_id}&cpi={cpi}"
        )
        if resp.status_code != 200:
            continue
        html = etree.HTML(resp.text)
        dir_ids = html.xpath('//div[@class="topicList"]/ul[@class="con"]/li/@id')
        if not dir_ids:
            logger.info(f"  {course_name}: 无自测目录")
            continue

        names = html.xpath('//div[@class="topicList"]/ul[@class="con"]/li/div/p/text()')

        for idx, dir_id in enumerate(dir_ids):
            try:
                resp = session.get(
                    f"https://exm-mayuan-ans.chaoxing.com/selftest/start-test"
                    f"?courseId={course_id}&classId={class_id}&cpi={cpi}&dirid={dir_id}&reset=true&protocol_v=1"
                )
                if resp.status_code != 200:
                    continue
                exam_id = re.search(r'examId=(.*?)&', resp.text)
                answer_id = re.search(r'examAnswerId=([^&"\'\s]+)', resp.text)
                if not exam_id:
                    continue
                exam_id = exam_id.group(1)
                answer_id = answer_id.group(1) if answer_id else "301964"

                url = (
                    f"https://exm-mayuan-ans.chaoxing.com/exam/phone/look-detail"
                    f"?courseId={course_id}&classId={class_id}&examId={exam_id}"
                    f"&examAnswerId={answer_id}&protocol_v=1"
                )
                resp = session.get(url)
                if resp.status_code != 200:
                    continue

                html = etree.HTML(resp.text)
                questions = html.xpath(
                    '//div[contains(@class, "zm_box") and contains(@class, "bgColor")]'
                )
                answers = html.xpath('//div[contains(@class, "zr_bg")]')

                for qi, qnode in enumerate(questions):
                    stem = "".join(qnode.xpath('.//text()')).strip()
                    stem = re.sub(r'[A-F]\s*[.、:：]\s*', '', stem).strip()
                    answer = "".join(answers[qi].xpath('.//text()')).strip() if qi < len(answers) else ""
                    if stem and answer:
                        local.add_question(stem, answer, "")
                        total += 1

                dir_name = names[idx] if idx < len(names) else dir_id
                logger.info(f"  {dir_name}: 提取 {len(questions)} 题")
                time.sleep(1)
            except Exception as e:
                logger.debug(f"爬取失败: {e}")

    local.close()
    logger.info(f"自测爬取完成，共导入 {total} 题到本地题库")


def crawl_by_ai(account, config):
    from api.base import Account, Chaoxing
    from api.answer import Tiku
    from api.decode import decode_questions_info

    username = account.get("username", "")
    password = account.get("password", "")
    use_cookies = account.get("cookies", "")

    tiku_config = {}
    if config.has_section("tiku"):
        tiku_config = dict(config.items("tiku"))
    tiku = Tiku()
    tiku.config_set(tiku_config)
    tiku = tiku.get_tiku_from_config()
    tiku.init_tiku()

    if tiku.DISABLE:
        print("  [!] 未配置 AI 题库，AI 爬取需要 Bailian/SiliconFlow")
        return

    acc = Account(username, password)
    chaoxing = Chaoxing(account=acc, tiku=tiku)
    _login_state = chaoxing.login(login_with_cookies=bool(use_cookies))
    if not _login_state["status"]:
        logger.error(f"登录失败: {_login_state['msg']}")
        return

    courses = chaoxing.get_course_list()
    selected_idx = click_select_multi(
        "选择要 AI 爬取的课程",
        [(str(i + 1), f"{course['title']} (ID: {course['courseId']})") for i, course in enumerate(courses)],
        prompt="请选择课程（点击切换勾选，回车=全部/确认，Esc 取消）: ",
    )
    if selected_idx is None:
        return
    if selected_idx:
        courses = [courses[int(idx) - 1] for idx in selected_idx if 1 <= int(idx) <= len(courses)]

    import time
    total_saved = 0
    for course in courses:
        logger.info(f"正在 AI 爬取: {course['title']}")
        point_list = chaoxing.get_course_point(course["courseId"], course["clazzId"], course["cpi"])
        for point in point_list["points"]:
            if point.get("has_finished"):
                continue
            jobs, job_info = chaoxing.get_job_list(course, point)
            if job_info.get("notOpen", False):
                continue
            for job in jobs:
                if job["type"] != "workid":
                    continue
                try:
                    session = chaoxing.session_manager.get_session()
                    resp = session.get("https://mooc1.chaoxing.com/mooc-ans/api/work", params={
                        "api": "1", "workId": job["jobid"].replace("work-", ""),
                        "jobid": job["jobid"], "originJobId": job["jobid"],
                        "needRedirect": "true", "skipHeader": "true",
                        "knowledgeid": str(job_info["knowledgeid"]),
                        "ktoken": job_info["ktoken"], "cpi": job_info["cpi"],
                        "ut": "s", "clazzId": course["clazzId"],
                        "enc": job["enc"], "mooc2": "1", "courseid": course["courseId"],
                    })
                    if resp.status_code != 200:
                        continue
                    questions = decode_questions_info(resp.text)
                    qs = questions.get("questions", [])
                    if not qs:
                        continue
                    logger.info(f"  {point['title']}: {len(qs)} 题，正在搜题...")
                    for q in qs:
                        answer = tiku.query(q)
                        if answer:
                            total_saved += 1
                    time.sleep(2)
                except Exception as e:
                    logger.debug(f"提取失败: {e}")

    logger.info(f"AI 爬取完成，共保存 {total_saved} 题到本地题库")


def crawl_review(account, config):
    from api.base import Account, Chaoxing
    from api.answer import Tiku, TikuLocal
    from api.decode import decode_questions_info
    from lxml import etree
    import time, random

    tiku_config = {}
    if config.has_section("tiku"):
        tiku_config = dict(config.items("tiku"))
    tiku = Tiku()
    tiku.config_set(tiku_config)
    tiku = tiku.get_tiku_from_config()
    tiku.init_tiku()
    local = TikuLocal()
    local.config_set(tiku_config)
    local.init_tiku()

    username = account.get("username", "")
    password = account.get("password", "")
    use_cookies = account.get("cookies", "")
    acc = Account(username, password)
    chaoxing = Chaoxing(account=acc, tiku=tiku)
    _login_state = chaoxing.login(login_with_cookies=bool(use_cookies))
    if not _login_state["status"]:
        logger.error(f"登录失败: {_login_state['msg']}")
        return

    courses = chaoxing.get_course_list()
    selected_idx = click_select_multi(
        "选择要回溯批改的课程",
        [(str(i + 1), f"{course['title']} (ID: {course['courseId']})") for i, course in enumerate(courses)],
        prompt="请选择课程（点击切换勾选，回车=全部/确认，Esc 取消）: ",
    )
    if selected_idx is None:
        return
    if selected_idx:
        courses = [courses[int(idx) - 1] for idx in selected_idx if 1 <= int(idx) <= len(courses)]

    print("  注意：提交后回溯批改会占用提交次数，建议先保存不提交")
    save_only_ans = click_select(
        "是否仅保存不提交？",
        [("y", "是（仅保存）"), ("n", "否（保存并提交）")],
        prompt="  是否仅保存不提交？: ",
    )
    if save_only_ans is None:
        save_only_ans = ""
    save_only = (save_only_ans != "y")

    total_saved = 0
    for course in courses:
        logger.info(f"正在处理: {course['title']}")
        point_list = chaoxing.get_course_point(course["courseId"], course["clazzId"], course["cpi"])
        for point in point_list["points"]:
            if point.get("has_finished"):
                continue
            jobs, job_info = chaoxing.get_job_list(course, point)
            if job_info.get("notOpen", False):
                continue
            for job in jobs:
                if job["type"] != "workid":
                    continue
                try:
                    session = chaoxing.session_manager.get_session()
                    resp = session.get("https://mooc1.chaoxing.com/mooc-ans/api/work", params={
                        "api": "1", "workId": job["jobid"].replace("work-", ""),
                        "jobid": job["jobid"], "originJobId": job["jobid"],
                        "needRedirect": "true", "skipHeader": "true",
                        "knowledgeid": str(job_info["knowledgeid"]),
                        "ktoken": job_info["ktoken"], "cpi": job_info["cpi"],
                        "ut": "s", "clazzId": course["clazzId"],
                        "enc": job["enc"], "mooc2": "1", "courseid": course["courseId"],
                    })
                    if resp.status_code != 200:
                        continue
                    questions = decode_questions_info(resp.text)
                    qs = questions.get("questions", [])
                    if not qs:
                        continue

                    logger.info(f"  {point['title']}: {len(qs)} 题")
                    for q in qs:
                        answer = tiku.query(q)
                        if answer:
                            q["answerField"][f'answer{q["id"]}'] = answer
                            q[f'answerSource{q["id"]}'] = "cover"
                        else:
                            if q["type"] == "multiple":
                                q["answerField"][f'answer{q["id"]}'] = "A"
                            elif q["type"] == "judgement":
                                q["answerField"][f'answer{q["id"]}'] = "true"
                            else:
                                q["answerField"][f'answer{q["id"]}'] = "A"
                            q[f'answerSource{q["id"]}'] = "random"

                    py_flag = "" if save_only else "1"
                    questions["pyFlag"] = py_flag
                    for q in qs:
                        questions.update({
                            f'answer{q["id"]}': q["answerField"][f'answer{q["id"]}'],
                            f'answertype{q["id"]}': q["answerField"][f'answertype{q["id"]}'],
                        })
                    del questions["questions"]

                    submit_resp = session.post(
                        "https://mooc1.chaoxing.com/mooc-ans/work/addStudentWorkNew",
                        data=questions,
                        headers={"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"},
                    )
                    if submit_resp.status_code == 200:
                        result = submit_resp.json()
                        logger.info(f"  {point['title']}: {'提交' if save_only else '保存'}{'成功' if result.get('status') else '失败'}")
                    time.sleep(3)

                    if not save_only:
                        work_id = job["jobid"].replace("work-", "")
                        review_url = (
                            f"https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew"
                            f"?courseId={course['courseId']}&workId={work_id}"
                            f"&knowledgeid={job_info['knowledgeid']}&classId={course['clazzId']}"
                            f"&cpi={job_info['cpi']}&ut=s&submit=true"
                        )
                        review_resp = session.get(review_url)
                        if review_resp.status_code == 200:
                            html = etree.HTML(review_resp.text)
                            items = html.xpath('//div[@class="singleQuesId"][@data]')
                            for item in items:
                                title_div = item.find('.//div[@class="Zy_TItle"]')
                                stem = "".join(title_div.itertext()).strip() if title_div is not None else ""
                                if not stem:
                                    continue
                                correct = item.xpath('.//i[contains(@class, "correct")]')
                                if correct:
                                    ans_span = item.xpath('.//span[contains(@class, "zy_answer")]/text()')
                                    if ans_span:
                                        ans = ans_span[0].strip()
                                        local.add_question(stem, ans, "")
                                        total_saved += 1
                        time.sleep(2)
                except Exception as e:
                    logger.debug(f"回溯失败: {e}")

    logger.info(f"回溯批改完成，共保存 {total_saved} 题到本地题库")


accounts = load_accounts()
config = load_config()


def build_main_menu(account):
    return [
        ("1", "查看课程列表"),
        ("2", "开始刷课"),
        ("3", "指定课程刷课"),
        ("4", "导入 cookies"),
        ("5", "签到监控"),
        ("6", "导出题目到 Word/Excel"),
        ("7", "爬取题库"),
        ("0", "退出系统"),
    ]


def main():
    try:
        while True:
            account = select_account(accounts)

            while True:
                val = click_select(
                    f"> 当前账号: {account['name']} ({account['username']})",
                    build_main_menu(account),
                    prompt="  请选择操作: ",
                )
                if val is None or val == "0":
                    break

                if val == "1":
                    try:
                        view_courses(account, config)
                    except KeyboardInterrupt:
                        logger.warning("操作已取消")
                    except Exception as e:
                        logger.error(f"查询课程列表失败: {e}")
                elif val == "2":
                    try:
                        brush_courses(account, config)
                    except LoginError as e:
                        logger.error(f"登录失败: {e}")
                    except KeyboardInterrupt:
                        logger.warning("操作已取消")
                    except Exception as e:
                        logger.error(f"刷课失败: {e}")
                        logger.error(traceback.format_exc())
                elif val == "3":
                    try:
                        courses = view_courses(account, config, verbose=False)
                        selected_idx = click_select_multi(
                            "选择要刷的课程",
                            [(str(i + 1), f"{course['title']} (ID: {course['courseId']})") for i, course in enumerate(courses)],
                            prompt="请选择课程（点击切换勾选，回车=全部/确认，Esc 取消）: ",
                        )
                        if selected_idx is None:
                            continue
                        if not selected_idx:
                            course_ids = [c["courseId"] for c in courses]
                        else:
                            course_ids = [courses[int(idx) - 1]["courseId"] for idx in selected_idx if 1 <= int(idx) <= len(courses)]
                        brush_courses(account, config, course_ids)
                    except KeyboardInterrupt:
                        logger.warning("操作已取消")
                    except Exception as e:
                        logger.error(f"操作失败: {e}")
                elif val == "4":
                    import_cookies(account)
                elif val == "5":
                    try:
                        start_sign_monitor(account, config)
                    except KeyboardInterrupt:
                        logger.warning("操作已取消")
                    except Exception as e:
                        logger.error(f"签到监控失败: {e}")
                elif val == "6":
                    try:
                        export_questions(account, config)
                    except KeyboardInterrupt:
                        logger.warning("操作已取消")
                    except Exception as e:
                        logger.error(f"导出失败: {e}")
                elif val == "7":
                    try:
                        crawl_tiku(account, config)
                    except KeyboardInterrupt:
                        logger.warning("操作已取消")
                    except Exception as e:
                        logger.error(f"爬取题库失败: {e}")
                else:
                    print("  [!] 输入无效")
    except KeyboardInterrupt:
        print("\n  已退出")


main()
