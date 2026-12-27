// Optional analytics for the published browser game only. Never imported by the engine.
const counter = 115949619;
const site = 'https://ivanovfilipp-maker.github.io/enka/bort2/';
if (counter > 0 && !window.BORT && location.origin + location.pathname.replace(/index\.html$/, '') === site) {
  setup();
}

function setup() {
  const choice = document.getElementById('statsChoice');
  const enabled = document.getElementById('statsAllowed');
  const consent = 'bort2.metrika';
  const progress = 'bort2.metrika.finished';
  const chapters = ['','Квартира','Дворы','Школа','Улица'];
  const once = new Set();
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  let allowed = false, loading = false, active = false, failed = false;
  let finished = Number(read(progress)) & 15;
  let playingSince = null, elapsed = 0;
  const pending = [];

  function send(...args) {
    if (!allowed || failed) return;
    if (!active) { pending.push(args); return; }
    try { window.ym(counter, ...args); } catch { /* No dependency on the tag. */ }
  }

  // Only send the game's canonical route and the two published campaign tags.
  // In particular, never include Instagram click IDs, arbitrary queries or fragments.
  function landing() {
    const url = new URL(site);
    const query = new URLSearchParams(location.search);
    const place = query.get('utm_content');
    let referer = '', host = '';
    try {
      const from = new URL(document.referrer);
      if (['http:', 'https:'].includes(from.protocol)) {
        host = from.hostname;
        referer = from.origin + '/';
      }
    } catch {}
    const tagged = query.get('utm_source') === 'instagram' && ['profile','story'].includes(place);
    const instagram = tagged || /Instagram/i.test(navigator.userAgent) || /(^|\.)instagram\.com$/.test(host);
    if (instagram) {
      url.searchParams.set('utm_source','instagram');
      url.searchParams.set('utm_medium','social');
      url.searchParams.set('utm_campaign','bort2');
      if (tagged) url.searchParams.set('utm_content',place);
    }
    // Even with defer, the tag reads location.href for its initial configuration.
    // Leave the route intact and drop untrusted link decorations before loading it.
    if (location.search || location.hash) {
      // Yandex's installation check needs this counter's ID in location.search.
      // Keep the diagnostic out of the page hit, even for the owner's test.
      const visible = new URL(tagged ? url.href : location.pathname, site);
      if (query.get('_ym_status-check') === String(counter)) {
        visible.searchParams.set('_ym_status-check', String(counter));
        visible.searchParams.set('_ym_lang', 'ru');
        visible.searchParams.set('_ym_app-version', 'ui-projects');
      }
      history.replaceState(history.state, '', visible.href);
    }
    return {url:url.href, referer};
  }

  function connect() {
    if (!allowed || active || loading || failed) return;
    let page;
    function init() {
      loading = false;
      if (!allowed) return;
      active = true;
      send('init', {defer:true, webvisor:false, clickmap:false, trackLinks:false,
        trackHash:false, disableYtm:true, ecommerce:false, accurateTrackBounce:true});
      send('hit', page.url, {referer:page.referer});
      for (const args of pending.splice(0)) send(...args);
    }
    function fail() { failed = true; pending.length = 0; }
    try {
      page = landing();
      if (typeof window.ym === 'function') { init(); return; }
      loading = true;
      const ym = window.ym = function(){ (ym.a = ym.a || []).push(arguments); };
      ym.l = Date.now();
      const tag = document.createElement('script');
      tag.async = true;
      tag.fetchPriority = 'low';
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://mc.yandex.ru/metrika/tag.js';
      tag.onload = init;
      tag.onerror = fail;
      document.head.append(tag);
    } catch { fail(); }
  }

  // Each chapter has its own page load. No click listeners on game controls,
  // no frame loop, no repeat goals on unpause, revival or checkpoint restart.
  function stateChanged() {
    if (!allowed || failed) return;
    const {s, c} = document.body.dataset;
    const now = performance.now();
    if (playingSince !== null) elapsed += now - playingSince;
    playingSince = s === 'play' && !document.hidden ? now : null;
    if (!/^[1-4]$/.test(c) || (s !== 'play' && s !== 'end') || once.has(s)) return;
    if (s === 'end' && !once.has('play')) return;
    once.add(s);
    const name = c + '. ' + chapters[c];
    if (s === 'play') {
      send('params', {'Игра':'Начали играть', 'Начали главу':name});
      send('reachGoal','chapter_'+c+'_start');
    } else {
      const before = finished;
      finished |= 1 << (Number(c)-1);
      try { localStorage.setItem(progress, String(finished)); } catch {}
      const minutes = elapsed / 60000;
      const duration = minutes < 1 ? 'До минуты' : minutes < 5 ? '1–5 мин' :
        minutes < 10 ? '5–10 мин' : minutes < 20 ? '10–20 мин' : '20 мин и дольше';
      send('params', {'Завершили главу':name, 'Время в игре до конца главы':{[name]:duration}});
      send('reachGoal','chapter_'+c+'_end');
      if (before !== 15 && finished === 15) {
        send('params', {'Игра':'Пройдены все четыре главы'});
        send('reachGoal','game_complete');
      }
    }
  }

  const observer = new MutationObserver(stateChanged);
  function apply(value) {
    choice.hidden = value === 'yes' || value === 'no';
    enabled.checked = value === 'yes';
    if (enabled.checked === allowed) return;
    if (enabled.checked) {
      allowed = true;
      observer.observe(document.body,{attributes:true,attributeFilter:['data-s']});
      document.addEventListener('visibilitychange',stateChanged);
      connect();
      stateChanged();
    } else {
      observer.disconnect();
      document.removeEventListener('visibilitychange',stateChanged);
      playingSince = null;
      elapsed = 0;
      if (active) send('destruct');
      active = allowed = false;
      pending.length = 0;
      finished = 0;
      try { localStorage.removeItem(progress); } catch {}
    }
  }
  function choose(value) {
    try { localStorage.setItem(consent,value); } catch {}
    apply(value);
  }
  document.getElementById('statsYes').onclick = () => choose('yes');
  document.getElementById('statsNo').onclick = () => choose('no');
  enabled.onchange = () => choose(enabled.checked ? 'yes' : 'no');
  enabled.closest('label').hidden = false;
  window.addEventListener('storage', e => {
    if (e.key === consent || e.key === null) apply(read(consent));
    if (e.key === progress && allowed) finished = Number(read(progress)) & 15;
  });
  apply(read(consent));
}

