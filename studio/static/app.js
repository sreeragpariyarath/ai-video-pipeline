'use strict';
/* AI Video Studio front end: dashboard, new video, and a 3-step project page (Pictures, Sound, Render). */

const $side = document.getElementById('side');
const $app = document.getElementById('app');
const CAMERAS = { 'zoom-in': 'Slow zoom in', 'zoom-out': 'Slow zoom out', 'pan-left': 'Pan left', 'pan-right': 'Pan right', 'pan-up': 'Pan up', still: 'Still' };
const EFFECTS = ['sparkles', 'dust', 'embers', 'snow', 'glow'];
const TABS = [['pictures', 'Pictures'], ['sound', 'Sound'], ['render', 'Render']];
const HOW = [
  ['script', 'Write the script', 'Ask Claude in chat for a short script, one line per scene.', 'Claude'],
  ['image', 'Make the pictures', "Copy each scene's prompt into ChatGPT or Gemini, then drop the pictures in.", 'You'],
  ['music', 'Add sound', 'Optional music and a soft whoosh. Music drops under the voice by itself.', 'You, optional'],
  ['play', 'Render', 'Voice, captions, camera moves and sound are put together into an MP4.', 'Studio + Gemini voice'],
];
const TIPS = [
  'One line becomes one scene with its own picture.',
  '6 to 10 lines makes a 25 to 45 second reel.',
  'Keep lines short and spoken: about 8 to 16 words.',
  'Gold words, camera moves and effects can be set after creating.',
];

const ICONS = {
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  wave: '<path d="M2 12h2M6 8v8M10 4v16M14 7v10M18 10v4M20 12h2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
  script: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  minus: '<path d="M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A5.7 5.7 0 0 0 22 9.7C22 5.4 17.5 2 12 2z"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 0 1-14 0M12 17v5"/>',
};

let projects = [];
let current = null;
let tab = 'pictures';
let saveTimer = null;
let job = null;
let jobTimer = null;
const imageVersion = {};
const openMore = new Set();

/* ---------- small helpers ---------- */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.includes('-') || k === 'role') el.setAttribute(k, v);
    else el[k] = v;
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false || kid === '') continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

function icon(name, size = 18, extra = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  svg.setAttribute('class', `ic ${name === 'play' ? 'fill' : ''} ${extra}`.trim());
  svg.innerHTML = ICONS[name] || '';
  return svg;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pill = (kind, text) => h('span', { class: `pill ${kind}` }, text);
const bar = (fraction, id) => h('div', { class: 'bar', id }, h('span', { style: `width:${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%` }));
let fieldSeq = 0;
function field(label, control, hint, wide) {
  if (!control.id) control.id = `field-${++fieldSeq}`;
  return h('div', { class: `field${wide ? ' wide' : ''}` }, h('label', { htmlFor: control.id }, label), control, hint ? h('small', {}, hint) : null);
}
const readyCount = () => current.scenes.filter((s) => s.hasImage).length;
const promptOf = (scene) => `${current.style}. ${scene.look || scene.narration}`;
const imageUrl = (slug, order) => `/api/projects/${slug}/image/${order}?v=${imageVersion[`${slug}/${order}`] || 0}`;
const titleOf = (slug) => projects.find((p) => p.slug === slug)?.title || slug;

function toast(text, kind = 'info') {
  const box = h('div', { class: `toast ${kind}`, role: 'status' }, icon(kind === 'error' ? 'alert' : kind === 'ok' ? 'check' : 'info', 16), h('span', {}, text));
  document.getElementById('toasts').append(box);
  setTimeout(() => box.classList.add('out'), 3400);
  setTimeout(() => box.remove(), 3800);
}

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

/** Lets a click target that is not a button also work from the keyboard. */
function pressable(el, action) {
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.addEventListener('click', action);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); } });
  return el;
}

function dropTarget(el, onFiles) {
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', (e) => {
    e.preventDefault(); e.stopPropagation(); el.classList.remove('over');
    const files = [...e.dataTransfer.files];
    if (files.length) onFiles(files);
  });
}

function statusOf({ slug, scenes, ready, hasVideo }) {
  if (job?.running && job.name === slug) return ['brand', 'Rendering…'];
  if (hasVideo) return ['ok', 'Rendered'];
  if (ready >= scenes) return ['brand', 'Ready to render'];
  return ['warn', `${plural(scenes - ready, 'picture')} to add`];
}

