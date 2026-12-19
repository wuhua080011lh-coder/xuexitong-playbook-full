// 选择仓库并镜像到 site/repos/<owner>__<name>/
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const RAW = path.join(ROOT, 'data', '_raw');
const OUT = path.join(ROOT, 'site', 'repos');
const STATE_FILE = path.join(RAW, 'mirror-state.json');

fs.mkdirSync(OUT, { recursive: true });

const meta = JSON.parse(fs.readFileSync(path.join(RAW, 'meta-core.json'), 'utf8'));
const search = JSON.parse(fs.readFileSync(path.join(RAW, 'search.json'), 'utf8'));

const CORE = [
  'unraous/uxuescript',
  'zhu-hailin/chaoxing-ai-assistant',
  'lyj0309/chaoxing-xuexitong-autoflush',
  'Pybsama/Caochaoxing',
  'miraitowa/zhihuishu-chaoxingerya-shuake',
  'Samueli924/chaoxing',
  'DanMo661/Xuexitong-mcp',
  'chenhuilin2/chaoxing-work-export',
  'SocialSisterYi/xuexiaoyi-to-xuexitong-tampermonkey-proxy',
];

// 明显无关：政治宣传 / 无关内容集合 / 垃圾推广
const EXCLUDE = {
  'Dujltqzv/Some-Many-Books': '个人电子书下载清单，与学习通自动化无关，且描述含乱码推广内容',
  'cirosantilli/china-dictatorship': '政治宣传仓库，与学习通自动化无关',
  'cirosantilli/china-dictatroship-7': '政治宣传仓库，与学习通自动化无关',
  'cirosantilli/cirosantilli': '政治宣传仓库，与学习通自动化无关',
  'cirosantilli/x86-bare-metal-examples': 'x86 裸机示例代码，与学习通自动化无关',
  'pxvr-official/1': '与学习通自动化无关的争议话题仓库',
  'gege-circle/.github': '社区组织仓库，与学习通自动化无关',
  'bear-zd/ChaoXingReserveSeat': '图书馆抢座脚本，非课程任务点自动化，与本项目主题不符',
};

const CATEGORY = {
  'unraous/uxuescript': '桌面客户端',
  'zhu-hailin/chaoxing-ai-assistant': '浏览器脚本',
  'lyj0309/chaoxing-xuexitong-autoflush': '协议自动化',
  'Pybsama/Caochaoxing': '签到专项',
  'miraitowa/zhihuishu-chaoxingerya-shuake': '资料汇总',
  'Samueli924/chaoxing': '协议自动化',
  'DanMo661/Xuexitong-mcp': 'AI 与 MCP',
  'chenhuilin2/chaoxing-work-export': '数据导出',
  'SocialSisterYi/xuexiaoyi-to-xuexitong-tampermonkey-proxy': '题库与答题',
  'ocsjs/ocsjs': '浏览器脚本',
  'chaolucky18/xuexitongScript': '浏览器脚本',
  'CodFrm/cxmooc-tools': '浏览器脚本',
  'cxOrz/chaoxing-signin': '签到专项',
  'aquamarine5/ChaoxingSignFaker': '签到专项',
  'lispringing/SuperStar': '协议自动化',
  'Dainoar/SuperAutoStudy': '协议自动化',
  'eric-gitta-moore/chaoxing-sign-app': '签到专项',
  'yatori-dev/yatori-go-console': '协议自动化',
  'yatori-dev/yatori-go-core': '协议自动化',
  'AneryCoft/course_helper': '桌面客户端',
  'ColdThunder11/ChaoXingDownload': '资源下载',
  'liuyunfz/chaoxing_tool': '协议自动化',
  'notnotype/xxt': '题库与答题',
  'destoryD/chaoxing-api': '题库与答题',
  'DaRin1403/xuexitong-autostudy': '浏览器脚本',
  'chettoy/FxxkStar': '协议自动化',
  'March-OwO/Xuexitong-LLM-Assistant': '浏览器脚本',
  'pang-qin/chaoxing-toolkit': '浏览器脚本',
  'tzg-nz/ChaoxingAuto': '协议自动化',
  'sweetcornna/chaoxing-fanya': '桌面客户端',
  'why-y-404/ChaoXing-SuperSrarLearn': '浏览器脚本',
  'Khihl-lucky/ChaoXing-AutoAnswer': '浏览器脚本',
  'vibe-GIF/chaoxing': '协议自动化',
  'LLL-svg-jpg/Online-Course-Assistant': '桌面客户端',
  'kukuqi666/chaoxing-script-ai': '浏览器脚本',
  'xu20060420fan-cell/chaoxing-auto-answer-script': '浏览器脚本',
  'fanlepian1/ChaoXing-Tool': '协议自动化',
  'lingluandf/chaoxing-ai': '桌面客户端',
  'HONGHUTECHNOLOGY/honghueasystudy': '协议自动化',
  'WannaBeCute/chaoxing-apk': '桌面客户端',
  'bclswl0827/Fuck-ChaoXing': '浏览器脚本',
  'lifegpc/fuckchaoxing': '浏览器脚本',
  'Xposed-Modules-Repo/com.yinshibai.chaoxingx': '桌面客户端',
};

