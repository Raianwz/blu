function createChristmasChocolate(updateDecorationPosition, onSteamChange, onClearBlizzard) {
  const STEAM_PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('steam') === 'true';
  const CHOCOLATE_IDLE_DELAY = 5 * 60 * 1000;
  const CHOCOLATE_STEAM_STOP_DELAY = 60 * 1000;
  let chocolateTimer = null;
  let steamPreviewPending = STEAM_PREVIEW;

  const CUP_MARKUP = `
    <svg viewBox="0 0 88 94" aria-hidden="true" focusable="false">
      <path class="christmas-cup-steam steam-a" d="M31 28c-8-8 8-11 0-20"/>
      <path class="christmas-cup-steam steam-b" d="M48 28c-8-8 8-11 0-20"/>
      <path class="christmas-cup-steam steam-c" d="M64 28c-8-8 8-11 0-20"/>
      <path class="christmas-cup-rim" d="M16 36h54v8H16z"/>
      <path class="christmas-cup-body" d="M19 42h47v23c0 13-9 21-23 21s-24-8-24-21z"/>
      <path class="christmas-cup-handle" d="M66 46h8c12 0 11 24-8 24"/>
    </svg>`;

  function clearChocolate() {
    clearTimeout(chocolateTimer);
    chocolateTimer = null;
    document.getElementById('christmasChocolateCup')?.remove();
    steamPreviewPending = STEAM_PREVIEW;
    onSteamChange();
  }

  function sync(interaction = false) {
    if (!document.body.classList.contains('christmas-theme') ||
        document.body.dataset.christmasPalette !== 'chocolate' ||
        document.visibilityState === 'hidden') {
      clearChocolate();
      return;
    }
    let cup = document.getElementById('christmasChocolateCup');
    if (!cup) {
      cup = document.createElement('div');
      cup.id = 'christmasChocolateCup';
      cup.className = 'christmas-chocolate-cup';
      cup.setAttribute('aria-hidden', 'true');
      cup.innerHTML = CUP_MARKUP;
      cup.addEventListener('click', onClearBlizzard);
      document.body.appendChild(cup);
      updatePosition();
    }
    if (!interaction && (chocolateTimer || cup.classList.contains('is-steaming'))) return;
    clearTimeout(chocolateTimer);
    if (interaction && cup.classList.contains('is-steaming')) {
      chocolateTimer = setTimeout(() => {
        chocolateTimer = null;
        cup.classList.remove('is-steaming');
        onSteamChange();
        sync();
      }, CHOCOLATE_STEAM_STOP_DELAY);
      return;
    }
    if (steamPreviewPending) {
      steamPreviewPending = false;
      cup.classList.add('is-steaming');
      onSteamChange();
      return;
    }
    chocolateTimer = setTimeout(() => {
      chocolateTimer = null;
      if (!document.body.classList.contains('christmas-theme') ||
          document.body.dataset.christmasPalette !== 'chocolate' ||
          document.visibilityState === 'hidden') return;
      cup.classList.add('is-steaming');
      onSteamChange();
    }, CHOCOLATE_IDLE_DELAY);
  }

  function updatePosition() {
    updateDecorationPosition(document.getElementById('christmasChocolateCup'), window.innerWidth <= 600 ? 12 : 16);
    onSteamChange();
  }

  function getSteamOrigin() {
    const cup = document.getElementById('christmasChocolateCup');
    if (!cup?.classList.contains('is-steaming')) return null;
    const rect = cup.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 3 };
  }

  function setBlizzardAvailable(available) {
    const cup = document.getElementById('christmasChocolateCup');
    cup?.classList.toggle('can-clear-blizzard', available && cup.classList.contains('is-steaming'));
  }

  return { sync, updatePosition, getSteamOrigin, setBlizzardAvailable };
}
