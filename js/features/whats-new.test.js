const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'whats-new.js'), 'utf8');

test('novidades mostram os estilos natalinos e a busca avançada', () => {
  const start = Date.parse('2026-11-30T13:00:00-03:00');
  let now = start - 1;
  let modal = null;
  let html = '';
  const updates = new Map([['seenVersion', '1.10.2']]);
  const document = {
    getElementById(id) { return id === 'whatsNewModal' ? modal : null; },
    body: {
      classList: { contains: () => false },
      insertAdjacentHTML(_position, value) {
        html = value;
        modal = {
          dataset: {},
          addEventListener() {},
          remove() { modal = null; }
        };
      }
    }
  };
  const context = { document, window: { location: { hostname: 'blu.rwz.app', search: '' } },
    URLSearchParams, Date: { now: () => now, parse: Date.parse },
    getMetaValue: (_group, key) => updates.get(key),
    setMetaValue: (_group, key, value) => updates.set(key, value) };
  vm.runInNewContext(source, context);

  context.ensureWhatsNewModal();
  assert.match(html, /Busca avançada/);
  assert.match(html, /Árvore de Natal/);
  assert.match(html, /Cada botão copiado acende uma luz/);
  assert.match(html, /Clique para descongelar/);
  assert.match(html, /uma estrela cadente ao copiar/);
  assert.match(html, /a xícara começa a soltar vapor/);
  assert.doesNotMatch(html, /ative agora|Vice City|Favoritos|Prévia dos botões|Recursos opcionais/);
  assert.equal((html.match(/class="whats-new-item"/g) || []).length, 4);

  now = start;
  context.ensureWhatsNewModal();
  assert.equal(context.hasSeenWhatsNew(), false);
  updates.set('seenVersion', '1.10.4');
  updates.set('seenChristmasTheme', true);
  assert.equal(context.hasSeenWhatsNew(), true);
});

test('sino continua disponível após a leitura apenas no ambiente local', () => {
  for (const hostname of ['localhost', '127.0.0.1', 'blu.rwz.app']) {
    const classes = new Set();
    const button = {
      hidden: true,
      classList: { toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); } },
      setAttribute() {}
    };
    const context = {
      document: { getElementById: id => id === 'whatsNewBtn' ? button : null },
      window: { location: { hostname, search: '' } },
      URLSearchParams,
      Date: { now: () => Date.parse('2026-12-10T12:00:00-03:00'), parse: Date.parse },
      getMetaValue: (_group, key) => key === 'seenVersion' ? '1.10.4' : true
    };
    vm.runInNewContext(source, context);
    context.updateWhatsNewButtonUI();
    assert.equal(button.hidden, hostname === 'blu.rwz.app');
    assert.equal(classes.has('whats-new-seen'), true);
  }
});
