// Seasonal colors begin on November 30; local preview simulates the handoff.
(() => {
  const START = Date.parse('2026-11-30T13:00:00-03:00');
  const CHRISTMAS_LOGO = 'libs/events/christmas/icons/blu-christmas.svg';
  const PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('christmas-preview') === '1';
  const NEXT_SNOW_DELAY = 2 * 60 * 1000;
  const FIRST_SNOW_DURATION = 2 * 60 * 1000;
  const SNOW_STOP_DELAY = 60 * 1000;
  const PALETTES = ['classic', 'silent-night', 'winter', 'chocolate', 'christmas-tree'];
  let startTimer = null;
  let snowTimer = null;
  let snowStopTimer = null;
  let firstSnowTimer = null;
  let snowReady = false;
  let snowShownOnce = false;
  let snowing = false;
  let firstSnowing = false;

  function canSnow() {
    return document.body.classList.contains('christmas-theme') &&
      document.visibilityState !== 'hidden' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  }

  function hideSnow() {
    snowing = false;
    document.body.classList.toggle('christmas-snowing', false);
  }

  function clearSnowTimers() {
    clearTimeout(snowTimer);
    clearTimeout(snowStopTimer);
    clearTimeout(firstSnowTimer);
    snowTimer = snowStopTimer = firstSnowTimer = null;
    firstSnowing = false;
  }

  function scheduleSnow(delay) {
    clearTimeout(snowTimer);
    snowTimer = setTimeout(() => {
      snowTimer = null;
      if (!canSnow()) return;
      snowShownOnce = true;
      snowing = true;
      document.body.classList.toggle('christmas-snowing', true);
    }, delay);
  }

  function syncSnow() {
    if (!canSnow()) {
      clearSnowTimers();
      hideSnow();
      snowReady = false;
      if (!document.body.classList.contains('christmas-theme')) snowShownOnce = false;
      return;
    }
    if (snowReady) return;
    snowReady = true;
    if (snowShownOnce) {
      scheduleSnow(NEXT_SNOW_DELAY);
      return;
    }
    snowShownOnce = true;
    snowing = firstSnowing = true;
    document.body.classList.add('christmas-snowing');
    firstSnowTimer = setTimeout(() => {
      firstSnowTimer = null;
      firstSnowing = false;
      hideSnow();
      if (canSnow()) scheduleSnow(NEXT_SNOW_DELAY);
    }, FIRST_SNOW_DURATION);
  }

  function onInteraction() {
    if (!canSnow()) return;
    if (firstSnowing) return;
    if (snowing) {
      clearTimeout(snowStopTimer);
      snowStopTimer = setTimeout(() => {
        snowStopTimer = null;
        hideSnow();
      }, SNOW_STOP_DELAY);
    }
    scheduleSnow(NEXT_SNOW_DELAY);
  }

  function syncBranding(enabled) {
    const favicon = document.getElementById('bluFavicon');
    const aboutLogo = document.getElementById('aboutBluLogo');
    if (enabled) {
      if (favicon?.getAttribute('href') !== CHRISTMAS_LOGO) favicon?.setAttribute('href', CHRISTMAS_LOGO);
      if (aboutLogo?.getAttribute('src') !== CHRISTMAS_LOGO) aboutLogo?.setAttribute('src', CHRISTMAS_LOGO);
    } else {
      if (favicon?.getAttribute('href') === CHRISTMAS_LOGO) favicon.setAttribute('href', 'assets/icons/blu.svg');
      if (aboutLogo?.getAttribute('src') === CHRISTMAS_LOGO) aboutLogo.setAttribute('src', 'assets/icons/icon-192.png');
    }
  }

  function syncChristmasTheme() {
    clearTimeout(startTimer);
    const now = Date.now();
    const available = PREVIEW || now >= START;
    const enabled = available && getSetting('christmas', 'off') === 'on';
    const savedPalette = getSetting('christmasPalette', 'classic');
    const palette = PALETTES.includes(savedPalette) ? savedPalette : 'classic';
    const button = document.getElementById('christmasThemeBtn');
    if (button) {
      button.hidden = !available;
      button.setAttribute('aria-pressed', String(enabled));
      button.querySelector('.menu-btn-label').textContent =
        `Tema de Natal: ${enabled ? 'ON' : 'OFF'}`;
    }
    const paletteRow = document.getElementById('christmasPaletteRow');
    const paletteSelect = document.getElementById('christmasPaletteSelect');
    if (paletteRow) paletteRow.hidden = !enabled;
    if (paletteSelect) paletteSelect.value = palette;
    document.body.classList.toggle('christmas-theme', enabled);
    if (enabled) document.body.dataset.christmasPalette = palette;
    else delete document.body.dataset.christmasPalette;
    syncBranding(enabled);
    syncSnow();
    window.updateWhatsNewButtonUI?.();
    if (!PREVIEW && now < START) startTimer = setTimeout(syncChristmasTheme, START - now);
  }

  function toggleChristmasTheme() {
    if (!PREVIEW && Date.now() < START) return;
    setSetting('christmas', getSetting('christmas', 'off') === 'on' ? 'off' : 'on');
    syncChristmasTheme();
  }

  function setChristmasPalette(value) {
    if (!PALETTES.includes(value)) return;
    if (!PREVIEW && Date.now() < START) return;
    if (getSetting('christmas', 'off') !== 'on') return;
    setSetting('christmasPalette', value);
    syncChristmasTheme();
  }

  function initChristmasTheme() {
    window.addEventListener('pageshow', syncChristmasTheme);
    window.addEventListener('storage', event => {
      if (event.key === 'blu:settings' || event.key === null) syncChristmasTheme();
    });
    document.addEventListener('visibilitychange', syncChristmasTheme);
    document.addEventListener('blu:preferences-reset', syncChristmasTheme);
    ['pointermove', 'pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach(name => {
      document.addEventListener(name, onInteraction, { passive: true });
    });
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', syncSnow);
    syncChristmasTheme();
  }

  window.initChristmasTheme = initChristmasTheme;
  window.toggleChristmasTheme = toggleChristmasTheme;
  window.setChristmasPalette = setChristmasPalette;
})();
