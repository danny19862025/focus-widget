'use strict';

const $ = (id) => document.getElementById(id);
const FOCUS_LENGTHS = [25, 45, 60, 15];
const BREAK_LENGTHS = [5, 10, 15];
const DAILY_GOAL = 4;
const STORE_KEY = 'focus-widget';

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };

function loadStore() {
  const defaults = { focusMin: 25, breakMin: 5, volume: 0.64, track: 0, dnd: false,
    today: { day: dayKey(), count: 0 }, streak: { count: 0, lastDay: null } };
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) return defaults;
  try {
    return { ...defaults, ...JSON.parse(raw) };
  } catch (err) {
    console.warn('Resetting unreadable widget data:', err.message);
    return defaults;
  }
}

const store = loadStore();
const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(store));
const ambience = new window.Ambience();
ambience.index = store.track;
ambience.volume = store.volume;

const timer = { mode: 'focus', total: store.focusMin * 60, left: store.focusMin * 60, endsAt: null };

function todayCount() {
  if (store.today.day !== dayKey()) store.today = { day: dayKey(), count: 0 };
  return store.today.count;
}

function visibleStreak() {
  const { count, lastDay } = store.streak;
  return lastDay === dayKey() || lastDay === yesterdayKey() ? count : 0;
}

/* Clock */
function renderClock() {
  const now = new Date();
  $('date').textContent = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  $('time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/* Focus timer */
const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const ARC_LEN = 2 * Math.PI * 50;

function renderTimer() {
  const left = Math.ceil(timer.left);
  const done = 1 - timer.left / timer.total;
  const isFocus = timer.mode === 'focus';
  $('remaining').textContent = fmt(Math.max(0, left));
  $('ofLen').textContent = `of ${Math.round(timer.total / 60)} min`;
  $('dialArc').style.strokeDasharray = `${ARC_LEN}`;
  $('dialArc').style.strokeDashoffset = `${ARC_LEN * (1 - done)}`;
  $('needle').style.transform = `rotate(${done * 360}deg)`;

  $('blockNo').textContent = `S.${String(todayCount() + (isFocus ? 1 : 0)).padStart(2, '0')}`;
  $('blockChip').textContent = isFocus ? 'deep' : 'break';

  const pill = $('pill');
  const running = timer.endsAt !== null;
  const started = timer.left < timer.total;
  pill.classList.toggle('active', running && isFocus);
  pill.classList.toggle('paused', running ? !isFocus : started);
  if (running) $('pillText').textContent = isFocus ? 'focusing · deep work' : 'on a break';
  else if (started) $('pillText').textContent = isFocus ? 'resume focus' : 'resume break';
  else $('pillText').textContent = isFocus ? 'start focus' : 'start break';
  document.title = running ? `${fmt(Math.max(0, left))} · ${isFocus ? 'focus' : 'break'}` : 'Focus widget';
}

function setMode(mode) {
  timer.mode = mode;
  timer.total = (mode === 'focus' ? store.focusMin : store.breakMin) * 60;
  timer.left = timer.total;
  timer.endsAt = null;
  renderTimer();
}

function toggleTimer() {
  if (timer.endsAt === null) timer.endsAt = Date.now() + timer.left * 1000;
  else { timer.left = (timer.endsAt - Date.now()) / 1000; timer.endsAt = null; }
  renderTimer();
}

function finishBlock() {
  const wasFocus = timer.mode === 'focus';
  if (wasFocus) {
    store.today.count = todayCount() + 1;
    if (store.streak.lastDay !== dayKey()) {
      store.streak.count = store.streak.lastDay === yesterdayKey() ? store.streak.count + 1 : 1;
      store.streak.lastDay = dayKey();
    }
    save();
    renderStreak();
  }
  if (!store.dnd) {
    ambience.chime();
    new Notification(wasFocus ? 'Focus block done' : 'Break over', {
      body: wasFocus ? `Block ${store.today.count} logged. Take ${store.breakMin} minutes.` : 'Ready for the next block.',
      silent: true,
    });
  }
  setMode(wasFocus ? 'break' : 'focus');
}

function tick() {
  if (timer.endsAt !== null) {
    timer.left = (timer.endsAt - Date.now()) / 1000;
    if (timer.left <= 0) finishBlock();
    else renderTimer();
  }
  renderClock();
}

function cycleLength() {
  if (timer.endsAt !== null || timer.left < timer.total) return;
  const key = timer.mode === 'focus' ? 'focusMin' : 'breakMin';
  const list = timer.mode === 'focus' ? FOCUS_LENGTHS : BREAK_LENGTHS;
  store[key] = list[(list.indexOf(store[key]) + 1) % list.length];
  save();
  setMode(timer.mode);
}

function addFiveMinutes() {
  timer.total += 300;
  timer.left += 300;
  if (timer.endsAt !== null) timer.endsAt += 300_000;
  renderTimer();
}

/* Ambience player: two blobs under an SVG goo filter merge and split with the sound level */
let blobFrame = 0;
function animateBlobs(t) {
  const lvl = ambience.level();
  const s = t / 1000;
  const a = $('blobA'), b = $('blobB');
  a.setAttribute('cx', 44 + Math.sin(s * 0.9) * 8);
  a.setAttribute('cy', 56 + Math.cos(s * 0.7) * 6);
  a.setAttribute('r', 19 + lvl * 7);
  b.setAttribute('cx', 58 + Math.cos(s * 1.3) * 22);
  b.setAttribute('cy', 44 + Math.sin(s * 1.1) * 20);
  b.setAttribute('r', 12 + lvl * 9);
  blobFrame = ambience.playing && !document.hidden ? requestAnimationFrame(animateBlobs) : 0;
}

function renderPlayer() {
  $('trackName').textContent = ambience.trackLabel;
  $('live').classList.toggle('on', ambience.playing);
  $('playTrack').title = ambience.playing ? 'Pause ambience' : 'Play ambience';
  $('playIcon').innerHTML = ambience.playing
    ? '<path d="M9 6v12M15 6v12"/>'
    : '<path d="M8 6l10 6-10 6z"/>';
  if (ambience.playing && !blobFrame) blobFrame = requestAnimationFrame(animateBlobs);
}

async function togglePlayback() {
  if (ambience.playing) ambience.pause();
  else await ambience.play();
  renderPlayer();
}

async function stepTrack(direction) {
  await ambience.step(direction);
  store.track = ambience.index;
  save();
  renderPlayer();
}

/* Volume tube */
function renderVolume() {
  const pct = Math.round(store.volume * 100);
  $('volPct').textContent = `${pct}%`;
  $('tube').setAttribute('aria-valuenow', pct);
  $('fill').style.height = `calc(${pct}% - ${pct ? 10 * pct / 100 : 0}px)`;
}

function setVolume(v) {
  store.volume = Math.min(1, Math.max(0, v));
  ambience.setVolume(store.volume);
  renderVolume();
}

function bindTube() {
  const tube = $('tube');
  const fromPointer = (e) => {
    const r = tube.getBoundingClientRect();
    setVolume(1 - (e.clientY - r.top) / r.height);
  };
  tube.addEventListener('pointerdown', (e) => { tube.setPointerCapture(e.pointerId); fromPointer(e); });
  tube.addEventListener('pointermove', (e) => { if (tube.hasPointerCapture(e.pointerId)) fromPointer(e); });
  tube.addEventListener('pointerup', save);
  tube.addEventListener('wheel', (e) => { setVolume(store.volume - Math.sign(e.deltaY) * 0.05); save(); });
  tube.addEventListener('keydown', (e) => {
    const step = { ArrowUp: 0.05, ArrowDown: -0.05 }[e.key];
    if (step) { e.preventDefault(); setVolume(store.volume + step); save(); }
  });
}

/* Breathing: 4-7-8 */
const PHASES = [['inhale', 4, 1], ['hold', 7, 1], ['exhale', 8, 0.55]];
const CYCLES = 4;
let breathTimer = null;

function stopBreathing(message = 'tap to start') {
  clearTimeout(breathTimer);
  breathTimer = null;
  $('orb').style.transitionDuration = '1s';
  $('orb').style.transform = 'scale(.55)';
  $('breathPhase').textContent = message;
  $('breathCycle').textContent = `${CYCLES} cycles`;
}

function runPhase(cycle, phase) {
  if (cycle >= CYCLES) { stopBreathing('well done'); return; }
  const [name, seconds, scale] = PHASES[phase];
  $('breathPhase').textContent = name;
  $('breathCycle').textContent = `cycle ${cycle + 1} of ${CYCLES}`;
  $('orb').style.transitionDuration = `${seconds}s`;
  $('orb').style.transform = `scale(${scale})`;
  const next = phase + 1 === PHASES.length ? [cycle + 1, 0] : [cycle, phase + 1];
  breathTimer = setTimeout(() => runPhase(...next), seconds * 1000);
}

/* Do not disturb + streak */
function renderDnd() {
  $('dnd').setAttribute('aria-checked', String(store.dnd));
}

const RING_LEN = 2 * Math.PI * 25;
function renderStreak() {
  $('streakNum').textContent = visibleStreak();
  const progress = Math.min(1, todayCount() / DAILY_GOAL);
  $('ringArc').style.strokeDasharray = `${RING_LEN}`;
  $('ringArc').style.strokeDashoffset = `${RING_LEN * (1 - progress)}`;
  $('ringArc').style.opacity = progress ? '1' : '0';
}

/* Window controls */
async function bindWindow() {
  const pin = $('pin');
  if (!window.desktop) { pin.hidden = true; $('hide').hidden = true; return; }
  const show = (pinned) => pin.setAttribute('aria-pressed', String(pinned));
  show(await window.desktop.getPinned());
  window.desktop.onPinnedChanged(show);
  pin.addEventListener('click', () => window.desktop.setPinned(pin.getAttribute('aria-pressed') !== 'true'));
  $('hide').addEventListener('click', () => window.desktop.hide());
}

function bind() {
  $('pill').addEventListener('click', toggleTimer);
  $('plus').addEventListener('click', addFiveMinutes);
  $('dial').addEventListener('click', cycleLength);
  $('reset').addEventListener('click', () => setMode(timer.mode));
  $('skip').addEventListener('click', () => setMode(timer.mode === 'focus' ? 'break' : 'focus'));
  $('playTrack').addEventListener('click', togglePlayback);
  $('prevTrack').addEventListener('click', () => stepTrack(-1));
  $('nextTrack').addEventListener('click', () => stepTrack(1));
  $('breathe').addEventListener('click', () => (breathTimer ? stopBreathing() : runPhase(0, 0)));
  $('dnd').addEventListener('click', () => {
    store.dnd = !store.dnd;
    save();
    const toggle = $('dnd');
    toggle.classList.remove('melt');
    void toggle.offsetWidth; // restart the melt animation
    toggle.classList.add('melt');
    renderDnd();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ambience.playing && !blobFrame) blobFrame = requestAnimationFrame(animateBlobs);
  });
  bindTube();
  bindWindow();
}

bind();
renderClock();
renderTimer();
renderPlayer();
renderVolume();
renderDnd();
renderStreak();
setInterval(tick, 250);