// 每个关键词取 star 前 N 名
const TOP_N = 20;

const picked = new Map();
for (const full of CORE) {
  const m = meta[full];
  if (!m || m.__error) continue;
  picked.set(full, { ...m, source: 'core' });
}
for (const key of Object.keys(search)) {
  const items = search[key].items.slice(0, TOP_N);
  for (const it of items) {
    if (picked.has(it.full_name)) continue;
    if (EXCLUDE[it.full_name]) continue;
    picked.set(it.full_name, { ...it, source: 'search:' + search[key].q });
  }
}
for (const full of Object.keys(EXCLUDE)) picked.delete(full);

const list = [...picked.values()].sort((a, b) => b.stars - a.stars);
console.log(`候选仓库 ${list.length} 个`);
fs.writeFileSync(path.join(RAW, 'selection.json'), JSON.stringify(list, null, 2), 'utf8');

const state = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : {};

function sh(cmd, args, opts = {}) {
  return new Promise(resolve => {
    const p = spawn(cmd, args, { cwd: opts.cwd || ROOT, windowsHide: true });
    let out = '', err = '';
    const to = setTimeout(() => { try { p.kill(); } catch {} }, opts.timeout || 180000);
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('close', code => { clearTimeout(to); resolve({ code, out, err }); });
    p.on('error', e => { clearTimeout(to); resolve({ code: -1, out, err: String(e.message) }); });
  });
}

function slug(full) { return full.replace('/', '__'); }

