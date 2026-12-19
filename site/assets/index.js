/* 首页：仓库列表渲染与筛选 */
(function () {
  'use strict';

  var DATA = window.SITE_DATA || { repos: [], generated_at: '' };
  var repos = (DATA.repos || []).slice();

  var elGrid = document.getElementById('grid');
  var elEmpty = document.getElementById('empty');
  var elCount = document.getElementById('count-line');
  var elQ = document.getElementById('q');
  var elCat = document.getElementById('cat');
  var elSort = document.getElementById('sort');
  var elStatus = document.getElementById('status');
  var elReset = document.getElementById('reset');

  // 统计
  var totalStars = repos.reduce(function (s, r) { return s + (Number(r.stars) || 0); }, 0);
  var cats = {};
  repos.forEach(function (r) { cats[r.category || '未分类'] = 1; });

  document.getElementById('stat-total').textContent = repos.length;
  document.getElementById('stat-stars').textContent = U.fmtNum(totalStars);
  document.getElementById('stat-cats').textContent = Object.keys(cats).length;
  document.getElementById('stat-updated').textContent = U.fmtDate(DATA.generated_at);

  // 分类下拉
  Object.keys(cats).sort(function (a, b) { return a.localeCompare(b, 'zh'); }).forEach(function (c) {
    var o = document.createElement('option');
    o.value = c; o.textContent = c;
    elCat.appendChild(o);
  });

  var failed = repos.filter(function (r) { return r.fetch_status !== 'ok'; });
  if (failed.length) {
    var n = document.getElementById('notice');
    n.hidden = false;
    n.innerHTML = '<b>提示：</b>共 ' + failed.length + ' 个仓库未能完成本地镜像（' +
      failed.map(function (r) { return U.esc(r.full_name); }).join('、') +
      '）。详情见根目录 <code>fetch-report.md</code>。';
  }

  function statusTag(r) {
    if (r.fetch_status === 'ok') return '<span class="tag tag-ok">已镜像</span>';
    if (r.fetch_status === 'failed') return '<span class="tag tag-danger">下载失败</span>';
    return '<span class="tag tag-warn">未镜像</span>';
  }

  function card(r) {
    var href = 'repo.html?name=' + encodeURIComponent(r.slug || r.full_name.replace('/', '__'));
    return '' +
      '<a class="repo-card" href="' + href + '">' +
        '<div class="repo-card-top">' +
          '<div class="repo-name"><span class="repo-owner">' + U.esc(r.owner) + ' / </span>' +
            U.esc(r.name) + '</div>' +
          '<div class="repo-stars">★ ' + U.fmtNum(r.stars) + '</div>' +
        '</div>' +
        '<div class="repo-desc">' + U.esc(r.description || '（无描述）') + '</div>' +
        '<div class="repo-meta">' +
          (r.category ? '<span class="tag tag-accent">' + U.esc(r.category) + '</span>' : '') +
          (r.language ? '<span class="tag">' + U.esc(r.language) + '</span>' : '') +
          (r.license ? '<span class="tag">' + U.esc(r.license) + '</span>' : '') +
          statusTag(r) +
          '<span class="tag">更新 ' + U.fmtDate(r.updated_at) + '</span>' +
        '</div>' +
      '</a>';
  }

  function render() {
    var q = (elQ.value || '').trim().toLowerCase();
    var cat = elCat.value;
    var st = elStatus.value;
    var sort = elSort.value;

    var list = repos.filter(function (r) {
      if (cat && (r.category || '未分类') !== cat) return false;
      if (st && r.fetch_status !== st) return false;
      if (!q) return true;
      var hay = [r.full_name, r.name, r.owner, r.description, r.language, r.category,
        (r.topics || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    list.sort(function (a, b) {
      if (sort === 'stars') return (b.stars || 0) - (a.stars || 0);
      if (sort === 'updated') return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
      return String(a.full_name).localeCompare(String(b.full_name));
    });

    elGrid.innerHTML = list.map(card).join('');
    elGrid.hidden = list.length === 0;
    elEmpty.hidden = list.length !== 0;

    elCount.innerHTML = '共 <b>' + list.length + '</b> 个仓库' +
      (list.length !== repos.length ? '（总计 ' + repos.length + ' 个）' : '') +
      (q ? ' · 关键词「' + U.esc(q) + '」' : '');
  }

  // 初始：从地址栏读取筛选条件
  var initialQ = U.query('q');
  if (initialQ) elQ.value = initialQ;
  var initialCat = U.query('cat');
  if (initialCat) elCat.value = initialCat;

  elQ.addEventListener('input', render);
  elCat.addEventListener('change', render);
  elSort.addEventListener('change', render);
  elStatus.addEventListener('change', render);
  elReset.addEventListener('click', function () {
    elQ.value = ''; elCat.value = ''; elSort.value = 'stars'; elStatus.value = '';
    render();
  });

  U.markNav();
  render();
})();
