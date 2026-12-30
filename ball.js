// Ask the 8 ball. Distances are in the ball's own units: its radius, R, is always 180.

const ANSWERS = [
  // The classics: 10 yes, 5 unsure, 5 no
  'It is certain', 'It is decidedly so', 'Without a doubt', 'Yes, definitely', 'You may rely on it',
  'As I see it, yes', 'Most likely', 'Outlook good', 'Yes', 'Signs point to yes',
  'Reply hazy, try again', 'Ask again later', 'Better not tell you now', 'Cannot predict now', 'Concentrate and ask again',
  "Don't count on it", 'My reply is no', 'My sources say no', 'Outlook not so good', 'Very doubtful',
  // Our own: 10 yes, 4 unsure, 5 no
  'Obviously, yes', 'Go for it', 'Yes, but act surprised', 'Big yes energy', 'Do it for the plot',
  'Even your ex says yes', 'Yes, and tell everyone', 'Bet on it', 'Finally, a yes', 'Yes, you legend',
  'Ask your mum', 'Flip a coin instead', 'Put your phone away', 'You already know',
  'Absolutely not', 'Nice try, but no', 'Not in this lifetime', 'No, go to bed', 'Let it go bro'
];

const R = 180;
const FLIGHT = 2300;                   // how long a shake lasts, in ms
const EIGHT_R = 90, SCREEN_R = 102.6;  // the radius of each face

const $ = id => document.getElementById(id);
const stage = $('stage'), ball = $('ball'), screen8 = $('screen'), say = $('say'), question = $('question');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- The display in the ball ---------- */

const TYPE = '"League Spartan", "Century Gothic", sans-serif';
const pen = document.createElement('canvas').getContext('2d');

// Every way to break the words into lines.
function breaks(words) {
  const all = [];
  for (let m = 0; m < 2 ** (words.length - 1); m++) {
    const lines = [words[0]];
    for (let i = 1; i < words.length; i++)
      if (m >> (i - 1) & 1) lines.push(words[i]); else lines[lines.length - 1] += ' ' + words[i];
    all.push(lines);
  }
  return all;
}

// The line break that allows the largest type inside a circle of radius 1.
const fits = new Map();
function fit(text) {
  if (fits.has(text)) return fits.get(text);
  pen.font = `600 100px ${TYPE}`;
  let best = {size: 0};
  for (const lines of breaks(text.toUpperCase().split(' '))) {
    const w = lines.map(l => pen.measureText(l).width / 100), n = lines.length;
    for (let size = n === 1 ? .85 : .54; size > best.size; size -= .005)
      if (w.every((v, i) => Math.hypot(v * size / 2, (Math.abs(i - (n - 1) / 2) * .98 + .36) * size) <= 1)) { best = {size, lines}; break; }
  }
  fits.set(text, best);
  return best;
}

