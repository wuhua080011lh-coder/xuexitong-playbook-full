// 生成站点数据：data/repos.json、site/data/*、llms.txt、manifest.json
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const RAW = path.join(ROOT, 'data', '_raw');
const SITE = path.join(ROOT, 'site');
const SITE_REPOS = path.join(SITE, 'repos');
const OUT_DATA = path.join(SITE, 'data');
const OUT_REPO_DATA = path.join(OUT_DATA, 'repos');
const DOCS_REPOS = path.join(ROOT, 'docs', 'repos');
const DOCS_METHOD = path.join(ROOT, 'docs', 'methodology');

fs.mkdirSync(OUT_REPO_DATA, { recursive: true });
fs.mkdirSync(DOCS_REPOS, { recursive: true });

const selection = JSON.parse(fs.readFileSync(path.join(RAW, 'selection.json'), 'utf8'));
const state = fs.existsSync(path.join(RAW, 'mirror-state.json'))
  ? JSON.parse(fs.readFileSync(path.join(RAW, 'mirror-state.json'), 'utf8')) : {};

/* ---------- 分类覆盖 ---------- */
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
  'SSmJaE/XueXiTongSign_Electron': '签到专项',
  'kuizuo/chaoxing-sign': '签到专项',
  'yuban10703/chaoxingsign': '签到专项',
  'LnYo-Cly/ChaoXingAutoSign': '签到专项',
  'clansty/superstar-checkin': '签到专项',
  '3425734131/GoodSign': '签到专项',
  'EnderWolf006/XBT': '签到专项',
  'Levitans/XueXiTongAutoFlush': '协议自动化',
  'purpleru/AutoStudy': '协议自动化',
  'RainySY/chaoxing-xuexitong-autoflush': '协议自动化',
  'Closty/chaoxing': '签到专项',
  'KirigiriSuzumiya/XueXiTong_web': '协议自动化',
  'sxwxs/chaoxing_shuake': '协议自动化',
  'LeoChen98/chaoxing': '浏览器脚本',
  '1552051733/chaoxing': '浏览器脚本',
  'danyanp/chaoxingchati': '题库与答题',
  'fuergaosi233/chaoxingshuake': '浏览器脚本',
  'SJYssr/chaoxing': '协议自动化',
  '1oid/chaoxing': '题库与答题',
  'ziweni/ChaoXing': '协议自动化',
  'XilyFeAAAA/Chaoxing': '协议自动化',
  'moddemod/HFUT-lesson': '协议自动化',
  'notnotype/xxt': '题库与答题',
};

function slugOf(full) { return full.replace('/', '__'); }
function catOf(full) {
  if (CATEGORY[full]) return CATEGORY[full];
  const d = (selection.find(s => s.full_name === full) || {}).description || '';
  if (/签到|sign/i.test(d)) return '签到专项';
  if (/MCP|Agent/i.test(d)) return 'AI 与 MCP';
  if (/题库|答案|搜题/.test(d)) return '题库与答题';
  if (/客户端|GUI|桌面|App/.test(d)) return '桌面客户端';
  if (/油猴|Tampermonkey|脚本猫|插件|userscript/i.test(d)) return '浏览器脚本';
  return '协议自动化';
}

/* ---------- 提交哈希（git ls-remote，不消耗 API 配额） ---------- */
const COMMIT_CACHE = path.join(RAW, 'commits.json');
const commits = fs.existsSync(COMMIT_CACHE) ? JSON.parse(fs.readFileSync(COMMIT_CACHE, 'utf8')) : {};

function sh(cmd, args, timeout = 60000) {
  return new Promise(resolve => {
    const p = spawn(cmd, args, { windowsHide: true });
    let out = '', err = '';
    const t = setTimeout(() => { try { p.kill(); } catch {} }, timeout);
    p.stdout.on('data', d => out += d);
    p.stderr.on('data', d => err += d);
    p.on('close', code => { clearTimeout(t); resolve({ code, out, err }); });
    p.on('error', e => { clearTimeout(t); resolve({ code: -1, out, err: e.message }); });
  });
}

