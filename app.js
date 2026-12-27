// The screens: a list of past days, and one open day with its stops, form and strip.

const $ = id => document.getElementById(id);
const form = $('form');
let day = null;      // the open day
let editing = null;  // the stop being edited, or null when adding a new one
let player = null;   // plays the open day's videos, if it has any
let drawn = null;    // finishes when the strip on screen is up to date

const ownTypes = new Set(); // types you created, found on your saved stops
const MAX_VIDEO_MB = 60;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const say = text => { $('message').textContent = text; };

function today() {
  const now = new Date();
  const two = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function button(text, onClick, className = 'plain') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = text;
  b.onclick = onClick;
  return b;
}

// Phone photos are huge. A smaller copy keeps saving and drawing fast.
// source is a photo file, or a video element showing the frame to copy.
async function shrink(source) {
  const photo = await createImageBitmap(source);
  const scale = Math.min(1, 1200 / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; // behind see-through images
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(photo, 0, 0, canvas.width, canvas.height);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

// Returns what to store for a chosen file: a photo, or a video with a still from it.
async function readMedia(file) {
  if (!file.type.startsWith('video/')) return { photo: await shrink(file), video: null };
  const video = await openVideo(file);
  try { return { photo: await shrink(video), video: file }; }
  finally { closeVideo(video); }
}

// Draws the open day's strip and starts its videos.
async function showStrip() {
  player?.close();
  player = null;
  const shown = day, hasVideo = day.stops.some(s => s.video);
  $('play').hidden = $('download-video').hidden = !hasVideo;
  const turn = showStrip.turn = (showStrip.turn || 0) + 1;
  await drawStrip($('strip'), shown);
  if (!hasVideo || turn !== showStrip.turn) return;
  const ready = await playVideos($('strip'), shown);
  if (turn !== showStrip.turn || day !== shown) return ready.close();
  player = ready;
  setPlaying(!calm.matches);
}

function setPlaying(on) {
  if (on) player.play(); else player.pause();
  $('play').textContent = on ? 'Pause' : 'Play';
}

function saveFile(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

async function save() {
  try {
    await store.save(day);
    return true;
  } catch (error) {
    console.error(error);
    say('This couldn’t be saved. The browser may be out of space or in private mode. Download your strip to keep it.');
    return false;
  }
}

async function showHome() {
  day = null;
  player?.close();
  player = null;
  $('day').hidden = true;
  $('home').hidden = false;
  $('new').hidden = false;
  try {
    const days = await store.all();
    days.sort((a, b) => b.date.localeCompare(a.date));
    ownTypes.clear();
    for (const d of days) for (const s of d.stops) rememberType(s.type);
    $('empty').hidden = days.length > 0;
    $('days').replaceChildren(...days.map(d => {
      const canvas = document.createElement('canvas');
      const label = document.createElement('span');
      label.textContent = niceDate(d.date);
      const b = button('', () => openDay(d), '');
      b.append(canvas, label);
      drawStrip(canvas, d);
      return b;
    }));
  } catch (error) {
    console.error(error);
    say('Your saved days couldn’t be opened. Private browsing can block saving.');
  }
}

function openDay(d) {
  day = d;
  say('');
  $('home').hidden = true;
  $('new').hidden = true;
  $('day').hidden = false;
  $('date').value = day.date;
  setMoving(false);
  editStop(null);
  showStyle();
  showDay();
  scrollTo(0, 0);
  $('back').focus({ preventScroll: true });
}

function showDay() {
  $('stops').replaceChildren(...day.stops.map((stop, i) => {
    const item = document.createElement('li');
    item.style.setProperty('--c', typeOf(stop.type).color);
    const name = document.createElement('strong');
    name.textContent = stop.place;
    const note = document.createElement('p');
    note.textContent = [typeOf(stop.type).name, stop.note].filter(Boolean).join(': ');
    const row = document.createElement('div');
    row.className = 'row';
    row.append(button('Edit', () => editStop(stop)), button('Remove', () => removeStop(stop)));
    if (i) row.append(button('Move up', () => moveUp(i)));
    for (const b of row.children) b.setAttribute('aria-label', `${b.textContent}: ${stop.place}`);
    item.append(name, note, row);
    return item;
  }));
  $('download').disabled = $('share').disabled = !day.stops.length;
  showMover();
  drawn = showStrip();
}

// Shows the type choices: the built-in ones, yours, and one for making a new type.
function showTypes(chosen) {
  for (const s of day.stops) rememberType(s.type);
  const choices = [
    ...[...Object.keys(TYPES), ...ownTypes].map(key => [key, typeOf(key).name]),
    ['new', 'New type…'],
  ];
  $('types').replaceChildren(...choices.map(([key, name]) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'type';
    radio.value = key;
    radio.defaultChecked = key === chosen; // stays chosen if the form is cleared
    label.append(radio, ` ${name}`);
    return label;
  }));
  showNewType();
}

function rememberType(key) {
  if (!TYPES[key]) ownTypes.add(key);
}

function showNewType() {
  const on = form.elements.type.value === 'new';
  $('new-type').hidden = !on;
  form.elements.newType.required = on;
}

// The type to store. Typing the name of a type that already exists reuses it.
function chosenType() {
  const { type, newType } = form.elements;
  if (type.value !== 'new') return type.value;
  const name = newType.value.trim();
  const same = [...Object.keys(TYPES), ...ownTypes].find(key => typeOf(key).name.toLowerCase() === name.toLowerCase());
  return name && (same || `own:${name}`);
}

function editStop(stop) {
  editing = stop;
  form.reset();
  showTypes(stop ? stop.type : 'cafe');
  if (stop) {
    form.elements.place.value = stop.place;
    form.elements.note.value = stop.note;
    form.elements.place.focus();
  }
  $('form-title').textContent = stop ? `Edit ${stop.place}` : 'Add a stop';
  $('save').textContent = stop ? 'Save changes' : 'Add stop';
  $('cancel').hidden = !stop;
}

async function removeStop(stop) {
  if (!confirm(`Remove ${stop.place}?`)) return;
  day.stops = day.stops.filter(s => s !== stop);
  if (editing === stop) editStop(null);
  showDay();
  await save();
}

async function moveUp(i) {
  [day.stops[i - 1], day.stops[i]] = [day.stops[i], day.stops[i - 1]];
  showDay();
  await save();
}

form.onsubmit = async event => {
  event.preventDefault();
  const { place, note, media } = form.elements;
  const type = chosenType();
  const file = media.files[0];
  if (!type) return say('Name your new type first.');
  if (!place.value.trim()) return say('Add a place name first.');
  if (file?.type.startsWith('video/') && file.size > MAX_VIDEO_MB * 1e6) return say(`That video is over ${MAX_VIDEO_MB} MB. Try a shorter clip.`);
  $('save').disabled = true; // so a double click cannot add the stop twice
  const openedDay = day, target = editing;
  try {
    const stop = { type, place: place.value.trim(), note: note.value.trim(), photo: target?.photo || null, video: target?.video || null, view: file ? null : target?.view || null };
    if (file) {
      try { Object.assign(stop, await readMedia(file)); }
      catch { return say('That file couldn’t be opened. Try a JPG or PNG photo, or an MP4 video.'); }
    }
    if (day !== openedDay) return; // the day was closed while the photo loaded
    if (day.stops.includes(target)) Object.assign(target, stop);
    else day.stops.push(stop);
    editStop(null);
    showDay();
    if (await save()) say(target ? 'Changes saved.' : `${stop.place} added.`);
  } finally {
    $('save').disabled = false;
  }
};

$('types').onchange = () => {
  showNewType();
  if (!$('new-type').hidden) form.elements.newType.focus();
};

$('date').onchange = async () => {
  if (!$('date').value) { $('date').value = day.date; return; }
  day.date = $('date').value;
  drawn = showStrip();
  if (day.stops.length) await save(); // empty days are not kept
};

// Puts the open day's style into the style form.
function showStyle() {
  const style = styleOf(day), fields = $('style').elements;
  for (const name of ['size', 'look', 'paper', 'background', 'title']) fields[name].value = style[name];
  for (const name of ['names', 'notes', 'date']) fields[name].checked = style[name];
  $('background').hidden = style.size === 'strip';
}

// Moving photos: drag them on the strip, or pick one and use the sliders.
const moving = () => !$('mover').hidden;

function setMoving(on) {
  $('mover').hidden = !on;
  $('strip').classList.toggle('moving', on);
  $('move').textContent = on ? 'Done moving' : 'Move photos';
  $('move').setAttribute('aria-expanded', on);
}

function showMover() {
  const chosen = $('which').value;
  const options = day.stops.flatMap((stop, i) => stop.photo ? [new Option(stop.place, i)] : []);
  $('which').replaceChildren(...options);
  if (options.some(o => o.value === chosen)) $('which').value = chosen;
  $('move').hidden = !options.length;
  if (!options.length) setMoving(false);
  showSliders();
}

function showSliders() {
  const view = { ...VIEW, ...day.stops[$('which').value]?.view };
  $('zoom').value = view.zoom;
  $('move-x').value = view.x;
  $('move-y').value = view.y;
}

function setView(stop, change) {
  stop.view = { ...VIEW, ...stop.view, ...change };
  const canvas = $('strip');
  if (player) player.drawOnce();
  else if (canvas.photos) render(canvas, day, canvas.photos);
}

$('move').onclick = () => setMoving(!moving());
$('which').onchange = showSliders;
for (const [id, key] of [['zoom', 'zoom'], ['move-x', 'x'], ['move-y', 'y']]) {
  $(id).oninput = () => setView(day.stops[$('which').value], { [key]: Number($(id).value) });
  $(id).onchange = save;
}

// Turns a pointer position into a spot inside one photo's frame, allowing for tilt and size.
function spotIn(frame, event) {
  const canvas = $('strip'), box = canvas.getBoundingClientRect();
  const spot = new DOMPoint(
    (event.clientX - box.left) * canvas.width / box.width,
    (event.clientY - box.top) * canvas.height / box.height,
  );
  return frame.matrix.inverse().transformPoint(spot);
}

let drag = null;
$('strip').onpointerdown = event => {
  if (!moving() || drag) return;
  for (const frame of $('strip').frames) {
    const spot = spotIn(frame, event);
    if (spot.x < frame.x || spot.x > frame.x + frame.w || spot.y < frame.y || spot.y > frame.y + frame.h) continue;
    drag = { frame, spot, id: event.pointerId, view: { ...VIEW, ...frame.stop.view } };
    $('strip').setPointerCapture(event.pointerId);
    $('which').value = day.stops.indexOf(frame.stop);
    showSliders();
    event.preventDefault();
  }
};
$('strip').onpointermove = event => {
  if (event.pointerId !== drag?.id) return;
  const { frame, spot, view } = drag, now = spotIn(frame, event);
  const shift = (from, moved, hidden) => hidden < 1 ? from : Math.min(1, Math.max(0, from - moved / hidden));
  setView(frame.stop, { x: shift(view.x, now.x - spot.x, frame.hiddenX), y: shift(view.y, now.y - spot.y, frame.hiddenY) });
  showSliders();
};
$('strip').onpointerup = $('strip').onpointercancel = event => {
  if (event.pointerId !== drag?.id) return;
  drag = null;
  save();
};

function swatches(name, colors) {
  return Object.entries(colors).map(([key, color]) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = name;
    radio.value = key;
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.setProperty('--c', color);
    label.append(radio, swatch, key[0].toUpperCase() + key.slice(1));
    return label;
  });
}
$('papers').append(...swatches('paper', PAPERS));
$('backgrounds').append(...swatches('background', BACKGROUNDS));

$('style').onsubmit = event => event.preventDefault();
$('style').onchange = async () => {
  const fields = $('style').elements;
  day.style = {};
  for (const name of ['size', 'look', 'paper', 'background']) day.style[name] = fields[name].value;
  for (const name of ['names', 'notes', 'date']) day.style[name] = fields[name].checked;
  day.style.title = fields.title.value.trim();
  $('background').hidden = day.style.size === 'strip';
  drawn = showStrip();
  if (day.stops.length) await save();
};

async function stripPicture() {
  const name = `little-days-${day.date}.png`;
  await drawn;
  const blob = await new Promise(resolve => $('strip').toBlob(resolve));
  return new File([blob], name, { type: 'image/png' });
}

$('download').onclick = async () => {
  const picture = await stripPicture();
  saveFile(picture, picture.name);
};

// Phones open their share menu, where Instagram is listed if it is installed.
$('share').hidden = !navigator.canShare?.({ files: [new File([''], 'test.png', { type: 'image/png' })] });
$('share').onclick = async () => {
  try {
    await navigator.share({ files: [await stripPicture()] });
  } catch (error) {
    if (error.name === 'AbortError') return; // the person closed the menu
    console.error(error);
    say('Sharing didn’t work here. Download the picture and add it in Instagram instead.');
  }
};

$('play').onclick = () => { if (player) setPlaying($('play').textContent === 'Play'); };

$('download-video').onclick = async () => {
  const name = `little-days-${day.date}`;
  $('download-video').disabled = true;
  say('Making your video. This takes up to 10 seconds, so keep this tab open.');
  try {
    const blob = await recordStrip(day);
    saveFile(blob, `${name}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`);
    say('Video downloaded.');
  } catch (error) {
    console.error(error);
    say('The video couldn’t be made in this browser. You can still download the picture.');
  } finally {
    $('download-video').disabled = false;
  }
};

$('delete').onclick = async () => {
  if (!confirm('Delete this day and its photos? This can’t be undone.')) return;
  try {
    await store.remove(day.id);
    say('Day deleted.');
    showHome();
  } catch (error) {
    console.error(error);
    say('This day couldn’t be deleted. Try again.');
  }
};

$('new').onclick = () => openDay({ id: String(Date.now()), date: today(), stops: [] });
$('back').onclick = () => { say(''); showHome(); };
$('cancel').onclick = () => editStop(null);

showHome();
