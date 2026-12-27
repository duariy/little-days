// Draws a day as a photobooth strip on a canvas.

// Built-in stop types. One you create yourself is stored on the stop as "own:" plus its name.
const TYPES = {
  cafe: { name: 'Café', color: '#dcb999', draw: (c, box) => drawCup(c, box, '#6b3a1e') },
  matcha: { name: 'Matcha', color: '#a9c09b', draw: (c, box) => drawCup(c, box, '#8fae6f') },
  food: { name: 'Food', color: '#f5c1cf', draw: drawPlate },
  walk: { name: 'Walk', color: '#abcfea', draw: drawPath },
  shopping: { name: 'Shopping', color: '#e9c99c', draw: drawBag },
  other: { name: 'Other', color: '#c9d6b8', draw: drawStar },
};
const OWN_COLORS = ['#f5c1cf', '#abcfea', '#a9c09b', '#dcb999'];

function typeOf(key) {
  if (TYPES[key]) return TYPES[key];
  const name = key.replace(/^own:/, '');
  const sum = [...name].reduce((total, letter) => total + letter.codePointAt(0), 0);
  return { name, color: OWN_COLORS[sum % OWN_COLORS.length], draw: (c, box) => drawTag(c, box, name) };
}

const STRIP = { width: 600, margin: 36, photo: 396, caption: 96, footer: 84 };
const TITLE_FONT = '"Bodoni Moda", Didot, Georgia, serif';
const TEXT_FONT = 'Figtree, system-ui, sans-serif';

const niceDate = date => new Date(date + 'T00:00').toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' });

// Fills the box with a photo or video frame, trimming the edges that do not fit.
function drawPhoto(c, photo, x, y, w, h) {
  const width = photo.videoWidth || photo.width, height = photo.videoHeight || photo.height;
  const scale = Math.max(w / width, h / height);
  const sw = w / scale, sh = h / scale;
  c.drawImage(photo, (width - sw) / 2, (height - sh) / 2, sw, sh, x, y, w, h);
}

function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function shape(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fill();
}

// The paper cut-outs for stops without a photo. cx, cy is the middle of the frame.
function drawCup(c, { cx, cy }, drink) {
  circle(c, cx + 8, cy + 12, 140, '#33201a33');
  circle(c, cx, cy, 140, '#f5c1cf');
  c.fillStyle = '#fffdf9';
  c.fillRect(cx + 70, cy - 16, 66, 32);
  circle(c, cx, cy, 92, '#fffdf9');
  circle(c, cx, cy, 76, drink);
}

function drawPlate(c, { cx, cy }) {
  circle(c, cx + 8, cy + 12, 128, '#33201a33');
  circle(c, cx, cy, 128, '#fffdf9');
  circle(c, cx, cy, 90, '#f1e6d6');
  circle(c, cx - 18, cy + 4, 48, '#f8e39a');
  circle(c, cx + 34, cy - 26, 24, '#b04a6b');
  circle(c, cx + 36, cy + 34, 20, '#a9c09b');
  c.fillStyle = '#33201a';
  c.fillRect(cx - 182, cy - 40, 12, 140); // fork
  for (const x of [-196, -182, -168]) c.fillRect(cx + x, cy - 104, 8, 60);
  c.fillRect(cx - 196, cy - 52, 36, 14);
  shape(c, [[cx + 166, cy - 104], [cx + 190, cy - 84], [cx + 190, cy + 6], [cx + 180, cy + 6], [cx + 180, cy + 100], [cx + 166, cy + 100]], '#33201a'); // knife
}

function drawPath(c, { x, y, w, h }) {
  c.strokeStyle = '#fffdf9';
  c.lineWidth = 12;
  c.setLineDash([26, 18]);
  c.beginPath();
  c.moveTo(x + 90, y + h - 90);
  c.bezierCurveTo(x + 200, y - 40, x + w - 200, y + h + 40, x + w - 90, y + 90);
  c.stroke();
  c.setLineDash([]);
  circle(c, x + 90, y + h - 90, 22, '#b04a6b');
  circle(c, x + w - 90, y + 90, 22, '#33201a');
}

function drawBag(c, { cx, cy }) {
  const bag = [[cx - 96, cy - 54], [cx + 92, cy - 58], [cx + 106, cy + 136], [cx - 104, cy + 140]];
  shape(c, bag.map(([x, y]) => [x + 9, y + 12]), '#33201a33');
  c.strokeStyle = '#33201a';
  c.lineWidth = 10;
  c.beginPath();
  c.arc(cx - 2, cy - 56, 46, Math.PI, 0);
  c.stroke();
  shape(c, bag, '#b04a6b');
  shape(c, [[cx - 99, cy + 4], [cx + 96, cy], [cx + 99, cy + 40], [cx - 101, cy + 44]], '#f5c1cf');
}

function drawStar(c, { cx, cy }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5 - Math.PI / 2 + 0.1, r = i % 2 ? 62 : 138;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });
  shape(c, points.map(([x, y]) => [x + 8, y + 12]), '#33201a33');
  shape(c, points, '#fffdf9');
  circle(c, cx, cy, 24, '#b04a6b');
}

// Types you create get a paper label with their name on it.
function drawTag(c, { cx, cy }, name) {
  const tag = [[cx - 205, cy], [cx - 160, cy - 78], [cx + 200, cy - 84], [cx + 204, cy + 76], [cx - 158, cy + 80]];
  shape(c, tag.map(([x, y]) => [x + 8, y + 12]), '#33201a33');
  shape(c, tag, '#fffdf9');
  circle(c, cx - 160, cy, 12, '#b04a6b');
  c.fillStyle = '#33201a';
  c.font = `italic 500 52px ${TITLE_FONT}`;
  drawLine(c, name, cx + 28, cy + 16, 320);
}