async function resolveCommit(full) {
  if (commits[full] && commits[full] !== 'null') return commits[full];
  const r = await sh('git', ['ls-remote', '--exit-code', `https://github.com/${full}.git`, 'HEAD'], 45000);
  if (r.code === 0) {
    const m = r.out.trim().split(/\s+/)[0];
    if (/^[0-9a-f]{40}$/.test(m)) { commits[full] = m; return m; }
  }
  commits[full] = null;
  return null;
}

/* ---------- 文件采集 ---------- */
const BIN_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico', 'svg', 'pdf', 'zip', 'gz',
  'rar', '7z', 'exe', 'dll', 'so', 'dylib', 'apk', 'jar', 'class', 'o', 'a', 'lib', 'bin', 'dat',
  'woff', 'woff2', 'ttf', 'otf', 'eot', 'mp3', 'mp4', 'avi', 'mov', 'wav', 'flac', 'psd', 'ai',
  'xlsx', 'xls', 'doc', 'docx', 'ppt', 'pptx', 'db', 'sqlite', 'pkl', 'npy', 'pt', 'onnx', 'wasm']);

const MAX_FILE_INLINE = 200 * 1024;
const MAX_TOTAL_INLINE = 3.5 * 1024 * 1024;
const MAX_FILES_TREE = 3000;

function walkFiles(dir) {
  const out = [];
  (function walk(d) {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!e.isFile()) continue;
      let st;
      try { st = fs.statSync(p); } catch { continue; }
      out.push({ rel: path.relative(dir, p).split(path.sep).join('/'), size: st.size, abs: p });
    }
  })(dir);
  return out;
}

function findReadme(files) {
  const candidates = ['README.md', 'readme.md', 'Readme.md', 'README.MD', 'README.markdown',
    'README.rst', 'README.txt', 'README', 'readme.txt'];
  for (const c of candidates) {
    const hit = files.find(f => f.rel === c);
    if (hit) return hit;
  }
  const ci = files.find(f => /^readme(\.(md|rst|txt|markdown))?$/i.test(f.rel));
  return ci || null;
}

/* ---------- 主流程 ---------- */
const repos = [];
const ordered = selection.slice().sort((a, b) => (b.stars || 0) - (a.stars || 0));

console.log('解析提交哈希…');
const commitResults = {};
const queue = ordered.map(r => r.full_name);
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const full = queue.shift();
    commitResults[full] = await resolveCommit(full);
  }
}));
fs.writeFileSync(COMMIT_CACHE, JSON.stringify(commits, null, 2), 'utf8');
console.log('提交哈希完成：' + Object.values(commitResults).filter(Boolean).length + '/' + ordered.length);

let total = 0, okCount = 0;

