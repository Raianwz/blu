// ==========================================================
// Novidades da versão — conteúdo dinâmico e controle de leitura
// ==========================================================

const WHATS_NEW_VERSION = '1.10.4';
const WHATS_NEW_CHRISTMAS_START = Date.parse('2026-11-30T13:00:00-03:00');
const WHATS_NEW_CHRISTMAS_PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
  new URLSearchParams(window.location.search).get('christmas-preview') === '1';
const WHATS_NEW_LOCAL = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const WHATS_NEW_ITEMS = [
    {
    icon: '🔎',
    type: 'Melhoria',
    status: 'changed',
    title: 'Busca avançada',
    description: 'Quando nome e tag não encontram nada, o Blû também procura no texto dos botões. A busca ignora pontuação nos três campos.'
  },
  {
    icon: '🎄',
    type: 'Novo',
    status: 'new',
    title: 'Árvore de Natal',
    description: 'Cada botão copiado acende uma luz na árvore. Ao completar as oito luzes, cursores natalinos aparecem por três minutos.'
  },
  {
    icon: '🧊',
    type: 'Novo',
    status: 'new',
    title: 'Inverno',
    description: 'A neve cobre alguns botões de geada; a nevasca congela os das seções abertas. Clique para descongelar. Após três minutos sem uso, aparecem cursores de neve.'
  },
  {
    icon: '✨',
    type: 'Novo',
    status: 'new',
    title: 'Noite Feliz e Chocolate',
    description: 'Noite Feliz ganha estrelas e uma estrela cadente ao copiar. No Chocolate, a xícara começa a soltar vapor após cinco minutos sem uso.'
  }
];

function hasSeenWhatsNew(version = WHATS_NEW_VERSION) {
  const christmasAvailable = WHATS_NEW_CHRISTMAS_PREVIEW || Date.now() >= WHATS_NEW_CHRISTMAS_START;
  return getMetaValue('updates', 'seenVersion') === version &&
    (!christmasAvailable || getMetaValue('updates', 'seenChristmasTheme') === true);
}

function markWhatsNewAsSeen(version = WHATS_NEW_VERSION) {
  setMetaValue('updates', 'seenVersion', version);
  if (WHATS_NEW_CHRISTMAS_PREVIEW || Date.now() >= WHATS_NEW_CHRISTMAS_START) {
    setMetaValue('updates', 'seenChristmasTheme', true);
  }
  updateWhatsNewButtonUI();
}

function updateWhatsNewButtonUI() {
  const button = document.getElementById('whatsNewBtn');
  const aboutButton = document.getElementById('aboutWhatsNewBtn');
  const unseen = !hasSeenWhatsNew();
  if (button) {
    button.hidden = !unseen && !WHATS_NEW_LOCAL;
    button.classList.toggle('whats-new-seen', !unseen);
    button.setAttribute('aria-label', unseen ? 'Novidades não lidas' : 'Ver novidades desta versão');
  }
  if (aboutButton) aboutButton.hidden = false;
}

function ensureWhatsNewModal() {
  const existing = document.getElementById('whatsNewModal');
  const now = Date.now();
  const christmasAvailable = WHATS_NEW_CHRISTMAS_PREVIEW || now >= WHATS_NEW_CHRISTMAS_START;
  const christmasActive = document.body.classList?.contains('christmas-theme') || false;
  const christmasState = `${christmasAvailable}:${christmasActive}`;
  if (existing?.dataset.christmasState === christmasState) return existing;
  existing?.remove();

  const items = WHATS_NEW_ITEMS.map(item => `
    <article class="whats-new-item">
      <span class="whats-new-icon" aria-hidden="true">${item.icon}</span>
      <div><span class="custom-import-status ${item.status}">${item.type}</span><h3>${item.title}</h3><p>${typeof item.description === 'function' ? item.description(christmasAvailable, christmasActive) : item.description}</p></div>
    </article>
  `).join('');

  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-bg" id="whatsNewModal" role="dialog" aria-modal="true" aria-labelledby="whatsNewTitle">
      <div class="modal whats-new-modal">
        <header class="whats-new-header">
          <span class="whats-new-kicker">Novidades · Blû ${WHATS_NEW_VERSION}</span>
          <h2 id="whatsNewTitle">🐘 O que mudou no Blû</h2>
          <p>Confira os principais recursos e mudanças desta versão.</p>
        </header>
        <div class="whats-new-list">${items}</div>
        <div class="modal-footer"><button class="mbtn primary" type="button" onclick="closeModal('whatsNewModal')">Entendi</button></div>
      </div>
    </div>
  `);

  const modal = document.getElementById('whatsNewModal');
  modal.dataset.christmasState = christmasState;
  modal.addEventListener('click', event => {
    if (event.target === modal) closeModal('whatsNewModal');
  });
  return modal;
}

function openWhatsNew({ markSeen = true } = {}) {
  ensureWhatsNewModal();
  document.getElementById('menuOverlay')?.classList.remove('open');
  openModal('whatsNewModal');
  if (markSeen) markWhatsNewAsSeen();
}

function initWhatsNew() {
  updateWhatsNewButtonUI();
  const button = document.getElementById('whatsNewBtn');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!button || button.hidden || window.name === 'BluePopOut' || hasSeenWhatsNew() || reducedMotion) return;
  requestAnimationFrame(() => button.classList.add('whats-new-attention'));
  button.addEventListener('animationend', () => button.classList.remove('whats-new-attention'), { once: true });
}
