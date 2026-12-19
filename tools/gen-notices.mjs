// 根据 data/repos.json 生成 THIRD_PARTY_NOTICES.md
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'repos.json'), 'utf8'));

const repos = data.repos.slice().sort((a, b) => (b.stars || 0) - (a.stars || 0));
const noLicense = repos.filter(r => !r.license);
const copyleft = repos.filter(r => r.license && /^(A?GPL)/i.test(r.license));
const permissive = repos.filter(r => r.license && !/^(A?GPL)/i.test(r.license));

const lines = [];
lines.push('# 第三方仓库许可与来源声明 / Third-Party Notices');
lines.push('');
lines.push('本项目 `site/repos/` 与 `site/data/repos/` 目录归档了来自 GitHub 的公开开源项目，');
lines.push('目的是在离线环境下浏览、检索并学习其实现思路。**这些内容的版权归各自原作者所有。**');
lines.push('');
lines.push('## 声明要点');
lines.push('');
lines.push('1. **本项目的 MIT 协议不适用于第三方仓库内容。** 根目录 [LICENSE](LICENSE) 仅覆盖本项目原创部分');
lines.push('   （站点代码、方法论 `docs/methodology/`、仓库摘要 `docs/repos/`、抓取/生成脚本 `tools/` 等）。');
lines.push('2. 每个第三方仓库在镜像时保留了其原始 `README`、`LICENSE` 与源码结构，未做改写；');
lines.push('   其使用条件以该仓库自身的 `LICENSE` 为准。');
lines.push('3. 本项目不保证镜像版本为上游最新；镜像时的提交哈希记录在 `data/repos.json` 的 `commit` 字段中。');
lines.push('4. 本项目不主张对第三方仓库内容享有版权，也不对第三方内容的合法性、安全性、准确性作任何保证。');
lines.push('5. 若原作者或权利人认为归档方式不当，请通过 Issue 联系，核实后将尽快删除或调整。');
lines.push('');
lines.push('## 许可分布');
lines.push('');
lines.push('| 类别 | 数量 | 说明 |');
lines.push('| --- | ---: | --- |');
lines.push(`| 宽松许可（MIT / Apache / BSD / ISC 等） | ${permissive.length} | 允许修改、再分发，通常需保留版权与许可声明 |`);
lines.push(`| Copyleft 许可（GPL / LGPL / AGPL） | ${copyleft.length} | 分发或衍生时需遵守对应开源义务（GPL 系列需保留源码与许可） |`);
lines.push(`| 未声明许可 | ${noLicense.length} | 原仓库未提供 LICENSE，所有权利仍归原作者，本项目仅作技术索引归档 |`);
lines.push(`| **合计** | **${repos.length}** | |`);
lines.push('');
lines.push('> 以上分类以镜像时 GitHub 元数据（`data/repos.json` 的 `license` 字段）与仓库内的 `LICENSE` 文件为准。');
lines.push('> 若原仓库在镜像后更新了许可协议，请以原仓库最新内容为准。');
lines.push('');
lines.push('## 未声明许可证的仓库');
lines.push('');
lines.push('以下仓库在镜像时未找到 `LICENSE` 文件（或 GitHub 未识别到许可证）。');
lines.push('它们仅作为公开代码的技术索引与归档保留，**本项目不授予你对其内容进行复制、修改或分发的任何许可**；');
lines.push('如需使用，请先联系原作者获得授权。');
lines.push('');
lines.push('| 仓库 | 原链接 | 本地镜像 |');
lines.push('| --- | --- | --- |');
noLicense.forEach(r => {
  lines.push(`| ${r.full_name} | ${r.html_url} | \`${r.local_path}\` |`);
});
lines.push('');
lines.push('## 全部第三方仓库清单');
lines.push('');
lines.push('| # | 仓库 | 许可 | 本地镜像路径 | 原仓库 |');
lines.push('| ---: | --- | --- | --- | --- |');
repos.forEach((r, i) => {
  const lic = r.license ? (r.license_name || r.license) : '未声明';
  lines.push(`| ${i + 1} | ${r.full_name} | ${lic} | \`${r.local_path}\` | [link](${r.html_url}) |`);
});
lines.push('');
lines.push('## 字体与其他第三方资源');
lines.push('');
lines.push('部分第三方仓库内包含字体、图标、模型权重、可执行文件等资源，其版权与许可归各资源原作者所有，');
lines.push('具体以对应仓库内的说明和 LICENSE 文件为准。本项目仅原样保留镜像，未做二次分发改造。');
lines.push('');
lines.push('---');
lines.push('');
lines.push(`生成时间：${new Date().toISOString().slice(0, 10)} · 数据来源：\`data/repos.json\`（共 ${repos.length} 个仓库）`);
lines.push('');

fs.writeFileSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), lines.join('\n'), 'utf8');
console.log(`THIRD_PARTY_NOTICES.md 已生成：共 ${repos.length} 个仓库（宽松 ${permissive.length} / Copyleft ${copyleft.length} / 未声明 ${noLicense.length}）`);
