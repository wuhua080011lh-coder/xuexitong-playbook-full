/* 极简 Markdown 渲染器（无依赖，用于把 README / 文档转成 HTML） */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escAttr(s) {
    return esc(s).replace(/'/g, '&#39;');
  }

  // 行内语法
  function inline(text, ctx) {
    var stash = [];
    function keep(html) {
      stash.push(html);
      return '\u0000' + (stash.length - 1) + '\u0000';
    }

    // 1. 行内代码
    text = text.replace(/`([^`\n]+)`/g, function (_, code) {
      return keep('<code>' + esc(code) + '</code>');
    });

    // 2. 反斜杠转义
    text = text.replace(/\\([\\`*_{}\[\]()#+\-.!|>])/g, function (_, ch) {
      return keep(esc(ch));
    });

    // 3. 图片
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, function (_, alt, src, title) {
      return keep('<img src="' + escAttr(src) + '" alt="' + escAttr(alt) + '"' +
        (title ? ' title="' + escAttr(title) + '"' : '') + ' loading="lazy">');
    });

    // 4. 链接
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, function (_, label, href, title) {
      var external = /^https?:\/\//i.test(href);
      return keep('<a href="' + escAttr(href) + '"' +
        (title ? ' title="' + escAttr(title) + '"' : '') +
        (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
        inline(label, ctx) + '</a>');
    });

    // 5. 自动链接
    text = text.replace(/(^|[\s(])(https?:\/\/[^\s<)）]+)/g, function (_, pre, url) {
      return pre + keep('<a href="' + escAttr(url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(url) + '</a>');
    });

    // 先转义剩余的 HTML
    text = esc(text);

    // 6. 强调
    text = text.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    text = text.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');
    text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    // 7. 还原占位
    text = text.replace(/\u0000(\d+)\u0000/g, function (_, i) { return stash[+i]; });

    // 8. 换行
    text = text.replace(/ {2,}\n/g, '<br>\n');
    return text;
  }

  function slugify(s) {
    return String(s).trim().toLowerCase()
      .replace(/[`*_~\[\]()#!]/g, '')
      .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  }

  var usedIds = {};

  function resetIds() { usedIds = {}; }

  function headingId(text) {
    var base = slugify(text);
    if (!usedIds[base]) { usedIds[base] = 1; return base; }
    usedIds[base] += 1;
    return base + '-' + usedIds[base];
  }

  function isTableSep(line) {
    return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
  }

  function splitRow(line) {
    var s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    var cells = [];
    var buf = '';
    var inCode = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '\\' && s[i + 1] === '|') { buf += '|'; i++; continue; }
      if (ch === '`') inCode = !inCode;
      if (ch === '|' && !inCode) { cells.push(buf.trim()); buf = ''; continue; }
      buf += ch;
    }
    cells.push(buf.trim());
    return cells;
  }

  function renderList(lines, ctx) {
    // 递归构建嵌套列表
    function parseBlock(start) {
      var items = [];
      var i = start;
      var ordered = /^\s*\d+[.)]\s/.test(lines[start]);
      while (i < lines.length) {
        var m = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
        if (!m) break;
        var indent = m[1].length;
        var content = m[3];
        var body = [content];
        i++;
        // 收集缩进更深的续行
        while (i < lines.length) {
          var line = lines[i];
          if (/^\s*$/.test(line)) {
            var nxt = lines[i + 1];
            if (nxt && /^\s+/.test(nxt) && !/^\s*([-*+]|\d+[.)])\s/.test(nxt)) { body.push(''); i++; continue; }
            break;
          }
          var nm = line.match(/^(\s*)([-*+]|\d+[.)])\s+/);
          if (nm && nm[1].length <= indent) break;
          if (!nm && /^\s+/.test(line)) { body.push(line.replace(/^\s{1,4}/, '')); i++; continue; }
          if (!nm && indent > 0) break;
          break;
        }
        // 子列表
        var childStart = -1;
        for (var k = 0; k < body.length; k++) {
          if (/^([-*+]|\d+[.)])\s/.test(body[k]) && k > 0) { childStart = k; break; }
          if (/^([-*+]|\d+[.)])\s/.test(body[k]) && k === 0) { childStart = -2; break; }
        }
        var itemHtml = '';
        if (childStart === -2) {
          itemHtml = renderList(body, ctx);
        } else if (childStart > 0) {
          var head = body.slice(0, childStart);
          var tail = body.slice(childStart);
          itemHtml = inline(head.join('\n'), ctx) + renderList(tail, ctx);
        } else {
          itemHtml = inline(body.join('\n'), ctx);
        }
        var task = content.match(/^\[([ xX])\]\s+/);
        if (task) {
          var checked = task[1].toLowerCase() === 'x';
          itemHtml = itemHtml.replace(/^\[[ xX]\]\s*/, '');
          itemHtml = '<span class="task-box">' + (checked ? '☑' : '☐') + '</span> ' + itemHtml;
        }
        items.push('<li>' + itemHtml + '</li>');
        // 跳过空行
        while (i < lines.length && /^\s*$/.test(lines[i])) {
          var nextLine = lines[i + 1];
          if (nextLine && /^(\s*)([-*+]|\d+[.)])\s+/.test(nextLine) &&
              nextLine.match(/^(\s*)/)[1].length === indent) { i++; continue; }
          break;
        }
      }
      var tag = ordered ? 'ol' : 'ul';
      return '<' + tag + '>' + items.join('') + '</' + tag + '>';
    }
    return parseBlock(0);
  }

  function render(text, opts) {
    opts = opts || {};
    resetIds();
    var src = String(text || '').replace(/\r\n?/g, '\n');
    var lines = src.split('\n');
    var out = [];
    var i = 0;
    var ctx = {};

    while (i < lines.length) {
      var line = lines[i];

      // 空行
      if (/^\s*$/.test(line)) { i++; continue; }

      // 代码围栏
      var fence = line.match(/^\s*(```+|~~~+)\s*([\w+#-]*)\s*$/);
      if (fence) {
        var marker = fence[1][0];
        var lang = fence[2] || '';
        var buf = [];
        i++;
        while (i < lines.length && !new RegExp('^\\s*' + marker + '{3,}\\s*$').test(lines[i])) {
          buf.push(lines[i]); i++;
        }
        i++;
        out.push('<pre><code' + (lang ? ' class="language-' + escAttr(lang) + '"' : '') + '>' +
          esc(buf.join('\n')) + '</code></pre>');
        continue;
      }

      // 标题
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var level = h[1].length;
        var raw = h[2].replace(/\s+#+\s*$/, '');
        var id = headingId(raw);
        out.push('<h' + level + ' id="' + id + '">' + inline(raw, ctx) + '</h' + level + '>');
        i++;
        continue;
      }

      // 分割线
      if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) { out.push('<hr>'); i++; continue; }

      // 引用
      if (/^\s*>/.test(line)) {
        var qbuf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          qbuf.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + render(qbuf.join('\n'), opts) + '</blockquote>');
        continue;
      }

      // 表格
      if (line.indexOf('|') !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        var header = splitRow(line);
        var align = splitRow(lines[i + 1]).map(function (c) {
          if (/^:-+:$/.test(c)) return 'center';
          if (/^:-+$/.test(c)) return 'left';
          if (/^-+:$/.test(c)) return 'right';
          return '';
        });
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].indexOf('|') !== -1 && !/^\s*$/.test(lines[i])) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        var html = '<table><thead><tr>';
        header.forEach(function (c, idx) {
          html += '<th' + (align[idx] ? ' style="text-align:' + align[idx] + '"' : '') + '>' +
            inline(c, ctx) + '</th>';
        });
        html += '</tr></thead><tbody>';
        rows.forEach(function (r) {
          html += '<tr>';
          for (var c = 0; c < header.length; c++) {
            html += '<td' + (align[c] ? ' style="text-align:' + align[c] + '"' : '') + '>' +
              inline(r[c] || '', ctx) + '</td>';
          }
          html += '</tr>';
        });
        html += '</tbody></table>';
        out.push(html);
        continue;
      }

      // 列表
      if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
        var listLines = [];
        while (i < lines.length) {
          var l = lines[i];
          if (/^\s*$/.test(l)) {
            var nx = lines[i + 1];
            if (nx && (/^\s*([-*+]|\d+[.)])\s+/.test(nx) || /^\s{2,}\S/.test(nx))) {
              listLines.push(''); i++; continue;
            }
            break;
          }
          if (/^\s*([-*+]|\d+[.)])\s+/.test(l) || /^\s{2,}\S/.test(l)) {
            listLines.push(l); i++; continue;
          }
          break;
        }
        out.push(renderList(listLines, ctx));
        continue;
      }

      // HTML 块（details / div / img / table 等）
      if (/^\s*<(details|div|table|p|center|h[1-6]|ul|ol|blockquote|figure|section|img|br|hr|a)\b/i.test(line)) {
        var hbuf = [];
        while (i < lines.length && !/^\s*$/.test(lines[i])) { hbuf.push(lines[i]); i++; }
        out.push(hbuf.join('\n'));
        continue;
      }

      // 段落
      var pbuf = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) &&
             !/^\s*(```|~~~)/.test(lines[i]) &&
             !/^#{1,6}\s/.test(lines[i]) &&
             !/^\s*>/.test(lines[i]) &&
             !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        pbuf.push(lines[i]); i++;
      }
      if (pbuf.length) out.push('<p>' + inline(pbuf.join('\n'), ctx) + '</p>');
    }

    return out.join('\n');
  }

  global.MD = { render: render, esc: esc, slugify: slugify };
})(window);
