const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'christmas.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../../../index.html'), 'utf8');
const start = Date.parse('2026-11-30T13:00:00-03:00');

function setup({ now = start - 1000, hostname = 'blu.rwz.app', search = '',
  saved = 'off', palette = 'classic', reducedMotion = false } = {}) {
  const classes = new Set();
  const settings = new Map([['christmas', saved], ['christmasPalette', palette]]);
  const timers = new Map();
  const listeners = new Map();
  const button = {
    hidden: true, attributes: new Map(), label: { textContent: '' },
    setAttribute(name, value) { this.attributes.set(name, value); },
    querySelector() { return this.label; }
  };
  const paletteRow = { hidden: true };
  const paletteSelect = { value: 'classic' };
  const makeAsset = (name, value) => ({
    attributes: new Map([[name, value]]),
    getAttribute(key) { return this.attributes.get(key); },
    setAttribute(key, next) { this.attributes.set(key, next); }
  });
  const favicon = makeAsset('href', 'assets/icons/blu.svg');
  const aboutLogo = makeAsset('src', 'assets/icons/icon-192.png');
  let timerId = 0;
  const context = {
    Date: { now: () => now, parse: Date.parse }, URLSearchParams,
    getSetting: name => settings.get(name), setSetting: (name, value) => settings.set(name, value),
    setTimeout(fn, ms) { timers.set(++timerId, { fn, ms }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    document: {
      visibilityState: 'visible',
      body: { dataset: {}, classList: { add: name => classes.add(name), toggle(name, enabled) {
        if (enabled) classes.add(name);
        else classes.delete(name);
      }, contains: name => classes.has(name) } },
      getElementById: id => ({ christmasThemeBtn: button, christmasPaletteRow: paletteRow,
        christmasPaletteSelect: paletteSelect, bluFavicon: favicon, aboutBluLogo: aboutLogo })[id] || null,
      addEventListener(name, fn) { listeners.set(`document:${name}`, fn); }
    },
    window: {
      location: { hostname, search },
      matchMedia: () => ({ matches: reducedMotion, addEventListener() {} }),
      addEventListener(name, fn) { listeners.set(`window:${name}`, fn); }
    }
  };
  vm.runInNewContext(source, context);
  context.window.initChristmasTheme();
  return { classes, settings, timers, button, paletteRow, paletteSelect, favicon, aboutLogo,
    context, setTime(value) { now = value; },
    emit(name, event) { listeners.get(name)(event); },
    runTimer(ms) {
      const entry = [...timers].find(([, timer]) => timer.ms === ms);
      assert.ok(entry, `temporizador de ${ms} ms não encontrado`);
      timers.delete(entry[0]);
      entry[1].fn();
    } };
}

test('Natal aparece às 13h e só ativa após escolha manual', () => {
  const state = setup();
  assert.equal(state.button.hidden, true);
  assert.equal(state.classes.has('christmas-theme'), false);
  state.setTime(start);
  [...state.timers.values()][0].fn();
  assert.equal(state.button.hidden, false);
  assert.equal(state.classes.has('christmas-theme'), false);
  state.context.window.toggleChristmasTheme();
  assert.equal(state.settings.get('christmas'), 'on');
  assert.equal(state.classes.has('christmas-theme'), true);
  assert.equal(state.button.attributes.get('aria-pressed'), 'true');
  state.context.window.toggleChristmasTheme();
  assert.equal(state.classes.has('christmas-theme'), false);
});

test('preferência de Natal volta após recarregar e a prévia é só local', () => {
  const restored = setup({ now: start, saved: 'on' });
  assert.equal(restored.classes.has('christmas-theme'), true);
  restored.settings.set('christmas', 'off');
  restored.emit('document:blu:preferences-reset');
  assert.equal(restored.classes.has('christmas-theme'), false);
  const preview = setup({ hostname: 'localhost', search: '?christmas-preview=1' });
  assert.equal(preview.button.hidden, false);
  preview.context.window.toggleChristmasTheme();
  assert.equal(preview.classes.has('christmas-theme'), true);
  const publicQuery = setup({ search: '?christmas-preview=1' });
  assert.equal(publicQuery.button.hidden, true);
});

test('favicon e logo Sobre acompanham a ativação do Natal', () => {
  const state = setup({ now: start });
  state.context.window.toggleChristmasTheme();
  const christmasIcon = 'libs/events/christmas/icons/blu-christmas.svg';
  assert.equal(state.favicon.getAttribute('href'), christmasIcon);
  assert.equal(state.aboutLogo.getAttribute('src'), christmasIcon);
  state.context.window.toggleChristmasTheme();
  assert.equal(state.favicon.getAttribute('href'), 'assets/icons/blu.svg');
  assert.equal(state.aboutLogo.getAttribute('src'), 'assets/icons/icon-192.png');
});

test('sabores de Natal aparecem só com o tema ativo e persistem nas preferências', () => {
  const state = setup({ now: start, saved: 'on', palette: 'winter' });
  assert.equal(state.paletteRow.hidden, false);
  assert.equal(state.paletteSelect.value, 'winter');
  assert.equal(state.context.document.body.dataset.christmasPalette, 'winter');
  state.context.window.setChristmasPalette('christmas-tree');
  assert.equal(state.settings.get('christmasPalette'), 'christmas-tree');
  assert.equal(state.context.document.body.dataset.christmasPalette, 'christmas-tree');
  state.context.window.setChristmasPalette('invalid');
  assert.equal(state.settings.get('christmasPalette'), 'christmas-tree');
  state.context.window.toggleChristmasTheme();
  assert.equal(state.paletteRow.hidden, true);
  assert.equal(state.context.document.body.dataset.christmasPalette, undefined);
  state.context.window.setChristmasPalette('chocolate');
  assert.equal(state.settings.get('christmasPalette'), 'christmas-tree');
  state.context.window.toggleChristmasTheme();
  assert.equal(state.paletteSelect.value, 'christmas-tree');
  assert.equal(state.context.document.body.dataset.christmasPalette, 'christmas-tree');
});

test('o seletor do menu oferece a paleta Árvore de Natal', () => {
  const select = html.match(/<select id="christmasPaletteSelect"[\s\S]*?<\/select>/)?.[0];
  assert.ok(select);
  assert.match(select, /<option value="christmas-tree">Árvore de Natal<\/option>/);
  assert.doesNotMatch(select, /value="neptune"/);
  assert.match(html, /const palettes = \[[^\]]*'christmas-tree'\]/);
});

test('neve começa ao ativar, dura dois minutos e depois segue a inatividade', () => {
  const state = setup({ now: start, saved: 'on' });
  assert.equal(state.classes.has('christmas-snowing'), true);
  state.emit('document:pointermove');
  state.emit('document:pointerdown');
  assert.equal(state.timers.size, 1);
  state.runTimer(2 * 60 * 1000);
  assert.equal(state.classes.has('christmas-snowing'), false);
  state.runTimer(2 * 60 * 1000);
  assert.equal(state.classes.has('christmas-snowing'), true);
  state.emit('document:pointerdown');
  state.runTimer(60 * 1000);
  assert.equal(state.classes.has('christmas-snowing'), false);
  state.context.window.toggleChristmasTheme();
  assert.equal(state.classes.has('christmas-snowing'), false);
  assert.equal(state.timers.size, 0);
  state.context.window.toggleChristmasTheme();
  assert.equal(state.classes.has('christmas-snowing'), true);
  state.context.window.toggleChristmasTheme();
  assert.equal(state.timers.size, 0);
});

test('movimento reduzido e aba oculta impedem a neve', () => {
  const reduced = setup({ now: start, saved: 'on', reducedMotion: true });
  assert.equal(reduced.timers.size, 0);
  reduced.emit('document:pointermove');
  assert.equal(reduced.timers.size, 0);

  const hidden = setup({ now: start, saved: 'on' });
  hidden.context.document.visibilityState = 'hidden';
  hidden.emit('document:visibilitychange');
  assert.equal(hidden.timers.size, 0);
  hidden.context.document.visibilityState = 'visible';
  hidden.emit('document:visibilitychange');
  hidden.runTimer(2 * 60 * 1000);
  assert.equal(hidden.classes.has('christmas-snowing'), true);
});