// Draw the display into a square of the given width. power runs from 0, off, to 1, fully lit.
function drawScreen(ctx, width, text, power) {
  const c = width / 2, rim = c * .985, glass = c * .885;
  const circle = r => { ctx.beginPath(); ctx.arc(c, c, r, 0, 7); };
  const fade = (x0, y0, x1, y1, ...stops) => {
    const g = ctx.createLinearGradient(c + x0 * c, c + y0 * c, c + x1 * c, c + y1 * c);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  };
  const glow = (x, y, r0, r1, ...stops) => {
    const g = ctx.createRadialGradient(c + x * c, c + y * c, r0 * c, c + x * c, c + y * c, r1 * c);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  };
  ctx.clearRect(0, 0, width, width);

  // A machined ring, lit from the window at the top left and by the green light on the right.
  circle(rim);
  ctx.fillStyle = fade(-.7, -.7, .7, .7, [0, '#7f8b8f'], [.22, '#2a3134'], [.55, '#0c1012'], [.82, '#0f3b3c'], [1, '#2f9d98']);
  ctx.fill();
  circle(rim * .965);
  ctx.fillStyle = fade(-.7, -.7, .7, .7, [0, '#0a0d0e'], [.5, '#15191b'], [1, '#2b3638']);
  ctx.fill();
  circle(glass * 1.02);
  ctx.fillStyle = '#000';
  ctx.fill();

  ctx.save();
  circle(glass);
  ctx.clip();
  ctx.fillStyle = '#010506';
  ctx.fillRect(0, 0, width, width);

  // The lit panel and its words, then the gaps between pixels taken out of both.
  if (power > 0) {
    const lit = document.createElement('canvas');
    lit.width = lit.height = width;
    const p = lit.getContext('2d');
    const back = p.createRadialGradient(c, c, 0, c, c, glass);
    back.addColorStop(0, '#0c4a50'); back.addColorStop(.6, '#07313a'); back.addColorStop(1, '#03171d');
    p.fillStyle = back;
    p.fillRect(0, 0, width, width);
    const {size, lines} = fit(text), px = size * glass * .82;
    p.font = `600 ${px}px ${TYPE}`;
    p.textAlign = 'center';
    p.textBaseline = 'alphabetic';
    const tall = p.measureText('H').actualBoundingBoxAscent;
    const write = () => lines.forEach((l, i) => p.fillText(l, c, c + (i - (lines.length - 1) / 2) * px * .98 + tall / 2));
    p.shadowColor = '#35e0d0'; p.shadowBlur = px * .55; p.fillStyle = '#8ff5ea'; write();
    p.shadowBlur = px * .14; p.fillStyle = '#effffd'; write();
    p.shadowBlur = 0;
    const pitch = Math.max(3, Math.round(width / 150));
    p.globalCompositeOperation = 'destination-out';
    p.fillStyle = 'rgba(0,0,0,.3)';
    const gap = Math.max(1, pitch * .26);
    for (let i = 0; i < width; i += pitch) { p.fillRect(i, 0, gap, width); p.fillRect(0, i, width, gap); }
    ctx.globalAlpha = power > .3 && power < .42 ? power * .35 : power;   // one flicker as it comes on
    ctx.drawImage(lit, 0, 0);
    ctx.globalAlpha = 1;
  }

  // Set back under curved glass: shadow from the ring, then the room reflected in it.
  ctx.fillStyle = glow(.05, .07, .5, .93, [0, 'rgba(0,0,0,0)'], [.7, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,.9)']);
  ctx.fillRect(0, 0, width, width);
  ctx.beginPath();
  ctx.arc(c, c, glass * .95, Math.PI * .93, Math.PI * 1.72);
  ctx.quadraticCurveTo(c - glass * .12, c - glass * .5, c - glass * .93, c + glass * .21);
  ctx.closePath();
  ctx.fillStyle = fade(-.62, -.62, -.12, -.12, [0, 'rgba(225,240,255,.34)'], [.55, 'rgba(210,235,250,.09)'], [1, 'rgba(210,235,250,.02)']);
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.lineWidth = c * .022;
  ctx.strokeStyle = fade(.9, -.42, .55, .78, [0, 'rgba(90,240,225,0)'], [.45, 'rgba(110,245,230,.5)'], [1, 'rgba(90,240,225,0)']);
  ctx.shadowColor = '#3ff0de';
  ctx.shadowBlur = c * .07;
  ctx.beginPath();
  ctx.arc(c, c, glass * .945, -.16 * Math.PI, .34 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/* ---------- Turning the ball in 3D ---------- */

// Which way up the ball is, as a quaternion [w, x, y, z]. Screen axes: x right, y down, z towards you.
const EIGHT = [1, 0, 0, 0];            // the 8 faces you
const WINDOW = [0, 1, 0, 0];           // half a turn about x: the window faces you

const times = ([a, b, c, d], [e, f, g, h]) => [
  a * e - b * f - c * g - d * h, a * f + b * e + c * h - d * g,
  a * g - b * h + c * e + d * f, a * h + b * g - c * f + d * e];
const unit = q => { const n = Math.hypot(...q); return q.map(v => v / n); };

// Turn the ball so that the side facing you moves by (dx, dy), as if a finger rolled it.
function roll(q, dx, dy) {
  const far = Math.hypot(dx, dy);
  if (far < 1e-6) return q;
  const half = far / R / 2, k = Math.sin(half) / far;
  return unit(times([Math.cos(half), -dy * k, dx * k, 0], q));
}

const angleTo = (q, goal) => 2 * Math.acos(Math.min(1, Math.abs(q.reduce((n, v, i) => n + v * goal[i], 0))));

// Go a fraction f of the way from q to goal, the short way round.
function turnTo(q, goal, f) {
  const half = angleTo(q, goal) / 2;
  if (half < 1e-4) return goal;
  const side = q.reduce((n, v, i) => n + v * goal[i], 0) < 0 ? -1 : 1;
  const a = Math.sin((1 - f) * half) / Math.sin(half), b = side * Math.sin(f * half) / Math.sin(half);
  return unit(q.map((v, i) => a * v + b * goal[i]));
}

// Place a face of radius r on the ball, where the ball's turn puts it.
function stick(el, r, [w, x, y, z]) {
  const out = 1 - 2 * (x * x + y * y);   // how squarely it faces you
  const deep = Math.sqrt(R ** 2 - r ** 2) / unitsPerPx;
  el.style.visibility = out > .01 ? '' : 'hidden';
  el.style.transform = `matrix(${[
    1 - 2 * (y * y + z * z), 2 * (x * y + w * z),
    2 * (x * y - w * z), 1 - 2 * (x * x + z * z),
    deep * 2 * (x * z + w * y), deep * 2 * (y * z - w * x)].map(v => v.toFixed(4)).join()})`;
}

/* ---------- Sound ---------- */

let audio, master, hiss, loud = true, lastKnock = 0;

// Browsers only allow sound after a tap or key press, so this is called from those.
function unlock() {
  if (!loud || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.gain.value = .45;
    master.connect(audio.destination);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state !== 'running') audio.resume().catch(() => {});
}

// One note sliding from hz to end, or a swish of noise doing the same. pan runs from -1, left, to 1, right.
function play(hz, end, volume, length, pan, swish = false) {
  if (audio?.state !== 'running' || !loud) return;
  const t = audio.currentTime, gain = audio.createGain(), side = audio.createStereoPanner();
  const source = swish ? audio.createBufferSource() : audio.createOscillator();
  const tone = swish ? audio.createBiquadFilter() : source;
  if (swish) { source.buffer = hiss; source.connect(tone); tone.type = 'bandpass'; tone.Q.value = .72; }
  tone.frequency.setValueAtTime(hz, t);
  tone.frequency.exponentialRampToValueAtTime(end, t + length * .75);
  side.pan.value = Math.max(-.8, Math.min(.8, pan));
  tone.connect(gain).connect(side).connect(master);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + (swish ? .053 : .006));
  gain.gain.exponentialRampToValueAtTime(.0001, t + length);
  source.start(t);
  source.stop(t + length);
}
const whoosh = pan => play(380 + Math.random() * 300, 145, .3, .5, pan, true);
function knock(pan) {
  const now = performance.now();
  if (now - lastKnock < 60) return;
  lastKnock = now;
  play(168 + Math.random() * 30, 74, .32, .16, pan);
  play(900, 420, .06, .07, pan);
  whoosh(-pan);
}
function chime() {
  play(720, 715, .11, 1.2, 0);
  play(1742, 1730, .03, .65, .15);
}

$('sound').addEventListener('click', () => {
  loud = !loud;
  $('sound').setAttribute('aria-pressed', loud);
  unlock();
});

/* ---------- Motion ---------- */

// Position, speed, size (nearer is bigger), which way up, and how brightly the display is lit.
const s = {x: 0, y: 0, vx: 0, vy: 0, size: 1, q: EIGHT, power: 0};
let mode = 'rest';                     // rest, held, flying, settling, answered
let answeredAt = -Infinity, launched = 0, until = 0, answer = null, asked = '', hold = null, last = performance.now();
let unitsPerPx = 1, stale = true;

function measure() {
  unitsPerPx = 2 * R / stage.clientWidth;
  screen8.width = screen8.height = Math.round(screen8.clientWidth * Math.min(3, devicePixelRatio || 1));
  stale = true;
}
new ResizeObserver(measure).observe(stage);

// The edges of the screen, measured from the ball's resting place.
function walls() {
  const box = stage.getBoundingClientRect(), k = unitsPerPx;
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  return {left: -x * k, right: (document.documentElement.clientWidth - x) * k, top: -y * k, bottom: (innerHeight - y) * k};
}

function draw() {
  ball.style.transform = `translate3d(${s.x / unitsPerPx}px,${s.y / unitsPerPx}px,0) scale(${s.size})`;
  stick($('eight'), EIGHT_R, s.q);
  stick(screen8, SCREEN_R, times(s.q, WINDOW));
  if (stale) { drawScreen(screen8.getContext('2d'), screen8.width, answer || '', s.power); stale = false; }
}

// Fly about the screen, bouncing off its four edges while swinging towards you and away.
function fly(now, dt) {
  const w = walls(), wide = w.right - w.left, high = w.bottom - w.top;
  const biggest = Math.min(1.25, .94 * Math.min(wide, high) / (2 * R));
  const swing = .5 - .5 * Math.cos((now - launched) / 1150 * 2 * Math.PI);   // 0 far, 1 near
  s.size += (biggest * (.5 + .5 * swing) - s.size) * Math.min(1, dt * 9);

  const reach = R * s.size, x = s.x, y = s.y;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // Fast enough to reach every edge, whatever the shape of the screen.
  const across = Math.max(wide - 1.4 * R, 200) / .5, down = Math.max(high - 1.4 * R, 200) / .62;
  const bounce = speed => speed * (.9 + Math.random() * .25);
  if (s.x < w.left + reach) { s.x = w.left + reach; s.vx = bounce(across); knock(-.7); }
  else if (s.x > w.right - reach) { s.x = w.right - reach; s.vx = -bounce(across); knock(.7); }
  if (s.y < w.top + reach) { s.y = w.top + reach; s.vy = bounce(down); knock(s.x / 400); }
  else if (s.y > w.bottom - reach) { s.y = w.bottom - reach; s.vy = -bounce(down); knock(s.x / 400); }
  s.q = roll(s.q, (s.x - x) / s.size, (s.y - y) / s.size);
}

// Spring back to the middle, turning to show the right side.
function goHome(dt, side) {
  s.vx += (-s.x * 170 - s.vx * 21) * dt;
  s.vy += (-s.y * 170 - s.vy * 21) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.size += (1 - s.size) * Math.min(1, dt * 7);
  s.q = turnTo(s.q, side, 1 - Math.exp(-dt * 7));
}

function step(now) {
  const dt = Math.min((now - last) / 1000, .033);
  last = now;

  if (mode === 'flying') {
    if (now > until) mode = 'settling';
    else fly(now, dt);
  } else if (mode !== 'held') {
    goHome(dt, mode === 'rest' ? EIGHT : WINDOW);
    if (mode === 'settling' && angleTo(s.q, WINDOW) < .05 && Math.hypot(s.x, s.y) < 6) reveal();
  }

  const on = mode === 'answered' || (mode === 'held' && hold?.was === 'answered');
  const power = calm.matches ? +on : Math.max(0, Math.min(1, s.power + dt * (on ? 1.8 : -5)));
  if (power !== s.power) { s.power = power; stale = true; }

  draw();
  requestAnimationFrame(step);
}

/* ---------- Asking ---------- */

// Send the ball flying, in the direction it was thrown if it was.
function shake(vx = 0, vy = 0) {
  if (mode === 'flying' || mode === 'settling') return;
  offer(false);
  whoosh(Math.sign(vx) * .4);
  if (calm.matches) { s.q = WINDOW; return reveal(); }
  say.textContent = 'Shaking…';
  mode = 'flying';
  launched = performance.now();
  until = launched + FLIGHT;
  const w = walls();
  s.vx = (vx ? Math.sign(vx) : Math.random() < .5 ? -1 : 1) * Math.max(Math.abs(vx), (w.right - w.left) * 1.6);
  s.vy = (vy ? Math.sign(vy) : -1) * Math.max(Math.abs(vy), (w.bottom - w.top) * 1.5);
}

function show(text, about) {
  answer = text;
  asked = about;
  stale = true;
  const b = document.createElement('b');
  b.textContent = text + '.';
  say.replaceChildren(...(asked ? [asked, b] : [b]));
  offer(true);
}

function reveal() {
  let next;
  do next = ANSWERS[Math.floor(Math.random() * ANSWERS.length)]; while (next === answer);
  mode = 'answered';
  chime();
  answeredAt = performance.now();
  show(next, question.value.trim());
}

$('ask').addEventListener('submit', e => { e.preventDefault(); question.blur(); unlock(); shake(); });

/* Pick the ball up, move it anywhere and let go to throw it. A tap shakes it for you. */
ball.addEventListener('pointerdown', e => {
  if (hold || mode === 'flying' || mode === 'settling') return;
  ball.setPointerCapture(e.pointerId);
  ball.classList.add('held');
  hold = {id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, vx: 0, vy: 0, far: 0, was: mode};
});
ball.addEventListener('pointermove', e => {
  if (!hold || e.pointerId !== hold.id) return;
  const w = walls(), dx = (e.clientX - hold.x) * unitsPerPx, dy = (e.clientY - hold.y) * unitsPerPx;
  const dt = Math.max(e.timeStamp - hold.at, 4) / 1000;
  Object.assign(hold, {x: e.clientX, y: e.clientY, at: e.timeStamp, far: hold.far + Math.hypot(dx, dy)});
  hold.vx += (dx / dt - hold.vx) * .4;
  hold.vy += (dy / dt - hold.vy) * .4;
  if (calm.matches || hold.far < 10) return;
  mode = 'held';
  s.vx = s.vy = 0;
  const reach = R * s.size, within = (v, a, b) => Math.max(a, Math.min(b, v));
  s.x = within(s.x + dx, w.left + reach, w.right - reach);
  s.y = within(s.y + dy, w.top + reach, w.bottom - reach);
  s.q = roll(s.q, dx, dy);
});
function drop(e) {
  if (!hold || e.pointerId !== hold.id) return;
  const {far, vx, vy, was} = hold;
  hold = null;
  ball.classList.remove('held');
  if (e.type === 'pointercancel' && far < 10) return;
  if (far < 10 || calm.matches) return shake();
  mode = was;
  if (far > 300) return shake(vx, vy);
  // Not much of a throw: it rolls back to how it was.
  if (was === 'rest') say.textContent = 'Harder than that. Give it a proper throw.';
}
ball.addEventListener('pointerup', drop);
ball.addEventListener('pointercancel', drop);

addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || e.target.closest('input, button')) return;
  e.preventDefault();
  unlock();
  shake();
});
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, unlock);   // before any phone shake