/* ---------- saving ---------- */
function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; saveNow().catch((e) => toast(e.message, 'error')); }, 500);
}
async function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (current) await api(`/projects/${current.slug}`, { method: 'PUT', body: JSON.stringify(current) });
}
async function flushSave() {
  if (saveTimer) await saveNow().catch((e) => toast(e.message, 'error'));
}
window.addEventListener('beforeunload', () => {
  if (saveTimer && current) fetch(`/api/projects/${current.slug}`, { method: 'PUT', body: JSON.stringify(current), keepalive: true });
});

/* ---------- routing ---------- */
async function loadList() { projects = await api('/projects'); }

function syncList() {
  const entry = current && projects.find((p) => p.slug === current.slug);
  if (entry) {
    entry.title = current.title;
    entry.ready = readyCount();
    entry.hasVideo = current.hasVideo;
    entry.cover = (current.scenes.findIndex((s) => s.hasImage) + 1) || null;
  }
  renderSide();
}

function animate() {
  $app.classList.remove('enter');
  void $app.offsetWidth;
  $app.classList.add('enter');
  setTimeout(() => $app.classList.remove('enter'), 600);
}

async function route() {
  const [, page = '', slug, wanted] = location.hash.split('/');
  try {
    if (page === 'p' && slug) {
      const fresh = current?.slug !== slug;
      if (fresh) {
        await flushSave();
        current = await api(`/projects/${slug}`);
        openMore.clear();
        if (!projects.length) await loadList();
      }
      const switched = tab !== wanted;
      tab = TABS.some(([key]) => key === wanted) ? wanted : 'pictures';
      renderSide();
      renderProject();
      if (fresh || switched) window.scrollTo(0, 0);
    } else {
      await flushSave();
      current = null;
      await loadList();
      renderSide();
      if (page === 'new') newVideo(); else dashboard();
      window.scrollTo(0, 0);
    }
    animate();
  } catch (e) {
    toast(e.message, 'error');
    if (page) location.hash = '#/';
  }
  pollJob();
}
window.addEventListener('hashchange', route);
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());

/* ---------- sidebar ---------- */
function renderSide() {
  const page = location.hash.split('/')[1] || '';
  $side.replaceChildren(
    h('a', { class: 'brand', href: '#/' }, h('span', { class: 'logo' }, icon('play', 16)), h('span', {}, h('b', {}, 'AI Video Studio'), h('small', {}, 'Picture reels, made simple'))),
    h('a', { class: 'btn primary block', href: '#/new' }, icon('plus', 16), 'New video'),
    h('nav', { class: 'menu' }, h('a', { class: `nav-item${page === '' ? ' on' : ''}`, href: '#/' }, icon('grid', 17), 'Dashboard')),
    h('div', { class: 'side-label' }, 'Your videos', h('span', { class: 'count' }, projects.length)),
    h('nav', { class: 'projects' }, projects.length
      ? projects.map((p) => h('a', { class: `project${current?.slug === p.slug ? ' on' : ''}`, href: `#/p/${p.slug}`, title: p.title },
        h('span', { class: `dot ${statusOf(p)[0]}` }), h('span', { class: 'name' }, p.title || 'Untitled'), h('small', {}, `${p.ready}/${p.scenes}`)))
      : h('p', { class: 'side-empty' }, 'No videos yet')),
    h('div', { class: 'side-foot', id: 'side-status' }),
  );
  paintSideStatus();
}

function paintSideStatus() {
  const box = document.getElementById('side-status');
  if (!box) return;
  box.replaceChildren(...(job?.running
    ? [h('span', { class: 'spinner' }), h('span', {}, `Rendering ${titleOf(job.name)}…`)]
    : [h('span', { class: 'dot ok' }), h('span', {}, 'Studio running on this PC')]));
}

/* ---------- dashboard ---------- */
function header(title, text, action, back) {
  return h('div', { class: 'page-head' }, h('div', {}, back, h('h1', {}, title), text ? h('p', { class: 'lead' }, text) : null), action);
}

