const app = document.getElementById('app');
const list = document.getElementById('list');
const CAMERAS = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'pan-up', 'still'];
const EFFECTS = ['sparkles', 'dust', 'embers', 'snow', 'glow'];
let current = null;
let saveTimer = null;
let poll = null;

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v !== undefined && v !== null && v !== false) el[k] = v;
  }
  kids.flat().forEach((kid) => el.append(kid instanceof Node ? kid : document.createTextNode(kid ?? '')));
  return el;
};
const toast = (text) => {
  const t = document.getElementById('toast');
  t.textContent = text; t.hidden = false;
  setTimeout(() => { t.hidden = true; }, 3500);
};
const api = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong');
  return data;
};

async function refreshList() {
  const items = await api('/projects');
  list.replaceChildren(...items.map((p) => h('a', { class: current?.slug === p.slug ? 'on' : '', onclick: () => open(p.slug) }, p.title, h('small', {}, `${p.scenes} scenes`))));
}

function home() {
  current = null; clearInterval(poll);
  const title = h('input', { type: 'text', placeholder: 'Video title, e.g. How Netflix makes money' });
  const script = h('textarea', { rows: 10, placeholder: 'One line of narration per scene. Ask Claude in chat to write it, then paste it here.' });
  const make = h('button', { class: 'primary', onclick: async () => {
    try { const { slug } = await api('/projects', { method: 'POST', body: JSON.stringify({ title: title.value, script: script.value }) }); await refreshList(); open(slug); }
    catch (e) { toast(e.message); }
  } }, 'Create video');
  app.replaceChildren(
    h('h1', {}, 'New video'),
    h('p', { class: 'muted' }, 'Paste the script (one line per scene), then make a picture for each line and drop it in.'),
    h('div', { class: 'card' }, h('div', { class: 'row' }, title), h('div', { class: 'row' }, script), h('div', { class: 'row' }, make)),
  );
}

async function open(slug) {
  current = await api(`/projects/${slug}`);
  await refreshList();
  render();
  watchJob();
}

function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => api(`/projects/${current.slug}`, { method: 'PUT', body: JSON.stringify(current) }).catch((e) => toast(e.message)), 500);
}

async function saveNow() {
  clearTimeout(saveTimer);
  await api(`/projects/${current.slug}`, { method: 'PUT', body: JSON.stringify(current) });
}

/** A drop zone for one sound file, with a player, a volume slider and a remove button. */
function soundSlot(slot, label, hint, fileName, holder, volumeKey) {
  const base = `/projects/${current.slug}/audio/${slot}`;
  const input = h('input', { type: 'file', accept: 'audio/*', hidden: true });
  const reload = async () => { current = await api(`/projects/${current.slug}`); render(); };
  const upload = async (file) => {
    if (!file) return;
    try {
      await saveNow();
      toast(`Uploading ${file.name}…`);
      await api(`${base}?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
      await reload(); toast(`${label} saved`);
    } catch (e) { toast(e.message); }
  };
  const zone = h('div', { class: `sound${fileName ? ' has' : ''}`, title: 'Click or drop a sound file', onclick: () => input.click() },
    fileName ? `♪ ${fileName}` : `Drop ${label.toLowerCase()} here`);
  zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove('over'); upload(e.dataTransfer.files[0]); };
  input.onchange = () => upload(input.files[0]);
  const value = h('span', { class: 'muted' }, String(holder[volumeKey]));
  const volume = h('input', { type: 'range', min: 0, max: 100, value: holder[volumeKey], oninput: (e) => { holder[volumeKey] = Number(e.target.value); value.textContent = e.target.value; queueSave(); } });
  const extras = fileName ? [
    h('audio', { controls: true, preload: 'none', src: `/api${base}?t=${Date.now()}` }),
    h('label', {}, 'Volume', volume, value),
    h('button', { onclick: async () => { try { await saveNow(); await api(base, { method: 'DELETE' }); await reload(); } catch (e) { toast(e.message); } } }, 'Remove'),
  ] : [h('span', { class: 'muted' }, hint)];
  return h('div', { class: 'slot' }, h('b', {}, label), zone, input, ...extras);
}

function sceneCard(scene, index) {
  const order = index + 1;
  const drop = h('div', { class: `drop${scene.hasImage ? ' has' : ''}`, title: 'Click or drop a picture' }, scene.hasImage ? '' : 'Drop picture here');
  if (scene.hasImage) drop.style.backgroundImage = `url(/api/projects/${current.slug}/image/${order}?t=${Date.now()})`;
  const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
  const upload = async (file) => {
    if (!file) return;
    try {
      await api(`/projects/${current.slug}/image/${order}?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
      scene.hasImage = true; render(); toast(`Picture ${order} saved`);
    } catch (e) { toast(e.message); }
  };
  drop.onclick = () => input.click();
  input.onchange = () => upload(input.files[0]);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); upload(e.dataTransfer.files[0]); };

  const bind = (el, key, parse = (v) => v) => { el.oninput = el.onchange = () => { scene[key] = parse(el.value); if (key === 'look' || key === 'narration') promptBox.value = `${current.style}. ${scene.look || scene.narration}`; queueSave(); }; return el; };
  const narration = bind(h('textarea', { value: scene.narration, rows: 2 }), 'narration');
  const look = bind(h('textarea', { value: scene.look, rows: 2, placeholder: 'Describe the picture (optional). Empty: the narration is used.' }), 'look');
  const promptBox = h('textarea', { value: `${current.style}. ${scene.look || scene.narration}`, rows: 3, readOnly: true });
  const camera = bind(h('select', {}, CAMERAS.map((c) => h('option', { value: c, selected: c === scene.camera }, c))), 'camera');
  const highlight = bind(h('input', { type: 'text', value: scene.highlight.join(', '), placeholder: 'gold words, comma separated' }), 'highlight', (v) => v.split(',').map((w) => w.trim()).filter(Boolean));
  const effects = EFFECTS.map((name) => h('label', {}, h('input', { type: 'checkbox', checked: scene.effects.includes(name), onchange: (e) => {
    scene.effects = e.target.checked ? [...scene.effects, name] : scene.effects.filter((x) => x !== name); queueSave();
  } }), name));
  return h('div', { class: 'card scene' },
    h('div', {}, drop, input),
    h('div', {},
      h('div', { class: 'row' }, h('b', {}, `Scene ${order}`), h('span', { class: `badge${scene.hasImage ? ' ok' : ''}` }, scene.hasImage ? 'picture ready' : 'needs picture')),
      h('label', { class: 'muted' }, 'Narration'), narration,
      h('label', { class: 'muted' }, 'Picture idea'), look,
      h('label', { class: 'muted' }, 'Prompt to paste into your image tool'), promptBox,
      h('div', { class: 'row' }, h('button', { onclick: () => navigator.clipboard.writeText(promptBox.value).then(() => toast('Prompt copied')) }, 'Copy prompt'), h('label', {}, 'Camera', camera), highlight),
      h('div', { class: 'row' }, ...effects),
      soundSlot(`scene-${order}`, 'Scene sound', 'Optional: a background or effect for this scene (wind, crowd, rain).', scene.sound, scene, 'soundVolume')));
}

