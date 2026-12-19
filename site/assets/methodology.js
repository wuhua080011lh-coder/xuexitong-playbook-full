/* 方法论文档页 */
(function () {
  'use strict';

  var DOCS = window.METHODOLOGY_DOCS || [];
  var elList = document.getElementById('doc-list');
  var elBody = document.getElementById('doc-body');
  var elPrev = document.getElementById('prev-doc');
  var elNext = document.getElementById('next-doc');

  U.markNav();

  if (!DOCS.length) {
    elBody.innerHTML = '<div class="note note-danger">未找到文档数据（data/docs.js）。</div>';
    return;
  }

  var current = U.query('doc') || DOCS[0].id;
  var idx = DOCS.findIndex(function (d) { return d.id === current; });
  if (idx < 0) idx = 0;
  var doc = DOCS[idx];

  elList.innerHTML = DOCS.map(function (d) {
    return '<li><a href="?doc=' + encodeURIComponent(d.id) + '"' +
      (d.id === doc.id ? ' class="active"' : '') + '>' + U.esc(d.title) + '</a></li>';
  }).join('');

  elBody.innerHTML = MD.render(doc.md);
  document.title = doc.title + ' · 学习通自动化知识库';

  // 文档内的相对链接（指向 docs/methodology 下的其他 md）转成站点内链接
  var links = elBody.querySelectorAll('a[href]');
  for (var i = 0; i < links.length; i++) {
    var href = links[i].getAttribute('href');
    var m = /^\.?\/?(\d{2}-[^/]+)\.md(#.*)?$/.exec(href);
    if (m) {
      links[i].setAttribute('href', '?doc=' + encodeURIComponent(m[1]) + (m[2] || ''));
    }
  }

  // 上下篇
  if (idx > 0) {
    elPrev.href = '?doc=' + encodeURIComponent(DOCS[idx - 1].id);
    elPrev.textContent = '← ' + DOCS[idx - 1].title;
  } else {
    elPrev.style.visibility = 'hidden';
  }
  if (idx < DOCS.length - 1) {
    elNext.href = '?doc=' + encodeURIComponent(DOCS[idx + 1].id);
    elNext.textContent = DOCS[idx + 1].title + ' →';
  } else {
    elNext.style.visibility = 'hidden';
  }

  // 右侧小目录（h2 / h3）
  var heads = elBody.querySelectorAll('h2, h3');
  if (heads.length > 2) {
    var toc = document.createElement('div');
    toc.className = 'note';
    toc.style.display = 'block';
    var items = [];
    for (var k = 0; k < heads.length; k++) {
      var h = heads[k];
      if (!h.id) h.id = 'h-' + k;
      items.push('<a href="#' + h.id + '" style="display:block;padding:1px 0;' +
        (h.tagName === 'H3' ? 'padding-left:14px;font-size:13px;color:var(--ink-3)' : 'font-weight:600') +
        '">' + U.esc(h.textContent) + '</a>');
    }
    toc.innerHTML = '<div><div style="font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);font-weight:700;margin-bottom:6px">本页目录</div>' +
      items.join('') + '</div>';
    elBody.insertBefore(toc, elBody.firstChild);
  }
})();