function dashboard() {
  const rendered = projects.filter((p) => p.hasVideo).length;
  const pictures = projects.reduce((sum, p) => sum + p.ready, 0);
  const scenes = projects.reduce((sum, p) => sum + p.scenes, 0);
  const stat = (name, label, value) => h('div', { class: 'card stat' }, h('span', { class: 'soft-icon' }, icon(name, 20)), h('div', {}, h('small', {}, label), h('b', {}, value)));
  const card = (p) => {
    const [kind, text] = statusOf(p);
    return h('a', { class: 'vcard', href: `#/p/${p.slug}` },
      h('div', { class: 'cover', style: p.cover ? `background-image:url("${imageUrl(p.slug, p.cover)}")` : '' }, p.cover ? null : icon('image', 30), pill(kind, text)),
      h('div', { class: 'vbody' }, h('b', {}, p.title || 'Untitled'), h('small', {}, `${plural(p.scenes, 'scene')} · ${p.ready}/${p.scenes} pictures`), bar(p.ready / p.scenes)));
  };
  const steps = h('div', { class: 'steps' }, HOW.map(([name, title, text, who], i) => h('div', { class: 'card step' },
    h('div', { class: 'step-top' }, h('span', { class: 'soft-icon' }, icon(name, 18)), h('span', { class: 'step-no' }, `STEP ${i + 1}`)),
    h('b', {}, title), h('p', {}, text), h('span', { class: 'who' }, who))));
  const newButton = h('a', { class: 'btn primary', href: '#/new' }, icon('plus', 16), 'New video');

  if (!projects.length) {
    $app.replaceChildren(
      header('Welcome to AI Video Studio', 'Turn a short script and a few pictures into a vertical reel with voice, captions and sound.'),
      h('div', { class: 'card empty' }, h('span', { class: 'soft-icon' }, icon('film', 28)), h('b', {}, 'Make your first video'),
        h('p', {}, 'Start with a script. Ask Claude in chat to write one, or paste your own.'), h('a', { class: 'btn primary lg', href: '#/new' }, icon('plus', 16), 'Create a video')),
      h('h2', { class: 'section' }, 'How it works'), steps);
    return;
  }
  $app.replaceChildren(
    header('Your videos', 'Turn a short script and a few pictures into a vertical reel with voice, captions and sound.', newButton),
    h('div', { class: 'stats' }, stat('film', 'Videos', projects.length), stat('check', 'Rendered', rendered), stat('image', 'Pictures added', `${pictures} / ${scenes}`)),
    h('h2', { class: 'section' }, 'All videos', h('small', {}, 'Most recently edited first')),
    h('div', { class: 'grid' },
      h('a', { class: 'vcard new', href: '#/new' }, h('span', { class: 'plus-badge' }, icon('plus', 22)), 'New video', h('small', {}, 'Start from a script')),
      projects.map(card)),
    h('h2', { class: 'section' }, 'How it works'), steps);
}

/* ---------- new video ---------- */
function newVideo() {
  const title = h('input', { class: 'input lg', type: 'text', placeholder: 'e.g. Why the Eiffel Tower grows in summer' });
  const script = h('textarea', { class: 'input script', rows: 12, placeholder: 'Paste the script here, one line per scene.\n\nEvery summer, the Eiffel Tower gets taller.\nIt isn\'t magic, it\'s heat.\n…' });
  const info = h('div', { class: 'script-info' });
  const make = h('button', { class: 'btn primary lg' }, icon('sparkles', 16), 'Create video');
  const lines = () => script.value.split('\n').map((s) => s.trim()).filter(Boolean);
  const update = () => {
    const count = lines().length;
    const words = lines().join(' ').split(/\s+/).filter(Boolean).length;
    const seconds = Math.round(words / 3 + count * 0.9);
    const chip = (name, text) => h('span', { class: 'info-chip' }, icon(name, 14), text);
    info.replaceChildren(chip('film', plural(count, 'scene')), chip('script', plural(words, 'word')), chip('clock', count ? `about ${seconds} seconds` : 'length appears here'));
    make.disabled = !count;
  };
  script.addEventListener('input', update);
  make.onclick = async () => {
    make.disabled = true;
    try {
      const { slug } = await api('/projects', { method: 'POST', body: JSON.stringify({ title: title.value.trim(), script: script.value }) });
      await loadList();
      toast('Video created. Now add the pictures.', 'ok');
      location.hash = `#/p/${slug}/pictures`;
    } catch (e) { toast(e.message, 'error'); make.disabled = false; }
  };
  update();
  $app.replaceChildren(
    header('New video', 'Start with the script. Pictures and sound come next.', null, h('a', { class: 'back', href: '#/' }, icon('back', 14), 'All videos')),
    h('div', { class: 'split' },
      h('div', { class: 'card form' }, field('Title', title), field('Script', script, 'One line per scene. Empty lines are skipped.'), info, h('div', { class: 'actions' }, make)),
      h('div', { class: 'card tips' }, h('h3', {}, h('span', { class: 'soft-icon' }, icon('sparkles', 17)), 'Tips for a good reel'),
        h('ul', {}, TIPS.map((t) => h('li', {}, icon('check', 15), t))),
        h('div', { class: 'example' }, h('small', {}, 'Ask Claude in chat'), h('code', {}, '"Write an 8-line script about why the Eiffel Tower grows in summer"')))));
  title.focus();
}