function drawCutout(c, type, x, y, w, h) {
  const { color, draw } = typeOf(type);
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  draw(c, { x, y, w, h, cx: x + w / 2, cy: y + h / 2 });
}

// Writes one line, ending in "…" if it is too long to fit.
function drawLine(c, text, x, y, maxWidth) {
  let line = text;
  while (line && c.measureText(line === text ? line : line + '…').width > maxWidth) line = line.slice(0, -1);
  c.fillText(line === text ? text : line + '…', x, y);
}

async function drawStrip(canvas, day) {
  // If another drawing starts on this canvas while photos load, the older one gives up.
  const turn = canvas.turn = (canvas.turn || 0) + 1;
  const photos = await Promise.all(day.stops.map(s => s.photo ? createImageBitmap(s.photo).catch(() => null) : null));
  await Promise.all([
    document.fonts.load(`500 34px ${TITLE_FONT}`),
    document.fonts.load(`italic 500 34px ${TITLE_FONT}`),
    document.fonts.load(`22px ${TEXT_FONT}`),
  ]).catch(() => {}); // offline: the fallback fonts are used
  if (canvas.turn !== turn) return;

  const { width, margin, photo, caption, footer } = STRIP;
  const inside = width - margin * 2;
  canvas.width = width;
  canvas.height = margin + Math.max(day.stops.length, 1) * (photo + caption) + footer;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fffdf9';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.textAlign = 'center';

  day.stops.forEach((stop, i) => {
    const y = margin + i * (photo + caption);
    if (photos[i]) drawPhoto(c, photos[i], margin, y, inside, photo);
    else drawCutout(c, stop.type, margin, y, inside, photo);
    c.fillStyle = '#33201a';
    c.font = `500 34px ${TITLE_FONT}`;
    drawLine(c, stop.place, width / 2, y + photo + 40, inside);
    c.font = `22px ${TEXT_FONT}`;
    drawLine(c, stop.note, width / 2, y + photo + 71, inside);
  });

  if (!day.stops.length) {
    c.fillStyle = '#f5c1cf';
    c.fillRect(margin, margin, inside, photo);
    c.fillStyle = '#33201a';
    c.font = `26px ${TEXT_FONT}`;
    c.fillText('Your first stop goes here', width / 2, margin + photo / 2);
  }

  c.fillStyle = '#b04a6b';
  c.font = `italic 500 34px ${TITLE_FONT}`;
  c.fillText(niceDate(day.date), width / 2, canvas.height - 40);
  canvas.setAttribute('aria-label', `Photobooth strip for ${niceDate(day.date)}: ${day.stops.map(s => s.place).join(', ') || 'no stops yet'}`);
}

// Opens a saved or chosen video, silent, and waits until its first frame is ready.
function openVideo(blob) {
  const video = document.createElement('video');
  video.muted = video.loop = video.playsInline = true;
  video.preload = 'auto';
  video.src = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const fail = () => { closeVideo(video); reject(new Error('This video could not be opened')); };
    const timer = setTimeout(fail, 15000);
    video.onloadeddata = () => { clearTimeout(timer); resolve(video); };
    video.onerror = () => { clearTimeout(timer); fail(); };
    video.load();
  });
}

function closeVideo(video) {
  video.onerror = null;
  video.pause();
  URL.revokeObjectURL(video.src);
  video.removeAttribute('src');
}

// Plays a day's videos inside their frames, on a strip that drawStrip has already drawn.
async function playVideos(canvas, day) {
  const c = canvas.getContext('2d');
  const { width, margin, photo, caption } = STRIP;
  const opened = await Promise.all(day.stops.map(s => s.video ? openVideo(s.video).catch(() => null) : null));
  const videos = opened.map((video, i) => ({ video, y: margin + i * (photo + caption) })).filter(v => v.video);
  let frame = 0;
  const draw = () => {
    for (const { video, y } of videos) if (video.readyState >= 2) drawPhoto(c, video, margin, y, width - margin * 2, photo);
    frame = requestAnimationFrame(draw);
  };
  const pause = () => { cancelAnimationFrame(frame); videos.forEach(v => v.video.pause()); };
  return {
    seconds: Math.max(0, ...videos.map(v => v.video.duration).filter(Number.isFinite)),
    play() { pause(); videos.forEach(v => v.video.play().catch(() => {})); draw(); },
    pause,
    close() { pause(); videos.forEach(v => closeVideo(v.video)); },
  };
}

// Records the moving strip, without sound, for one pass of the longest video (10 seconds at most).
async function recordStrip(day) {
  const canvas = document.createElement('canvas');
  await drawStrip(canvas, day);
  const player = await playVideos(canvas, day);
  try {
    const mimeType = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType, videoBitsPerSecond: 6000000 });
    const parts = [];
    recorder.ondataavailable = event => parts.push(event.data);
    const finished = new Promise((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(parts, { type: mimeType }));
      recorder.onerror = event => reject(event.error);
    });
    player.play();
    recorder.start();
    setTimeout(() => { if (recorder.state !== 'inactive') recorder.stop(); }, Math.min(player.seconds || 5, 10) * 1000);
    return await finished;
  } finally {
    player.close();
  }
}
