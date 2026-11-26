/* System Design Notes: shared behaviour for every page.
   Each lesson keeps only its own simulator code. Everything here works
   without localStorage (private windows, file://), it just forgets. */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Safe storage ----------
  const store = {
    get(key, fallback = null) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: ignore */ }
    }
  };

  // ---------- Theme ----------
  function effectiveTheme() {
    const set = document.documentElement.dataset.theme;
    if (set) return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function initTheme() {
    $$('[data-theme-toggle]').forEach(btn => {
      const label = () => btn.setAttribute('aria-label', effectiveTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      label();
      btn.addEventListener('click', () => {
        const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('crumb-theme', next); } catch (e) { /* ignore */ }
        label();
      });
    });
  }

  // ---------- Reading progress + outline ----------
  function initReading() {
    const bar = $('.reading-bar');
    const main = $('.lesson-main');
    if (bar && main) {
      const update = () => {
        const r = main.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        const done = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
        bar.style.width = (done * 100).toFixed(1) + '%';
      };
      window.addEventListener('scroll', update, { passive: true });
      update();
    }
    const outlineDetails = $('.outline details');
    if (outlineDetails && window.matchMedia('(max-width: 980px)').matches) outlineDetails.open = false;
    const links = $$('.outline a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const visible = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id));
      let current = null;
      for (const id of byId.keys()) if (visible.has(id)) { current = id; break; }
      if (current) links.forEach(a => a.classList.toggle('is-active', a === byId.get(current)));
    }, { rootMargin: '-80px 0px -55% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    // Close the mobile outline after choosing a section.
    links.forEach(a => a.addEventListener('click', () => {
      const d = a.closest('details');
      if (d && window.matchMedia('(max-width: 980px)').matches) d.open = false;
    }));
  }

  // ---------- Chat scenes ----------
  // <div class="chat" data-play> plays messages in when scrolled into view.
  function initChats() {
    $$('.chat[data-play]').forEach(chat => {
      const items = $$('.msg, .chat-note', chat);
      if (reduceMotion || items.length < 3 || !('IntersectionObserver' in window)) return;
      const body = $('.chat-body', chat);
      const typing = document.createElement('div');
      typing.className = 'typing';
      typing.setAttribute('aria-hidden', 'true');
      typing.innerHTML = '<i></i><i></i><i></i>';
      body.appendChild(typing);
      const foot = document.createElement('div');
      foot.className = 'chat-foot';
      foot.innerHTML = '<button class="btn btn-small" type="button">Show the whole conversation</button>';
      chat.appendChild(foot);
      const skipBtn = $('button', foot);

      items.slice(1).forEach(m => m.classList.add('is-hidden'));
      let i = 1, timer = null, started = false;
      const finish = () => {
        clearTimeout(timer);
        items.forEach(m => m.classList.remove('is-hidden'));
        chat.classList.remove('is-playing');
        foot.remove();
      };
      const step = () => {
        if (i >= items.length) return finish();
        const m = items[i];
        const words = (m.textContent || '').trim().split(/\s+/).length;
        const wait = Math.min(2600, 650 + words * 55);
        chat.classList.add('is-playing');
        m.parentNode.insertBefore(typing, m);
        timer = setTimeout(() => {
          m.classList.remove('is-hidden');
          m.classList.add('is-new');
          i++;
          if (i >= items.length) finish(); else step();
        }, m.classList.contains('chat-note') ? 500 : wait);
      };
      skipBtn.addEventListener('click', finish);
      const io = new IntersectionObserver(entries => {
        if (!started && entries.some(e => e.isIntersecting)) { started = true; io.disconnect(); step(); }
      }, { threshold: 0.35 });
      io.observe(chat);
    });
  }

  // ---------- Back-of-envelope puzzles ----------
  // <div class="puzzle" data-answer="86400" data-unit="requests/s">…<details>working</details></div>
  function initPuzzles() {
    $$('.puzzle[data-answer]').forEach((pz, idx) => {
      const answer = Number(pz.dataset.answer);
      const details = $('details', pz);
      if (!details || !isFinite(answer)) return;
      const id = 'pz-' + idx;
      const form = document.createElement('form');
      form.className = 'puzzle-guess';
      form.innerHTML =
        `<label for="${id}">Your estimate</label>` +
        `<input id="${id}" inputmode="decimal" autocomplete="off" placeholder="e.g. 2e6">` +
        (pz.dataset.unit ? `<span class="unit">${pz.dataset.unit}</span>` : '') +
        `<button class="btn btn-small" type="submit">Check</button>`;
      const verdict = document.createElement('p');
      verdict.className = 'puzzle-verdict';
      verdict.setAttribute('aria-live', 'polite');
      pz.insertBefore(form, details);
      pz.insertBefore(verdict, details);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const raw = $('input', form).value.trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
        const mult = { k: 1e3, m: 1e6, b: 1e9, g: 1e9, t: 1e12 };
        const m = raw.match(/^([0-9.]+(?:e[+-]?\d+)?)([kmbgt])?/);
        if (!m) { verdict.className = 'puzzle-verdict far'; verdict.textContent = 'Type a number. Shorthand like 3e5, 40k or 2m works too.'; return; }
        const guess = Number(m[1]) * (m[2] ? mult[m[2]] : 1);
        const ratio = Math.max(guess, answer) / Math.max(1e-12, Math.min(guess, answer));
        if (ratio <= 2) { verdict.className = 'puzzle-verdict close'; verdict.textContent = `Within 2× of the answer. That is a usable estimate.`; }
        else if (ratio <= 10) { verdict.className = 'puzzle-verdict near'; verdict.textContent = `Right order of magnitude (off by ${ratio.toFixed(1)}×). Compare your steps with the working.`; }
        else { verdict.className = 'puzzle-verdict far'; verdict.textContent = `Off by ${Math.round(ratio)}×. One of the assumptions is probably far off. The working shows which.`; }
        details.open = true;
      });
    });
  }

  // ---------- Quiz ----------
  // <div class="q" data-answer="1"><p class="q-text">…</p><div class="q-options"><button data-why="…">…</button>…</div></div><!-- /q -->
  function initQuizzes() {
    const page = document.body.dataset.page || location.pathname;
    $$('.quiz').forEach(quiz => {
      const qs = $$('.q', quiz);
      const scoreEl = $('.quiz-score', quiz.parentElement) || $('.quiz-score');
      const result = $('.quiz-result', quiz.parentElement);
      let answered = 0, right = 0;
      const render = () => {
        if (scoreEl) scoreEl.textContent = `${right} / ${qs.length} correct` + (answered < qs.length ? `, ${qs.length - answered} to go` : '');
      };
      qs.forEach(q => {
        const correct = Number(q.dataset.answer);
        const opts = $$('.q-options button', q);
        const fb = document.createElement('div');
        fb.className = 'q-feedback';
        fb.setAttribute('aria-live', 'polite');
        q.appendChild(fb);
        opts.forEach((b, i) => {
          b.type = 'button';
          b.dataset.letter = String.fromCharCode(65 + i);
          b.addEventListener('click', () => {
            if (q.dataset.done) return;
            q.dataset.done = '1';
            answered++;
            const ok = i === correct;
            if (ok) right++;
            opts.forEach((o, j) => { o.disabled = true; if (j === correct) o.classList.add('right'); });
            if (!ok) b.classList.add('wrong');
            const why = b.dataset.why || '';
            const rightWhy = opts[correct] && opts[correct].dataset.why;
            fb.innerHTML = ok
              ? `<p><b>Right.</b> ${why}</p>`
              : `<p><b>Not quite.</b> ${why}</p>${rightWhy ? `<p><b>${opts[correct].dataset.letter}:</b> ${rightWhy}</p>` : ''}`;
            fb.classList.add('show');
            render();
            if (answered === qs.length) {
              store.set('crumb-quiz:' + page, { right, total: qs.length });
              if (result) {
                const pct = right / qs.length;
                result.innerHTML = pct === 1
                  ? `<b>${right} out of ${qs.length}.</b> Clean sweep. You could explain this lesson to someone else now, and that is the real test.`
                  : pct >= 0.6
                    ? `<b>${right} out of ${qs.length}.</b> Solid. Reread the explanations on the ones you missed; they're where the interview follow-ups live.`
                    : `<b>${right} out of ${qs.length}.</b> Worth a second pass. Rerun the simulator above with the missed questions in mind and it'll click.`;
                result.classList.add('show');
              }
            }
          });
        });
      });
      render();
    });
  }

  // ---------- Code highlighting ----------
  const KW = {
    python: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self',
    js: 'async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return switch this throw true try typeof undefined var void while yield',
    go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false err',
    sql: 'select from where and or not insert into values update set delete create table index on primary key foreign references begin commit rollback transaction join left right inner outer group by order having limit as in is null distinct unique default returning for share nowait skip locked with',
    bash: 'if then else fi for do done while case esac function in export echo sudo cd',
    yaml: 'true false null yes no',
    nginx: 'server listen location proxy_pass upstream return include http events',
    text: ''
  };
  const COMMENT = { python: '#[^\\n]*', yaml: '#[^\\n]*', bash: '#[^\\n]*', nginx: '#[^\\n]*', js: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', go: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', sql: '--[^\\n]*', text: '(?!x)x' };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function highlight(pre) {
    const lang = (pre.dataset.lang || 'text').toLowerCase().replace('javascript', 'js').replace('typescript', 'js').replace('shell', 'bash');
    const L = KW[lang] !== undefined ? lang : 'text';
    const src = pre.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    if (L === 'text') { pre.textContent = src; return; }
    const kws = new Set(KW[L].split(' ').filter(Boolean));
    const re = new RegExp(`(${COMMENT[L]})|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`[^\`]*\`)|(\\b\\d+(?:\\.\\d+)?(?:e\\d+)?\\b)|([A-Za-z_][A-Za-z0-9_]*)(\\s*\\()?`, 'g');
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1]) out += `<span class="tk-c">${esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="tk-s">${esc(m[2])}</span>`;
      else if (m[3]) out += `<span class="tk-n">${m[3]}</span>`;
      else if (m[4]) {
        const word = m[4];
        const isKw = L === 'sql' ? kws.has(word.toLowerCase()) : kws.has(word);
        if (isKw) out += `<span class="tk-k">${word}</span>${m[5] ? esc(m[5]) : ''}`;
        else if (m[5]) out += `<span class="tk-f">${word}</span>${esc(m[5])}`;
        else out += word;
      }
      last = re.lastIndex;
    }
    out += esc(src.slice(last));
    pre.innerHTML = out;
  }
  function initCode() {
    $$('pre.code').forEach(pre => {
      highlight(pre);
      const raw = pre.textContent;
      const b = document.createElement('button');
      b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
      b.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(raw); b.textContent = 'Copied'; }
        catch (e) { b.textContent = 'Select & copy'; }
        setTimeout(() => (b.textContent = 'Copy'), 1600);
      });
      pre.appendChild(b);
    });
  }

  // ---------- Simulator helpers (used by lesson scripts) ----------
  function log(listEl, text, kind = '') {
    if (!listEl) return;
    const li = document.createElement('li');
    if (kind) li.className = kind;
    li.textContent = text;
    listEl.appendChild(li);
    while (listEl.children.length > 60) listEl.firstElementChild.remove();
    listEl.scrollTop = listEl.scrollHeight;
  }
  function challenge(el, done, note) {
    if (!el || el.classList.contains('done') === !!done) return;
    el.classList.toggle('done', !!done);
    if (note) { const b = el.querySelector('.challenge-status'); if (b) b.textContent = note; }
  }
  function seg(groupEl, onChange) {
    const buttons = $$('button', groupEl);
    buttons.forEach(b => b.addEventListener('click', () => {
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      onChange(b.dataset.value, b);
    }));
  }

  // ---------- Visit tracking (read by the homepage) ----------
  function markVisited() {
    const page = document.body.dataset.page;
    if (!page) return;
    const seen = store.get('crumb-visited', []);
    if (Array.isArray(seen) && !seen.includes(page)) { seen.push(page); store.set('crumb-visited', seen); }
  }

  window.Course = { $, $$, store, log, challenge, seg, reduceMotion, highlight };

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initReading();
    initChats();
    initPuzzles();
    initQuizzes();
    initCode();
    markVisited();
  });
})();
