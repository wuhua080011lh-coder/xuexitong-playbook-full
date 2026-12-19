// 站点自检：数据一致性、外链、404、详情数据完整性
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = path.join(ROOT, 'site');
const problems = [];
const info = [];

function read(p) { return fs.readFileSync(p, 'utf8'); }
function exists(p) { return fs.existsSync(p); }

/* 1. 仓库数量一致 */
const repoJson = JSON.parse(read(path.join(ROOT, 'data', 'repos.json')));
const manifest = JSON.parse(read(path.join(SITE, 'manifest.json')));

const indexJs = read(path.join(SITE, 'data', 'repos.js'));
const idxData = JSON.parse(indexJs.replace(/^window\.SITE_DATA=/, '').replace(/;\s*$/, ''));

info.push(`data/repos.json 仓库数：${repoJson.total}`);
info.push(`site/data/repos.js 仓库数：${idxData.total}`);
info.push(`manifest.json counts.repos：${manifest.counts.repos}`);

if (!(repoJson.total === idxData.total && idxData.total === manifest.counts.repos)) {
  problems.push('仓库数量不一致');
}
if (repoJson.repos.length !== repoJson.total) problems.push('data/repos.json 的 repos 长度与 total 不符');

/* 2. 每个仓库都要有摘要与详情数据 */
const missingSummary = [];
const missingDetail = [];
repoJson.repos.forEach(r => {
  if (!exists(path.join(ROOT, 'docs', 'repos', r.slug + '.md'))) missingSummary.push(r.slug);
  if (!exists(path.join(SITE, 'data', 'repos', r.slug + '.js'))) missingDetail.push(r.slug);
  if (!exists(path.join(SITE, 'repos', r.slug))) missingDetail.push(r.slug + ' (镜像目录)');
});
if (missingSummary.length) problems.push('缺少摘要：' + missingSummary.join(', '));
if (missingDetail.length) problems.push('缺少详情/镜像：' + missingDetail.join(', '));

/* 3. HTML 资源引用检查：不得有外部 CDN，且本地引用必须存在 */
const htmlFiles = fs.readdirSync(SITE).filter(f => f.endsWith('.html'));
const externalRefs = [];
const brokenRefs = [];

htmlFiles.forEach(f => {
  const html = read(path.join(SITE, f));
  const re = /(?:src|href)\s*=\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const url = m[1];
    if (/^(https?:)?\/\//i.test(url)) {
      // 允许的只有指向原仓库/文档站的普通链接，不允许作为资源加载
      if (/\.(css|js|woff2?|ttf|png|jpg|svg|ico)(\?|$)/i.test(url)) externalRefs.push(`${f} -> ${url}`);
      continue;
    }
    if (/^(#|mailto:|data:|javascript:)/i.test(url)) continue;
    const clean = url.split('#')[0].split('?')[0];
    if (!clean) continue;
    if (!exists(path.join(SITE, clean))) brokenRefs.push(`${f} -> ${url}`);
  }
});

// 允许的目录链接（目录本身存在即可）
const stillBroken = brokenRefs.filter(b => {
  const rel = b.split(' -> ')[1].replace(/\/$/, '');
  return !exists(path.join(SITE, rel));
});

if (externalRefs.length) problems.push('存在外部资源引用：' + externalRefs.join(' | '));
if (stillBroken.length) problems.push('本地 404：' + stillBroken.join(' | '));

/* 4. CSS 中不得出现 @import 外链 */
const css = read(path.join(SITE, 'assets', 'style.css'));
if (/@import\s+url\(\s*['"]?https?:/i.test(css)) problems.push('style.css 存在外部 @import');

/* 5. 方法论文档完整性（9 个要点关键词） */
const methodDir = path.join(ROOT, 'docs', 'methodology');
const methodFiles = fs.readdirSync(methodDir).filter(f => f.endsWith('.md'));
const allMethod = methodFiles.map(f => read(path.join(methodDir, f))).join('\n');
const KEYWORDS = [
  ['浏览器同源', '要点1 两条路线'],
  ['mArg', '要点4 mArg'],
  ['job', '要点4 job 判定'],
  ['ktoken', '要点5 ktoken'],
  ['randomOptions', '要点5 randomOptions'],
  ['answerwqbid', '要点5 answerwqbid'],
  ['doHomeWorkNew', '要点5 提交表单'],
  ['镜像章节点', '要点5 镜像节点'],
  ['doQuestion', '要点6 投票接口'],
  ['isresult', '要点6 返回判定'],
  ['playingTime', '要点7 视频心跳'],
  ['enc', '要点7 enc 校验'],
  ['验证码', '要点8 风控'],
  ['不得用于考试作弊', '要点9 合规声明']
];
const missingKw = KEYWORDS.filter(([k]) => !allMethod.includes(k)).map(([k, d]) => `${d}(${k})`);
if (missingKw.length) problems.push('方法论缺失要点：' + missingKw.join(', '));

info.push(`方法论文档：${methodFiles.length} 篇`);
info.push(`HTML 页面：${htmlFiles.length} 个（${htmlFiles.join(', ')}）`);

/* 6. 站点体积 */
let bytes = 0, files = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else { files++; bytes += fs.statSync(p).size; }
  }
})(SITE);
info.push(`site/ 体积：${(bytes / 1048576).toFixed(2)} MB，文件 ${files} 个`);

/* 7. 敏感信息扫描（cookie / 密码 / 手机号 / 邮箱） */
const SENSITIVE = [
  [/Cookie\s*[:=]\s*['"][^'"]{20,}/i, '疑似真实 Cookie'],
  [/pass(?:word)?\s*[:=]\s*['"][^'"]{6,}['"]/i, '疑似密码'],
  [/\b1[3-9]\d{9}\b/, '疑似手机号'],
  [/[A-Za-z0-9._%+-]+@(?!example)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, '疑似邮箱']
];
const scanTargets = [
  ...fs.readdirSync(path.join(ROOT, 'docs', 'methodology')).map(f => path.join(ROOT, 'docs', 'methodology', f)),
  ...fs.readdirSync(path.join(ROOT, 'docs', 'repos')).map(f => path.join(ROOT, 'docs', 'repos', f)),
  path.join(ROOT, 'README.md'),
  path.join(ROOT, 'fetch-report.md'),
  path.join(SITE, 'AGENTS.md'),
  path.join(SITE, 'ai-guide.html')
];
const hits = [];
for (const p of scanTargets) {
  const t = read(p);
  for (const [re, label] of SENSITIVE) {
    const m = t.match(re);
    if (m) hits.push(`${path.basename(p)}: ${label} -> ${String(m[0]).slice(0, 40)}`);
  }
}
if (hits.length) info.push('敏感信息扫描（需人工确认）：\n  - ' + hits.slice(0, 12).join('\n  - '));

/* 输出 */
console.log('=== 自检结果 ===');
info.forEach(i => console.log('ℹ ' + i));
if (problems.length) {
  console.log('\n=== 问题 ===');
  problems.forEach(p => console.log('✗ ' + p));
  process.exitCode = 1;
} else {
  console.log('\n✓ 全部检查通过');
}
