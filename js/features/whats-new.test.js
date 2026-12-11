const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'whats-new.js'), 'utf8');

test('novidades mostram apenas busca avançada e Natal, com ativação no horário certo', () => {
  const start = Date.parse('2026-11-30T13:00:00-03:00');
  let now = start - 1;
  let modal = null;
  let html = '';
  let christmasActive = false;
  const updates = new Map([['seenVersion', '1.10.2']]);
  const document = {
    getElementById(id) { return id === 'whatsNewModal' ? modal : null; },
    body: {
      classList: { contains: name => name === 'christmas-theme' && christmasActive },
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
  assert.match(html, /Tema de Natal/);
  assert.match(html, /Disponível em 30\/11 às 13h/);
  assert.doesNotMatch(html, /ative agora|Vice City|Favoritos|Prévia dos botões|Recursos opcionais/);
  assert.equal((html.match(/class="whats-new-item"/g) || []).length, 2);

  now = start;
  context.ensureWhatsNewModal();
  assert.match(html, /ative agora/);
  assert.equal(context.hasSeenWhatsNew(), false);
  christmasActive = true;
  context.ensureWhatsNewModal();
  assert.match(html, /Você já está usando o tema/);
  assert.doesNotMatch(html, /ative agora/);
  updates.set('seenVersion', '1.10.4');
  updates.set('seenChristmasTheme', true);
  assert.equal(context.hasSeenWhatsNew(), true);
});
