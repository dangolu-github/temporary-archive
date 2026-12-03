// Temporary Archive · public shell. A learner's link carries a private key: index.html#<key> is the class page,
// page.html?p=<page>#<key> one page (the key stays in the fragment, which is never sent to the web server). The pages
// come from the private backend only for that key. Designated homework accepts deliberate final submissions;
// drafts remain in this browser. Nothing is checked automatically. Answer release stays teacher-controlled.
(() => {
  const config = window.TA_PORTAL_CONFIG || {};
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = window.location.hash.replace(/^#/, '').replace(/[^a-z0-9-]/gi, '').slice(0, 64);
  const pageId = String(new URLSearchParams(window.location.search).get('p') || '').replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 120);
  const view = document.body.dataset.view;
  const main = document.getElementById('ta-main');
  const brand = document.querySelector('.ta-brand');
  const brandText = brand ? brand.textContent : '';

  function jsonp(action, parameters) {
    return new Promise((resolve, reject) => {
      if (!config.endpoint) { reject(new Error('unavailable')); return; }
      const name = '__ta' + Date.now() + Math.random().toString(16).slice(2);
      const script = document.createElement('script');
      const timer = window.setTimeout(() => { cleanup(); reject(new Error('timeout')); }, 30000);
      const cleanup = () => { window.clearTimeout(timer); delete window[name]; script.remove(); };
      window[name] = (data) => { cleanup(); resolve(data); };
      script.onerror = () => { cleanup(); reject(new Error('unreachable')); };
      script.src = config.endpoint + '?' + new URLSearchParams(Object.assign({}, parameters, { action, callback: name, _: String(Date.now()) })).toString();
      document.head.appendChild(script);
    });
  }

  function message(text) { if (main) main.innerHTML = '<p class="ta-lead">' + esc(text) + '</p>'; }
  const linkProblem = 'This link does not open a page. Please use the link your teacher sent you.';

  function longDate(value) {
    if (!value) return '';
    const d = new Date(value + 'T00:00:00');
    return isNaN(d) ? value : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // ---------- class page ----------
  function shortDate(value) {
    const d = new Date(value + 'T00:00:00');
    return isNaN(d) ? String(value || '') : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  // A learner with several classes: one fold per class, newest first and open on the first visit.
  function renderClasses(data) {
    document.title = data.name + ' · Class pages';
    document.body.dataset.layout = 'classes';
    if (brand) brand.textContent = [data.name, data.course].filter(Boolean).join(' · ');
    const cards = data.classes.map((c, index) => '<details class="ta-class" data-fold="' + esc(c.id) + '"' + (index === 0 ? ' data-default-open="1"' : '') + '><summary>' +
      '<span class="ta-class-head"><span class="ta-class-name">' + esc(c.title) + '</span><span class="ta-class-date">' + esc(shortDate(c.date)) + '</span>' +
      (index === 0 ? '<span class="ta-class-latest">Latest</span>' : '') + (c.topic ? '<span class="ta-class-topic">' + esc(c.topic) + '</span>' : '') + '</span>' +
      '<span class="ta-class-count">' + c.items.length + (c.items.length === 1 ? ' page' : ' pages') + '</span></summary><div class="ta-class-body">' +
      c.items.map((it) => '<a class="ta-link" href="page.html?p=' + encodeURIComponent(it.id) + '#' + key + '"><span class="ta-link-tag">' + esc(it.section) + '</span><span class="ta-link-text">' + esc(it.label) + '</span><span class="ta-link-go" aria-hidden="true">→</span></a>').join('') +
      '</div></details>').join('');
    main.innerHTML = '<h1>Your class pages</h1>' + cards;
    folds();
  }

  function renderEntry(data) {
    if (data.classes && data.classes.length) { renderClasses(data); return; }
    if (brand) brand.textContent = brandText;
    document.title = data.name + ' · ' + (data.classTitle || 'Trial class');
    const kicker = [data.name, data.course, 'Trial class', longDate(data.classDate)].filter(Boolean).join(' · ');
    const sections = (data.sections || []).map((s) => '<details class="ta-section" data-fold="' + esc(s.id) + '"><summary>' + esc(s.heading) + '</summary>' +
      s.items.map((it) => '<a class="item" href="page.html?p=' + encodeURIComponent(it.id) + '#' + key + '">' + esc(it.label) + '<span>Open →</span></a>').join('') + '</details>').join('');
    main.innerHTML = '<p class="ta-kicker">' + esc(kicker) + '</p><h1>' + esc(data.classTitle || 'Trial class') + '</h1>' + (sections || '<p class="ta-lead">Pages will appear here after the class.</p>');
    folds();
  }

  function folds() {
    // A fold at its default keeps no stored state, so the next new class opens and the previous one closes by itself.
    document.querySelectorAll('details[data-fold]').forEach(d=>{const k='ta-fold:'+pageId+':'+d.dataset.fold;const start=d.dataset.defaultOpen==='1';d.open=start;try{const saved=localStorage.getItem(k);if(saved!==null)d.open=saved==='1';}catch(e){}d.addEventListener('toggle',()=>{try{if(d.open===start)localStorage.removeItem(k);else localStorage.setItem(k,d.open?'1':'0');}catch(e){}});});
    window.addEventListener('beforeprint',()=>document.querySelectorAll('details').forEach(d=>{d.dataset.wasOpen=String(d.open);d.open=true;}));
    window.addEventListener('afterprint',()=>document.querySelectorAll('details').forEach(d=>{d.open=d.dataset.wasOpen==='true';}));
  }

  // ---------- one page ----------
  function renderHtmlPage(data) {
    document.open();
    document.write(data.html);
    document.close();
  }

  function renderHomework(data) {
    document.body.dataset.homework="true";
    document.title = data.label;
    const back = document.querySelector('.ta-bar a');
    if (back) back.href = './#' + key;
    const title = document.querySelector('.ta-bar-title');
    if (title) title.textContent = data.label;
    const sections = data.sections || [];
    // Reading pages (2026-10-29, 2026-12-03): every reading text sits open in the left
    // pane, the questions, answers and hand-in in the right pane; each pane scrolls on its own. A section's intro
    // is its reading text; a lead line in it (how to read) stays with that section's questions. --o keeps the
    // paper order (text 1, its questions, text 2 …) when the panes collapse into one column for printing.
    const reading = sections.some((section) => section.intro);
    let html = '<header style="--o:-2"><div class="eyebrow">' + esc(data.course) + ' · Trial homework</div><h1>' + esc(data.title || data.label) + '</h1></header>';
    let texts = '';
    sections.forEach((section, sectionIndex) => {
      let lead = '';
      if (section.intro) {
        const box = document.createElement('div');
        box.innerHTML = section.intro;
        box.querySelectorAll('.ta-intro-lead').forEach((p) => { lead += p.outerHTML; p.remove(); });
        texts += '<section class="ta-read-text" style="--o:' + (2 * sectionIndex) + '"><h2 class="ta-read-head">' + esc(section.title || 'Text') + '</h2>' +
          '<div class="ta-intro">' + box.innerHTML + '</div></section>';
      }
      html += '<details class="ta-task-section" data-fold="part-' + sectionIndex + '" style="--o:' + (2 * sectionIndex + 1) + '"><summary>' + esc(section.title || 'Questions') + '</summary>' + lead;
      section.items.forEach((item) => {
        let choices = '';
        if (item.type === 'mc') {
          const plain = item.choices.map((c) => c.replace(/<[^>]+>/g, '').trim());
          const row = Math.max.apply(null, plain.map((c) => c.length)) <= 20 ? ' choices-row' : '';
          choices = '<ol class="choices' + row + '">' + item.choices.map((c) => '<li>' + c + '</li>').join('') + '</ol>';
        }
        // Optional fields (2026-11-19): heading = official number and marks; support = writing help under the
        // question; maxChars / words = a longer answer with a word count; printLines = ruled lines on paper.
        html += '<article class="task hw-item" id="q' + item.n + '" data-n="' + item.n + '" data-type="' + esc(item.type) + '" data-lines="' + (item.lines || 2) + '"' +
          ' data-max="' + (Number(item.maxChars) || 1500) + '" data-print-lines="' + (Number(item.printLines) || item.lines || 2) + '"' + (item.words ? ' data-words="' + esc(item.words) + '"' : '') + '>' +
          '<h3>' + esc(item.heading || ('Question ' + item.n)) + '</h3>' + (item.passage ? '<div class="passage">' + item.passage + '</div>' : '') +
          (item.instruction ? '<p class="instruction">' + item.instruction + '</p>' : '') + (item.gloss ? '<p class="gloss">' + item.gloss + '</p>' : '') +
          (item.support ? '<div class="ta-support">' + item.support + '</div>' : '') +
          choices + '<div class="workspace" aria-hidden="true"></div></article>';
      });
      html += '</details>';
    });
    html += '<div id="ta-answers" class="ta-answers" hidden></div>';
    const tools = '<nav class="ta-tools" style="--o:-1"><button id="ta-open">Open all</button><button id="ta-close">Close all</button><button id="ta-print">Print / Save as PDF</button></nav>';
    if (reading) {
      document.body.dataset.reading = 'true';
      main.innerHTML = '<div class="ta-read"><div class="ta-read-texts" tabindex="0" role="region" aria-label="Reading texts">' + texts + '</div>' +
        '<div class="ta-read-qs" tabindex="0" role="region" aria-label="Questions">' + tools + html + '</div></div>';
    } else {
      main.innerHTML = tools + html;
    }
    // Open all / Close all touch the question folds only: a reading text never folds.
    const questionFolds = () => Array.from(document.querySelectorAll('details')).filter((d) => !d.closest('.ta-read-texts'));
    document.getElementById('ta-open').onclick=()=>questionFolds().forEach(d=>d.open=true);
    document.getElementById('ta-close').onclick=()=>questionFolds().forEach(d=>d.open=false);
    document.getElementById('ta-print').onclick=()=>window.print();
    folds();
    cleanCopy();
    fitLines();
    homework(data.id);
  }

  // A numbered text keeps one printed line per row, as in the booklet: when the widest line is wider than its box,
  // the text size goes down (17px → 13px at least); below that a line wraps under itself (temp.css). Re-fitted only
  // when a box changes width, so the size change itself never loops.
  function fitLines() {
    const fit = (box) => {
      const width = box.clientWidth;
      if (!width || box.dataset.fitWidth === String(width)) return;
      box.dataset.fitWidth = String(width);
      box.style.removeProperty('--ta-fs');
      box.classList.add('ta-measure');
      let need = 1;
      box.querySelectorAll('.ta-ln').forEach((line) => {
        const pad = parseFloat(getComputedStyle(line).paddingLeft) || 0;
        const room = line.clientWidth - pad;
        if (room > 0) need = Math.max(need, (line.scrollWidth - pad) / room);
      });
      box.classList.remove('ta-measure');
      // Shrink only when that makes every line fit; long exam lines that cannot fit at 13px keep a readable 16px
      // and wrap under themselves instead.
      const size = Math.floor(17 / need * 10) / 10;
      if (need > 1) box.style.setProperty('--ta-fs', (size >= 13 ? size : 16) + 'px');
    };
    const boxes = Array.from(document.querySelectorAll('.ta-numbered'));
    if (!boxes.length) return;
    boxes.forEach(fit);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver((entries) => entries.forEach((entry) => fit(entry.target)));
      boxes.forEach((box) => observer.observe(box));
    } else {
      window.addEventListener('resize', () => boxes.forEach(fit));
    }
  }

  // Copying from a numbered text gives plain prose: line numbers are drawn by CSS, markers carry data-nocopy,
  // and the numbered lines of a paragraph are joined again.
  function cleanCopy() {
    document.addEventListener('copy', (event) => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !event.clipboardData) return;
      const box = document.createElement('div');
      for (let i = 0; i < selection.rangeCount; i += 1) box.appendChild(selection.getRangeAt(i).cloneContents());
      if (!box.querySelector('.ta-ln, [data-nocopy]')) return;
      box.querySelectorAll('[data-nocopy]').forEach((node) => node.remove());
      box.querySelectorAll('.ta-ln').forEach((node) => node.replaceWith(document.createTextNode(node.textContent.trim() + ' ')));
      box.querySelectorAll('.ta-para, p, h2, h3, h4, li').forEach((node) => node.append('\n\n'));
      event.clipboardData.setData('text/plain', box.textContent.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim());
      event.preventDefault();
    });
  }

  function homework(assignmentId) {
    const items = Array.from(document.querySelectorAll('.hw-item[data-n]'));
    const letters = ['A', 'B', 'C', 'D'];
    const storage = (() => { try { return window.localStorage; } catch { return null; } })();
    const storageKey = (key.startsWith('qa-')?'ta-test:'+key+':':'ta-hw:') + assignmentId;
    const load = () => { try { return JSON.parse((storage && storage.getItem(storageKey)) || '{}') || {}; } catch { return {}; } };
    const state = { responses: load(), released: false };
    const save = () => { try { if (storage) storage.setItem(storageKey, JSON.stringify(state.responses)); } catch { /* private mode */ } };
    const box = document.getElementById('ta-answers');
    let pollTimer = null;

    items.forEach((item) => {
      const n = item.dataset.n;
      if (item.dataset.type === 'mc') {
        const list = item.querySelector('.choices');
        if (!list) return;
        list.setAttribute('role', 'radiogroup');
        list.setAttribute('aria-label', 'Question ' + n + ' choices');
        Array.from(list.children).forEach((li, index) => {
          li.classList.add('ta-choice');
          li.dataset.letter = letters[index];
          li.setAttribute('role', 'radio');
          li.setAttribute('aria-checked', 'false');
          li.tabIndex = 0;
          li.addEventListener('click', () => choose(n, letters[index]));
          li.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(n, letters[index]); } });
        });
      } else {
        const area = document.createElement('textarea');
        area.className = 'ta-text';
        area.rows = Number(item.dataset.lines || 2);
        area.maxLength = Number(item.dataset.max || 1500);
        const heading = item.querySelector('h3');
        area.setAttribute('aria-label', (heading ? heading.textContent : 'Question ' + n) + ' answer');
        // A printed page shows the answer (or empty ruled lines) in place of the box, which would cut long text off.
        const copy = document.createElement('div');
        copy.className = 'ta-print-answer';
        copy.setAttribute('aria-hidden', 'true');
        const printLines = Number(item.dataset.printLines || item.dataset.lines || 2);
        const counter = item.dataset.words ? document.createElement('p') : null;
        if (counter) { counter.className = 'ta-count'; counter.setAttribute('aria-live', 'polite'); }
        area.syncCopy = () => {
          // Typed answer: printed as text. Empty: ruled lines to write on.
          const typed = Boolean(area.value.trim());
          copy.classList.toggle('has-text', typed);
          copy.textContent = typed ? area.value : '';
          if (!typed) for (let i = 0; i < printLines; i += 1) { const rule = document.createElement('div'); rule.className = 'ta-rule'; copy.appendChild(rule); }
          if (counter) { const words = (area.value.trim().match(/\S+/g) || []).length; counter.textContent = words + (words === 1 ? ' word' : ' words') + ' · aim for ' + item.dataset.words; }
        };
        area.addEventListener('input', () => { state.responses[n] = area.value; save(); area.syncCopy(); });
        const anchor = item.querySelector('.workspace') || item.lastElementChild;
        [area, counter, copy].forEach((node) => { if (node) anchor.insertAdjacentElement('beforebegin', node); });
      }
    });
    paint();
    fetchCorrection();
    // The hand-in bar belongs with the questions (right pane on a reading page).
    window.TrialSubmission({main:document.querySelector('.ta-read-qs')||main,items,state,save,paint,key,assignmentId,endpoint:config.endpoint,read:()=>jsonp('getSubmissionState',{t:key,assignment:assignmentId}),refreshCorrection:fetchCorrection});

    function choose(n, letter) {
      if (state.released || state.submitted) return;
      state.responses[n] = state.responses[n] === letter ? '' : letter;
      save();
      paint();
    }
    function paint() {
      items.forEach((item) => {
        const value = state.responses[item.dataset.n] || '';
        if (item.dataset.type === 'mc') {
          item.querySelectorAll('.ta-choice').forEach((li) => {
            const on = li.dataset.letter === value;
            li.classList.toggle('is-selected', on);
            li.setAttribute('aria-checked', on ? 'true' : 'false');
          });
        } else {
          const area = item.querySelector('.ta-text');
          if (area && area.value !== value) area.value = value;
          if (area && area.syncCopy) area.syncCopy();
        }
      });
    }
    function line(text, released) {
      box.textContent = text;
      box.hidden = !text;
      box.classList.toggle('is-released', Boolean(released));
    }
    function fetchCorrection() {
      jsonp('getCorrection', { t: key, assignment: assignmentId }).then((data) => {
        if (data && data.ok && data.released && Array.isArray(data.items)) { if(!state.released)show(data.items); poll(); return; }
        if (data && data.ok) {if(state.released){state.released=false;document.querySelectorAll('.ta-explain').forEach(e=>e.remove());document.querySelectorAll('.ta-choice').forEach(e=>e.classList.remove('is-key','is-miss'));items.forEach(i=>{i.classList.remove('is-correct','is-wrong');const a=i.querySelector('textarea');if(a)a.readOnly=!!state.submitted;});}line('Answers not released yet.');}
        poll();
      }).catch(poll);
    }
    function poll() {
      window.clearTimeout(pollTimer);
      pollTimer = window.setTimeout(()=>{if(document.hidden)poll();else fetchCorrection();}, 60000);
    }
    function show(corrections) {
      state.released = true;
      document.body.classList.add('hw-released');
      const byNumber = {};
      corrections.forEach((c) => { byNumber[String(c.n)] = c; });
      let correct = 0, answered = 0, mc = 0;
      items.forEach((item) => {
        const n = item.dataset.n, c = byNumber[n];
        if (!c) return;
        const mine = state.responses[n] || '';
        let mark = '';
        if (item.dataset.type === 'mc') {
          mc += 1;
          item.querySelectorAll('.ta-choice').forEach((li) => {
            li.tabIndex = -1;
            li.classList.toggle('is-key', li.dataset.letter === c.key);
            li.classList.toggle('is-miss', Boolean(mine) && mine !== c.key && li.dataset.letter === mine);
          });
          if (mine) {
            answered += 1;
            const right = mine === c.key;
            if (right) correct += 1;
            item.classList.add(right ? 'is-correct' : 'is-wrong');
            mark = right ? 'Correct · ' + c.key : 'Your choice ' + mine + ' · Answer ' + c.key;
          } else {
            mark = 'Answer ' + c.key;
          }
        } else {
          const area = item.querySelector('.ta-text');
          if (area) area.readOnly = true;
        }
        const block = document.createElement('div');
        block.className = 'ta-explain';
        block.innerHTML = (mark ? '<p class="ta-mark">' + esc(mark) + '</p>' : '') + (c.model ? '<p><b>Model answer</b></p><div>' + c.model + '</div>' : '') + (c.explanation ? '<div>' + c.explanation + '</div>' : '');
        item.appendChild(block);
      });
      line(mc ? 'Answers released · ' + correct + ' / ' + mc + ' correct' + (answered < mc ? ' · ' + (mc - answered) + ' not answered' : '') : 'Answers released', true);
    }
  }

  // ---------- start ----------
  if (view === 'entry') {
    if (!key) return;
    if (brand) brand.textContent = '';
    message('Opening…');
    jsonp('getEntry', { t: key }).then((data) => { if (data && data.ok) renderEntry(data); else message(linkProblem); }).catch(() => message('The page could not be reached. Please check your connection and reload.'));
  } else if (view === 'page') {
    if (!key || !pageId) { message(linkProblem); return; }
    const back = document.querySelector('.ta-bar a');
    if (back) back.href = './#' + key;
    message('Opening…');
    jsonp('getPage', { t: key, p: pageId }).then((data) => {
      if (!data || !data.ok) { message(linkProblem); return; }
      if (data.kind === 'html') renderHtmlPage(data); else renderHomework(data);
    }).catch(() => message('The page could not be reached. Please check your connection and reload.'));
  }
})();