/* ---------- project page ---------- */
function renderProject({ keep = false } = {}) {
  const y = window.scrollY;
  const p = current;
  const n = p.scenes.length;
  const ready = readyCount();
  const sounds = [p.sounds.music, p.sounds.transition, ...p.scenes.map((s) => s.sound)].filter(Boolean).length;
  const [kind, text] = statusOf({ slug: p.slug, scenes: n, ready, hasVideo: p.hasVideo });
  const crumb = h('span', {}, p.title || 'Untitled');
  const title = h('input', { class: 'title-input', value: p.title, placeholder: 'Untitled', 'aria-label': 'Video title' });
  title.addEventListener('input', () => { p.title = title.value; crumb.textContent = p.title || 'Untitled'; queueSave(); syncList(); });
  const done = { pictures: ready === n, sound: sounds > 0, render: p.hasVideo };
  const sub = { pictures: `${ready}/${n}`, sound: sounds ? `${sounds} added` : 'optional', render: p.hasVideo ? 'done' : '' };

  const head = h('div', { class: 'phead' },
    h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Videos'), icon('chevron', 14), crumb),
    h('div', { class: 'prow' },
      h('div', { class: 'grow' }, title, h('div', { class: 'meta' }, pill(kind, text), plural(n, 'scene'), h('span', { class: 'sep' }, '·'),
        h('span', { id: 'meta-pics' }, `${ready} of ${n} pictures`), h('span', { class: 'sep' }, '·'), sounds ? plural(sounds, 'sound') : 'no sounds yet')),
      renderButton('lg')));
  const tabs = h('nav', { class: 'tabs' }, TABS.map(([key, label], i) => h('a', { class: `tab${tab === key ? ' on' : ''}`, href: `#/p/${p.slug}/${key}` },
    h('span', { class: `num${done[key] ? ' done' : ''}`, id: `num-${key}` }, done[key] ? icon('check', 12) : String(i + 1)), label, h('small', { id: `sub-${key}` }, sub[key]))));
  const body = tab === 'sound' ? soundTab() : tab === 'render' ? renderTab() : picturesTab();
  $app.replaceChildren(head, tabs, body);
  if (keep) window.scrollTo(0, y);
  paintJob();
}

function renderButton(size = '') {
  return h('button', { class: `btn primary ${size} js-render`, onclick: startRender }, icon('play', 15), current.hasVideo ? 'Render again' : 'Render video');
}

/* Pictures tab */
function updateCounts() {
  const n = current.scenes.length;
  const ready = readyCount();
  const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  set('pics-text', `${ready} of ${n} pictures ready`);
  set('meta-pics', `${ready} of ${n} pictures`);
  set('sub-pictures', `${ready}/${n}`);
  set('ring-text', `${ready}/${n}`);
  const ring = document.getElementById('pics-ring');
  if (ring) { ring.style.setProperty('--p', Math.round((ready / n) * 100)); ring.classList.toggle('full', ready === n); }
  const num = document.getElementById('num-pictures');
  if (num) { num.classList.toggle('done', ready === n); num.replaceChildren(ready === n ? icon('check', 12) : '1'); }
  syncList();
}

