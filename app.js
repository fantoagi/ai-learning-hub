(function () {
  'use strict';

  const STORAGE_LANG = 'ai_hub_lang_v1';
  const STORAGE_DONE = 'ai_hub_completed_v1';
  const STORAGE_THEME = 'ai_hub_theme_v1';

  const state = {
    lang: 'zh',
    theme: 'light',
    view: 'path', // 'path' | 'labs' | 'compare' | 'glossary' | 'article'
    activeArticleId: null,
    activeTrackId: null,
    activeCompareId: 'prompting',
    labRegionFilter: 'all',
    glossaryQuery: '',
    activeGlossaryIdx: null,
    quizAnswers: {}, // { "guideId:qIdx": selectedOptionIndex }
    filters: {
      region: 'all',
      module: 'all',
      level: 'all',
      query: ''
    },
    completedIds: [],
    i18n: { zh: null, en: null },
    catalog: null,
    comparisons: [],
    glossary: [],
    articleCache: {}
  };

  function safeGetStorage(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(t('article.copied'));
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(t('article.copied'));
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function t(path, vars) {
    const dict = state.i18n[state.lang] || state.i18n.zh || {};
    const parts = path.split('.');
    let cur = dict;
    for (let i = 0; i < parts.length; i++) {
      if (cur && typeof cur === 'object' && parts[i] in cur) {
        cur = cur[parts[i]];
      } else {
        return path;
      }
    }
    let out = String(cur);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        out = out.replace('{' + k + '}', String(vars[k]));
      });
    }
    return out;
  }

  function loc(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[state.lang] || obj.zh || obj.en || '';
  }

  function showToast(msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    box.innerHTML =
      '<div class="toast-enter bg-slate-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-slate-700">' +
      '<span class="w-2 h-2 rounded-full bg-emerald-400"></span>' +
      '<span>' + escapeHtml(msg) + '</span></div>';
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      box.innerHTML = '';
    }, 2200);
  }

  function applyTheme() {
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    safeSetStorage(STORAGE_THEME, state.theme);
    applyTheme();
    render();
  }

  function highlightGlossaryTerms(htmlChunk, usedIdxSet) {
    const glossary = state.glossary || [];
    if (!glossary.length) return htmlChunk;
    // Split by HTML tags so we only replace in plain text nodes
    const parts = htmlChunk.split(/(<[^>]+>)/g);
    for (let p = 0; p < parts.length; p++) {
      if (parts[p].startsWith('<')) continue;
      let txt = parts[p];
      for (let gIdx = 0; gIdx < glossary.length; gIdx++) {
        if (usedIdxSet.has(gIdx)) continue;
        const kws = (glossary[gIdx].keywords && glossary[gIdx].keywords[state.lang]) || [];
        for (let k = 0; k < kws.length; k++) {
          const kw = kws[k];
          if (!kw) continue;
          const idx = txt.indexOf(kw);
          if (idx !== -1) {
            const before = txt.slice(0, idx);
            const match = txt.slice(idx, idx + kw.length);
            const after = txt.slice(idx + kw.length);
            txt = before + '<button type="button" class="glossary-chip" data-glossary-idx="' + gIdx + '">' + match + '</button>' + after;
            usedIdxSet.add(gIdx);
            break;
          }
        }
      }
      parts[p] = txt;
    }
    return parts.join('');
  }

  function renderInlineMd(text, usedGlossary) {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    if (usedGlossary) {
      s = highlightGlossaryTerms(s, usedGlossary);
    }
    return s;
  }

  function renderMarkdownWithToc(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const html = [];
    const toc = [];
    const usedGlossary = new Set();
    let inUl = false;
    let inOl = false;
    let inCode = false;
    let codeLang = '';
    let codeLines = [];
    let codeIdx = 0;
    let h2Count = 0;

    function closeLists() {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (inOl) { html.push('</ol>'); inOl = false; }
    }

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const trimmed = raw.trim();

      if (trimmed.startsWith('```')) {
        closeLists();
        if (!inCode) {
          inCode = true;
          codeLang = trimmed.slice(3).trim();
          codeLines = [];
        } else {
          const rawCode = codeLines.join('\n');
          const cid = 'code-block-' + (codeIdx++);
          html.push(
            '<div class="my-4 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 text-slate-100">' +
              '<div class="flex items-center justify-between px-3.5 py-2 bg-slate-800 text-xs text-slate-300">' +
                '<span>' + escapeHtml(codeLang || 'text') + '</span>' +
                '<button type="button" data-copy-code="' + cid + '" class="px-2 py-0.5 rounded bg-slate-700 hover:bg-blue-600 text-white transition">' +
                  escapeHtml(t('article.copyCode')) +
                '</button>' +
              '</div>' +
              '<pre class="p-3.5 overflow-x-auto text-xs leading-relaxed"><code id="' + cid + '" style="background:transparent;color:inherit;padding:0">' + escapeHtml(rawCode) + '</code></pre>' +
            '</div>'
          );
          inCode = false;
          codeLang = '';
          codeLines = [];
        }
        continue;
      }

      if (inCode) {
        codeLines.push(raw);
        continue;
      }

      // Markdown table block
      if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && /^\|[\s:-]+\|$/.test(lines[i + 1].trim().replace(/[^|:\-\s]/g, ''))) {
        closeLists();
        const headers = trimmed.slice(1, -1).split('|').map(function (c) { return c.trim(); });
        i += 2; // skip separator
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          rows.push(lines[i].trim().slice(1, -1).split('|').map(function (c) { return c.trim(); }));
          i++;
        }
        i--; // compensate loop increment
        html.push(
          '<div class="md-table-wrap"><table><thead><tr>' +
            headers.map(function (h) { return '<th>' + renderInlineMd(h, null) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
            rows.map(function (r) {
              return '<tr>' + r.map(function (c) { return '<td>' + renderInlineMd(c, usedGlossary) + '</td>'; }).join('') + '</tr>';
            }).join('') +
          '</tbody></table></div>'
        );
        continue;
      }

      if (!trimmed) {
        closeLists();
        continue;
      }
      if (trimmed.startsWith('## ')) {
        closeLists();
        const headingText = trimmed.slice(3).trim();
        const hid = 'sec-' + (++h2Count);
        toc.push({ id: hid, text: headingText });
        html.push('<h2 id="' + hid + '">' + renderInlineMd(headingText, null) + '</h2>');
      } else if (trimmed.startsWith('### ')) {
        closeLists();
        html.push('<h3 class="text-base font-semibold text-slate-900 mt-5 mb-2">' + renderInlineMd(trimmed.slice(4), null) + '</h3>');
      } else if (trimmed.startsWith('> ')) {
        closeLists();
        html.push('<blockquote>' + renderInlineMd(trimmed.slice(2), usedGlossary) + '</blockquote>');
      } else if (/^[-*]\s+/.test(trimmed)) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul>'); inUl = true; }
        html.push('<li>' + renderInlineMd(trimmed.replace(/^[-*]\s+/, ''), usedGlossary) + '</li>');
      } else if (/^\d+\.\s+/.test(trimmed)) {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (!inOl) { html.push('<ol>'); inOl = true; }
        html.push('<li>' + renderInlineMd(trimmed.replace(/^\d+\.\s+/, ''), usedGlossary) + '</li>');
      } else {
        closeLists();
        html.push('<p>' + renderInlineMd(trimmed, usedGlossary) + '</p>');
      }
    }
    closeLists();
    return { html: html.join('\n'), toc: toc };
  }

  async function loadJson(path, inlineKey) {
    if (window.__INLINE_DATA__ && window.__INLINE_DATA__[inlineKey]) {
      return window.__INLINE_DATA__[inlineKey];
    }
    const res = await fetch(path);
    if (!res.ok) throw new Error('Failed to load ' + path);
    return res.json();
  }

  async function loadArticleMarkdown(lang, id) {
    const cacheKey = lang + ':' + id;
    if (state.articleCache[cacheKey]) return state.articleCache[cacheKey];
    if (
      window.__INLINE_DATA__ &&
      window.__INLINE_DATA__.articles &&
      window.__INLINE_DATA__.articles[lang] &&
      window.__INLINE_DATA__.articles[lang][id]
    ) {
      const content = window.__INLINE_DATA__.articles[lang][id];
      state.articleCache[cacheKey] = content;
      return content;
    }
    const res = await fetch('content/' + lang + '/' + id + '.md');
    if (!res.ok) throw new Error('Failed to load article ' + cacheKey);
    const text = await res.text();
    state.articleCache[cacheKey] = text;
    return text;
  }

  function getLabById(id) {
    return (state.catalog.labs || []).find(function (l) { return l.id === id; }) || null;
  }

  function getModuleById(id) {
    return (state.catalog.modules || []).find(function (m) { return m.id === id; }) || null;
  }

  function getGuideById(id) {
    return (state.catalog.guides || []).find(function (g) { return g.id === id; }) || null;
  }

  function getTrackById(id) {
    return (state.catalog.quickPaths || []).find(function (p) { return p.id === id; }) || null;
  }

  function isCompleted(id) {
    return state.completedIds.indexOf(id) !== -1;
  }

  function toggleCompleted(id) {
    const idx = state.completedIds.indexOf(id);
    if (idx === -1) {
      state.completedIds.push(id);
      showToast(t('toast.progressSaved'));
    } else {
      state.completedIds.splice(idx, 1);
      showToast(t('toast.progressRemoved'));
    }
    safeSetStorage(STORAGE_DONE, state.completedIds);
    render();
  }

  function resetProgress() {
    state.completedIds = [];
    safeSetStorage(STORAGE_DONE, []);
    showToast(t('toast.progressReset'));
    render();
  }

  function syncHash() {
    try {
      let target = '#/' + state.lang + '/' + state.view;
      if (state.view === 'article' && state.activeArticleId) {
        target = '#/' + state.lang + '/article/' + state.activeArticleId;
      }
      if (window.location.hash !== target) {
        window.history.replaceState(null, '', target);
      }
    } catch (_) {}
  }

  function parseHash() {
    const hash = (window.location.hash || '').replace(/^#\/?/, '');
    if (!hash) return;
    const parts = hash.split('/');
    if (parts[0] === 'zh' || parts[0] === 'en') {
      state.lang = parts[0];
    }
    if (parts[1] === 'article' && parts[2] && getGuideById(parts[2])) {
      state.view = 'article';
      state.activeArticleId = parts[2];
    } else if (['path', 'labs', 'compare', 'glossary'].indexOf(parts[1]) !== -1) {
      state.view = parts[1];
      state.activeArticleId = null;
    }
  }

  function setLang(nextLang) {
    if (nextLang !== 'zh' && nextLang !== 'en') return;
    state.lang = nextLang;
    document.documentElement.lang = nextLang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('siteName') + ' · ' + (nextLang === 'zh' ? 'AI Learning Hub' : 'AI学习站');
    safeSetStorage(STORAGE_LANG, nextLang);
    syncHash();
    if (state.view === 'article' && state.activeArticleId) {
      openArticle(state.activeArticleId, false);
    } else {
      render();
    }
  }

  async function openArticle(id, scrollTop) {
    const guide = getGuideById(id);
    if (!guide) return;
    state.view = 'article';
    state.activeArticleId = id;
    syncHash();
    try {
      await loadArticleMarkdown(state.lang, id);
    } catch (_) {}
    render();
    if (scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function getFilteredGuides() {
    const q = (state.filters.query || '').trim().toLowerCase();
    const activeTrack = state.activeTrackId ? getTrackById(state.activeTrackId) : null;
    return (state.catalog.guides || []).filter(function (g) {
      if (activeTrack && activeTrack.guideIds.indexOf(g.id) === -1) return false;
      const lab = getLabById(g.labId);
      if (state.filters.region !== 'all' && lab && lab.region !== state.filters.region) return false;
      if (state.filters.module !== 'all' && g.moduleId !== state.filters.module) return false;
      if (state.filters.level !== 'all' && g.level !== state.filters.level) return false;
      if (q) {
        const hay = [
          g.title.zh, g.title.en,
          g.summary.zh, g.summary.en,
          (g.tags.zh || []).join(' '), (g.tags.en || []).join(' '),
          lab ? lab.name.zh + ' ' + lab.name.en : ''
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function levelBadge(level) {
    const styles = {
      beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      intermediate: 'bg-blue-50 text-blue-700 border-blue-200',
      practical: 'bg-amber-50 text-amber-800 border-amber-200'
    };
    const cls = styles[level] || styles.beginner;
    return '<span class="text-xs font-medium px-2 py-0.5 rounded-full border ' + cls + '">' + escapeHtml(t('filters.' + level)) + '</span>';
  }

  function renderNavbar() {
    const total = (state.catalog.guides || []).length;
    const done = state.completedIds.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const tabs = [
      { id: 'path', label: t('nav.path') },
      { id: 'labs', label: t('nav.labs') },
      { id: 'compare', label: t('nav.compare') },
      { id: 'glossary', label: t('nav.glossary') }
    ];

    const navHtml = tabs.map(function (tab) {
      const active = state.view === tab.id || (state.view === 'article' && tab.id === 'path');
      return (
        '<button type="button" data-nav="' + tab.id + '" class="nav-pill px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ' +
        (active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900') +
        '">' + escapeHtml(tab.label) + '</button>'
      );
    }).join('');

    return (
      '<header class="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">' +
        '<div class="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">' +
          '<div class="flex items-center gap-3">' +
            '<button type="button" data-nav="path" class="flex items-center gap-2.5 text-left group">' +
              '<span class="w-9 h-9 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition">AI</span>' +
              '<div>' +
                '<div class="text-base font-bold text-slate-900 leading-tight">' + escapeHtml(t('siteName')) + '</div>' +
                '<div class="text-xs text-slate-500 hidden sm:block">' + escapeHtml(t('siteSubtitle')) + '</div>' +
              '</div>' +
            '</button>' +
          '</div>' +

          '<nav class="flex items-center gap-1 overflow-x-auto" aria-label="Primary">' + navHtml + '</nav>' +

          '<div class="flex items-center gap-2">' +
            '<div class="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">' +
              '<span>' + escapeHtml(t('progressLabel')) + '</span>' +
              '<span class="font-semibold text-slate-900">' + done + '/' + total + '</span>' +
              '<span class="text-emerald-600 font-semibold">(' + pct + '%)</span>' +
            '</div>' +
            '<button type="button" id="theme-toggle" class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 transition" title="Toggle Dark Mode">' +
              (state.theme === 'dark' ? '☀️ ' + escapeHtml(t('theme.light')) : '🌙 ' + escapeHtml(t('theme.dark'))) +
            '</button>' +
            '<div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">' +
              '<button type="button" data-lang="zh" class="px-2.5 py-1 rounded-md transition ' +
                (state.lang === 'zh' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900') + '">中文</button>' +
              '<button type="button" data-lang="en" class="px-2.5 py-1 rounded-md transition ' +
                (state.lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900') + '">EN</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>'
    );
  }

  function renderGuideCard(g) {
    const lab = getLabById(g.labId);
    const completed = isCompleted(g.id);
    const tags = (g.tags[state.lang] || []).slice(0, 3).map(function (tg) {
      return '<span class="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">' + escapeHtml(tg) + '</span>';
    }).join('');

    return (
      '<article class="guide-card bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4">' +
        '<div>' +
          '<div class="flex items-center justify-between gap-2 mb-3">' +
            '<span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full text-white" style="background-color:' + (lab ? lab.color : '#334155') + '">' +
              escapeHtml(lab ? loc(lab.name) : g.labId) +
            '</span>' +
            '<div class="flex items-center gap-1.5">' +
              levelBadge(g.level) +
              '<span class="text-xs text-slate-400">' + escapeHtml(t('card.minRead', { n: g.readMinutes })) + '</span>' +
            '</div>' +
          '</div>' +
          '<h3 class="text-base font-bold text-slate-900 leading-snug mb-2">' +
            '<button type="button" data-open-article="' + g.id + '" class="text-left hover:text-blue-600 transition">' + escapeHtml(loc(g.title)) + '</button>' +
          '</h3>' +
          '<p class="text-sm text-slate-600 leading-relaxed mb-3">' + escapeHtml(loc(g.summary)) + '</p>' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            tags +
            (g.verifiedAt ? '<span class="text-[11px] text-slate-400 ml-auto">' + escapeHtml(t('card.verified', { d: g.verifiedAt })) + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">' +
          '<button type="button" data-toggle-done="' + g.id + '" class="text-xs font-medium px-2.5 py-1.5 rounded-lg border transition ' +
            (completed
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50') + '">' +
            (completed ? '✓ ' + escapeHtml(t('card.completed')) : escapeHtml(t('card.markComplete'))) +
          '</button>' +
          '<button type="button" data-open-article="' + g.id + '" class="text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-blue-600 transition">' +
            escapeHtml(t('card.readGuide')) + ' →' +
          '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderPathView() {
    const guides = getFilteredGuides();
    const total = (state.catalog.guides || []).length;
    const done = state.completedIds.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const activeTrack = state.activeTrackId ? getTrackById(state.activeTrackId) : null;

    const quickPathCards = (state.catalog.quickPaths || []).map(function (tp) {
      const isCur = state.activeTrackId === tp.id;
      const doneInTrack = tp.guideIds.filter(function (id) { return isCompleted(id); }).length;
      return (
        '<button type="button" data-select-track="' + tp.id + '" class="text-left rounded-2xl border p-4 transition ' +
          (isCur ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-500/20' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm') + '">' +
          '<div class="flex items-center justify-between gap-2 mb-1.5">' +
            '<span class="inline-flex items-center gap-2 text-sm font-bold text-slate-900">' +
              '<span class="w-2.5 h-2.5 rounded-full" style="background-color:' + tp.color + '"></span>' +
              escapeHtml(loc(tp.title)) +
            '</span>' +
            '<span class="text-xs font-medium text-slate-500">' + doneInTrack + '/' + tp.guideIds.length + ' ' + escapeHtml(t('quickPaths.guidesUnit')) + '</span>' +
          '</div>' +
          '<p class="text-xs text-slate-600 leading-relaxed">' + escapeHtml(loc(tp.desc)) + '</p>' +
        '</button>'
      );
    }).join('');

    const moduleOptions = '<option value="all">' + escapeHtml(t('filters.allModules')) + '</option>' +
      (state.catalog.modules || []).map(function (m) {
        return '<option value="' + m.id + '"' + (state.filters.module === m.id ? ' selected' : '') + '>' + escapeHtml(loc(m.title)) + '</option>';
      }).join('');

    let bodyHtml = '';
    if (activeTrack) {
      const ordered = activeTrack.guideIds
        .map(function (id) { return guides.find(function (g) { return g.id === id; }); })
        .filter(Boolean);
      bodyHtml =
        '<div class="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">' +
          '<div class="text-sm text-blue-950">' +
            '<span class="font-medium">' + escapeHtml(t('quickPaths.activeBanner')) + '</span> ' +
            '<strong class="font-bold">' + escapeHtml(loc(activeTrack.title)) + '</strong>' +
          '</div>' +
          '<button type="button" id="exit-track" class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-100">' +
            escapeHtml(t('quickPaths.exitTrack')) +
          '</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">' + ordered.map(renderGuideCard).join('') + '</div>';
    } else {
      bodyHtml = (state.catalog.modules || []).map(function (mod) {
        const modGuides = guides.filter(function (g) { return g.moduleId === mod.id; });
        if (modGuides.length === 0) return '';
        return (
          '<section class="mb-10">' +
            '<div class="flex items-start gap-3 mb-4">' +
              '<span class="w-1.5 h-7 rounded-full mt-0.5 shrink-0" style="background-color:' + mod.color + '"></span>' +
              '<div>' +
                '<h2 class="text-lg sm:text-xl font-bold text-slate-900">' + escapeHtml(loc(mod.title)) + '</h2>' +
                '<p class="text-sm text-slate-600 mt-0.5">' + escapeHtml(loc(mod.desc)) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">' + modGuides.map(renderGuideCard).join('') + '</div>' +
          '</section>'
        );
      }).join('');
    }

    return (
      '<section class="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white rounded-3xl p-6 sm:p-8 mb-6 shadow-sm">' +
        '<div class="max-w-3xl">' +
          '<span class="inline-block text-xs font-semibold tracking-wide uppercase px-3 py-1 rounded-full bg-white/10 text-blue-200 border border-white/15 mb-4">' +
            escapeHtml(t('hero.badge')) +
          '</span>' +
          '<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-3">' + escapeHtml(t('hero.title')) + '</h1>' +
          '<p class="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">' + escapeHtml(t('hero.desc')) + '</p>' +
        '</div>' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">' +
          '<div class="bg-white/10 border border-white/10 rounded-2xl p-3.5">' +
            '<div class="text-2xl font-bold">' + (state.catalog.labs || []).length + '</div>' +
            '<div class="text-xs text-slate-300 mt-0.5">' + escapeHtml(t('hero.statLabs')) + '</div>' +
          '</div>' +
          '<div class="bg-white/10 border border-white/10 rounded-2xl p-3.5">' +
            '<div class="text-2xl font-bold">' + total + '</div>' +
            '<div class="text-xs text-slate-300 mt-0.5">' + escapeHtml(t('hero.statGuides')) + '</div>' +
          '</div>' +
          '<div class="bg-white/10 border border-white/10 rounded-2xl p-3.5">' +
            '<div class="text-2xl font-bold">' + (state.catalog.modules || []).length + '</div>' +
            '<div class="text-xs text-slate-300 mt-0.5">' + escapeHtml(t('hero.statModules')) + '</div>' +
          '</div>' +
          '<div class="bg-white/10 border border-white/10 rounded-2xl p-3.5">' +
            '<div class="text-2xl font-bold">' + (state.glossary || []).length + '</div>' +
            '<div class="text-xs text-slate-300 mt-0.5">' + escapeHtml(t('hero.statTerms')) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bg-white/10 rounded-xl p-3 flex items-center gap-3">' +
          '<span class="text-xs font-medium text-blue-100 whitespace-nowrap">' + escapeHtml(t('progressLabel')) + ': ' + done + '/' + total + '</span>' +
          '<div class="flex-1 h-2 bg-white/15 rounded-full overflow-hidden">' +
            '<div class="h-full bg-emerald-400 rounded-full transition-all duration-300" style="width:' + pct + '%"></div>' +
          '</div>' +
          '<span class="text-xs font-bold text-emerald-300">' + pct + '%</span>' +
        '</div>' +
      '</section>' +

      '<section class="mb-6">' +
        '<div class="mb-3">' +
          '<h2 class="text-base font-bold text-slate-900">' + escapeHtml(t('quickPaths.title')) + '</h2>' +
          '<p class="text-xs text-slate-500 mt-0.5">' + escapeHtml(t('quickPaths.subtitle')) + '</p>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-3 gap-3">' + quickPathCards + '</div>' +
      '</section>' +

      '<section class="bg-white rounded-2xl border border-slate-200 p-4 mb-8 shadow-sm">' +
        '<div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">' +
          '<div class="md:col-span-5 relative">' +
            '<input id="global-search" type="search" value="' + escapeHtml(state.filters.query) + '" placeholder="' + escapeHtml(t('searchPlaceholder')) + '" ' +
              'class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />' +
          '</div>' +
          '<div class="md:col-span-2">' +
            '<select id="filter-region" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500">' +
              '<option value="all"' + (state.filters.region === 'all' ? ' selected' : '') + '>' + escapeHtml(t('filters.allRegions')) + '</option>' +
              '<option value="intl"' + (state.filters.region === 'intl' ? ' selected' : '') + '>' + escapeHtml(t('filters.intl')) + '</option>' +
              '<option value="cn"' + (state.filters.region === 'cn' ? ' selected' : '') + '>' + escapeHtml(t('filters.cn')) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="md:col-span-3">' +
            '<select id="filter-module" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500">' + moduleOptions + '</select>' +
          '</div>' +
          '<div class="md:col-span-2">' +
            '<select id="filter-level" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500">' +
              '<option value="all"' + (state.filters.level === 'all' ? ' selected' : '') + '>' + escapeHtml(t('filters.allLevels')) + '</option>' +
              '<option value="beginner"' + (state.filters.level === 'beginner' ? ' selected' : '') + '>' + escapeHtml(t('filters.beginner')) + '</option>' +
              '<option value="intermediate"' + (state.filters.level === 'intermediate' ? ' selected' : '') + '>' + escapeHtml(t('filters.intermediate')) + '</option>' +
              '<option value="practical"' + (state.filters.level === 'practical' ? ' selected' : '') + '>' + escapeHtml(t('filters.practical')) + '</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-500">' +
          '<span>' + escapeHtml(t('filters.resultCount', { n: guides.length })) + '</span>' +
          '<button type="button" id="reset-filters" class="text-blue-600 hover:underline font-medium">' + escapeHtml(t('filters.reset')) + '</button>' +
        '</div>' +
      '</section>' +

      (guides.length > 0
        ? bodyHtml
        : '<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">' + escapeHtml(t('filters.noResults')) + '</div>')
    );
  }

  function renderLabsView() {
    const labs = (state.catalog.labs || []).filter(function (l) {
      return state.labRegionFilter === 'all' || l.region === state.labRegionFilter;
    });

    const filterButtons = [
      { id: 'all', label: t('filters.allRegions') },
      { id: 'intl', label: t('filters.intl') },
      { id: 'cn', label: t('filters.cn') }
    ].map(function (b) {
      const active = state.labRegionFilter === b.id;
      return (
        '<button type="button" data-lab-region="' + b.id + '" class="px-3.5 py-1.5 rounded-xl text-sm font-medium border transition ' +
        (active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50') +
        '">' + escapeHtml(b.label) + '</button>'
      );
    }).join('');

    const cards = labs.map(function (lab) {
      const labGuides = (state.catalog.guides || []).filter(function (g) { return g.labId === lab.id; });
      const guideButtons = labGuides.map(function (g) {
        return (
          '<button type="button" data-open-article="' + g.id + '" class="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-xs font-medium text-slate-700 flex items-center justify-between gap-2 transition">' +
            '<span>' + escapeHtml(loc(g.title)) + '</span>' +
            '<span class="shrink-0 text-slate-400">→</span>' +
          '</button>'
        );
      }).join('');

      return (
        '<div class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-sm">' +
          '<div>' +
            '<div class="flex items-center justify-between gap-2 mb-2.5">' +
              '<div class="flex items-center gap-2.5">' +
                '<span class="w-3 h-3 rounded-full shrink-0" style="background-color:' + lab.color + '"></span>' +
                '<h3 class="text-base font-bold text-slate-900">' + escapeHtml(loc(lab.name)) + '</h3>' +
              '</div>' +
              '<span class="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">' +
                escapeHtml(lab.region === 'intl' ? t('labs.regionIntl') : t('labs.regionCn')) +
              '</span>' +
            '</div>' +
            '<p class="text-sm font-medium text-slate-700 mb-1.5">' + escapeHtml(loc(lab.tagline)) + '</p>' +
            '<p class="text-xs text-slate-500 leading-relaxed mb-4">' + escapeHtml(loc(lab.focus)) + '</p>' +
            '<div class="space-y-1.5">' + guideButtons + '</div>' +
          '</div>' +
          '<div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">' +
            '<span class="text-slate-500">' + escapeHtml(t('labs.guidesCount', { n: labGuides.length })) + '</span>' +
            '<a href="' + escapeHtml(lab.portalUrl) + '" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline font-semibold">' +
              escapeHtml(t('labs.officialPortal')) + ' ↗' +
            '</a>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="mb-6 flex flex-wrap items-end justify-between gap-4">' +
        '<div>' +
          '<h1 class="text-2xl font-bold text-slate-900">' + escapeHtml(t('labs.title')) + '</h1>' +
          '<p class="text-sm text-slate-600 mt-1">' + escapeHtml(t('labs.subtitle')) + '</p>' +
        '</div>' +
        '<div class="flex items-center gap-2">' + filterButtons + '</div>' +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + cards + '</div>'
    );
  }

  function renderCompareView() {
    const active = state.comparisons.find(function (c) { return c.id === state.activeCompareId; }) || state.comparisons[0];
    const tabs = state.comparisons.map(function (c) {
      const isCur = active && c.id === active.id;
      return (
        '<button type="button" data-compare-tab="' + c.id + '" class="px-3.5 py-2 rounded-xl text-sm font-medium border transition text-left ' +
        (isCur ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50') +
        '">' + escapeHtml(loc(c.title)) + '</button>'
      );
    }).join('');

    const cards = active ? active.items.map(function (item) {
      const lab = getLabById(item.labId);
      return (
        '<div class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-sm">' +
          '<div>' +
            '<div class="flex items-center gap-2 mb-3">' +
              '<span class="w-2.5 h-2.5 rounded-full" style="background-color:' + (lab ? lab.color : '#334155') + '"></span>' +
              '<h3 class="text-base font-bold text-slate-900">' + escapeHtml(lab ? loc(lab.name) : item.labId) + '</h3>' +
            '</div>' +
            '<p class="text-sm text-slate-700 leading-relaxed">' + escapeHtml(loc(item.point)) + '</p>' +
          '</div>' +
          '<div class="pt-3 border-t border-slate-100">' +
            '<a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-blue-600 hover:underline">' +
              escapeHtml(t('compare.sourceLink')) + ' ↗' +
            '</a>' +
          '</div>' +
        '</div>'
      );
    }).join('') : '';

    return (
      '<div class="mb-6">' +
        '<h1 class="text-2xl font-bold text-slate-900">' + escapeHtml(t('compare.title')) + '</h1>' +
        '<p class="text-sm text-slate-600 mt-1">' + escapeHtml(t('compare.subtitle')) + '</p>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2 mb-6">' + tabs + '</div>' +
      (active
        ? '<div class="bg-blue-50 border border-blue-200 rounded-2xl p-4 sm:p-5 mb-6 text-sm text-blue-950 leading-relaxed">' +
            '<strong class="font-bold">' + (state.lang === 'zh' ? '跨 Lab 核心共识：' : 'Cross-Lab Consensus: ') + '</strong>' +
            escapeHtml(loc(active.consensus)) +
          '</div>' +
          '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + cards + '</div>'
        : '')
    );
  }

  function renderGlossaryView() {
    const q = (state.glossaryQuery || '').trim().toLowerCase();
    const list = (state.glossary || []).filter(function (item) {
      if (!q) return true;
      const hay = [item.term.zh, item.term.en, item.def.zh, item.def.en, item.analogy.zh, item.analogy.en].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    const cards = list.map(function (item) {
      return (
        '<div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">' +
          '<div class="flex items-start justify-between gap-2 mb-2">' +
            '<h3 class="text-base font-bold text-slate-900">' + escapeHtml(loc(item.term)) + '</h3>' +
            '<span class="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">' + escapeHtml(loc(item.category)) + '</span>' +
          '</div>' +
          '<p class="text-sm text-slate-700 leading-relaxed mb-3">' + escapeHtml(loc(item.def)) + '</p>' +
          '<div class="bg-amber-50/70 border border-amber-200/70 rounded-xl px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">' +
            '<span class="font-semibold">' + escapeHtml(t('glossary.analogyLabel')) + '：</span>' + escapeHtml(loc(item.analogy)) +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="mb-6 flex flex-wrap items-end justify-between gap-4">' +
        '<div>' +
          '<h1 class="text-2xl font-bold text-slate-900">' + escapeHtml(t('glossary.title')) + '</h1>' +
          '<p class="text-sm text-slate-600 mt-1">' + escapeHtml(t('glossary.subtitle')) + '</p>' +
        '</div>' +
        '<input id="glossary-search" type="search" value="' + escapeHtml(state.glossaryQuery) + '" placeholder="' + escapeHtml(t('glossary.searchPlaceholder')) + '" ' +
          'class="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />' +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + cards + '</div>'
    );
  }

  function renderArticleView() {
    const guide = getGuideById(state.activeArticleId);
    if (!guide) return renderPathView();
    const lab = getLabById(guide.labId);
    const mod = getModuleById(guide.moduleId);
    const completed = isCompleted(guide.id);
    const md = state.articleCache[state.lang + ':' + guide.id] || '';
    const parsed = renderMarkdownWithToc(md);
    const guides = state.catalog.guides || [];
    const idx = guides.findIndex(function (g) { return g.id === guide.id; });
    const prev = idx > 0 ? guides[idx - 1] : null;
    const next = idx >= 0 && idx < guides.length - 1 ? guides[idx + 1] : null;

    const tocHtml = parsed.toc.length > 0
      ? '<div class="mb-6 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">' +
          '<div class="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">' + escapeHtml(t('article.tocTitle')) + '</div>' +
          '<div class="flex flex-wrap gap-2">' +
            parsed.toc.map(function (h) {
              return '<button type="button" data-scroll-to="' + h.id + '" class="text-xs px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600 transition">' + escapeHtml(h.text) + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const promptHtml = guide.promptExample
      ? '<div class="mt-8 pt-6 border-t border-slate-200">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 mb-3">' +
            '<h3 class="text-base font-bold text-slate-900">' + escapeHtml(t('article.promptTitle')) + '</h3>' +
            '<button type="button" id="copy-good-prompt" class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition">' +
              escapeHtml(t('article.copyPrompt')) +
            '</button>' +
          '</div>' +
          '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' +
            '<div class="rounded-2xl border border-rose-200 bg-rose-50 p-4">' +
              '<div class="text-xs font-bold text-rose-700 mb-2">✗ ' + escapeHtml(t('article.badLabel')) + '</div>' +
              '<pre class="whitespace-pre-wrap text-xs text-rose-900 font-sans leading-relaxed m-0">' + escapeHtml(loc(guide.promptExample.bad)) + '</pre>' +
            '</div>' +
            '<div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">' +
              '<div class="text-xs font-bold text-emerald-700 mb-2">✓ ' + escapeHtml(t('article.goodLabel')) + '</div>' +
              '<pre id="good-prompt-text" class="whitespace-pre-wrap text-xs text-emerald-900 font-sans leading-relaxed m-0">' + escapeHtml(loc(guide.promptExample.good)) + '</pre>' +
            '</div>' +
          '</div>' +
        '</div>'
      : '';

    const quizList = guide.quiz || [];
    let quizScore = 0;
    let quizAnswered = 0;
    quizList.forEach(function (q, qi) {
      const sel = state.quizAnswers[guide.id + ':' + qi];
      if (typeof sel === 'number') {
        quizAnswered++;
        if (sel === q.answer) quizScore++;
      }
    });

    const quizHtml = quizList.length > 0
      ? '<div class="mt-8 pt-6 border-t border-slate-200">' +
          '<div class="flex items-center justify-between gap-2 mb-4">' +
            '<h3 class="text-base font-bold text-slate-900">' + escapeHtml(t('article.quizTitle')) + '</h3>' +
            (quizAnswered > 0 ? '<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">' + escapeHtml(t('article.quizScore', { score: quizScore, total: quizList.length })) + '</span>' : '') +
          '</div>' +
          '<div class="space-y-4">' +
            quizList.map(function (q, qi) {
              const sel = state.quizAnswers[guide.id + ':' + qi];
              const opts = (q.options[state.lang] || q.options.zh || []).map(function (opt, oi) {
                let cls = 'bg-white border-slate-200 text-slate-700 hover:border-blue-400';
                if (typeof sel === 'number') {
                  if (oi === q.answer) cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                  else if (oi === sel) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                }
                return (
                  '<button type="button" data-quiz-q="' + qi + '" data-quiz-opt="' + oi + '" class="w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition ' + cls + '">' +
                    String.fromCharCode(65 + oi) + '. ' + escapeHtml(opt) +
                  '</button>'
                );
              }).join('');
              const feedback = typeof sel === 'number'
                ? '<div class="mt-2.5 text-xs px-3 py-2 rounded-xl ' + (sel === q.answer ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50/70 text-amber-950') + '">' +
                    '<strong>' + escapeHtml(sel === q.answer ? t('article.quizCorrect') : t('article.quizWrong')) + '</strong> ' + escapeHtml(loc(q.exp)) +
                  '</div>'
                : '';
              return (
                '<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">' +
                  '<div class="text-sm font-semibold text-slate-900 mb-3">' + (qi + 1) + '. ' + escapeHtml(loc(q.q)) + '</div>' +
                  '<div class="space-y-2">' + opts + '</div>' +
                  feedback +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const sourceLinks = (guide.sources || []).map(function (s, i) {
      return (
        '<a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener noreferrer" ' +
          'class="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 transition">' +
          '<div>' +
            '<div class="text-xs text-slate-500">' + escapeHtml(i === 0 ? t('article.primaryDoc') : t('article.relatedDoc')) + '</div>' +
            '<div class="text-sm font-semibold text-slate-900 mt-0.5">' + escapeHtml(loc(s.label)) + '</div>' +
          '</div>' +
          '<span class="text-blue-600 text-sm font-bold shrink-0">↗</span>' +
        '</a>'
      );
    }).join('');

    return (
      '<div class="max-w-3xl mx-auto">' +
        '<div class="flex flex-wrap items-center justify-between gap-2 mb-5">' +
          '<button type="button" data-nav="path" class="text-sm font-medium text-slate-600 hover:text-slate-900">← ' + escapeHtml(t('article.backToList')) + '</button>' +
          '<button type="button" data-lang="' + (state.lang === 'zh' ? 'en' : 'zh') + '" class="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">' +
            escapeHtml(t('article.switchLangTip')) +
          '</button>' +
        '</div>' +

        '<article class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm mb-6">' +
          '<div class="flex flex-wrap items-center gap-2 mb-4">' +
            '<span class="text-xs font-semibold px-2.5 py-1 rounded-full text-white" style="background-color:' + (lab ? lab.color : '#334155') + '">' +
              escapeHtml(lab ? loc(lab.name) : guide.labId) +
            '</span>' +
            (mod ? '<span class="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">' + escapeHtml(loc(mod.title)) + '</span>' : '') +
            levelBadge(guide.level) +
            '<span class="text-xs text-slate-400">' + escapeHtml(t('card.minRead', { n: guide.readMinutes })) + '</span>' +
          '</div>' +
          '<h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mb-3">' + escapeHtml(loc(guide.title)) + '</h1>' +
          '<p class="text-base text-slate-600 leading-relaxed pb-4 mb-4 border-b border-slate-200">' + escapeHtml(loc(guide.summary)) + '</p>' +

          '<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-5">' +
            '<span>💡 ' + escapeHtml(t('article.glossaryTip')) + '</span>' +
            (guide.verifiedAt ? '<span class="font-medium">' + escapeHtml(t('article.verifiedAt', { d: guide.verifiedAt })) + '</span>' : '') +
          '</div>' +

          tocHtml +
          '<div class="prose-body">' + parsed.html + '</div>' +
          promptHtml +
          quizHtml +

          '<div class="mt-8 pt-6 border-t border-slate-200">' +
            '<h3 class="text-sm font-bold text-slate-900 uppercase tracking-wide mb-3">' + escapeHtml(t('article.officialLinks')) + '</h3>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + sourceLinks + '</div>' +
          '</div>' +

          '<div class="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">' +
            '<button type="button" data-toggle-done="' + guide.id + '" class="px-4 py-2 rounded-xl text-sm font-semibold border transition ' +
              (completed
                ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                : 'bg-slate-900 text-white border-slate-900 hover:bg-blue-600') + '">' +
              (completed ? '✓ ' + escapeHtml(t('article.markedDone')) : escapeHtml(t('article.markDone'))) +
            '</button>' +
            '<div class="flex items-center gap-2">' +
              (prev ? '<button type="button" data-open-article="' + prev.id + '" class="px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700">← ' + escapeHtml(t('article.prevGuide')) + '</button>' : '') +
              (next ? '<button type="button" data-open-article="' + next.id + '" class="px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700">' + escapeHtml(t('article.nextGuide')) + ' →</button>' : '') +
            '</div>' +
          '</div>' +
        '</article>' +
      '</div>'
    );
  }

  function renderModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    if (state.activeGlossaryIdx === null || !state.glossary[state.activeGlossaryIdx]) {
      root.innerHTML = '';
      return;
    }
    const item = state.glossary[state.activeGlossaryIdx];
    root.innerHTML =
      '<div id="glossary-backdrop" class="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">' +
        '<div class="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 shadow-2xl">' +
          '<div class="flex items-center justify-between gap-2 mb-3">' +
            '<span class="text-xs font-semibold uppercase tracking-wide text-blue-600">' + escapeHtml(t('article.glossaryModalTitle')) + '</span>' +
            '<button type="button" id="close-glossary-modal" class="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200">' + escapeHtml(t('article.close')) + '</button>' +
          '</div>' +
          '<h3 class="text-lg font-bold text-slate-900 mb-2">' + escapeHtml(loc(item.term)) + '</h3>' +
          '<p class="text-sm text-slate-700 leading-relaxed mb-3">' + escapeHtml(loc(item.def)) + '</p>' +
          '<div class="bg-amber-50/70 border border-amber-200/70 rounded-xl px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">' +
            '<span class="font-semibold">' + escapeHtml(t('glossary.analogyLabel')) + '：</span>' + escapeHtml(loc(item.analogy)) +
          '</div>' +
        '</div>' +
      '</div>';

    const closeBtn = document.getElementById('close-glossary-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        state.activeGlossaryIdx = null;
        renderModal();
      });
    }
    const backdrop = document.getElementById('glossary-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) {
          state.activeGlossaryIdx = null;
          renderModal();
        }
      });
    }
  }

  function renderFooter() {
    return (
      '<footer class="mt-auto border-t border-slate-200 bg-white/80">' +
        '<div class="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">' +
          '<p>' + escapeHtml(t('footer.note')) + '</p>' +
          '<button type="button" id="footer-reset-progress" class="text-slate-500 hover:text-rose-600 underline">' +
            escapeHtml(t('footer.resetProgress')) +
          '</button>' +
        '</div>' +
      '</footer>'
    );
  }

  function bindEvents() {
    const app = document.getElementById('app');
    if (!app) return;

    app.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.view = btn.getAttribute('data-nav');
        state.activeArticleId = null;
        syncHash();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    app.querySelectorAll('[data-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setLang(btn.getAttribute('data-lang'));
      });
    });

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    app.querySelectorAll('[data-open-article]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openArticle(btn.getAttribute('data-open-article'), true);
      });
    });

    app.querySelectorAll('[data-toggle-done]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleCompleted(btn.getAttribute('data-toggle-done'));
      });
    });

    app.querySelectorAll('[data-select-track]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = btn.getAttribute('data-select-track');
        state.activeTrackId = state.activeTrackId === tid ? null : tid;
        render();
      });
    });

    const exitTrackBtn = document.getElementById('exit-track');
    if (exitTrackBtn) {
      exitTrackBtn.addEventListener('click', function () {
        state.activeTrackId = null;
        render();
      });
    }

    app.querySelectorAll('[data-lab-region]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.labRegionFilter = btn.getAttribute('data-lab-region');
        render();
      });
    });

    app.querySelectorAll('[data-compare-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeCompareId = btn.getAttribute('data-compare-tab');
        render();
      });
    });

    app.querySelectorAll('[data-scroll-to]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const el = document.getElementById(btn.getAttribute('data-scroll-to'));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    app.querySelectorAll('[data-glossary-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeGlossaryIdx = parseInt(btn.getAttribute('data-glossary-idx'), 10);
        renderModal();
      });
    });

    app.querySelectorAll('[data-copy-code]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const el = document.getElementById(btn.getAttribute('data-copy-code'));
        if (el) copyText(el.textContent || '');
      });
    });

    const copyPromptBtn = document.getElementById('copy-good-prompt');
    if (copyPromptBtn) {
      copyPromptBtn.addEventListener('click', function () {
        const el = document.getElementById('good-prompt-text');
        if (el) copyText(el.textContent || '');
      });
    }

    app.querySelectorAll('[data-quiz-q]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qi = parseInt(btn.getAttribute('data-quiz-q'), 10);
        const oi = parseInt(btn.getAttribute('data-quiz-opt'), 10);
        state.quizAnswers[state.activeArticleId + ':' + qi] = oi;
        render();
      });
    });

    const searchInput = document.getElementById('global-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        const pos = e.target.selectionStart;
        state.filters.query = e.target.value;
        render();
        const el = document.getElementById('global-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }

    const glossaryInput = document.getElementById('glossary-search');
    if (glossaryInput) {
      glossaryInput.addEventListener('input', function (e) {
        const pos = e.target.selectionStart;
        state.glossaryQuery = e.target.value;
        render();
        const el = document.getElementById('glossary-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }

    const regionSel = document.getElementById('filter-region');
    if (regionSel) {
      regionSel.addEventListener('change', function (e) {
        state.filters.region = e.target.value;
        render();
      });
    }

    const modSel = document.getElementById('filter-module');
    if (modSel) {
      modSel.addEventListener('change', function (e) {
        state.filters.module = e.target.value;
        render();
      });
    }

    const levelSel = document.getElementById('filter-level');
    if (levelSel) {
      levelSel.addEventListener('change', function (e) {
        state.filters.level = e.target.value;
        render();
      });
    }

    const resetBtn = document.getElementById('reset-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.activeTrackId = null;
        state.filters = { region: 'all', module: 'all', level: 'all', query: '' };
        render();
      });
    }

    const resetProgBtn = document.getElementById('footer-reset-progress');
    if (resetProgBtn) {
      resetProgBtn.addEventListener('click', resetProgress);
    }
  }

  function render() {
    const app = document.getElementById('app');
    if (!app || !state.catalog) return;

    let mainHtml = '';
    if (state.view === 'path') mainHtml = renderPathView();
    else if (state.view === 'labs') mainHtml = renderLabsView();
    else if (state.view === 'compare') mainHtml = renderCompareView();
    else if (state.view === 'glossary') mainHtml = renderGlossaryView();
    else if (state.view === 'article') mainHtml = renderArticleView();

    app.innerHTML =
      renderNavbar() +
      '<main class="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1">' + mainHtml + '</main>' +
      renderFooter();

    bindEvents();
    renderModal();
  }

  async function init() {
    state.lang = safeGetStorage(STORAGE_LANG, 'zh');
    state.theme = safeGetStorage(STORAGE_THEME, 'light');
    state.completedIds = safeGetStorage(STORAGE_DONE, []);
    applyTheme();

    const results = await Promise.all([
      loadJson('i18n/zh.json', 'i18n_zh'),
      loadJson('i18n/en.json', 'i18n_en'),
      loadJson('data/catalog.json', 'catalog'),
      loadJson('data/comparisons.json', 'comparisons'),
      loadJson('data/glossary.json', 'glossary')
    ]);

    state.i18n.zh = results[0];
    state.i18n.en = results[1];
    state.catalog = results[2];
    state.comparisons = results[3];
    state.glossary = results[4];

    parseHash();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';

    if (state.view === 'article' && state.activeArticleId) {
      await openArticle(state.activeArticleId, false);
    } else {
      render();
    }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.activeGlossaryIdx !== null) {
        state.activeGlossaryIdx = null;
        renderModal();
      }
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        const input = document.getElementById('global-search') || document.getElementById('glossary-search');
        if (input) {
          e.preventDefault();
          input.focus();
        }
      }
    });
  }

  init().catch(function (err) {
    const app = document.getElementById('app');
    if (app) {
      app.innerHTML = '<div class="p-8 text-center text-rose-600">Failed to initialize: ' + escapeHtml(err.message) + '</div>';
    }
  });
})();
