const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scripts = ['christmas-tree.js', 'christmas-silent-night.js', 'christmas-chocolate.js', 'christmas.js']
  .map(filename => ({ filename, source: fs.readFileSync(path.join(__dirname, filename), 'utf8') }));
const html = fs.readFileSync(path.join(__dirname, '../../../index.html'), 'utf8');
const start = Date.parse('2026-11-30T13:00:00-03:00');

function setup({ now = start - 1000, hostname = 'blu.rwz.app', search = '',
  saved = 'off', palette = 'classic', reducedMotion = false, frostButtonCount = 0 } = {}) {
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
  let tree = null;
  let blizzard = null;
  let cup = null;
  let stars = null;
  let shootingStar = null;
  let notificationRect = null;
  let notificationChanged = null;
  const notificationArea = {
    querySelector: () => notificationRect ? {} : null,
    getBoundingClientRect: () => notificationRect
  };
  const frostButtons = Array.from({ length: frostButtonCount }, (_, index) => {
    const states = new Set();
    const sectionStates = new Set();
    const section = { classList: { contains: name => sectionStates.has(name),
      add: name => sectionStates.add(name), remove: name => sectionStates.delete(name) } };
    return {
      dataset: { id: `frost-${index}` }, isConnected: true,
      section,
      classList: {
        add: name => states.add(name), remove: name => states.delete(name),
        contains: name => states.has(name)
      },
      closest: () => section,
      getClientRects: () => [{}],
      getBoundingClientRect: () => ({ top: 120, bottom: 160, left: 20, right: 160 }),
      querySelector: () => ({ disabled: false })
    };
  });
  const makeBlizzard = () => {
    const states = new Set();
    const context = {
      scratches: 0,
      setTransform() {}, fillRect() { if (this.globalCompositeOperation === 'destination-out') this.scratches++; },
      createRadialGradient() { return { addColorStop() {} }; }
    };
    return {
      width: 0, height: 0, context,
      style: { maskImage: '', webkitMaskImage: '', setProperty(name, value) { this[name] = value; } },
      setAttribute() {}, getContext: () => context,
      classList: { add: name => states.add(name), remove: name => states.delete(name),
        contains: name => states.has(name) },
      remove() { blizzard = null; }
    };
  };
  const makeTree = () => {
    const classes = new Set();
    const lights = Array.from({ length: 8 }, () => {
      const states = new Set();
      return { classList: {
        toggle(name, enabled) { if (enabled) states.add(name); else states.delete(name); },
        contains: name => states.has(name)
      } };
    });
    return {
      id: '', className: '', innerHTML: '', lights, style: { bottom: '' },
      getBoundingClientRect: () => ({ height: 92 }),
      setAttribute() {},
      classList: {
        remove(name) { classes.delete(name); },
        toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
        contains: name => classes.has(name)
      },
      querySelectorAll: () => lights,
      remove() { tree = null; }
    };
  };
  const makeCup = () => {
    const states = new Set();
    const handlers = new Map();
    const puffs = Array.from({ length: 5 }, () => {
      const classes = new Set();
      return { classList: {
        add: name => classes.add(name), remove: name => classes.delete(name),
        contains: name => classes.has(name)
      } };
    });
    return {
      id: '', className: '', innerHTML: '', style: { bottom: '' }, puffs,
      querySelectorAll: selector => selector === '.christmas-cup-puff' ? puffs : [],
      getBoundingClientRect() {
        const bottom = Number.parseInt(this.style.bottom, 10) || 16;
        return { left: states.has('opposite-side') ? 22 : 1108,
          top: 800 - bottom - 75, width: 70, height: 75 };
      },
      classList: { add: name => states.add(name), remove: name => states.delete(name),
        toggle(name, enabled) { if (enabled) states.add(name); else states.delete(name); },
        contains: name => states.has(name) },
      setAttribute() {}, addEventListener(name, handler) { handlers.set(name, handler); },
      click() { handlers.get('click')?.(); }, remove() { cup = null; }
    };
  };
  const makeStars = () => ({
    id: '', className: '', innerHTML: '',
    setAttribute() {}, remove() { stars = null; }
  });
  const makeShootingStar = () => ({
    id: '', className: '', style: { left: '', top: '' },
    setAttribute() {}, remove() { shootingStar = null; }
  });
  let timerId = 0;
  const context = {
    Date: { now: () => now, parse: Date.parse }, URLSearchParams,
    getSetting: name => settings.get(name), setSetting: (name, value) => settings.set(name, value),
    setTimeout(fn, ms) { timers.set(++timerId, { fn, ms }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    document: {
      visibilityState: 'visible',
      body: { dataset: {}, appendChild(element) {
        if (element === blizzard) return;
        if (element.id === 'christmasChocolateCup') cup = element;
        else if (element.id === 'christmasStars') stars = element;
        else if (element.id === 'christmasShootingStar') shootingStar = element;
        else tree = element;
      }, classList: { add: name => classes.add(name), remove: name => classes.delete(name), toggle(name, enabled) {
        if (enabled === undefined ? !classes.has(name) : enabled) classes.add(name);
        else classes.delete(name);
      }, contains: name => classes.has(name) } },
      getElementById: id => ({ christmasThemeBtn: button, christmasPaletteRow: paletteRow,
        christmasPaletteSelect: paletteSelect, bluFavicon: favicon, aboutBluLogo: aboutLogo,
        christmasTree: tree, christmasChocolateCup: cup, christmasStars: stars,
        notifArea: notificationArea })[id] || null,
      querySelectorAll: selector => selector === '#sections .btn-wrap' ? frostButtons : [],
      createElement: name => name === 'span' ? makeShootingStar() :
        name === 'canvas' ? (blizzard = makeBlizzard()) :
        (settings.get('christmasPalette') === 'chocolate' ? makeCup() :
          settings.get('christmasPalette') === 'silent-night' ? makeStars() : makeTree()),
      addEventListener(name, fn) { listeners.set(`document:${name}`, fn); }
    },
    window: {
      location: { hostname, search }, innerWidth: 1200, innerHeight: 800, devicePixelRatio: 1,
      MutationObserver: class {
        constructor(callback) { this.callback = callback; }
        observe(target) { if (target === notificationArea) notificationChanged = this.callback; }
      },
      matchMedia: () => ({ matches: reducedMotion, addEventListener() {} }),
      addEventListener(name, fn) { listeners.set(`window:${name}`, fn); }
    },
    requestAnimationFrame: fn => fn()
  };
  vm.createContext(context);
  for (const { filename, source } of scripts) vm.runInContext(source, context, { filename });
  context.window.initChristmasTheme();
  return { classes, settings, timers, button, paletteRow, paletteSelect, favicon, aboutLogo, frostButtons,
    tree: () => tree,
    setNotification(rect) { notificationRect = rect; notificationChanged(); },
    blizzard: () => blizzard,
    cup: () => cup,
    stars: () => stars,
    shootingStar: () => shootingStar,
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

test('árvore acende uma luz por cópia somente no estilo escolhido e reinicia após F5', () => {
  const state = setup({ now: start, saved: 'on', palette: 'classic' });
  state.emit('document:blu:button-copied');
  assert.equal(state.tree(), null);
  state.context.window.setChristmasPalette('christmas-tree');
  assert.equal(state.tree().lights.filter(light => light.classList.contains('is-lit')).length, 0);
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
  for (let index = 0; index < 7; index++) state.emit('document:blu:button-copied');
  assert.equal(state.tree().lights.filter(light => light.classList.contains('is-lit')).length, 7);
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
  state.emit('document:blu:button-copied');
  assert.equal(state.tree().lights.filter(light => light.classList.contains('is-lit')).length, 8);
  assert.equal(state.tree().classList.contains('is-complete'), true);
  assert.equal(state.tree().classList.contains('is-blinking'), false);
  assert.equal(state.classes.has('christmas-tree-cursor'), true);
  state.context.window.setChristmasPalette('winter');
  assert.equal(state.tree(), null);
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
  state.context.window.setChristmasPalette('christmas-tree');
  assert.equal(state.tree().classList.contains('is-complete'), true);
  assert.equal(state.classes.has('christmas-tree-cursor'), true);
  state.context.window.toggleChristmasTheme();
  assert.equal(state.tree(), null);
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
  const reloaded = setup({ now: start, saved: 'on', palette: 'christmas-tree' });
  assert.equal(reloaded.tree().lights.filter(light => light.classList.contains('is-lit')).length, 0);
});

test('três minutos começam ao completar a árvore e novas cópias não prorrogam o prazo', () => {
  const state = setup({ now: start, saved: 'on', palette: 'christmas-tree' });
  state.emit('document:blu:button-copied');
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
  for (let index = 0; index < 6; index++) state.emit('document:blu:button-copied');
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 3 * 60 * 1000).length, 0);
  state.emit('document:blu:button-copied');
  assert.equal(state.classes.has('christmas-tree-cursor'), true);
  assert.equal(state.tree().classList.contains('is-blinking'), false);
  const timer = [...state.timers].find(([, entry]) => entry.ms === 3 * 60 * 1000);
  assert.ok(timer);
  state.emit('document:blu:button-copied');
  assert.equal(state.timers.get(timer[0]), timer[1]);
  state.runTimer(30 * 1000);
  assert.equal(state.tree().classList.contains('is-blinking'), true);
  assert.equal(state.timers.get(timer[0]), timer[1]);
  state.runTimer(3 * 60 * 1000);
  assert.equal(state.tree().lights.filter(light => light.classList.contains('is-lit')).length, 0);
  assert.equal(state.tree().classList.contains('is-blinking'), false);
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
  state.emit('document:blu:button-copied');
  assert.equal(state.tree().lights.filter(light => light.classList.contains('is-lit')).length, 1);
});

test('árvore apaga ao voltar à aba depois do prazo corrido', () => {
  const state = setup({ now: start, saved: 'on', palette: 'christmas-tree' });
  for (let index = 0; index < 8; index++) state.emit('document:blu:button-copied');
  state.setTime(start + 3 * 60 * 1000 + 1);
  state.emit('document:visibilitychange');
  assert.equal(state.tree().lights.filter(light => light.classList.contains('is-lit')).length, 0);
  assert.equal(state.classes.has('christmas-tree-cursor'), false);
});

test('árvore começa a piscar ao voltar à aba depois dos 30 segundos', () => {
  const state = setup({ now: start, saved: 'on', palette: 'christmas-tree' });
  for (let index = 0; index < 8; index++) state.emit('document:blu:button-copied');
  state.setTime(start + 30 * 1000 + 1);
  state.emit('document:visibilitychange');
  assert.equal(state.tree().classList.contains('is-blinking'), true);
  assert.equal(state.tree().classList.contains('is-complete'), true);
});

test('arquivos de cursor natalino usados no navegador medem 24 por 24 pixels', () => {
  for (const file of ['Tree-24.png', 'Glover-24.png', 'snow_arrow.png', 'snow_pointer.png']) {
    const png = fs.readFileSync(path.join(__dirname, 'cursor', file));
    assert.equal(png.readUInt32BE(16), 24);
    assert.equal(png.readUInt32BE(20), 24);
  }
});

test('cursor do Inverno surge após três minutos parado e expira três minutos após a primeira interação', () => {
  const state = setup({ now: start, saved: 'on', palette: 'winter' });
  assert.equal(state.classes.has('christmas-winter-cursor'), false);
  state.setTime(start + 3 * 60 * 1000);
  state.runTimer(3 * 60 * 1000);
  assert.equal(state.classes.has('christmas-winter-cursor'), true);
  state.emit('document:pointerdown', { type: 'pointerdown' });
  const deadline = [...state.timers].find(([, timer]) => timer.ms === 3 * 60 * 1000)?.[0];
  state.setTime(start + 4 * 60 * 1000);
  state.emit('document:pointermove', { type: 'pointermove' });
  assert.equal(state.timers.has(deadline), true);
  state.setTime(start + 5 * 60 * 1000 + 30 * 1000);
  state.runTimer(2 * 60 * 1000 + 30 * 1000);
  assert.equal(state.classes.has('christmas-winter-cursor-blink-off'), true);
  state.runTimer(450);
  assert.equal(state.classes.has('christmas-winter-cursor-blink-off'), false);
  state.setTime(start + 6 * 60 * 1000);
  state.runTimer(3 * 60 * 1000);
  assert.equal(state.classes.has('christmas-winter-cursor'), false);
  assert.equal(state.classes.has('christmas-winter-cursor-blink-off'), false);
});

test('nevasca ativa o cursor do Inverno e o remove após os três minutos de interação', () => {
  const state = setup({ now: start, hostname: 'localhost', search: '?nevasca=true',
    saved: 'on', palette: 'winter' });
  state.setTime(start + 1000);
  state.runTimer(1000);
  assert.equal(state.classes.has('christmas-winter-cursor'), true);
  state.emit('document:pointermove', { type: 'pointermove', pointerType: 'mouse', clientX: 300, clientY: 200 });
  state.setTime(start + 3 * 60 * 1000 + 1000);
  state.runTimer(3 * 60 * 1000);
  assert.equal(state.classes.has('christmas-winter-cursor'), true);
  state.runTimer(3 * 60 * 1000);
  assert.equal(state.classes.has('christmas-winter-cursor'), false);
});

test('árvore sobe acima dos avisos e muda de lado quando falta espaço', () => {
  const state = setup({ now: start, saved: 'on', palette: 'christmas-tree' });
  assert.equal(state.tree().style.bottom, '');
  state.setNotification({ top: 650 });
  assert.equal(state.tree().style.bottom, '160px');
  assert.equal(state.tree().classList.contains('opposite-side'), false);
  state.setNotification({ top: 130 });
  assert.equal(state.tree().style.bottom, '');
  assert.equal(state.tree().classList.contains('opposite-side'), true);
  state.setNotification(null);
  assert.equal(state.tree().classList.contains('opposite-side'), false);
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

test('Inverno congela botões abertos aos poucos, sem repor a geada após copiar', () => {
  const state = setup({ now: start, saved: 'on', palette: 'winter', frostButtonCount: 3 });
  assert.equal(state.frostButtons.some(button => button.classList.contains('winter-frosted')), false);
  state.runTimer(25 * 1000);
  assert.equal(state.frostButtons.filter(button => button.classList.contains('winter-frosted')).length, 1);
  state.runTimer(25 * 1000);
  const frosted = state.frostButtons.filter(button => button.classList.contains('winter-frosted'));
  assert.equal(frosted.length, 2);
  state.emit('document:blu:button-copied', { detail: { id: frosted[0].dataset.id } });
  assert.equal(frosted[0].classList.contains('winter-frosted'), false);
  assert.equal(frosted[0].classList.contains('winter-thaw'), true);
  state.emit('window:scroll');
  assert.equal(state.frostButtons.filter(button => button.classList.contains('winter-frosted')).length, 1);
  state.runTimer(700);
  assert.equal(frosted[0].classList.contains('winter-thaw'), false);
  state.runTimer(2 * 60 * 1000);
  assert.equal(state.frostButtons.some(button => button.classList.contains('winter-frosted')), false);
  assert.equal([...state.timers.values()].some(timer => timer.ms === 60 * 1000), true);
  state.setTime(start + 3 * 60 * 1000);
  state.runTimer(60 * 1000);
  state.emit('document:pointerdown');
  assert.equal([...state.timers.values()].some(timer => timer.ms === 30 * 1000), true);
  state.runTimer(30 * 1000);
  assert.equal(state.classes.has('christmas-snowing'), false);
});

test('Inverno congela todos os botões de seções abertas ao chegar a nevasca', () => {
  const state = setup({ now: start, hostname: 'localhost', search: '?nevasca=true',
    saved: 'on', palette: 'winter', frostButtonCount: 4 });
  state.frostButtons[3].section.classList.add('collapsed');
  state.runTimer(1000);
  assert.ok(state.blizzard());
  assert.equal(state.classes.has('christmas-blizzarding'), true);
  assert.equal(state.frostButtons.filter(button => button.classList.contains('winter-frosted')).length, 3);
  assert.equal(state.frostButtons[3].classList.contains('winter-frosted'), false);
  const first = state.frostButtons[0];
  state.emit('document:blu:button-copied', { detail: { id: first.dataset.id } });
  state.emit('window:scroll');
  assert.equal(first.classList.contains('winter-frosted'), false);
  assert.equal(state.frostButtons.filter(button => button.classList.contains('winter-frosted')).length, 2);
  state.frostButtons[3].section.classList.remove('collapsed');
  state.emit('window:scroll');
  assert.equal(state.frostButtons[3].classList.contains('winter-frosted'), true);
});

test('Inverno antecipa a nevasca para sete minutos e limpa a geada ao mudar de estilo', () => {
  const state = setup({ now: start, saved: 'on', palette: 'winter', frostButtonCount: 3 });
  state.setTime(start + 2 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.setTime(start + 3 * 60 * 1000);
  state.runTimer(60 * 1000);
  assert.equal([...state.timers.values()].some(timer => timer.ms === 4 * 60 * 1000), true);
  state.context.window.setChristmasPalette('classic');
  assert.equal(state.frostButtons.some(button => button.classList.contains('winter-frosted')), false);
  assert.equal([...state.timers.values()].some(timer => timer.ms === 4 * 60 * 1000), false);
});

test('geada sai dos botões fora da tela e do modo de edição', () => {
  const state = setup({ now: start, saved: 'on', palette: 'winter', frostButtonCount: 3 });
  state.runTimer(25 * 1000);
  const frosted = state.frostButtons.find(button => button.classList.contains('winter-frosted'));
  frosted.getBoundingClientRect = () => ({ top: 900, bottom: 940, left: 20, right: 160 });
  state.emit('window:scroll');
  assert.equal(frosted.classList.contains('winter-frosted'), false);
  state.classes.add('edit-mode');
  state.emit('window:scroll');
  assert.equal(state.frostButtons.some(button => button.classList.contains('winter-frosted')), false);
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

test('nevasca surge após 15 minutos de inatividade, mouse abre trilhas e interação limpa em três minutos', () => {
  const state = setup({ now: start, saved: 'on' });
  state.setTime(start + 2 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.setTime(start + 4 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.setTime(start + 15 * 60 * 1000);
  state.runTimer(11 * 60 * 1000);
  assert.equal(state.blizzard().classList.contains('is-visible'), true);
  assert.equal(state.blizzard().height, 752);
  state.emit('document:pointermove', { type: 'pointermove', pointerType: 'mouse', clientX: 400, clientY: 300 });
  assert.equal(state.blizzard().context.scratches, 1);
  assert.equal(state.blizzard().classList.contains('is-clearing'), true);
  state.emit('document:pointermove', { type: 'pointermove', pointerType: 'mouse', clientX: 420, clientY: 310 });
  assert.equal(state.blizzard().context.scratches, 2);
  assert.equal(state.timers.size, 1);
  state.runTimer(3 * 60 * 1000);
  assert.equal(state.blizzard(), null);
  assert.equal(state.classes.has('christmas-blizzarding'), false);
  assert.equal(state.classes.has('christmas-snowing'), false);
});

test('uma interação reinicia os quinze minutos de inatividade da nevasca', () => {
  const state = setup({ now: start, saved: 'on' });
  state.setTime(start + 2 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.setTime(start + 4 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.setTime(start + 5 * 60 * 1000);
  state.emit('document:pointermove');
  state.setTime(start + 6 * 60 * 1000);
  state.runTimer(60 * 1000);
  assert.equal(state.blizzard(), null);
  state.setTime(start + 7 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  assert.equal([...state.timers.values()].some(timer => timer.ms === 13 * 60 * 1000), true);
  state.setTime(start + 20 * 60 * 1000);
  state.runTimer(13 * 60 * 1000);
  assert.ok(state.blizzard());
});

test('nevasca pendente e ativa são removidas ao ocultar a aba ou desligar o tema', () => {
  const state = setup({ now: start, saved: 'on' });
  state.setTime(start + 2 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.context.document.visibilityState = 'hidden';
  state.emit('document:visibilitychange');
  assert.equal(state.timers.size, 0);
  state.context.document.visibilityState = 'visible';
  state.emit('document:visibilitychange');
  state.setTime(start + 4 * 60 * 1000);
  state.runTimer(2 * 60 * 1000);
  state.runTimer(13 * 60 * 1000);
  assert.ok(state.blizzard());
  state.context.window.toggleChristmasTheme();
  assert.equal(state.blizzard(), null);
  assert.equal(state.timers.size, 0);
});

test('atalho nevasca=true antecipa a nevasca somente em localhost com Natal ativo', () => {
  const local = setup({ now: start, hostname: 'localhost', search: '?nevasca=true', saved: 'on' });
  local.runTimer(1000);
  assert.ok(local.blizzard());
  assert.equal(local.timers.size, 0);
  local.emit('document:pointermove', { type: 'pointermove', pointerType: 'mouse', clientX: 300, clientY: 200 });
  local.runTimer(3 * 60 * 1000);
  assert.equal(local.blizzard(), null);

  const inactive = setup({ now: start, hostname: 'localhost', search: '?nevasca=true' });
  assert.equal(inactive.blizzard(), null);
  assert.equal(inactive.timers.size, 0);
  const publicPage = setup({ now: start, search: '?nevasca=true', saved: 'on' });
  assert.equal([...publicPage.timers.values()].some(timer => timer.ms === 1000), false);
});

test('xícara do estilo Chocolate fica visível e solta vapor após três minutos sem uso', () => {
  const state = setup({ now: start, saved: 'on', palette: 'chocolate' });
  const cup = state.cup();
  assert.ok(cup);
  assert.equal(cup.classList.contains('is-steaming'), false);
  state.runTimer(3 * 60 * 1000);
  assert.equal(cup.classList.contains('is-steaming'), true);
  state.emit('document:pointermove');
  assert.equal(state.cup(), cup);
  assert.equal(cup.classList.contains('is-steaming'), true);
  state.emit('document:pointerdown');
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 60 * 1000).length, 1);
  state.runTimer(60 * 1000);
  assert.equal(cup.classList.contains('is-steaming'), false);
  state.runTimer(3 * 60 * 1000);
  assert.equal(cup.classList.contains('is-steaming'), true);
  state.context.window.setChristmasPalette('winter');
  assert.equal(state.cup(), null);
});

test('cada cópia solta uma nuvem curta, com até cinco simultâneas no Chocolate', () => {
  const state = setup({ now: start, saved: 'on', palette: 'chocolate' });
  const cup = state.cup();
  for (let index = 0; index < 7; index++) state.emit('document:blu:button-copied');
  assert.equal(cup.puffs.filter(puff => puff.classList.contains('is-puffing')).length, 5);
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 1000).length, 5);
  state.runTimer(1000);
  state.emit('document:blu:button-copied');
  assert.equal(cup.puffs.filter(puff => puff.classList.contains('is-puffing')).length, 5);
  state.context.window.setChristmasPalette('winter');
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 1000).length, 0);
});

test('cópias não acrescentam nuvens quando a xícara já solta vapor contínuo', () => {
  const state = setup({ now: start, saved: 'on', palette: 'chocolate' });
  state.emit('document:blu:button-copied');
  assert.equal(state.cup().puffs[0].classList.contains('is-puffing'), true);
  state.runTimer(3 * 60 * 1000);
  const cup = state.cup();
  assert.equal(cup.classList.contains('is-steaming'), true);
  assert.equal(cup.puffs[0].classList.contains('is-puffing'), false);
  state.emit('document:blu:button-copied');
  assert.equal(cup.puffs.some(puff => puff.classList.contains('is-puffing')), false);
});

test('steam=true mostra vapor imediatamente só no Chocolate local e depois segue o tempo normal', () => {
  for (const hostname of ['localhost', '127.0.0.1']) {
    const local = setup({ now: start, hostname, search: '?steam=true&nevasca=true',
      saved: 'on', palette: 'chocolate' });
    assert.equal(local.cup().classList.contains('is-steaming'), true);
    local.runTimer(1000);
    assert.match(local.blizzard().style.maskImage, /radial-gradient/);
    local.emit('document:pointermove',
      { type: 'pointermove', pointerType: 'mouse', clientX: 200, clientY: 300 });
    assert.equal(local.cup().classList.contains('is-steaming'), true);
    assert.match(local.blizzard().style.maskImage, /radial-gradient/);
    local.runTimer(60 * 1000);
    assert.equal(local.cup().classList.contains('is-steaming'), false);
    assert.equal(local.blizzard().style.maskImage, '');
    local.runTimer(3 * 60 * 1000);
    local.runTimer(3 * 60 * 1000);
    assert.equal(local.cup().classList.contains('is-steaming'), true);
  }
  const publicPage = setup({ now: start, search: '?steam=true',
    saved: 'on', palette: 'chocolate' });
  assert.equal(publicPage.cup().classList.contains('is-steaming'), false);
  const otherStyle = setup({ now: start, hostname: 'localhost', search: '?steam=true',
    saved: 'on', palette: 'winter' });
  assert.equal(otherStyle.cup(), null);
});

test('xícara sobe acima das notificações e muda de lado quando falta espaço', () => {
  const state = setup({ now: start, saved: 'on', palette: 'chocolate' });
  const cup = state.cup();
  state.setNotification({ top: 650 });
  assert.equal(cup.style.bottom, '160px');
  assert.equal(cup.classList.contains('opposite-side'), false);
  state.setNotification({ top: 130 });
  assert.equal(cup.style.bottom, '');
  assert.equal(cup.classList.contains('opposite-side'), true);
  state.setNotification(null);
  assert.equal(cup.classList.contains('opposite-side'), false);
});

test('vapor abre espaço na nevasca e a área volta a cobrir quando ele para', () => {
  const state = setup({ now: start, hostname: 'localhost', search: '?nevasca=true',
    saved: 'on', palette: 'chocolate' });
  state.runTimer(1000);
  const canvas = state.blizzard();
  assert.equal(canvas.style.maskImage, '');
  state.runTimer(3 * 60 * 1000);
  assert.match(canvas.style.maskImage, /radial-gradient\(ellipse 70px 85px/);
  const firstMask = canvas.style.maskImage;
  state.setNotification({ top: 650 });
  assert.notEqual(canvas.style.maskImage, firstMask);
  state.emit('document:pointermove',
    { type: 'pointermove', pointerType: 'mouse', clientX: 200, clientY: 300 });
  assert.match(canvas.style.maskImage, /radial-gradient/);
  state.runTimer(60 * 1000);
  assert.equal(canvas.style.maskImage, '');
  assert.equal(canvas.style.webkitMaskImage, '');
});

test('clique na xícara com vapor expande a abertura e limpa a nevasca rapidamente', () => {
  const state = setup({ now: start, hostname: 'localhost', search: '?nevasca=true',
    saved: 'on', palette: 'chocolate' });
  state.runTimer(1000);
  const canvas = state.blizzard();
  const cup = state.cup();
  cup.click();
  assert.equal(state.blizzard(), canvas);
  assert.equal(canvas.classList.contains('is-steam-clearing'), false);
  state.runTimer(3 * 60 * 1000);
  assert.equal(cup.classList.contains('can-clear-blizzard'), true);
  state.emit('document:pointerdown', { type: 'pointerdown' });
  cup.click();
  assert.equal(canvas.classList.contains('is-steam-clearing'), true);
  assert.match(canvas.style.maskImage, /christmas-steam-clear-radius/);
  assert.ok(Number.parseFloat(canvas.style['--christmas-steam-clear-target']) > 1000);
  assert.equal(cup.classList.contains('can-clear-blizzard'), false);
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 1200).length, 1);
  cup.click();
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 1200).length, 1);
  state.runTimer(1200);
  assert.equal(state.blizzard(), null);
  assert.equal(state.classes.has('christmas-blizzarding'), false);
});

test('Noite Feliz monta nove estrelas apenas no seu estilo e as remove ao desligar', () => {
  const state = setup({ now: start, saved: 'on', palette: 'silent-night' });
  assert.equal((state.stars().innerHTML.match(/<span>/g) || []).length, 9);
  assert.equal(state.classes.has('christmas-snowing'), true);
  state.context.window.setChristmasPalette('winter');
  assert.equal(state.stars(), null);
  state.context.window.setChristmasPalette('silent-night');
  assert.ok(state.stars());
  state.context.window.toggleChristmasTheme();
  assert.equal(state.stars(), null);
});

test('Noite Feliz mostra uma estrela cadente por cópia e a limpa ao trocar de estilo', () => {
  const state = setup({ now: start, saved: 'on', palette: 'silent-night' });
  state.emit('document:blu:button-copied', { detail: { id: 'b1' } });
  assert.ok(state.shootingStar());
  assert.equal(state.shootingStar().className, 'christmas-shooting-star');
  const first = state.shootingStar();
  state.emit('document:blu:button-copied', { detail: { id: 'b2' } });
  assert.notEqual(state.shootingStar(), first);
  assert.equal([...state.timers.values()].filter(timer => timer.ms === 1800).length, 1);
  state.context.window.setChristmasPalette('classic');
  assert.equal(state.shootingStar(), null);
  assert.equal([...state.timers.values()].some(timer => timer.ms === 1800), false);
});

test('estrela cadente não surge com movimento reduzido ou aba oculta', () => {
  const reduced = setup({ now: start, saved: 'on', palette: 'silent-night', reducedMotion: true });
  reduced.emit('document:blu:button-copied');
  assert.equal(reduced.shootingStar(), null);
  const hidden = setup({ now: start, saved: 'on', palette: 'silent-night' });
  hidden.context.document.visibilityState = 'hidden';
  hidden.emit('document:visibilitychange');
  hidden.emit('document:blu:button-copied');
  assert.equal(hidden.shootingStar(), null);
});