async function uploadImage(order, file) {
  await api(`/projects/${current.slug}/image/${order}?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
  current.scenes[order - 1].hasImage = true;
  imageVersion[`${current.slug}/${order}`] = Date.now();
}

/** Several pictures at once: files named 3.png or scene-3.jpg go to that scene, the rest fill empty scenes in name order. */
async function addMany(files) {
  const n = current.scenes.length;
  const images = files.filter((f) => /\.(png|jpe?g|webp)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const plan = new Map();
  const rest = [];
  for (const file of images) {
    const match = file.name.match(/^(?:scene[-_ ]?)?(\d{1,3})\.(png|jpe?g|webp)$/i);
    const order = match ? Number(match[1]) : 0;
    if (order >= 1 && order <= n && !plan.has(order)) plan.set(order, file); else rest.push(file);
  }
  for (let order = 1; order <= n && rest.length; order++) {
    if (!plan.has(order) && !current.scenes[order - 1].hasImage) plan.set(order, rest.shift());
  }
  if (!plan.size) {
    toast(images.length ? 'Every scene already has a picture. Drop a picture on a scene to replace it.' : 'Use .jpg, .png or .webp pictures', 'error');
    return;
  }
  toast(`Adding ${plural(plan.size, 'picture')}…`);
  try {
    for (const [order, file] of [...plan].sort((a, b) => a[0] - b[0])) await uploadImage(order, file);
    toast(`${plural(plan.size, 'picture')} added${rest.length ? `, ${rest.length} left over` : ''}`, 'ok');
  } catch (e) { toast(e.message, 'error'); }
  renderProject({ keep: true });
  syncList();
}

function picturesTab() {
  const n = current.scenes.length;
  const ready = readyCount();
  const many = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', multiple: true, hidden: true });
  many.onchange = () => addMany([...many.files]);
  const hero = h('div', { class: 'card hero-card' },
    h('div', { class: `ring${ready === n ? ' full' : ''}`, id: 'pics-ring', style: `--p:${Math.round((ready / n) * 100)}` }, h('span', { id: 'ring-text' }, `${ready}/${n}`)),
    h('div', { class: 'hero-text' }, h('h3', { id: 'pics-text' }, `${ready} of ${n} pictures ready`),
      h('p', {}, "Copy a scene's prompt into ChatGPT or Gemini, save the picture, and drop it on that scene. Or drop several here at once: they fill the empty scenes in order.")),
    h('button', { class: 'btn', onclick: () => many.click() }, icon('upload', 16), 'Add several'), many);
  dropTarget(hero, addMany);

  const styleBox = h('textarea', { class: 'input', rows: 3, value: current.style });
  styleBox.addEventListener('input', () => {
    current.style = styleBox.value;
    document.querySelectorAll('.js-prompt').forEach((el) => { el.value = promptOf(current.scenes[Number(el.dataset.i)]); });
    queueSave();
  });
  const style = h('details', { class: 'card style-card' },
    h('summary', {}, h('span', { class: 'soft-icon' }, icon('palette', 18)), h('div', {}, h('b', {}, 'Picture style'), h('small', {}, 'Added to the start of every prompt so all the pictures match')), icon('chevron', 16, 'chev')),
    styleBox);
  return h('div', { class: 'tab-body' }, hero, style, h('div', { class: 'scenes' }, current.scenes.map(sceneCard)));
}

function sceneCard(scene, index) {
  const order = index + 1;
  const card = h('div', { class: 'card scene', id: `scene-${order}` });
  const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
  const thumb = pressable(h('div', { class: `thumb${scene.hasImage ? ' has' : ''}`, title: 'Click or drop a picture', 'aria-label': `Picture for scene ${order}` },
    scene.hasImage
      ? h('span', { class: 'thumb-over' }, icon('upload', 15), 'Replace')
      : [h('span', { class: 'thumb-icon' }, icon('image', 20)), h('b', {}, 'Drop picture'), h('small', {}, 'or click to choose')]), () => input.click());
  if (scene.hasImage) thumb.style.backgroundImage = `url("${imageUrl(current.slug, order)}")`;
  const upload = async (file) => {
    if (!file) return;
    try {
      await uploadImage(order, file);
      card.replaceWith(sceneCard(scene, index));
      updateCounts();
      toast(`Picture for scene ${order} added`, 'ok');
    } catch (e) { toast(e.message, 'error'); }
  };
  input.onchange = () => upload(input.files[0]);
  dropTarget(thumb, (files) => upload(files[0]));

  const prompt = h('textarea', { class: 'input js-prompt', rows: 3, readOnly: true, value: promptOf(scene), 'data-i': index });
  const bind = (el, key, parse = (v) => v) => {
    el.addEventListener('input', () => { scene[key] = parse(el.value); prompt.value = promptOf(scene); queueSave(); });
    return el;
  };
  const narration = bind(h('textarea', { class: 'input narration', rows: 2, value: scene.narration }), 'narration');
  const look = bind(h('textarea', { class: 'input', rows: 3, value: scene.look || '', placeholder: 'What should the picture show? Empty: the voice line is used.' }), 'look');
  const gold = bind(h('input', { class: 'input', type: 'text', value: (scene.highlight || []).join(', '), placeholder: 'e.g. fifteen, summer' }), 'highlight',
    (v) => v.split(',').map((w) => w.trim()).filter(Boolean));
  const camera = h('select', { class: 'input' }, Object.entries(CAMERAS).map(([value, label]) => h('option', { value, selected: value === scene.camera }, label)));
  camera.addEventListener('change', () => { scene.camera = camera.value; queueSave(); });
  const chips = EFFECTS.map((name) => h('button', {
    class: `chip${scene.effects.includes(name) ? ' on' : ''}`, type: 'button',
    onclick: (e) => {
      scene.effects = scene.effects.includes(name) ? scene.effects.filter((x) => x !== name) : [...scene.effects, name];
      e.currentTarget.classList.toggle('on', scene.effects.includes(name));
      queueSave();
    },
  }, name));
  const copy = h('button', { class: 'btn sm' }, icon('copy', 15), 'Copy prompt');
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(promptOf(scene)); } catch { toast('Could not copy. Open the options below and copy the prompt by hand.', 'error'); return; }
    copy.classList.add('done'); copy.replaceChildren(icon('check', 15), 'Copied');
    setTimeout(() => { copy.classList.remove('done'); copy.replaceChildren(icon('copy', 15), 'Copy prompt'); }, 1600);
  };
  const more = h('details', { class: 'more', open: openMore.has(order) },
    h('summary', {}, icon('sliders', 15), 'Picture prompt, camera and effects', icon('chevron', 14, 'chev')),
    h('div', { class: 'opts' },
      field('Picture idea', look, 'Describe the picture if the voice line alone is not enough.'),
      field('Prompt to paste', prompt, 'Style + picture idea. "Copy prompt" copies this.'),
      field('Camera move', camera),
      field('Gold words', gold, 'Shown in gold in the captions, comma separated.'),
      h('div', { class: 'field wide' }, h('label', {}, 'Effects on top of the picture'), h('div', { class: 'chips' }, chips))));
  more.addEventListener('toggle', () => (more.open ? openMore.add(order) : openMore.delete(order)));

  card.append(
    h('div', {}, thumb, input),
    h('div', { class: 'scene-main' },
      h('div', { class: 'scene-head' }, h('span', { class: 'scene-no' }, order), h('b', {}, `Scene ${order}`),
        scene.hasImage ? pill('ok', 'Picture ready') : pill('warn', 'Needs picture'), h('span', { class: 'grow' }), copy),
      field('Voice line', narration),
      more));
  return card;
}

/* Sound tab */
function soundSlot({ slot, title, hint, iconName, file, holder, key, compact = false }) {
  const base = `/projects/${current.slug}/audio/${slot}`;
  const input = h('input', { type: 'file', accept: 'audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac', hidden: true });
  const reload = async () => { current = await api(`/projects/${current.slug}`); renderProject({ keep: true }); };
  const upload = async (f) => {
    if (!f) return;
    try {
      await saveNow();
      toast(`Uploading ${f.name}…`);
      await api(`${base}?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f });
      await reload();
      toast(`${title} added`, 'ok');
    } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async () => {
    try { await saveNow(); await api(base, { method: 'DELETE' }); await reload(); toast(`${title} removed`); } catch (e) { toast(e.message, 'error'); }
  };
  input.onchange = () => upload(input.files[0]);

  let content;
  if (file) {
    const value = h('span', { class: 'vol-value' }, String(holder[key]));
    const volume = h('input', { type: 'range', min: 0, max: 100, value: holder[key], 'aria-label': `${title} volume` });
    volume.addEventListener('input', () => { holder[key] = Number(volume.value); value.textContent = volume.value; queueSave(); });
    const fileRow = h('div', { class: 'file' }, h('span', { class: 'file-icon' }, icon('music', 15)), h('span', { class: 'file-name', title: file }, file),
      h('button', { class: 'btn ghost sm', onclick: () => input.click() }, 'Replace'),
      h('button', { class: 'btn ghost sm danger', onclick: remove, title: 'Remove' }, icon('trash', 15)));
    const player = h('audio', { controls: true, preload: 'none', src: `/api${base}?v=${Date.now()}` });
    const level = h('label', { class: 'volume' }, icon('volume', 15), 'Volume', volume, value);
    content = compact ? [fileRow, h('div', { class: 'cline' }, player, level)] : [fileRow, player, level];
    dropTarget(fileRow, (files) => upload(files[0]));
  } else {
    const zone = pressable(h('div', { class: 'zone', 'aria-label': `Add ${title.toLowerCase()}` },
      icon('upload', compact ? 15 : 20), h('span', {}, h('b', {}, compact ? 'Add sound' : 'Drop a sound file'), compact ? '' : ' or click to choose'), h('small', {}, 'MP3, WAV, M4A, AAC, OGG or FLAC')), () => input.click());
    dropTarget(zone, (files) => upload(files[0]));
    content = [zone];
  }
  if (compact) return h('div', { class: 'slot compact' }, content, input);
  return h('div', { class: `card slot${file ? ' has' : ''}` },
    h('div', { class: 'slot-head' }, h('span', { class: 'soft-icon' }, icon(iconName, 18)), h('div', {}, h('b', {}, title), h('small', {}, hint)), file ? pill('ok', 'Added') : pill('muted', 'Optional')),
    content, input);
}

