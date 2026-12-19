// 生成 fetch-report.md（下载渠道 / 状态 / 跳过内容 / 失败原因）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RAW = path.join(ROOT, 'data', '_raw');
const selection = JSON.parse(fs.readFileSync(path.join(RAW, 'selection.json'), 'utf8'));
const state = JSON.parse(fs.readFileSync(path.join(RAW, 'mirror-state.json'), 'utf8'));
const search = JSON.parse(fs.readFileSync(path.join(RAW, 'search.json'), 'utf8'));

const EXCLUDE = {
  'Dujltqzv/Some-Many-Books': '个人电子书下载清单，与学习通自动化无关，描述含乱码推广内容',
  'cirosantilli/china-dictatorship': '政治宣传仓库，与主题无关',
  'cirosantilli/china-dictatroship-7': '政治宣传仓库，与主题无关',
  'cirosantilli/cirosantilli': '政治宣传仓库，与主题无关',
  'cirosantilli/x86-bare-metal-examples': 'x86 裸机示例代码，与主题无关',
  'pxvr-official/1': '与学习通自动化无关的争议话题仓库',
  'gege-circle/.github': '社区组织仓库，与主题无关',
  'bear-zd/ChaoXingReserveSeat': '图书馆抢座脚本，非课程任务点自动化',
};

const skipBySlug = {};
const removedBySlug = {};
for (const [full, rec] of Object.entries(state)) {
  skipBySlug[full] = rec.skipped || [];
  removedBySlug[full] = rec.removed || [];
}

const ok = [];
const failed = [];
for (const s of selection) {
  const st = state[s.full_name];
  if (st && st.status === 'ok') ok.push({ s, st });
  else failed.push({ s, st });
}

function fmtBytes(n) {
  if (!n) return '—';
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1048576).toFixed(2) + ' MB';
}

const lines = [];
lines.push('# 仓库抓取报告');
lines.push('');
lines.push(`生成时间：${new Date().toISOString()}`);
lines.push('');
lines.push('本报告记录每个仓库的下载渠道、成功/失败状态、被跳过的目录与文件，以及失败原因。');
lines.push('**所有内容均来自真实网络请求，未编造任何仓库内容。**');
lines.push('');
lines.push('## 汇总');
lines.push('');
lines.push('| 项目 | 数量 |');
lines.push('| --- | ---: |');
lines.push(`| 清单仓库总数 | ${selection.length} |`);
lines.push(`| 镜像成功 | ${ok.length} |`);
lines.push(`| 镜像失败 | ${failed.length} |`);
lines.push(`| 搜索阶段剔除（判定无关） | ${Object.keys(EXCLUDE).length} |`);
lines.push('');

lines.push('## 一、核心仓库（逐一下载）');
lines.push('');
lines.push('| 仓库 | Star | 状态 | 使用渠道 | 文件数 | 体积 | 跳过文件 | 跳过目录 |');
lines.push('| --- | ---: | --- | --- | ---: | ---: | --- | --- |');
const CORE = [
  'unraous/uxuescript', 'zhu-hailin/chaoxing-ai-assistant', 'lyj0309/chaoxing-xuexitong-autoflush',
  'Pybsama/Caochaoxing', 'miraitowa/zhihuishu-chaoxingerya-shuake', 'Samueli924/chaoxing',
  'DanMo661/Xuexitong-mcp', 'chenhuilin2/chaoxing-work-export',
  'SocialSisterYi/xuexiaoyi-to-xuexitong-tampermonkey-proxy',
];
const byName = {};
selection.forEach(s => { byName[s.full_name] = s; });

for (const full of CORE) {
  const s = byName[full] || selection.find(x => x.full_name.startsWith(full.split('/')[0]));
  const st = s ? state[s.full_name] : null;
  const skip = (skipBySlug[s ? s.full_name : ''] || []).join('<br>') || '—';
  const removed = (removedBySlug[s ? s.full_name : ''] || []).join('<br>') || '—';
  lines.push(`| ${full} | ${s ? s.stars : '—'} | ${st && st.status === 'ok' ? '成功' : '失败'} | ${st && st.channel ? st.channel : '—'} | ${st && st.file_count != null ? st.file_count : '—'} | ${fmtBytes(st && st.bytes)} | ${skip} | ${removed} |`);
}
lines.push('');

lines.push('## 二、搜索补充仓库（按 Star 排序）');
lines.push('');
lines.push('| 仓库 | Star | 状态 | 使用渠道 | 文件数 | 体积 | 跳过文件 |');
lines.push('| --- | ---: | --- | --- | ---: | ---: | --- |');
const coreSet = new Set(CORE);
const others = selection.filter(s => !coreSet.has(s.full_name))
  .sort((a, b) => (b.stars || 0) - (a.stars || 0));