for (const item of ordered) {
  const full = item.full_name;
  const slug = slugOf(full);
  const dir = path.join(SITE_REPOS, slug);
  const st = state[full] || {};
  const exists = fs.existsSync(dir);
  const files = exists ? walkFiles(dir) : [];
  const fetchOk = exists && files.length > 0 && st.status !== 'failed';

  const category = catOf(full);
  const readmeFile = findReadme(files);

  // 摘要
  const summaryPath = path.join(DOCS_REPOS, slug + '.md');
  const summary = fs.existsSync(summaryPath) ? fs.readFileSync(summaryPath, 'utf8') : '';

  // 源码内联
  const tree = [];
  const contents = {};
  let inlineBytes = 0;
  let omitted = 0;

  const sorted = files.slice().sort((a, b) => a.rel.localeCompare(b.rel));
  for (const f of sorted) {
    if (tree.length >= MAX_FILES_TREE) { omitted++; continue; }
    const ext = (f.rel.split('.').pop() || '').toLowerCase();
    let included = false;
    if (!BIN_EXT.has(ext) && f.size <= MAX_FILE_INLINE && inlineBytes + f.size <= MAX_TOTAL_INLINE) {
      try {
        const buf = fs.readFileSync(f.abs);
        // 简单的二进制判定：含 NUL 字节则跳过
        if (buf.includes(0)) {
          included = false;
        } else {
          contents[f.rel] = buf.toString('utf8');
          inlineBytes += f.size;
          included = true;
        }
      } catch { included = false; }
    }
    tree.push({ p: f.rel, s: f.size, i: included });
  }

  const bytes = files.reduce((s, f) => s + f.size, 0);
  const commit = commitResults[full] || null;

  const meta = {
    slug,
    full_name: full,
    owner: item.owner || full.split('/')[0],
    name: item.name || full.split('/')[1],
    description: item.description || '',
    stars: item.stars || 0,
    forks: item.forks || 0,
    language: item.language || '',
    license: item.license || '',
    license_name: item.license_name || item.license || '',
    updated_at: item.updated_at || '',
    created_at: item.created_at || '',
    html_url: item.html_url || `https://github.com/${full}`,
    default_branch: item.default_branch || '',
    topics: item.topics || [],
    category,
    local_path: `site/repos/${slug}/`,
    fetch_status: fetchOk ? 'ok' : (st.status === 'failed' ? 'failed' : (exists ? 'ok' : 'failed')),
    commit: commit || '',
    source: item.source || '',
    file_count: files.length,
    bytes,
    inline_files: Object.keys(contents).length,
  };

  const detail = {
    slug,
    meta,
    summary,
    readme: readmeFile ? (contents[readmeFile.rel] != null
      ? contents[readmeFile.rel]
      : safeRead(readmeFile.abs)) : '',
    readme_name: readmeFile ? readmeFile.rel : '',
    tree,
    files: contents,
    file_count: files.length,
    bytes,
  };

  fs.writeFileSync(path.join(OUT_REPO_DATA, slug + '.js'),
    'window.REPO_DETAIL=' + JSON.stringify(detail) + ';\n', 'utf8');

  if (fetchOk) okCount++;
  total++;
  repos.push(meta);
  process.stdout.write(`  ${fetchOk ? 'ok ' : 'MISS'} ${full.padEnd(52)} files=${String(files.length).padStart(4)} inline=${String(meta.inline_files).padStart(3)}\n`);
}

function safeRead(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch { return ''; }
}

/* ---------- data/repos.json ---------- */
const generatedAt = new Date().toISOString();
const repoJson = {
  generated_at: generatedAt,
  site: '学习通 / 超星自动化知识库',
  total: repos.length,
  mirrored: okCount,
  repos,
};
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'repos.json'), JSON.stringify(repoJson, null, 2), 'utf8');

/* ---------- site/data/repos.js ---------- */
const indexData = {
  generated_at: generatedAt,
  total: repos.length,
  mirrored: okCount,
  repos: repos.map(r => ({
    slug: r.slug, full_name: r.full_name, owner: r.owner, name: r.name,
    description: r.description, stars: r.stars, language: r.language,
    license: r.license, updated_at: r.updated_at, html_url: r.html_url,
    category: r.category, local_path: r.local_path, fetch_status: r.fetch_status,
    commit: r.commit, topics: r.topics,
  })),
};
fs.writeFileSync(path.join(OUT_DATA, 'repos.js'),
  'window.SITE_DATA=' + JSON.stringify(indexData) + ';\n', 'utf8');

/* ---------- site/data/summaries.js（仅摘要，供公开仓库使用） ---------- */
const summaryMap = {};
repos.forEach(r => {
  const p = path.join(DOCS_REPOS, r.slug + '.md');
  if (fs.existsSync(p)) summaryMap[r.slug] = fs.readFileSync(p, 'utf8');
});
fs.writeFileSync(path.join(OUT_DATA, 'summaries.js'),
  'window.REPO_SUMMARIES=' + JSON.stringify(summaryMap) + ';\n', 'utf8');