function soundTab() {
  const p = current;
  return h('div', { class: 'tab-body' },
    h('div', { class: 'card note' }, icon('info', 18), h('div', {}, h('b', {}, 'Sound is optional. '),
      'With nothing here the video has only the voice. Music is turned down while the voice speaks and comes up a little between scenes. Download sounds for this video only, for example from your Epidemic Sound account.')),
    h('div', { class: 'slots' },
      soundSlot({ slot: 'music', title: 'Background music', hint: 'Plays under the whole video. Calm tracks without singing work best.', iconName: 'music', file: p.sounds.music, holder: p, key: 'musicVolume' }),
      soundSlot({ slot: 'transition', title: 'Transition sound', hint: 'Plays at every scene change. A short, soft whoosh works best.', iconName: 'wind', file: p.sounds.transition, holder: p, key: 'transitionVolume' })),
    h('h2', { class: 'section' }, 'Scene sounds', h('small', {}, 'Optional background for one scene: wind, crowd, rain, city')),
    h('div', { class: 'card rows', style: 'padding:4px 0' }, p.scenes.map((scene, index) => h('div', { class: 'srow' },
      h('span', { class: 'mini', style: scene.hasImage ? `background-image:url("${imageUrl(p.slug, index + 1)}")` : '' }),
      h('div', { class: 'srow-text' }, h('b', {}, `Scene ${index + 1}`), h('small', { title: scene.narration }, scene.narration)),
      soundSlot({ slot: `scene-${index + 1}`, title: `Scene ${index + 1} sound`, file: scene.sound, holder: scene, key: 'soundVolume', compact: true })))));
}