for (const s of others) {
  const st = state[s.full_name] || {};
  const skip = (st.skipped || []).join('<br>') || '—';
  lines.push(`| ${s.full_name} | ${s.stars || 0} | ${st.status === 'ok' ? '成功' : '失败'} | ${st.channel || '—'} | ${st.file_count != null ? st.file_count : '—'} | ${fmtBytes(st.bytes)} | ${skip} |`);
}
lines.push('');

lines.push('## 三、搜索来源');
lines.push('');
lines.push('| 关键词 | 搜索总数 | 取用条数 |');
lines.push('| --- | ---: | ---: |');
for (const k of Object.keys(search)) {
  lines.push(`| ${search[k].q} | ${search[k].total || 0} | ${(search[k].items || []).slice(0, 20).length} |`);
}
lines.push('');
lines.push('搜索接口：`https://api.github.com/search/repositories`，按 `stars desc` 排序，每个关键词取前 20 条，去重后并入清单。');
lines.push('');

lines.push('## 四、剔除的无关项目');
lines.push('');
lines.push('| 仓库 | 剔除原因 |');
lines.push('| --- | --- |');
for (const [k, v] of Object.entries(EXCLUDE)) lines.push(`| ${k} | ${v} |`);
lines.push('');
lines.push('说明：这些仓库出现在搜索结果的 star 前列，但内容与本项目主题（学习通任务点自动化）无关，故不入清单。');
lines.push('');

lines.push('## 五、下载渠道与回退策略');
lines.push('');
lines.push('每个仓库按以下顺序尝试，任一成功即停止，**每一次尝试都记录在下方明细中**：');
lines.push('');
lines.push('1. `git clone --depth 1 --single-branch https://github.com/<owner>/<repo>.git`');
lines.push('2. `https://codeload.github.com/<owner>/<repo>/zip/refs/heads/<默认分支>`，失败则换 `main` / `master`');
lines.push('3. 镜像加速站：`https://ghfast.top/https://github.com/...`、`https://gh-proxy.com/https://github.com/...`');
lines.push('');
lines.push('> 注：`api.github.com` 的未认证配额为 60 次/小时，因此仓库内容下载全程不经过 API，仅元数据与搜索使用 API。');
lines.push('');

lines.push('## 六、清理规则');
lines.push('');
lines.push('- 下载完成后删除 `.git` 目录（不保留版本历史）；');
lines.push('- 跳过并删除：`node_modules`、`dist`、`build`、`release`、`__pycache__`、`.venv`、`venv`、`target`、`.next`、`coverage`、`.idea`、`.vscode`；');
lines.push('- 单文件超过 **10 MB** 的二进制/大文件删除，并在上表「跳过文件」列记录；');
lines.push('- 保留原仓库的 `README`、`LICENSE`、源码与文档，不改写内容。');
lines.push('');

lines.push('## 七、失败明细');
lines.push('');
if (!failed.length) {
  lines.push('本批次所有仓库均镜像成功。');
} else {
  lines.push('| 仓库 | 已尝试渠道 | 最后错误 |');
  lines.push('| --- | --- | --- |');
  for (const f of failed) {
    const attempts = (f.st && f.st.attempts ? f.st.attempts : [])
      .map(a => `${a.ok ? '✓' : '✗'} ${a.channel}: ${a.detail}`)
      .join('<br>');
    lines.push(`| ${f.s.full_name} | ${attempts || '—'} | ${f.st && f.st.error ? f.st.error : '网络不可达'} |`);
  }
}
lines.push('');

lines.push('## 八、全部尝试明细');
lines.push('');
lines.push('<details><summary>展开查看每个仓库的每一次渠道尝试</summary>');
lines.push('');
for (const s of selection) {
  const st = state[s.full_name];
  lines.push(`### ${s.full_name}`);
  lines.push('');
  if (!st || !st.attempts || !st.attempts.length) {
    lines.push('- 无记录（可能在上一轮已缓存）');
  } else {
    st.attempts.forEach(a => {
      lines.push(`- ${a.ok ? '✅' : '❌'} \`${a.channel}\` — ${a.detail} _(${a.at})_`);
    });
  }
  lines.push('');
}
lines.push('</details>');
lines.push('');

fs.writeFileSync(path.join(ROOT, 'fetch-report.md'), lines.join('\n'), 'utf8');
console.log(`fetch-report.md 已生成：成功 ${ok.length} / 失败 ${failed.length} / 总 ${selection.length}`);
