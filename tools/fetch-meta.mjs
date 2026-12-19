// 抓取 GitHub 仓库元数据与搜索结果（只读，仅写 data/_raw）
import fs from 'node:fs';
import path from 'node:path';

const RAW = path.resolve('data/_raw');
fs.mkdirSync(RAW, { recursive: true });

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

const SEARCHES = [
  { key: 'chaoxing-shuake', q: 'chaoxing 刷课', per_page: 30 },
  { key: 'chaoxing-cn', q: '超星学习通', per_page: 20 },
  { key: 'xuexitong', q: 'xuexitong', per_page: 20 },
  { key: 'chaoxing', q: 'chaoxing', per_page: 20 },
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) trae-local-mirror/1.0';
const headers = { 'User-Agent': UA, Accept: 'application/vnd.github+json' };

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function getJSON(url, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(45000) });
      const text = await res.text();
      if (res.status === 403 || res.status === 429) {
        return { __error: `rate_limited_${res.status}`, body: text.slice(0, 300) };
      }
      if (!res.ok) return { __error: `http_${res.status}`, body: text.slice(0, 300) };
      return JSON.parse(text);
    } catch (e) {
      lastErr = e;
      await sleep(1500 * (i + 1));
    }
  }
  return { __error: 'network', body: String(lastErr && lastErr.message) };
}

function slim(r) {
  return {
    full_name: r.full_name,
    owner: r.owner && r.owner.login,
    name: r.name,
    description: r.description || '',
    stars: r.stargazers_count,
    forks: r.forks_count,
    language: r.language || '',
    license: r.license ? (r.license.spdx_id || r.license.name) : '',
    license_name: r.license ? r.license.name : '',
    updated_at: r.pushed_at || r.updated_at,
    created_at: r.created_at,
    html_url: r.html_url,
    default_branch: r.default_branch,
    archived: r.archived,
    topics: r.topics || [],
    size_kb: r.size,
    open_issues: r.open_issues_count,
  };
}

const meta = {};
for (const full of CORE) {
  const r = await getJSON(`https://api.github.com/repos/${full}`);
  if (r.__error) {
    meta[full] = { full_name: full, __error: r.__error, body: r.body };
    console.log(`[meta] ${full} -> ${r.__error}`);
  } else {
    meta[full] = slim(r);
    console.log(`[meta] ${full} -> ok stars=${r.stargazers_count} branch=${r.default_branch}`);
  }
  await sleep(400);
}
fs.writeFileSync(path.join(RAW, 'meta-core.json'), JSON.stringify(meta, null, 2), 'utf8');

const search = {};
for (const s of SEARCHES) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(s.q)}&sort=stars&order=desc&per_page=${s.per_page}`;
  const r = await getJSON(url);
  if (r.__error) {
    search[s.key] = { q: s.q, __error: r.__error, body: r.body, items: [] };
    console.log(`[search] ${s.q} -> ${r.__error}`);
  } else {
    search[s.key] = { q: s.q, total: r.total_count, items: (r.items || []).map(slim) };
    console.log(`[search] ${s.q} -> total=${r.total_count} got=${(r.items || []).length}`);
  }
  await sleep(2000);
}
fs.writeFileSync(path.join(RAW, 'search.json'), JSON.stringify(search, null, 2), 'utf8');

console.log('DONE');