/* Render tab */
function renderTab() {
  const p = current;
  const n = p.scenes.length;
  const ready = readyCount();
  const checks = [
    [ready === n ? 'ok' : 'warn', `${ready} of ${n} pictures added`, ready === n ? 'Every scene has a picture.' : `${plural(n - ready, 'scene')} will show a placeholder.`, 'pictures'],
    [p.sounds.music ? 'ok' : 'muted', p.sounds.music ? 'Background music' : 'No background music', p.sounds.music || 'Optional. Add it on the Sound tab.', 'sound'],
    [p.sounds.transition ? 'ok' : 'muted', p.sounds.transition ? 'Transition sound' : 'No transition sound', p.sounds.transition || 'Optional. Add it on the Sound tab.', 'sound'],
    ['ok', 'Voice', "Gemini reads the script. If today's free limit is used up, a Windows voice stands in.", null],
  ];
  const list = h('ul', { class: 'checks' }, checks.map(([kind, title, text, fix]) => h('li', { class: kind },
    h('span', { class: 'check-icon' }, icon(kind === 'ok' ? 'check' : kind === 'warn' ? 'alert' : 'minus', 14)),
    h('div', {}, h('b', {}, title), h('small', { title: text }, text)),
    fix && kind !== 'ok' ? h('a', { class: 'btn sm', href: `#/p/${p.slug}/${fix}` }, kind === 'warn' ? 'Add' : 'Open') : null)));
  const progress = h('div', { class: 'progress', id: 'progress', hidden: true },
    h('div', { class: 'ptop' }, h('span', { class: 'spinner' }), h('b', { class: 'ptext' })),
    bar(0),
    h('details', { class: 'logbox' }, h('summary', {}, icon('chevron', 13, 'chev'), 'Details'), h('pre', { class: 'log' })));
  const result = p.hasVideo
    ? h('div', { class: 'card result' },
      h('div', { class: 'result-head' }, h('h3', {}, 'Your video'), h('a', { class: 'btn sm', href: `/api/projects/${p.slug}/video`, download: `${p.slug}.mp4` }, icon('download', 15), 'Download MP4')),
      h('video', { class: 'player', controls: true, preload: 'metadata', src: `/api/projects/${p.slug}/video?v=${Date.now()}`,
        poster: ready ? imageUrl(p.slug, p.scenes.findIndex((s) => s.hasImage) + 1) : undefined }))
    : h('div', { class: 'card result empty' }, h('span', { class: 'soft-icon' }, icon('film', 24)), h('b', {}, 'No video yet'), h('small', { class: 'muted' }, 'Your finished video will play here.'));
  return h('div', { class: 'tab-body render-grid' },
    h('div', { class: 'col' },
      h('div', { class: 'card' }, h('h3', {}, 'Before you render'), list),
      h('div', { class: 'card render-card' }, h('h3', {}, p.hasVideo ? 'Make it again' : 'Make the video'),
        h('p', {}, 'Takes a few minutes. Changes you make after starting are used next time.'), renderButton('lg block'), progress)),
    h('div', { class: 'col' }, result));
}