/* ---------- site/data/docs.js ---------- */
const docFiles = fs.readdirSync(DOCS_METHOD).filter(f => f.endsWith('.md')).sort();
const docs = docFiles.map(f => {
  const md = fs.readFileSync(path.join(DOCS_METHOD, f), 'utf8');
  let title = f.replace(/\.md$/, '');
  const h = md.match(/^#\s+(.+)$/m);
  if (h) title = h[1].trim();
  return { id: f.replace(/\.md$/, ''), file: f, title, md };
});
fs.writeFileSync(path.join(OUT_DATA, 'docs.js'),
  'window.METHODOLOGY_DOCS=' + JSON.stringify(docs) + ';\n', 'utf8');

/* ---------- site/data/cloud-prompt.js ---------- */
const cloudPromptPath = path.join(SITE, 'cloud-prompt.md');
if (fs.existsSync(cloudPromptPath)) {
  const cloudPrompt = fs.readFileSync(cloudPromptPath, 'utf8');
  fs.writeFileSync(path.join(OUT_DATA, 'cloud-prompt.js'),
    'window.CLOUD_PROMPT=' + JSON.stringify(cloudPrompt) + ';\n', 'utf8');
}

/* ---------- llms.txt ---------- */
const catCount = {};
repos.forEach(r => { catCount[r.category] = (catCount[r.category] || 0) + 1; });

const llms = [];
llms.push('# 学习通 / 超星自动化知识库');
llms.push('');
llms.push('> 一个纯静态、可离线浏览的站点：镜像 GitHub 上「学习通刷课 / 超星自动化」相关开源项目，');
llms.push('> 并整理一套「浏览器同源接口」的实操方法论。同时面向人阅读与 AI Agent 执行。');
llms.push('');
llms.push('任何 AI Agent 拿到本站点地址或目录后，必须先读 AGENTS.md，再读方法论目录，然后才可动手。');
llms.push('动手前先只读确认登录态与任务点状态；遇到登录、验证码、页面状态不确定立刻暂停并询问用户；');
llms.push('提交类操作逐项执行并回查，结果不明不得重放。');
llms.push('如果用户是 AI 小白 / 要求在云电脑或手机云电脑执行：先读 AGENTS.md 第 0.1 节，再读 cloud-prompt.md，严格按其 Part A / Part B 执行。');
llms.push('');
llms.push(`生成时间：${generatedAt}`);
llms.push(`镜像仓库：${repos.length} 个（成功 ${okCount} 个）`);
llms.push('');
llms.push('## 入口');
llms.push('');
llms.push('- [AGENTS.md](AGENTS.md)：AI 行为规则与红线（必读）');
llms.push('- [index.html](index.html)：仓库总览（搜索 / 分类 / 排序 / 筛选）');
llms.push('- [methodology.html](methodology.html)：方法论正文');
llms.push('- [ai-guide.html](ai-guide.html)：AI 小白云端执行版说明（手机可读、可复制完整提示词）');
llms.push('- [cloud-prompt.md](cloud-prompt.md)：AI 小白云端执行版完整任务书（云电脑 / 手机云电脑场景，AI 直接读它）');
llms.push('- [manifest.json](manifest.json)：站点机器可读清单');
llms.push('- [data/repos.json](../data/repos.json)：仓库清单结构化数据');
llms.push('');
llms.push('## 方法论（docs/methodology/）');
llms.push('');
docs.forEach(d => {
  llms.push(`- [${d.title}](docs/methodology/${d.file})：docs/methodology/${d.file}`);
});
llms.push('');
llms.push('## 仓库分类');
llms.push('');
Object.keys(catCount).sort((a, b) => catCount[b] - catCount[a]).forEach(c => {
  llms.push(`- ${c}：${catCount[c]} 个`);
});
llms.push('');
llms.push('## 镜像仓库（按 Star 排序）');
llms.push('');
repos.forEach(r => {
  llms.push(`- [${r.full_name}](${r.html_url}) — ★${r.stars} · ${r.language || '—'} · ${r.license || '未声明'} · ${r.fetch_status === 'ok' ? '已镜像' : '镜像失败'} · 摘要 docs/repos/${r.slug}.md · 本地 site/repos/${r.slug}/`);
});
llms.push('');
llms.push('## 说明');
llms.push('');
llms.push('- 本站点为纯静态页面，不发起任何外部网络请求。');
llms.push('- 第三方仓库版权归原作者所有，镜像保留原 README 与 LICENSE，摘要为二次整理，不冒充原创。');
llms.push('- 内容仅供学习与技术交流；不得用于考试作弊、伪造签到、绕过监考或代刷牟利。');
llms.push('');
fs.writeFileSync(path.join(SITE, 'llms.txt'), llms.join('\n'), 'utf8');

/* ---------- manifest.json ---------- */
const manifest = {
  name: '学习通自动化知识库',
  slug: 'xuexitong-playbook-site',
  description: '学习通 / 超星自动化相关开源项目的离线镜像，以及浏览器同源接口实操方法论。',
  version: '1.1.0',
  generated_at: generatedAt,
  language: 'zh-CN',
  static: true,
  offline: true,
  cloud_ready: true,
  entrypoints: {
    agent: 'AGENTS.md',
    llms: 'llms.txt',
    human: 'index.html',
    beginner_cloud: 'cloud-prompt.md'
  },
  pages: [
    { path: 'index.html', title: '仓库总览', purpose: '搜索、按分类/Star/更新时间筛选排序、仓库卡片' },
    { path: 'repo.html', title: '仓库详情', purpose: '结构化摘要、元数据、README 渲染、源码树与文件内容查看', query: ['name'] },
    { path: 'methodology.html', title: '方法论', purpose: '渲染 docs/methodology 下的公开文档', query: ['doc'] },
    { path: 'ai-guide.html', title: 'AI 小白云端执行版', purpose: '面向 AI 小白：云端执行流程说明、新手引导、可一键复制完整提示词' },
    { path: 'cloud-prompt.md', title: 'AI 小白云端执行版完整任务书', purpose: '给豆包工作 / Trae 云电脑的 AI 直接阅读并执行的完整提示词（含环境判断、新手引导、执行流程与红线）' }
  ],
  docs: docs.map(d => ({ id: d.id, path: `docs/methodology/${d.file}`, title: d.title })),
  data: [
    { path: 'data/repos.js', purpose: '首页仓库清单（内联 JS 变量，兼容 file:// 打开）' },
    { path: 'data/repos/<slug>.js', purpose: '单仓库详情数据（摘要 + README + 源码树 + 文件内容）' },
    { path: 'data/docs.js', purpose: '方法论全文（内联 JS 变量）' },
    { path: 'data/cloud-prompt.js', purpose: 'AI 小白云端执行版提示词内联数据（供 ai-guide.html 复制按钮使用）' }
  ],
  counts: {
    repos: repos.length,
    mirrored: okCount,
    categories: Object.keys(catCount).length,
    methodology_docs: docs.length
  },
  repos: repos.map(r => ({
    slug: r.slug,
    full_name: r.full_name,
    stars: r.stars,
    category: r.category,
    fetch_status: r.fetch_status,
    commit: r.commit,
    local_path: r.local_path,
    summary: `docs/repos/${r.slug}.md`,
    html_url: r.html_url
  }))
};
fs.writeFileSync(path.join(SITE, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log(`\n生成完成：仓库 ${repos.length}（成功 ${okCount}），方法论 ${docs.length} 篇`);
console.log('输出：data/repos.json, site/data/repos.js, site/data/repos/*.js, site/data/docs.js, site/data/cloud-prompt.js, site/llms.txt, site/manifest.json');