/* ---------- Sharing an answer as a picture ---------- */

// Phones open their share sheet (WhatsApp, Save Image and so on); browsers without one offer a download instead.
const canShare = navigator.canShare?.({files: [new File([''], 'test.png', {type: 'image/png'})]});
let picture = null;                    // the latest answer as an image file, ready to share

function offer(on) {
  $('share').hidden = !(on && canShare);
  $('save').hidden = !on || canShare;
  picture = on ? drawResult() : null;
  picture?.catch(() => {});            // reported when the button is pressed
}

// Break text into lines no wider than max, at the pen's current font.
function wrap(ctx, text, max) {
  const lines = [''];
  for (let word of text.split(/\s+/)) {
    // A word too long for a line of its own is cut wherever it has to be.
    while (word.length > 1 && ctx.measureText(word).width > max) {
      let n = word.length - 1;
      while (n > 1 && ctx.measureText(word.slice(0, n)).width > max) n--;
      if (lines.at(-1)) lines.push('');
      lines[lines.length - 1] = word.slice(0, n);
      lines.push('');
      word = word.slice(n);
    }
    const longer = (lines.at(-1) + ' ' + word).trim();
    if (!lines.at(-1) || ctx.measureText(longer).width <= max) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

// Draw the question and the ball as a 1080 x 1350 picture, the 4:5 shape phones and chat apps show uncropped.
async function drawResult() {
  const W = 1080, H = 1350, X = W / 2, Y = 765, BALL = 800;
  const text = answer, about = asked;
  await Promise.all([document.fonts.ready, $('gloss').decode()]);

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const disc = (r, fill) => { ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
  const back = ctx.createRadialGradient(X, Y, 0, X, Y, 1000);
  [[0, '#0d444b'], [.4, '#072a32'], [.72, '#04161d'], [1, '#020b10']].forEach(([at, c]) => back.addColorStop(at, c));
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eefaf8';

  // The question, as large as fits above the ball. With no question, the title goes there.
  if (about) {
    let size = 72, lines;
    for (; size > 14; size -= 2) {
      ctx.font = `700 ${size}px "DM Sans", system-ui, sans-serif`;
      lines = wrap(ctx, about, 920);
      if (lines.length * size * 1.2 <= 250) break;
    }
    lines.forEach((l, i) => ctx.fillText(l, X, 200 + (i - (lines.length - 1) / 2) * size * 1.2 + size * .35));
  } else {
    ctx.font = `500 112px ${TYPE}`;
    ctx.fillText('ASK THE 8 BALL', X, 235, 940);
  }

  disc(BALL / 2 - 1, '#000');
  const face = document.createElement('canvas');
  face.width = face.height = Math.round(BALL * SCREEN_R / R);
  drawScreen(face.getContext('2d'), face.width, text, 1);
  ctx.drawImage(face, X - face.width / 2, Y - face.width / 2);
  const limb = ctx.createRadialGradient(X, Y, 0, X, Y, BALL / 2);
  [[.58, '#0000'], [.9, '#0009'], [1, '#000c']].forEach(([at, c]) => limb.addColorStop(at, c));
  disc(BALL / 2 - 1, limb);
  ctx.drawImage($('gloss'), X - BALL / 2, Y - BALL / 2, BALL, BALL);

  // Where to find it.
  ctx.fillStyle = '#b4cdd0';
  ctx.font = '500 38px "DM Sans", system-ui, sans-serif';
  ctx.fillText('ask-the-8-ball.vercel.app', X, 1268);

  const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('No picture');
  return new File([blob], 'ask-the-8-ball.png', {type: 'image/png'});
}

const sorry = () => { say.textContent = "That didn't work. Shake again for a new picture."; };
$('share').addEventListener('click', async () => {
  try { await navigator.share({files: [await picture]}); }
  catch (e) { if (e.name !== 'AbortError') sorry(); }   // AbortError: they closed the share sheet
});
$('save').addEventListener('click', async () => {
  try {
    const file = await picture, link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } catch { sorry(); }
});

/* ---------- Shaking the phone itself ---------- */

const FORCE = 12;                      // m/s² beyond gravity that counts as a jolt
const motion = $('motion');
let jolts = [], pull = null, sensing = false;

function feel(e) {
  let {x, y, z} = e.acceleration ?? {};
  if (x == null) {
    // No gravity-free reading on this phone, so subtract a slow average instead.
    const g = e.accelerationIncludingGravity;
    if (g?.x == null) return;
    pull ??= {x: g.x, y: g.y, z: g.z};
    for (const k of ['x', 'y', 'z']) pull[k] += (g[k] - pull[k]) * .1;
    x = g.x - pull.x; y = g.y - pull.y; z = g.z - pull.z;
  }
  if (!sensing) {
    sensing = true;
    motion.hidden = true;
    if (mode === 'rest') say.textContent = 'Think of a yes or no question, then shake your phone.';
  }
  // How hard the phone pushes the ball, along the screen whichever way round it is held.
  const turn = (window.screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
  const push = v => Math.max(-2600, Math.min(2600, v * 90));
  const vx = push(-x * Math.cos(turn) + y * Math.sin(turn)), vy = push(y * Math.cos(turn) + x * Math.sin(turn));
  const now = performance.now();
  if (Math.hypot(x, y, z) < FORCE || now - (jolts.at(-1) ?? -Infinity) < 80) return;
  jolts = [...jolts.filter(t => now - t < 900), now];
  if (mode === 'flying') {              // keep going while you do
    until = Math.max(until, now + 450);
    s.vx = push((s.vx + vx) / 90);
    s.vy = push((s.vy + vy) / 90);
    return;
  }
  // Three jolts make a shake. The pause stops the end of one shake from starting another.
  if (jolts.length < 3 || hold || mode === 'settling' || now - answeredAt < 1500) return;
  jolts = [];
  question.blur();
  shake(vx, vy);
}

if ('DeviceMotionEvent' in window) {
  addEventListener('devicemotion', feel);
  // iPhones stay silent until you tap to allow it. Other phones have usually reported in by now.
  if (DeviceMotionEvent.requestPermission && matchMedia('(pointer: coarse)').matches)
    setTimeout(() => { motion.hidden = sensing; }, 700);
  motion.addEventListener('click', async () => {
    const reply = await DeviceMotionEvent.requestPermission().catch(() => 'denied');
    if (reply === 'granted') {
      motion.hidden = true;
      removeEventListener('devicemotion', feel);
      addEventListener('devicemotion', feel);
    } else say.textContent = 'Motion is blocked. Close this tab, open the page again and choose Allow.';
  });
}

document.fonts.ready.then(() => { fits.clear(); stale = true; });   // measure again with the real type
measure();
requestAnimationFrame(step);
