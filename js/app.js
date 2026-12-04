/* ============================================================
   EKANTIK, Iteration 1 - the page's behaviour.

   Kept out of the HTML so a Content-Security-Policy can forbid
   inline scripts. Loaded with `defer`, so the DOM is ready.
   ============================================================ */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const canReveal = 'IntersectionObserver' in window;
  if (canReveal) root.classList.add('js');

  /* the CSS decides the mood (saved choice, else the device setting) */
  const isNight = () => getComputedStyle(root).getPropertyValue('--mood').trim() === 'night';

  /* ---- prices: change these two and every price on the page follows ---- */
  const MRP = 5999;     /* full price, rupees */
  const PRICE = 1999;   /* early bird price, rupees */
  const rupees = (n) => '₹' + n.toLocaleString('en-IN');
  document.querySelectorAll('[data-price]').forEach((el) => { el.textContent = rupees(PRICE); });
  document.querySelectorAll('[data-mrp]').forEach((el) => { el.textContent = rupees(MRP); });
  document.querySelectorAll('[data-save]').forEach((el) => { el.textContent = 'Save ' + rupees(MRP - PRICE); });

  /* ---- reveals and the count-up ---- */
  if (canReveal) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.r').forEach((el) => io.observe(el));

    const num = $('statNum');
    num.textContent = '0';
    new IntersectionObserver((es, ob) => {
      if (!es[0].isIntersecting) return;
      ob.disconnect();
      /* 0 up to 70, then the range opens out to 70–80.  It runs with reduced
         motion too: nothing moves, only the digits change */
      const ease = (k) => 1 - Math.pow(1 - k, 3);
      const DASH = '<span class="dash">–</span>';   /* sized and centred in the CSS */
      const t0 = performance.now();
      const step = (t) => {
        const ms = t - t0;
        if (ms >= 2300) { num.innerHTML = '70' + DASH + '80'; return; }
        num.innerHTML = ms < 1600 ? String(Math.round(70 * ease(ms / 1600)))
          : '70' + DASH + (71 + Math.floor(9 * ease((ms - 1600) / 700)));
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.5 }).observe(num);
  }

  /* ---- scroll: nav, the opening scene, the sky, the craft stage ---- */
  const nav = $('nav'), sky = document.querySelector('.sky');
  const scene = $('scene'), word = $('sceneWord'), ringWrap = $('sceneRing'), copy = $('sceneCopy'), glow = $('sceneGlow');
  const cue = scene.querySelector('.scene__cue');
  const craft = $('craft');
  const steps = craft.querySelectorAll('.craft__steps p');
  const tabs = craft.querySelectorAll('.craft__tabs li');
  const LOOKS = ['wire', 'clay', 'real'], LOOK_NAMES = ['Drawn', 'Shaped', 'Made'];
  const vf = $('craftVf');
  let craftStage = null, ticking = false, skyP = 0, lastIdx = -1;

  /* phones and narrow windows: where the ring settles at the end of the opening,
     between the bar and "Come back to yourself", and how small it must be to fit.
     Measured from the layout (offsets ignore transforms), again on resize. */
  let narrowEnd = { dy: -0.14 * innerHeight, scale: 0.88 };
  function measureNarrow() {
    const pinH = scene.querySelector('.scene__pin').offsetHeight;
    const stageH = ringWrap.querySelector('.stage').offsetHeight;
    const top = nav.getBoundingClientRect().bottom + 14, bottom = copy.querySelector('.inner').offsetTop - 14;
    if (!stageH || bottom <= top) return;
    narrowEnd = { dy: (top + bottom) / 2 - pinH / 2, scale: Math.max(0.45, Math.min(0.88, (bottom - top) / stageH)) };
  }

  function sceneUpdate() {
    if (reduced) return;
    const r = scene.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    const wide = innerWidth > 900;
    /* the word dissolves, the light spreads, the ring rises out of it */
    word.style.opacity = (1 - smooth(0.04, 0.34, p)).toFixed(3);
    word.style.transform = 'translateY(' + (-p * 70).toFixed(1) + 'px) scale(' + (1 + p * 0.06).toFixed(3) + ')';
    /* a filter clips glows to its box, so it is off until there is blur */
    const blur = smooth(0.08, 0.34, p) * 6;
    word.style.filter = blur > 0.05 ? 'blur(' + blur.toFixed(2) + 'px)' : 'none';
    word.style.pointerEvents = p > 0.2 ? 'none' : '';
    cue.style.opacity = (1 - smooth(0.02, 0.2, p)).toFixed(3);
    const g = smooth(0.02, 0.4, p);
    glow.style.opacity = (g * (1 - smooth(0.55, 0.95, p) * 0.6)).toFixed(3);
    glow.style.transform = 'scale(' + (0.4 + g * 1.4).toFixed(3) + ')';
    const rv = smooth(0.2, 0.55, p), side = smooth(0.52, 0.85, p);
    ringWrap.style.opacity = rv.toFixed(3);
    ringWrap.style.transform = wide
      ? 'translateX(' + (side * 22).toFixed(2) + 'vw) scale(' + (0.6 + 0.4 * rv).toFixed(3) + ')'
      : 'translateY(' + (side * narrowEnd.dy).toFixed(1) + 'px) scale(' + ((0.6 + 0.4 * rv) * (1 - side * (1 - narrowEnd.scale))).toFixed(3) + ')';
    const cv = smooth(0.6, 0.9, p);
    copy.style.opacity = cv.toFixed(3);
    copy.style.transform = 'translateY(' + ((1 - cv) * 24).toFixed(1) + 'px)';
    copy.style.pointerEvents = cv > 0.5 ? 'auto' : 'none';
  }

  function onScroll() {
    ticking = false;
    nav.classList.toggle('is-compact', scrollY > 60);
    const max = root.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    skyP = p * p;
    sky.style.setProperty('--p', skyP.toFixed(3));
    sceneUpdate();

    const r = craft.getBoundingClientRect();
    const a = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    vf.style.setProperty('--a', a.toFixed(3));
    const idx = a < 0.38 ? 0 : a < 0.72 ? 1 : 2;
    if (idx !== lastIdx) {
      steps.forEach((s, i) => s.classList.toggle('on', i === idx));
      tabs.forEach((s, i) => s.classList.toggle('on', i === idx));
      $('craftStep').textContent = LOOK_NAMES[idx];
      $('craftCount').textContent = '(0' + (idx + 1) + ') / (03)';
      lastIdx = idx;
    }
    if (craftStage) { craftStage.setProgress(a); craftStage.setLook(LOOKS[idx]); }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { measureNarrow(); onScroll(); });
  measureNarrow();
  if (document.fonts) document.fonts.ready.then(() => { measureNarrow(); onScroll(); });
  onScroll();

  /* ---- stars: night sky only, ~30fps, idle once the dawn comes ---- */
  const cv = $('stars'), cx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const S = [];
  for (let i = 0; i < 110; i++) S.push({ x: Math.random(), y: Math.random() * .8, r: (.3 + Math.random() * 1.1) * dpr, a: .15 + Math.random() * .6, ph: Math.random() * 6.3 });
  function draw(t) {
    cx.clearRect(0, 0, cv.width, cv.height);
    const fade = 1 - skyP;
    if (fade < 0.02 || !isNight()) return;
    cx.fillStyle = '#f6eedf';
    for (const s of S) {
      cx.globalAlpha = s.a * fade * (reduced ? 1 : .65 + .35 * Math.sin(t / 1400 + s.ph));
      cx.beginPath(); cx.arc(s.x * cv.width, s.y * cv.height, s.r, 0, 6.283); cx.fill();
    }
  }
  const sizeStars = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; draw(performance.now()); };
  addEventListener('resize', sizeStars);
  sizeStars();
  let lastStar = 0;
  function twinkle(t) { requestAnimationFrame(twinkle); if (t - lastStar < 33) return; lastStar = t; draw(t); }
  if (reduced) addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
  else requestAnimationFrame(twinkle);

  /* ---- mood: Light / Dark ---- */
  const moodBtns = document.querySelectorAll('.js-mood');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const stages = [];
  function paintMood() {
    const night = isNight();
    moodBtns.forEach((b) => {
      b.setAttribute('aria-label', night ? 'Switch to the light colours' : 'Switch to the night colours');
    });
    if (themeMeta) themeMeta.content = night ? '#0a0913' : '#f4eee3';
    stages.forEach((s) => s.setMood(night));
    draw(performance.now());
  }
  moodBtns.forEach((b) => b.addEventListener('click', () => {
    const night = !isNight();
    root.setAttribute('data-mood', night ? 'night' : 'day');
    try { localStorage.setItem('ekantik-mood', night ? 'night' : 'day'); } catch (e) { /* not saved; fine */ }
    paintMood();
  }));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintMood);
  paintMood();

  /* ---- sound: an opt-in drone, and a singing bowl on each breath ---- */
  let ac = null, master = null, soundOn = false;
  const soundBtns = document.querySelectorAll('.js-sound');
  /* the bowl rings on its own bus, so its strike is heard whole instead of
     swelling up with the drone, and each partial dies away slowly, the way a
     real bowl does: a soft 40 ms strike with no click, then a long natural
     fade (the main tone about 12 s, the higher ones sooner), with a faintly
     detuned twin for the bowl's slow shimmer */
  let bells = null;
  function bowl(freq) {
    if (!ac || !soundOn) return;
    const t = ac.currentTime;
    [[1, 0.16, 12], [1.003, 0.05, 12], [2.76, 0.07, 8], [5.4, 0.035, 5]].forEach(([m, peak, ring]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = freq * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.04);
      g.gain.setTargetAtTime(0.0001, t + 0.04, ring / 5);
      o.connect(g).connect(bells); o.start(t); o.stop(t + ring + 4);
    });
  }
  function setSound(on) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    soundOn = on;
    if (!ac) {
      ac = new Ctx();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      bells = ac.createGain(); bells.gain.value = 0; bells.connect(ac.destination);
      /* a low drone at 136.1 Hz, the pitch often tuned to Om, with its fifth */
      [136.1, 204.15].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f; g.gain.value = i ? 0.035 : 0.07;
        const lfo = ac.createOscillator(), lg = ac.createGain();
        lfo.frequency.value = 0.125; lg.gain.value = 0.025;
        lfo.connect(lg).connect(g.gain);
        o.connect(g).connect(master); o.start(); lfo.start();
      });
    }
    ac.resume();
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setTargetAtTime(soundOn ? 0.9 : 0, ac.currentTime, 1.2);
    bells.gain.cancelScheduledValues(ac.currentTime);
    bells.gain.setTargetAtTime(soundOn ? 0.9 : 0, ac.currentTime, soundOn ? 0.01 : 0.8);   /* on at once; off as a gentle fade */
    soundBtns.forEach((b) => {
      b.setAttribute('aria-pressed', String(soundOn));
      if (b.classList.contains('chip')) b.textContent = soundOn ? 'Sound on' : 'Sound off';   /* the breath section's labelled button */
      else b.setAttribute('aria-label', soundOn ? 'Turn the sound off' : 'Turn the sound on');   /* the circle at the edge */
    });
    if (soundOn) bowl(432);
  }
  soundBtns.forEach((b) => b.addEventListener('click', () => setSound(!soundOn)));
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else if (soundOn) ac.resume();
  });

  /* ---- with reduced motion the opening is a still page: the ring and
     "Come back to yourself" fade in once they are reached ---- */
  if (reduced && canReveal) {
    const seen = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('shown'); seen.unobserve(e.target); }
    }), { threshold: 0.2 });
    [ringWrap, copy].forEach((el) => seen.observe(el));
  }

  /* ---- the light: tap it to enter with sound, softly ----
     With motion, a slow eased glide down through the opening (2.6s; a touch or
     wheel stops it). With reduced motion nothing moves: the page fades out,
     moves, and fades back in. */
  let gliding = false;
  const stopGlide = () => { gliding = false; };
  addEventListener('wheel', stopGlide, { passive: true });
  addEventListener('touchstart', stopGlide, { passive: true });
  $('bindu').addEventListener('click', () => {
    if (!soundOn) setSound(true);
    const target = reduced
      ? Math.min(ringWrap.getBoundingClientRect().top, copy.getBoundingClientRect().top) + scrollY - 90
      : scene.offsetTop + (scene.offsetHeight - innerHeight) * 0.92;
    if (reduced) {
      root.classList.add('is-veiled');
      setTimeout(() => {
        scrollTo({ top: target, behavior: 'instant' });
        requestAnimationFrame(() => root.classList.remove('is-veiled'));
      }, 650);
      return;
    }
    const from = scrollY, dist = target - from, dur = 2600, t0 = performance.now();
    const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    gliding = true;
    const step = (t) => {
      if (!gliding) return;
      const k = Math.min(1, (t - t0) / dur);
      scrollTo({ top: from + dist * ease(k), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step); else gliding = false;
    };
    requestAnimationFrame(step);
  });

  /* ---- one guided breath: in 4, hold 2, out 6, three times ---- */
  const orb = $('orb'), wordEl = $('orbWord'), begin = $('begin'), after = $('after');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  begin.addEventListener('click', async () => {
    begin.disabled = true; after.classList.remove('show');
    /* a moment to settle first: 3, 2, 1 */
    for (const n of ['3', '2', '1']) { wordEl.textContent = n; await wait(1000); }
    for (let i = 0; i < 3; i++) {
      bowl(i === 2 ? 384 : 432);
      wordEl.textContent = 'breathe in';
      orb.style.transitionDuration = '4s'; orb.style.transform = 'scale(2.6)';
      await wait(4000);
      wordEl.textContent = 'hold';
      await wait(2000);
      wordEl.textContent = 'let go';
      orb.style.transitionDuration = '6s'; orb.style.transform = 'scale(1)';
      await wait(6000);
    }
    wordEl.textContent = '';
    after.classList.add('show');
    await wait(2500);
    begin.textContent = 'Again'; begin.disabled = false;
  });

  /* ---- the order ---- */
  const NAMES = { ivory: 'Ivory, black lid' };
  const buy = $('buy');
  let configStage = null;
  const order = () => {
    const finish = 'ivory';
    const size = buy.size.value === 'help' ? 'Help me choose' : (buy.size.value || '18.5 to 20 mm');
    const qty = clamp(parseInt(buy.qty.value, 10) || 1, 1, 3);
    return { finish, size, qty, total: PRICE * qty };
  };
  function refresh() {
    const o = order();
    $('total').textContent = rupees(o.total);
    $('viewLabel').textContent = NAMES[o.finish];
    const checked = buy.querySelector('input[name="size"]:checked');
    $('sizeMm').textContent = checked && checked.dataset.mm ? 'Adjustable · ' + checked.dataset.mm + ' mm inside' : 'We will help you size';
    if (configStage) configStage.setFinish(o.finish);
  }
  buy.addEventListener('change', refresh);
  refresh();

  /* hotspots: tap to open a note; one open at a time */
  const spots = ['hsLight', 'hsTouch', 'hsBand'].map($);
  const closeSpots = () => spots.forEach((o) => { o.classList.remove('open'); o.querySelector('button').setAttribute('aria-expanded', 'false'); });
  spots.forEach((s) => {
    const btn = s.querySelector('button');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !s.classList.contains('open');
      closeSpots();
      s.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', closeSpots);

  /* ---- checkout (preview: nothing is sent) ---- */
  const dlg = $('checkout');
  const coForm = $('coForm'), coReview = $('coReview'), coDone = $('coDone');
  const coSummary = $('coSummary'), coErr = $('coErr');
  const openDialog = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); };
  const closeDialog = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
  const show = (step) => {
    coForm.hidden = step !== 1; coReview.hidden = step !== 2; coDone.hidden = step !== 3;
    coSummary.hidden = step === 3;
    $('coStep').textContent = step === 3 ? 'Reserved' : 'Step ' + step + ' of 2';
    $('coTitle').textContent = step === 1 ? 'Where should we write?' : step === 2 ? 'Check your reservation' : 'The quiet hour is yours';
  };
  /* every value a visitor typed is set with textContent, never as HTML */
  const row = (k, v) => {
    const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span');
    a.textContent = k; b.textContent = v; d.append(a, b); return d;
  };
  function fillSummary() {
    const o = order();
    const due = row('Due today', rupees(0)); due.className = 'sum-total';
    coSummary.replaceChildren(
      row('Ekantik, first edition', NAMES[o.finish]),
      row('Size', o.size),
      row('Quantity', String(o.qty)),
      due,
      row('Early bird saving', '−' + rupees((MRP - PRICE) * o.qty)),
      row('Due when it ships', rupees(o.total))
    );
  }
  const FIELDS = ['coName', 'coEmail', 'coPhone', 'coCity'];
  const val = (id) => $(id).value.trim();
  function clearErrors() { coErr.textContent = ''; FIELDS.forEach((id) => $(id).removeAttribute('aria-invalid')); }
  function fail(id, msg) { coErr.textContent = msg; $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); }
  buy.addEventListener('submit', (e) => {
    e.preventDefault();
    fillSummary(); show(1); clearErrors();
    openDialog();
    $('coName').focus();
  });
  $('coClose').addEventListener('click', closeDialog);
  $('coDoneClose').addEventListener('click', closeDialog);
  $('coBack').addEventListener('click', () => show(1));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDialog(); });
  coForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();
    const name = val('coName'), email = val('coEmail'), city = val('coCity'), phone = val('coPhone');
    if (!name) return fail('coName', 'Add your name so we know who to write to.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('coEmail', 'Enter a full email address, like name@example.com.');
    if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) return fail('coPhone', 'Use digits only for the phone number, like +91 98765 43210, or leave it empty.');
    if (!city) return fail('coCity', 'Add your city so we can plan delivery.');
    $('coWho').replaceChildren(row('Name', name), row('Email', email), row('City', city), ...(phone ? [row('Phone', phone)] : []));
    show(2);
  });
  $('coConfirm').addEventListener('click', () => {
    $('coThanks').textContent = 'Thank you, ' + val('coName').split(/\s+/)[0] + '.';
    $('coRef').textContent = 'EK-' + String(Math.floor(100000 + Math.random() * 900000));
    $('coNext').textContent = 'We will write to ' + val('coEmail') + ' before anything is charged.';
    show(3);
  });

  /* ---- the 3D ring, three times; the page reads fine without it ---- */
  if ('WebGL2RenderingContext' in window) {
    /* the real ring from the final CAD; if it cannot load, the hand-built one stands in */
    const cad = import('./ring-cad.js')
      .then((m) => m.loadRingData().then((d) => (T) => m.buildCadAssembly(T, d)))
      .catch((err) => { console.warn('CAD ring unavailable, using the drawn one:', err); return undefined; });
    Promise.all([import('./stage.js'), cad]).then(([{ mountRing }, build]) => {
      const hero = mountRing($('heroRing'), { mode: 'hero', finish: 'ivory', build });
      craftStage = mountRing($('craftRing'), { mode: 'design', finish: 'ivory', build, label: 'The ring shown as it is designed: first a drawn mesh, then a clay prototype, then the finished piece.' });
      /* points on the ring, in millimetres: the screen, a touch pad, the band */
      configStage = mountRing($('configRing'), {
        mode: 'config', finish: order().finish, build,
        markers: [
          { el: $('hsLight'), pos: 'light', fallback: [0, 17.6, -3] },
          { el: $('hsTouch'), pos: 'touch', fallback: [0, 17.7, 12.9] },
          { el: $('hsBand'), pos: 'band', fallback: [-10.4, -2, 0] }
        ]
      });
      root.classList.add('js-3d');
      stages.push(hero, craftStage, configStage);
      stages.forEach((s) => s.setMood(isNight()));
      onScroll(); refresh();
    }).catch((err) => console.error('3D view unavailable:', err));
  }
})();
