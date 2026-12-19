/* 仓库详情页 */
(function () {
  'use strict';

  var slug = U.query('name');
  var elLoading = document.getElementById('loading');
  var elContent = document.getElementById('content');
  var elError = document.getElementById('error');

  U.markNav();

  if (!slug || !/^[\w.\-]+$/.test(slug)) { fail(); return; }

  var s = document.createElement('script');
  s.src = 'data/repos/' + slug + '.js';
  s.onload = function () {
    if (!window.REPO_DETAIL) { fallback(); return; }
    try { render(window.REPO_DETAIL); } catch (e) {
      console.error(e);
      fallback();
    }
  };
  s.onerror = function () { fallback(); };
  document.head.appendChild(s);

  // 详情数据缺失时（例如公开仓库未包含第三方源码），退化为「摘要 + 元数据」页面
  function fallback() {
    var list = (window.SITE_DATA && window.SITE_DATA.repos) || [];
    var meta = null;
    for (var i = 0; i < list.length; i++) if (list[i].slug === slug) meta = list[i];
    if (!meta) { fail(); return; }

    var sc = document.createElement('script');
    sc.src = 'data/summaries.js';
    sc.onload = function () {
      var sum = (window.REPO_SUMMARIES || {})[slug] || '';
      render({
        slug: slug,
        meta: meta,
        summary: sum,
        readme: '',
        readme_name: '',
        tree: [],
        files: {},
        file_count: null,
        bytes: null,
        partial: true
      });
      document.getElementById('readme').innerHTML =
        '<div class="note note-warn">本页只包含摘要与元数据。完整 README 与源码请在本地镜像目录 ' +
        '<code>site/repos/' + U.esc(slug) + '/</code> 中查看，或访问原仓库。</div>';
      var rn = document.getElementById('readme-note');
      rn.hidden = true;
    };
    sc.onerror = function () { fail(); };
    document.head.appendChild(sc);
  }

  function fail() {
    elLoading.hidden = true;
    elError.hidden = false;
  }

  function render(d) {
    var m = d.meta || {};
    elLoading.hidden = true;
    elContent.hidden = false;
    document.title = (m.full_name || slug) + ' · 学习通自动化知识库';

    document.getElementById('crumb-cat').textContent = m.category || '未分类';
    document.getElementById('title').innerHTML =
      '<span class="owner">' + U.esc(m.owner || '') + ' / </span>' + U.esc(m.name || slug);
    document.getElementById('sub').textContent = m.description || '（该仓库没有填写描述）';

    var metaItems = [
      '<span>★ <b>' + U.fmtNum(m.stars) + '</b></span>',
      '<span>语言 <b>' + U.esc(m.language || '—') + '</b></span>',
      '<span>许可 <b>' + U.esc(m.license || '未声明') + '</b></span>',
      '<span>最近更新 <b>' + U.fmtDate(m.updated_at) + '</b></span>',
      '<span>镜像状态 <b style="color:' + (m.fetch_status === 'ok' ? 'var(--ok)' : 'var(--danger)') + '">' +
        (m.fetch_status === 'ok' ? '已镜像' : (m.fetch_status === 'failed' ? '下载失败' : '未镜像')) + '</b></span>',
      m.commit ? '<span>镜像提交 <b style="font-family:var(--mono)">' + U.esc(String(m.commit).slice(0, 7)) + '</b></span>' : ''
    ].filter(Boolean).join('');
    document.getElementById('meta').innerHTML = metaItems;

    var noRaw = !!(window.SITE_DATA && window.SITE_DATA.no_raw_mirror);
    var localPath = 'repos/' + slug + '/';
    var localHint = document.getElementById('local-hint');
    if (localHint) {
      localHint.textContent = noRaw ? 'GitHub 仓库的 site/repos/' + slug + '/' : localPath;
    }
    var localNote = document.getElementById('local-note');
    if (localNote && noRaw) {
      localNote.innerHTML = '点击文件名查看内联内容。二进制文件与未内联文件，请到 GitHub 仓库的 <code>site/repos/' +
        U.esc(slug) + '/</code> 目录查看。';
    }

    var actions = '';
    if (m.fetch_status === 'ok' && !d.partial && !noRaw) {
      actions += '<a class="btn" href="' + localPath + 'README.md" target="_blank" rel="noopener">打开本地 README</a>';
      actions += '<a class="btn" href="' + localPath + '" target="_blank" rel="noopener">本地镜像目录</a>';
    }
    if (noRaw && m.fetch_status === 'ok' && !d.partial) {
      actions += '<a class="btn" href="' + U.esc((m.html_url || '') + '/tree/HEAD') + '" target="_blank" rel="noopener">在 GitHub 浏览源码</a>';
    }
    actions += '<a class="btn btn-primary" href="' + U.esc(m.html_url || '#') + '" target="_blank" rel="noopener">原 GitHub 链接</a>';
    if (!noRaw) {
      actions += '<button class="btn" type="button" id="copy-path">复制本地路径</button>';
    }
    document.getElementById('actions').innerHTML = actions;

    var cp = document.getElementById('copy-path');
    if (cp) {
      cp.addEventListener('click', function () {
        U.copy('site/repos/' + slug + '/', cp);
      });
    }

    // 摘要
    var summaryEl = document.getElementById('summary');
    if (d.summary) {
      summaryEl.innerHTML = MD.render(d.summary);
    } else {
      summaryEl.innerHTML = '<div class="note note-warn">该仓库暂无人工摘要。' +
        '可切换到 <b>README</b> 标签查看原始说明，或到本地镜像目录直接阅读源码。</div>';
    }
    rewriteLinks(summaryEl, slug, d);

    // README
    var readmeEl = document.getElementById('readme');
    if (d.readme) {
      readmeEl.innerHTML = MD.render(d.readme);
      rewriteLinks(readmeEl, slug, d);
    } else {
      readmeEl.innerHTML = '<div class="note note-warn">本地镜像中没有找到 README 文件。</div>';
    }
    if (d.readme_name) {
      var rn = document.getElementById('readme-note');
      rn.hidden = false;
      rn.innerHTML = '以下为仓库原始 <code>' + U.esc(d.readme_name) + '</code> 的本地渲染结果。';
    }

    // 元数据
    var rows = [
      ['完整名称', m.full_name],
      ['作者', m.owner],
      ['仓库名', m.name],
      ['描述', m.description || '（无）'],
      ['Star', m.stars],
      ['Fork', m.forks],
      ['主语言', m.language || '—'],
      ['许可协议', m.license ? (m.license_name || m.license) : '未声明'],
      ['最近更新', m.updated_at],
      ['默认分支', m.default_branch],
      ['分类', m.category],
      ['镜像状态', m.fetch_status],
      ['镜像提交', m.commit || '—'],
      ['本地路径', 'site/repos/' + slug + '/'],
      ['文件数', d.file_count != null ? d.file_count : '—'],
      ['镜像体积', d.bytes != null ? U.fmtSize(d.bytes) : '—'],
      ['原仓库', m.html_url]
    ];
    var html = '<table><thead><tr><th>字段</th><th>值</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var v = r[1] == null ? '—' : String(r[1]);
      if (r[0] === '原仓库' && /^https?:/.test(v)) {
        v = '<a href="' + U.esc(v) + '" target="_blank" rel="noopener">' + U.esc(v) + '</a>';
      } else {
        v = U.esc(v);
      }
      html += '<tr><td>' + U.esc(r[0]) + '</td><td>' + v + '</td></tr>';
    });
    html += '</tbody></table>';
    document.getElementById('meta-table').innerHTML = html;

    // 源码树
    buildTree(d);
    bindTabs();
  }

  // 把 README 里的相对链接改写到本地镜像目录；在线轻量版改写到 GitHub
  function rewriteLinks(container, slug, d) {
    var noRaw = !!(window.SITE_DATA && window.SITE_DATA.no_raw_mirror);
    var base = 'repos/' + slug + '/';
    var full = (d.meta && d.meta.full_name) || '';
    var links = container.querySelectorAll('a[href], img[src]');
    for (var i = 0; i < links.length; i++) {
      var el = links[i];
      var attr = el.tagName === 'IMG' ? 'src' : 'href';
      var v = el.getAttribute(attr);
      if (!v) continue;
      if (/^(https?:|mailto:|#|data:|javascript:)/i.test(v)) continue;
      var clean = v.replace(/^\.\//, '').replace(/^\/+/, '');
      if (noRaw && full) {
        if (el.tagName === 'IMG') {
          el.setAttribute(attr, 'https://raw.githubusercontent.com/' + full + '/HEAD/' + clean);
        } else {
          el.setAttribute(attr, 'https://github.com/' + full + '/blob/HEAD/' + clean);
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
        continue;
      }
      el.setAttribute(attr, base + clean);
      if (el.tagName === 'A') el.removeAttribute('target');
    }
  }

  function bindTabs() {
    var tabs = document.querySelectorAll('.tab');
    var panels = document.querySelectorAll('.panel');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        var name = this.getAttribute('data-panel');
        for (var j = 0; j < tabs.length; j++) tabs[j].classList.toggle('active', tabs[j] === this);
        for (var k = 0; k < panels.length; k++) {
          panels[k].hidden = panels[k].getAttribute('data-panel') !== name;
        }
        if (name === 'source') window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  function buildTree(d) {
    var files = d.tree || [];
    var root = { dirs: {}, files: [] };

    files.forEach(function (f) {
      var parts = f.p.split('/');
      var node = root;
      for (var i = 0; i < parts.length - 1; i++) {
        if (!node.dirs[parts[i]]) node.dirs[parts[i]] = { dirs: {}, files: [] };
        node = node.dirs[parts[i]];
      }
      node.files.push(f);
    });

    function sortNode(n) {
      n.files.sort(function (a, b) { return a.p.localeCompare(b.p); });
      Object.keys(n.dirs).forEach(function (k) { sortNode(n.dirs[k]); });
    }
    sortNode(root);

    function walk(node, depth) {
      var out = '';
      var dirNames = Object.keys(node.dirs).sort();
      dirNames.forEach(function (name) {
        var opened = depth < 1 ? ' open' : '';
        out += '<li><details' + opened + '><summary>' + U.esc(name) + '/</summary>' +
          walk(node.dirs[name], depth + 1) + '</details></li>';
      });
      node.files.forEach(function (f) {
        var label = f.p.split('/').pop();
        if (f.i) {
          out += '<li><a href="#" data-path="' + U.esc(f.p) + '">' + U.esc(label) + '</a>' +
            '<span class="sz">' + U.fmtSize(f.s) + '</span></li>';
        } else {
          out += '<li><span style="color:var(--ink-3)">' + U.esc(label) + '</span>' +
            '<span class="sz">' + U.fmtSize(f.s) + ' · 未内联</span></li>';
        }
      });
      return '<ul>' + out + '</ul>';
    }

    var el = document.getElementById('tree');
    if (!files.length) {
      el.innerHTML = '<div style="padding:16px;color:var(--ink-3);font-family:var(--sans)">' +
        (d.partial
          ? '本页不含源码数据。请到本地镜像目录 site/repos/' + U.esc(d.slug) + '/ 查看，或访问原仓库。'
          : (d.meta && d.meta.fetch_status === 'ok'
            ? '该仓库为空或只有二进制文件。'
            : '镜像未成功，没有可浏览的源码。')) + '</div>';
      return;
    }
    el.innerHTML = walk(root, 0);

    var links = el.querySelectorAll('a[data-path]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) {
        e.preventDefault();
        showFile(d, this.getAttribute('data-path'));
      });
    }
    if (links.length) links[0].click();
  }

  function showFile(d, path) {
    var viewer = document.getElementById('viewer');
    var vpath = document.getElementById('vpath');
    var vcode = document.getElementById('vcode');
    var files = d.files || {};

    viewer.hidden = false;
    vpath.textContent = path;

    var content = files[path];
    if (content == null) {
      vcode.textContent = '（该文件未内联，请到本地镜像目录查看：site/repos/' + d.slug + '/' + path + '）';
      return;
    }

    var lines = String(content).split('\n');
    var html = '';
    for (var i = 0; i < lines.length; i++) {
      html += '<span class="ln">' + (i + 1) + '</span>' +
        (U.esc(lines[i]) || ' ') + '\n';
    }
    vcode.innerHTML = html;

    var btn = document.getElementById('vcopy');
    btn.onclick = function () { U.copy(String(content), btn); };
    viewer.scrollIntoView({ block: 'nearest' });
  }
})();