async function downloadZip(url, dst) {
  const zip = dst + '.zip';
  const r = await sh('curl.exe', ['-L', '--fail', '--silent', '--show-error', '--max-time', '240',
    '-o', zip, url], { timeout: 260000 });
  if (r.code !== 0 || !fs.existsSync(zip)) return { ok: false, detail: `curl exit ${r.code} ${r.err.slice(0, 160)}` };
  const size = fs.statSync(zip).size;
  if (size < 1000) return { ok: false, detail: `zip too small ${size}B` };
  const tmp = dst + '__unzip';
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const ex = await sh('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${tmp}' -Force`], { timeout: 240000 });
  fs.rmSync(zip, { force: true });
  if (ex.code !== 0) { fs.rmSync(tmp, { recursive: true, force: true }); return { ok: false, detail: `unzip failed ${ex.err.slice(0, 160)}` }; }
  const inner = fs.readdirSync(tmp);
  if (inner.length === 0) return { ok: false, detail: 'empty archive' };
  fs.rmSync(dst, { recursive: true, force: true });
  if (inner.length === 1 && fs.statSync(path.join(tmp, inner[0])).isDirectory()) {
    fs.renameSync(path.join(tmp, inner[0]), dst);
    fs.rmSync(tmp, { recursive: true, force: true });
  } else {
    fs.renameSync(tmp, dst);
  }
  return { ok: true, detail: `zip ${size}B` };
}

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'release', '__pycache__',
  '.venv', 'venv', '.idea', '.vscode', 'target', '.next', 'coverage', '.pytest_cache']);
const MAX_FILE = 10 * 1024 * 1024;

function cleanup(dir) {
  const skipped = [];
  const removed = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (SKIP_DIRS.has(e.name)) {
          const size = dirSize(p);
          fs.rmSync(p, { recursive: true, force: true });
          removed.push(`${path.relative(dir, p)}/ (${(size / 1024).toFixed(0)}KB)`);
          continue;
        }
        walk(p);
      } else if (e.isFile()) {
        const s = fs.statSync(p).size;
        if (s > MAX_FILE) {
          fs.rmSync(p, { force: true });
          skipped.push(`${path.relative(dir, p)} (${(s / 1048576).toFixed(1)}MB)`);
        }
      }
    }
  })(dir);
  return { skipped, removed };
}

function dirSize(d) {
  let n = 0;
  (function walk(x) {
    for (const e of fs.readdirSync(x, { withFileTypes: true })) {
      const p = path.join(x, e.name);
      if (e.isDirectory()) walk(p);
      else try { n += fs.statSync(p).size; } catch {}
    }
  })(d);
  return n;
}

async function mirror(entry) {
  const full = entry.full_name;
  const dst = path.join(OUT, slug(full));
  const branch = entry.default_branch || 'main';
  const rec = state[full] || { full_name: full, attempts: [] };

  if (fs.existsSync(dst) && fs.readdirSync(dst).length > 0) {
    state[full] = rec;
    return { full, status: 'cached', detail: 'already mirrored' };
  }

  const mark = (channel, ok, detail, bytes) => {
    rec.attempts.push({ channel, ok, detail, at: new Date().toISOString() });
    console.log(`  [${ok ? 'OK' : 'FAIL'}] ${full} <- ${channel} ${detail}`);
  };

  // 渠道 1：git clone --depth 1
  fs.rmSync(dst, { recursive: true, force: true });
  let r = await sh('git', ['clone', '--depth', '1', '--single-branch', `https://github.com/${full}.git`, dst],
    { timeout: 240000 });
  if (r.code === 0 && fs.existsSync(path.join(dst, '.git'))) {
    mark('git clone --depth 1 (github.com)', true, 'success');
    rec.status = 'ok'; rec.channel = 'git clone'; rec.branch = branch;
  } else {
    mark('git clone --depth 1 (github.com)', false, (r.err || '').split('\n').filter(Boolean).slice(-1)[0] || `exit ${r.code}`);
    // 渠道 2：codeload 默认分支
    let z = await downloadZip(`https://codeload.github.com/${full}/zip/refs/heads/${branch}`, dst);
    if (z.ok) { mark(`codeload zip (${branch})`, true, z.detail); rec.status = 'ok'; rec.channel = 'codeload'; rec.branch = branch; }
    else {
      mark(`codeload zip (${branch})`, false, z.detail);
      // 渠道 2b：换分支 master/main
      const alt = branch === 'main' ? 'master' : 'main';
      z = await downloadZip(`https://codeload.github.com/${full}/zip/refs/heads/${alt}`, dst);
      if (z.ok) { mark(`codeload zip (${alt})`, true, z.detail); rec.status = 'ok'; rec.channel = 'codeload'; rec.branch = alt; }
      else {
        mark(`codeload zip (${alt})`, false, z.detail);
        // 渠道 3：镜像加速
        for (const m of ['https://ghfast.top/https://github.com', 'https://gh-proxy.com/https://github.com']) {
          z = await downloadZip(`${m}/${full}/archive/refs/heads/${branch}.zip`, dst);
          if (z.ok) { mark(`mirror ${m}`, true, z.detail); rec.status = 'ok'; rec.channel = m; rec.branch = branch; break; }
          mark(`mirror ${m}`, false, z.detail);
        }
        if (!z.ok) { rec.status = 'failed'; rec.error = 'all channels failed'; }
      }
    }
  }

  if (rec.status === 'ok') {
    const gitDir = path.join(dst, '.git');
    if (fs.existsSync(gitDir)) fs.rmSync(gitDir, { recursive: true, force: true });
    const c = cleanup(dst);
    rec.skipped = c.skipped;
    rec.removed = c.removed;
    rec.bytes = dirSize(dst);
    rec.file_count = countFiles(dst);
  }
  state[full] = rec;
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  return { full, status: rec.status };
}

function countFiles(d) {
  let n = 0;
  (function walk(x) {
    for (const e of fs.readdirSync(x, { withFileTypes: true })) {
      const p = path.join(x, e.name);
      if (e.isDirectory()) walk(p); else n++;
    }
  })(d);
  return n;
}

async function runPool(items, n, fn) {
  const queue = [...items];
  const workers = Array.from({ length: n }, async () => {
    while (queue.length) {
      const it = queue.shift();
      try { await fn(it); } catch (e) { console.log(`  [ERR] ${it.full_name}: ${e.message}`); }
    }
  });
  await Promise.all(workers);
}

await runPool(list, 3, mirror);

fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
const ok = Object.values(state).filter(v => v.status === 'ok').length;
const fail = Object.values(state).filter(v => v.status === 'failed').length;
console.log(`\n完成：成功 ${ok} / 失败 ${fail} / 计划 ${list.length}`);
