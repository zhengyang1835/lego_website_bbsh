// Run with Node.js: node scripts/check_background_video.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
new vm.Script(code); // Check the whole shared script, not just the controller.
const controller = code.slice(code.indexOf('function bindBackgroundVideo()'), code.indexOf('\nfunction init()'));
function setup({ mobile = false, slow = false, hidden = false, reduced = false, cached = false } = {}) {
  const jobs = new Map(), frames = [], upgrades = [], classes = new Set();
  let nextId = 0, plays = 0, cancels = 0;
  const events = target => Object.assign(target, {
    handlers: {},
    addEventListener(name, fn) { this.handlers[name] = fn; },
    dispatchEvent(event) { this.handlers[event.type]?.(event); },
    emit(type) { this.dispatchEvent({ type }); }
  });
  const photo = events({ src: 'small.webp', complete: cached, naturalWidth: cached ? 480 : 0,
    dataset: { mobilePhoto: 'medium.webp', desktopPhoto: 'large.webp' }, getAttribute() { return this.src; } });
  const video = events({ paused: true, readyState: 0, src: '',
    classList: { add: x => classes.add(x), remove: x => classes.delete(x) },
    querySelectorAll: () => [{ media: '(max-width: 760px)', dataset: { src: 'mobile.mp4' } }, { media: '', dataset: { src: 'desktop.mp4' } }],
    play() { plays++; this.paused = false; return { catch: fn => { this.reject = fn; } }; },
    pause() { this.paused = true; this.emit('pause'); },
    removeAttribute() { this.src = ''; }, load() { cancels++; }
  });
  const document = events({ hidden, querySelector: key => key === '[data-hero-photo]' ? photo : video });
  const window = events({ matchMedia: query => ({ matches: query.includes('reduced') ? reduced : mobile }),
    requestAnimationFrame: fn => frames.push(fn) });
  const context = { document, window, navigator: { connection: slow ? { saveData: true } : undefined },
    Event: class { constructor(type) { this.type = type; } },
    Image: class { constructor() { upgrades.push(this); } decode() { return Promise.resolve(); } },
    setTimeout: (fn, ms) => { jobs.set(++nextId, { fn, ms }); return nextId; }, clearTimeout: id => jobs.delete(id) };
  vm.runInNewContext(controller + ';bindBackgroundVideo()', context);
  return { photo, video, document, window, jobs, upgrades, classes,
    get plays() { return plays; }, get cancels() { return cancels; },
    flushFrames() { while (frames.length) frames.shift()(); },
    loadPhoto() { photo.naturalWidth = 480; photo.emit('load'); this.flushFrames(); },
    fire(ms) { const job = [...jobs].find(([, j]) => j.ms === ms); assert.ok(job, `Expected ${ms}ms timer`); jobs.delete(job[0]); job[1].fn(); }
  };
}
let checks = 0;
async function check(name, fn) { await fn(); checks++; console.log(`PASS ${name}`); }
await check('no video request before a photo is ready and painted', () => {
  const s = setup(); assert.equal(s.video.src, ''); assert.equal(s.plays, 0);
  s.photo.naturalWidth = 480; s.photo.emit('load'); assert.equal(s.plays, 0);
  s.flushFrames(); assert.equal(s.video.src, 'desktop.mp4'); assert.equal(s.plays, 1);
});
await check('cached photo and mobile source selection', () => {
  const s = setup({ mobile: true, cached: true }); s.flushFrames(); assert.equal(s.video.src, 'mobile.mp4');
});
await check('startup timeout cancels video but preserves photo', () => {
  const s = setup(); s.loadPhoto(); s.fire(6000); assert.equal(s.video.src, '');
  assert.equal(s.photo.src, 'small.webp'); assert.equal(s.cancels, 1);
  s.video.readyState = 3; s.video.emit('playing'); assert.equal(s.classes.has('is-playing'), false);
});
await check('buffering immediately reveals photo and can resume', () => {
  const s = setup(); s.loadPhoto(); s.video.readyState = 3; s.video.emit('playing');
  assert.ok(s.classes.has('is-playing')); s.video.emit('waiting'); assert.equal(s.classes.has('is-playing'), false);
  s.video.emit('playing'); assert.ok(s.classes.has('is-playing')); assert.equal(s.jobs.size, 0);
  s.video.emit('stalled'); s.fire(4000); assert.equal(s.video.src, ''); assert.equal(s.photo.src, 'small.webp');
});
await check('autoplay denial and media errors retain photo', () => {
  for (const type of ['reject', 'error']) {
    const s = setup(); s.loadPhoto(); type === 'reject' ? s.video.reject() : s.video.emit('error');
    assert.equal(s.video.src, ''); assert.equal(s.photo.src, 'small.webp');
  }
});
await check('save-data skips video and higher-resolution downloads', () => {
  const s = setup({ slow: true }); s.loadPhoto(); assert.equal(s.plays, 0); assert.equal(s.upgrades.length, 0);
});
await check('reduced motion skips video; sharper photo swaps only after decode', async () => {
  const s = setup({ reduced: true }); s.loadPhoto(); assert.equal(s.plays, 0);
  assert.equal(s.photo.src, 'small.webp'); assert.equal(s.upgrades[0].src, 'large.webp');
  await s.upgrades[0].onload(); assert.equal(s.photo.src, 'large.webp');
});
await check('upgrade download/decode failure keeps the loaded photo', async () => {
  const s = setup({ reduced: true }); s.loadPhoto(); assert.equal(s.photo.src, 'small.webp');
  s.upgrades[0].decode = () => Promise.reject(new Error('decode failure'));
  await s.upgrades[0].onload(); assert.equal(s.photo.src, 'small.webp');
});
await check('photo retries are bounded and restart when connection returns', () => {
  const s = setup(); s.photo.emit('error'); s.fire(1500); assert.equal(s.photo.src, 'medium.webp');
  s.photo.emit('error'); s.fire(3000); assert.equal(s.photo.src, 'small.webp?retry=2');
  s.photo.emit('error'); s.fire(4500); s.photo.emit('error'); assert.equal(s.jobs.size, 0); assert.equal(s.plays, 0);
  s.window.emit('online'); assert.equal(s.photo.src, 'small.webp'); s.loadPhoto(); assert.equal(s.plays, 1);
});
await check('hidden tab waits and resumes on visibility change', () => {
  const s = setup({ hidden: true }); s.loadPhoto(); assert.equal(s.plays, 0);
  s.document.hidden = false; s.document.emit('visibilitychange'); assert.equal(s.plays, 1);
  s.document.hidden = true; s.document.emit('visibilitychange'); assert.equal(s.jobs.size, 0);
  s.document.hidden = false; s.document.emit('visibilitychange'); s.fire(6000); assert.equal(s.video.src, '');
});
console.log(`${checks} background resilience checks passed.`);