/* ---------- rendering job ---------- */
async function startRender() {
  try {
    await saveNow();
    await api(`/projects/${current.slug}/render`, { method: 'POST' });
    job = { running: true, name: current.slug, log: [], ok: null };
    if (tab !== 'render') location.hash = `#/p/${current.slug}/render`; else paintJob();
    renderSide();
    pollJob();
  } catch (e) { toast(e.message, 'error'); }
}

function progressOf(j) {
  if (!j.running && j.ok) return { pct: 100, text: 'Done. Your video is ready.', kind: 'ok' };
  if (!j.running && j.ok === false) return { pct: 100, text: j.log[j.log.length - 1] || 'Render failed', kind: 'bad' };
  const last = [...j.log].reverse().find((l) => /^(Rendered|Encoded)/.test(l));
  const match = last && last.match(/(\d+)\s*\/\s*(\d+)/);
  if (!match) {
    const started = j.log.some((l) => l.startsWith('Rendering'));
    return { pct: started ? 10 : 4, text: started ? 'Starting the renderer…' : 'Recording the voice and mixing the sound…', kind: 'run' };
  }
  const fraction = Number(match[1]) / Math.max(1, Number(match[2]));
  return last.startsWith('Rendered')
    ? { pct: 12 + fraction * 80, text: `Drawing frames: ${match[1]} of ${match[2]}`, kind: 'run' }
    : { pct: 92 + fraction * 8, text: `Saving the video: ${match[1]} of ${match[2]}`, kind: 'run' };
}

function paintJob() {
  paintSideStatus();
  const busy = Boolean(job?.running);
  document.querySelectorAll('.js-render').forEach((button) => {
    button.disabled = busy;
    button.title = busy ? (job.name === current?.slug ? 'Rendering now' : `Wait for "${titleOf(job.name)}" to finish`) : '';
  });
  const box = document.getElementById('progress');
  if (!box) return;
  const mine = job && current && job.name === current.slug && (job.running || job.ok !== null);
  box.hidden = !mine;
  if (!mine) return;
  const { pct, text, kind } = progressOf(job);
  box.className = `progress ${kind}`;
  box.querySelector('.bar > span').style.width = `${pct}%`;
  box.querySelector('.ptext').textContent = text;
  const log = box.querySelector('.log');
  log.textContent = job.log.join('\n');
  log.scrollTop = log.scrollHeight;
}

let pollSeq = 0;
async function pollJob() {
  clearTimeout(jobTimer);
  const seq = ++pollSeq;
  const wasRunning = Boolean(job?.running);
  const latest = await api('/job').catch(() => job);
  if (seq !== pollSeq) return; // a newer check started meanwhile and will carry on
  job = latest;
  paintJob();
  if (job?.running) { jobTimer = setTimeout(pollJob, 1500); return; }
  if (!wasRunning || !job) return;
  if (job.ok) toast(`"${titleOf(job.name)}" is ready`, 'ok');
  else if (job.ok === false) toast('The render failed. Open the Render tab for details.', 'error');
  await loadList().catch(() => {});
  if (current?.slug === job.name) {
    current = await api(`/projects/${current.slug}`);
    renderSide();
    renderProject({ keep: true });
  } else {
    renderSide();
    if (!current && (location.hash.split('/')[1] || '') === '') dashboard();
  }
}

route();
