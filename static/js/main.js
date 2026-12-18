// TFSD project page: session explorer, figure lightbox, math rendering, BibTeX copy.
(function () {
  'use strict';

  const COLORS = { local: '#2a78d6', scene: '#18a87c', cross: '#ed6935' };
  const GROUP = { local: 'Local', scene: 'Scene', cross: 'Cross-turn' };

  // Instructions as displayed in the supplementary video; [brackets] mark the edit target.
  const SESSIONS = [
    {
      id: 'Mdd5b478012',
      turns: [
        ['local', 'Addition', 'Add a [brown bird perched on a branch] on the right side, near the shrubbery.'],
        ['local', 'Attribute', 'Please change the material of the [side mirror] of vehicle to [glossy ceramic].'],
        ['local', 'Attribute', 'Change the color of the [binoculars] to [pink].'],
        ['scene', 'Illumination', 'Change the [lighting] of the whole scene to [soft pink sunrise light], keeping everything else unchanged.'],
        ['local', 'Addition', 'Add a [gray animal] near the car.'],
        ['scene', 'Weather', 'Could you please change the [weather] or atmosphere of the scene to [light rain]?'],
        ['cross', 'Dependent', 'Change color of [bird perched on branch] to [orange].'],
        ['local', 'Addition', 'Add a [wooden signpost] with direction left side, near vehicle, and keep everything else unchanged.'],
        ['scene', 'Background', 'Replace the [background] with [snowy mountains].'],
        ['cross', 'Overwrite', 'Please change the color of the [bird perched on branch] to [green].'],
      ],
    },
    {
      id: 'Mcc4a372646',
      turns: [
        ['scene', 'Background', 'Replace the background with a [desert featuring sand dunes].'],
        ['local', 'Addition', 'Could you please add a [red kitchen towel] hanging on the cabinet handle?'],
        ['local', 'Attribute', 'Change material of kitchen sink with faucet to [glossy ceramic].'],
        ['local', 'Removal', '[Remove the paper towel roll] from the video, keeping everything else unchanged.'],
        ['local', 'Attribute', 'Change the color of the wooden kitchen cabinets to [green].'],
        ['cross', 'Overwrite', 'Could you please change the material of the sink to [brown leather]?'],
        ['scene', 'Weather', 'Apply [hazy, smoky atmosphere] effect to the scene.'],
        ['cross', 'Dependent', 'Change the color of the kitchen towel to [blue], keeping everything else unchanged.'],
        ['local', 'Addition', 'Add a [wooden fruit bowl] on the counter near the cabinets.'],
        ['cross', 'Keep', 'Please [keep the video exactly as it is], without making any changes.'],
      ],
    },
    {
      id: 'Md62f54b73f',
      turns: [
        ["local", "Addition", "Add a [silver clock] to the center of the middle shelf."],
        ["local", "Attribute", "Could you please change the pattern of the circular decorative plate to [golden star patterns]?"],
        ["scene", "Illumination", "Apply [warm golden-hour sunlight] lighting to entire scene."],
        ["cross", "Keep", "[Keep the video unchanged]."],
        ["local", "Addition", "Add a [brown stack of books] to the left side of the middle shelf."],
        ["scene", "Style", "Could you please render the entire video in the style of a [pencil sketch]?"],
        ["local", "Attribute", "Change the color of the glass award to [teal]."],
        ["local", "Addition", "Add a [black pen holder] to the left side of the bottom shelf, keeping everything else unchanged."],
        ["scene", "Background", "Replace the background with [snowy mountains]."],
        ["cross", "Dependent", "Could you please change the color of the pen holder to [orange]?"],
      ],
    },
    {
      id: 'M767632c843',
      turns: [
        ["local", "Addition", "Add a [yellow buoy] floating in the ocean to the left of the catamaran."],
        ["local", "Attribute", "Could you please change the material of the catamaran to [wooden]?"],
        ["cross", "Overwrite", "Change catamaran material to [knitted wool]."],
        ["scene", "Illumination", "Change the lighting of the whole scene to [warm candlelight], keeping everything else unchanged."],
        ["scene", "Weather", "Change the weather or atmosphere of the scene to [light rain]."],
        ["cross", "Dependent", "Could you please change the color of the buoy to [white]?"],
        ["local", "Addition", "Add [gray dolphin] jumping near catamaran bow."],
        ["local", "Attribute", "Change the color of the mast to [red], keeping everything else unchanged."],
        ["local", "Addition", "Add a [white seagull] flying above the catamaran, near the mast."],
        ["cross", "Keep", "Please [keep the video exactly as it is], without making any changes."],
      ],
    },
    {
      id: 'Maa1463f81b',
      turns: [
        ["local", "Attribute", "Change the color of the white bags to [orange]."],
        ["cross", "Keep", "Please [keep the video exactly as it is], without making any changes."],
        ["local", "Addition", "Add [red tractor] background on left side."],
        ["local", "Addition", "Add a [metallic watering can] in the foreground on the left side, keeping everything else unchanged."],
        ["scene", "Background", "Replace the background with a [sunny tropical beach]."],
        ["local", "Attribute", "Please change the color of the cowboy hat to [teal]."],
        ["scene", "Illumination", "Change scene lighting to [night with soft moonlight]."],
        ["cross", "Overwrite", "Change the color of the teal cowboy hat to [orange], keeping everything else unchanged."],
        ["cross", "Dependent", "Change the color of the tractor to [silver]."],
        ["scene", "Style", "Please render the entire video in the style of a [claymation scene]."],
      ],
    },
  ];
  const SUMMARY = 11; // pseudo-turn index for the "TFSD across all turns" view
  const PLAYS_PER_TURN = 2;

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const markup = (text, color) =>
    esc(text).replace(/\[([^\]]+)\]/g, `<span class="hi" style="color:${color}">$1</span>`);
  const plain = (text) => text.replace(/[\[\]]/g, '');
  const pad = (k) => String(k).padStart(2, '0');

  const state = { ex: 0, turn: 1, auto: false, plays: 0 };
  const video = $('#clip');
  const list = $('#turnlist');

  function clipBase(ex, turn) {
    const sid = SESSIONS[ex].id;
    return `static/videos/${sid}_${turn === SUMMARY ? 'summary' : 'turn' + pad(turn)}`;
  }

  function renderList() {
    const s = SESSIONS[state.ex];
    const items = s.turns.map(([g, kind, text], i) => {
      const k = i + 1;
      return `<li data-turn="${k}"><button type="button">
        <span class="num" style="background:${COLORS[g]}">${k}</span>
        <span><span class="kind">${GROUP[g]} · ${kind}</span><span class="txt">${esc(plain(text))}</span></span>
      </button></li>`;
    });
    items.push(`<li class="summary" data-turn="${SUMMARY}"><button type="button">
      <span class="num">&#9638;</span>
      <span><span class="kind">Overview</span><span class="txt">TFSD across all ten turns</span></span>
    </button></li>`);
    list.innerHTML = items.join('');
    list.querySelectorAll('li').forEach((li) => {
      li.querySelector('button').addEventListener('click', () => {
        setAuto(false);
        go(Number(li.dataset.turn));
      });
    });
  }

  function renderProgress() {
    const bars = [];
    for (let k = 1; k <= 10; k++) {
      const cls = state.turn === SUMMARY ? 'done' : k === state.turn ? 'cur' : k < state.turn ? 'done' : '';
      bars.push(`<span class="${cls}"></span>`);
    }
    $('#progress').innerHTML = bars.join('');
  }

  function go(turn) {
    state.turn = turn;
    state.plays = 0;
    const s = SESSIONS[state.ex];
    const chip = $('#turn-chip');
    if (turn === SUMMARY) {
      $('#turn-label').textContent = 'TFSD (ours)';
      $('#turn-of').textContent = ' · all turns';
      chip.style.display = 'none';
      $('#instruction').innerHTML = 'Source video and the TFSD output after each of the ten turns.';
    } else {
      const [g, kind, text] = s.turns[turn - 1];
      $('#turn-label').textContent = `Turn ${turn}`;
      $('#turn-of').textContent = ' / 10';
      chip.style.display = '';
      chip.style.background = COLORS[g];
      chip.textContent = `${GROUP[g]} · ${kind}`;
      $('#instruction').innerHTML = markup(text, COLORS[g]);
    }
    list.querySelectorAll('li').forEach((li) => {
      const k = Number(li.dataset.turn);
      li.classList.toggle('active', k === turn);
      li.classList.toggle('past', turn !== SUMMARY && k < turn);
    });
    renderProgress();
    const base = clipBase(state.ex, turn);
    video.poster = base + '.jpg';
    video.src = base + '.mp4';
    video.play().catch(() => {});
    // warm the next clip
    const nxt = turn === SUMMARY ? null : turn < 10 ? turn + 1 : SUMMARY;
    if (nxt) {
      const l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = clipBase(state.ex, nxt) + '.mp4';
      document.head.appendChild(l);
    }
  }

  function step(d) {
    const order = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, SUMMARY];
    const i = order.indexOf(state.turn);
    const j = Math.min(order.length - 1, Math.max(0, i + d));
    if (j !== i) go(order[j]);
  }

  function setAuto(on) {
    state.auto = on;
    video.loop = !on;
    const b = $('#autoplay');
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = on ? '&#10074;&#10074; Pause' : '&#9654; Play';
  }

  function selectExample(i) {
    state.ex = i;
    document.querySelectorAll('.tab[data-example]').forEach((t) => {
      const on = Number(t.dataset.example) === i;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    renderList();
    go(1);
  }

  function initExplorer() {
    if (!video) return;
    document.querySelectorAll('.tab[data-example]').forEach((t) =>
      t.addEventListener('click', () => { setAuto(false); selectExample(Number(t.dataset.example)); }));
    $('#prev').addEventListener('click', () => { setAuto(false); step(-1); });
    $('#next').addEventListener('click', () => { setAuto(false); step(1); });
    $('#autoplay').addEventListener('click', () => {
      const on = !state.auto;
      setAuto(on);
      if (on) {
        if (state.turn === SUMMARY) go(1);
        else { state.plays = 0; video.currentTime = 0; video.play().catch(() => {}); }
      }
    });
    video.addEventListener('ended', () => {
      if (!state.auto) return;
      state.plays += 1;
      if (state.plays < PLAYS_PER_TURN) { video.currentTime = 0; video.play().catch(() => {}); return; }
      if (state.turn === SUMMARY) { setAuto(false); video.loop = true; video.play().catch(() => {}); return; }
      step(1);
    });
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea') || !$('#lightbox').hidden) return;
      const r = $('#explorer').getBoundingClientRect();
      const visible = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.3;
      if (!visible) return;
      if (e.key === 'ArrowRight') { setAuto(false); step(1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { setAuto(false); step(-1); e.preventDefault(); }
    });
    // Pause the explorer clip when it scrolls out of view.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) video.play().catch(() => {}); else video.pause(); });
      }, { threshold: 0.15 }).observe(video);
    }
    selectExample(0);
  }

  function initLightbox() {
    const box = $('#lightbox');
    const img = box.querySelector('img');
    document.querySelectorAll('.zoomable img').forEach((el) => {
      el.addEventListener('click', () => {
        img.src = el.currentSrc || el.src;
        img.alt = el.alt;
        box.hidden = false;
        document.body.style.overflow = 'hidden';
      });
    });
    const close = () => { box.hidden = true; img.src = ''; document.body.style.overflow = ''; };
    box.addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
  }

  function initPanels() {
    const tabs = document.querySelectorAll('.tab[data-panel]');
    tabs.forEach((t) => t.addEventListener('click', () => {
      tabs.forEach((u) => {
        const on = u === t;
        u.classList.toggle('active', on);
        u.setAttribute('aria-selected', String(on));
        document.getElementById(u.dataset.panel).hidden = !on;
      });
    }));
  }

  function initBib() {
    const btn = $('#copy-bib');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#bibtex').textContent);
        btn.textContent = 'Copied';
      } catch (_) {
        btn.textContent = 'Select & copy';
      }
      setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
    });
  }

  function initMath() {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
      ],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
      throwOnError: false,
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initExplorer();
    initLightbox();
    initPanels();
    initBib();
    initMath();
  });
})();