function render() {
  const style = h('textarea', { value: current.style, rows: 3, oninput: (e) => { current.style = e.target.value; queueSave(); }, onchange: render });
  const ready = current.scenes.filter((s) => s.hasImage).length;
  const log = h('div', { class: 'log', id: 'log', hidden: true });
  const go = h('button', { class: 'primary', id: 'go', onclick: async () => {
    try {
      await saveNow(); // save any edit made in the last half second before rendering
      await api(`/projects/${current.slug}/render`, { method: 'POST' });
      watchJob();
    } catch (e) { toast(e.message); }
  } }, 'Render video');
  app.replaceChildren(
    h('h1', {}, current.title),
    h('p', { class: 'muted' }, `${ready} of ${current.scenes.length} pictures ready. Scenes without a picture show a placeholder.`),
    h('h2', {}, 'Picture style (added to every prompt so the pictures match)'), style,
    h('h2', {}, 'Sound'),
    h('p', { class: 'muted' }, 'Download sounds for this video (for example from your Epidemic Sound account) and drop them here. Music is turned down while the voice speaks. With nothing here, the video has only the voice.'),
    h('div', { class: 'card' },
      soundSlot('music', 'Music', 'Plays under the whole video.', current.sounds.music, current, 'musicVolume'),
      soundSlot('transition', 'Transition sound', 'Plays at every scene change. A short whoosh works best.', current.sounds.transition, current, 'transitionVolume')),
    h('h2', {}, 'Scenes'), ...current.scenes.map(sceneCard),
    h('h2', {}, 'Video'), h('div', { class: 'row' }, go), log,
    current.hasVideo ? h('div', { class: 'row' }, h('video', { controls: true, src: `/api/projects/${current.slug}/video?t=${Date.now()}` })) : '');
}

async function watchJob() {
  clearInterval(poll);
  const tick = async () => {
    const job = await api('/job').catch(() => null);
    const log = document.getElementById('log'); const go = document.getElementById('go');
    if (!job || !log || job.name !== current?.slug) return;
    log.hidden = !job.log.length; log.textContent = job.log.join('\n'); log.scrollTop = log.scrollHeight;
    if (go) go.disabled = job.running;
    if (!job.running) {
      clearInterval(poll);
      if (job.ok) { current = await api(`/projects/${current.slug}`); render(); document.getElementById('log').hidden = false; document.getElementById('log').textContent = job.log.join('\n'); }
    }
  };
  await tick();
  poll = setInterval(tick, 2000);
}

document.getElementById('new').onclick = home;
refreshList().then(home);
