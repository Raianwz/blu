// Seasonal colors begin on November 30; local preview simulates the handoff.
(() => {
  const START = Date.parse('2026-11-30T13:00:00-03:00');
  const CHRISTMAS_LOGO = 'libs/events/christmas/icons/blu-christmas.svg';
  const PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('christmas-preview') === '1';
  const BLIZZARD_PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('nevasca') === 'true';
  const NEXT_SNOW_DELAY = 2 * 60 * 1000;
  const FIRST_SNOW_DURATION = 2 * 60 * 1000;
  const SNOW_STOP_DELAY = 60 * 1000;
  const BLIZZARD_DELAY = 15 * 60 * 1000;
  const BLIZZARD_CLEAR_DELAY = 3 * 60 * 1000;
  const CHOCOLATE_IDLE_DELAY = 5 * 60 * 1000;
  const TREE_LIGHT_COUNT = 8;
  const TREE_LIGHT_DURATION = 3 * 60 * 1000;
  const TREE_BLINK_DELAY = 30 * 1000;
  const PALETTES = ['classic', 'silent-night', 'winter', 'chocolate', 'christmas-tree'];
  let startTimer = null;
  let snowTimer = null;
  let snowStopTimer = null;
  let firstSnowTimer = null;
  let blizzardTimer = null;
  let blizzardClearTimer = null;
  let blizzardCanvas = null;
  let blizzardClearing = false;
  let chocolateTimer = null;
  let snowReady = false;
  let snowShownOnce = false;
  let snowing = false;
  let firstSnowing = false;
  let lastInteractionAt = null;
  let treeLightsOn = 0;
  let treeLightsTimer = null;
  let treeLightsEndAt = null;
  let treeBlinkTimer = null;
  let treeBlinkAt = null;
  let treeBlinking = false;

  const TREE_MARKUP = `
    <svg viewBox="0 0 96 116" aria-hidden="true" focusable="false">
      <path class="christmas-tree-trunk" d="M40 91h16v17H40z"/>
      <path class="christmas-tree-shape" d="M48 17 24 54h9L16 91h64L63 54h9z"/>
      <path class="christmas-tree-branch" d="M33 54h30M25 75h46"/>
      <path class="christmas-tree-star" d="m48 4 3.3 7 7.7 1-5.6 5.2 1.5 7.5L48 21l-6.9 3.7 1.5-7.5L37 12l7.7-1z"/>
      <circle class="christmas-tree-light" cx="48" cy="38" r="3.2"/>
      <circle class="christmas-tree-light" cx="36" cy="52" r="3.2"/>
      <circle class="christmas-tree-light" cx="59" cy="53" r="3.2"/>
      <circle class="christmas-tree-light" cx="30" cy="68" r="3.2"/>
      <circle class="christmas-tree-light" cx="49" cy="65" r="3.2"/>
      <circle class="christmas-tree-light" cx="66" cy="71" r="3.2"/>
      <circle class="christmas-tree-light" cx="37" cy="83" r="3.2"/>
      <circle class="christmas-tree-light" cx="59" cy="85" r="3.2"/>
    </svg>`;

  const CUP_MARKUP = `
    <svg viewBox="0 0 88 94" aria-hidden="true" focusable="false">
      <path class="christmas-cup-steam steam-a" d="M31 28c-8-8 8-11 0-20"/>
      <path class="christmas-cup-steam steam-b" d="M48 28c-8-8 8-11 0-20"/>
      <path class="christmas-cup-steam steam-c" d="M64 28c-8-8 8-11 0-20"/>
      <path class="christmas-cup-rim" d="M16 36h54v8H16z"/>
      <path class="christmas-cup-body" d="M19 42h47v23c0 13-9 21-23 21s-24-8-24-21z"/>
      <path class="christmas-cup-handle" d="M66 46h8c12 0 11 24-8 24"/>
    </svg>`;

  function syncSilentNightStars(enabled, palette) {
    let stars = document.getElementById('christmasStars');
    if (!enabled || palette !== 'silent-night') {
      stars?.remove();
      return;
    }
    if (stars) return;
    stars = document.createElement('div');
    stars.id = 'christmasStars';
    stars.className = 'christmas-stars';
    stars.setAttribute('aria-hidden', 'true');
    stars.innerHTML = '<span></span>'.repeat(9);
    document.body.appendChild(stars);
  }

  function clearChocolate() {
    clearTimeout(chocolateTimer);
    chocolateTimer = null;
    document.getElementById('christmasChocolateCup')?.remove();
  }

  function scheduleChocolate() {
    clearChocolate();
    if (!document.body.classList.contains('christmas-theme') ||
        document.body.dataset.christmasPalette !== 'chocolate' ||
        document.visibilityState === 'hidden') return;
    chocolateTimer = setTimeout(() => {
      chocolateTimer = null;
      if (!document.body.classList.contains('christmas-theme') ||
          document.body.dataset.christmasPalette !== 'chocolate' ||
          document.visibilityState === 'hidden') return;
      const cup = document.createElement('div');
      cup.id = 'christmasChocolateCup';
      cup.className = 'christmas-chocolate-cup';
      cup.setAttribute('aria-hidden', 'true');
      cup.innerHTML = CUP_MARKUP;
      document.body.appendChild(cup);
    }, CHOCOLATE_IDLE_DELAY);
  }

  function updateTreeLights(tree) {
    tree.querySelectorAll('.christmas-tree-light').forEach((light, index) => {
      light.classList.toggle('is-lit', index < treeLightsOn);
    });
    tree.classList.toggle('is-complete', treeLightsOn === TREE_LIGHT_COUNT);
    tree.classList.toggle('is-blinking', treeBlinking && treeLightsOn === TREE_LIGHT_COUNT);
  }

  function clearTreeLights() {
    clearTimeout(treeLightsTimer);
    clearTimeout(treeBlinkTimer);
    treeLightsTimer = null;
    treeLightsEndAt = null;
    treeBlinkTimer = null;
    treeBlinkAt = null;
    treeBlinking = false;
    treeLightsOn = 0;
    document.body.classList.remove('christmas-tree-cursor');
    const tree = document.getElementById('christmasTree');
    if (tree) updateTreeLights(tree);
  }

  function updateTreePosition() {
    const tree = document.getElementById('christmasTree');
    if (!tree) return;
    const area = document.getElementById('notifArea');
    const notification = area?.querySelector('.notif');
    if (!notification) {
      tree.style.bottom = '';
      tree.classList.remove('opposite-side');
      return;
    }
    const gap = 10;
    const defaultBottom = window.innerWidth <= 600 ? 14 : 20;
    const bottom = window.innerHeight - area.getBoundingClientRect().top + gap;
    const roomAbove = window.innerHeight - bottom - tree.getBoundingClientRect().height;
    const canMoveUp = roomAbove >= 60;
    tree.style.bottom = canMoveUp ? `${Math.max(defaultBottom, Math.ceil(bottom))}px` : '';
    tree.classList.toggle('opposite-side', !canMoveUp);
  }

  function syncChristmasTree(enabled, palette) {
    if (treeLightsEndAt && Date.now() >= treeLightsEndAt) clearTreeLights();
    else if (treeBlinkAt && Date.now() >= treeBlinkAt) {
      clearTimeout(treeBlinkTimer);
      treeBlinkTimer = null;
      treeBlinking = true;
    }
    let tree = document.getElementById('christmasTree');
    if (!enabled || palette !== 'christmas-tree') {
      tree?.remove();
      document.body.classList.remove('christmas-tree-cursor');
      if (!enabled) clearTreeLights();
      return;
    }
    if (!tree) {
      tree = document.createElement('div');
      tree.id = 'christmasTree';
      tree.className = 'christmas-tree-decoration';
      tree.setAttribute('aria-hidden', 'true');
      tree.innerHTML = TREE_MARKUP;
      document.body.appendChild(tree);
    }
    updateTreeLights(tree);
    updateTreePosition();
    document.body.classList.toggle('christmas-tree-cursor', treeLightsOn === TREE_LIGHT_COUNT);
  }

  function onButtonCopied() {
    if (!document.body.classList.contains('christmas-theme') ||
        document.body.dataset.christmasPalette !== 'christmas-tree' ||
        !document.getElementById('christmasTree')) return;
    if (treeLightsEndAt && Date.now() >= treeLightsEndAt) clearTreeLights();
    if (treeLightsOn === TREE_LIGHT_COUNT) return;
    treeLightsOn++;
    if (treeLightsOn === TREE_LIGHT_COUNT) {
      treeLightsEndAt = Date.now() + TREE_LIGHT_DURATION;
      treeLightsTimer = setTimeout(clearTreeLights, TREE_LIGHT_DURATION);
      treeBlinkAt = Date.now() + TREE_BLINK_DELAY;
      treeBlinkTimer = setTimeout(() => {
        treeBlinkTimer = null;
        treeBlinking = true;
        const tree = document.getElementById('christmasTree');
        if (tree) updateTreeLights(tree);
      }, TREE_BLINK_DELAY);
    }
    document.body.classList.toggle('christmas-tree-cursor', treeLightsOn === TREE_LIGHT_COUNT);
    const tree = document.getElementById('christmasTree');
    if (tree) updateTreeLights(tree);
  }

  function canSnow() {
    return document.body.classList.contains('christmas-theme') &&
      document.visibilityState !== 'hidden' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  }

  function removeBlizzard() {
    clearTimeout(blizzardTimer);
    clearTimeout(blizzardClearTimer);
    blizzardTimer = blizzardClearTimer = null;
    blizzardClearing = false;
    blizzardCanvas?.remove();
    blizzardCanvas = null;
  }

  function sizeBlizzard() {
    if (!blizzardCanvas) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    blizzardCanvas.width = Math.ceil(window.innerWidth * scale);
    blizzardCanvas.height = Math.ceil(Math.max(0, window.innerHeight - 48) * scale);
    const context = blizzardCanvas.getContext('2d');
    if (!context) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = '#f6faff';
    context.fillRect(0, 0, window.innerWidth, Math.max(0, window.innerHeight - 48));
  }

  function startBlizzard() {
    blizzardTimer = null;
    if (!canSnow() || !snowing || (firstSnowing && !BLIZZARD_PREVIEW)) return;
    if (firstSnowing) {
      clearTimeout(firstSnowTimer);
      firstSnowTimer = null;
      firstSnowing = false;
    }
    blizzardCanvas = document.createElement('canvas');
    blizzardCanvas.className = 'christmas-blizzard';
    blizzardCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(blizzardCanvas);
    sizeBlizzard();
    requestAnimationFrame(() => blizzardCanvas?.classList.add('is-visible'));
  }

  function scheduleBlizzard() {
    clearTimeout(blizzardTimer);
    const delay = BLIZZARD_PREVIEW ? 1000 :
      Math.max(0, BLIZZARD_DELAY - (Date.now() - lastInteractionAt));
    blizzardTimer = setTimeout(startBlizzard, delay);
  }

  function scratchBlizzard(event) {
    if (!blizzardCanvas || event.pointerType === 'touch' || event.clientY < 48) return;
    const context = blizzardCanvas.getContext('2d');
    if (!context) return;
    const x = event.clientX;
    const y = event.clientY - 48;
    const fade = context.createRadialGradient(x, y, 8, x, y, 52);
    fade.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = fade;
    context.fillRect(x - 52, y - 52, 104, 104);
    context.globalCompositeOperation = 'source-over';
  }

  function beginBlizzardClear() {
    if (!blizzardCanvas || blizzardClearing) return;
    blizzardClearing = true;
    blizzardCanvas.classList.add('is-clearing');
    clearTimeout(snowStopTimer);
    snowStopTimer = null;
    blizzardClearTimer = setTimeout(() => {
      blizzardClearTimer = null;
      hideSnow();
      if (canSnow()) scheduleSnow(NEXT_SNOW_DELAY);
    }, BLIZZARD_CLEAR_DELAY);
  }

  function hideSnow() {
    snowing = false;
    document.body.classList.toggle('christmas-snowing', false);
    removeBlizzard();
  }

  function clearSnowTimers() {
    clearTimeout(snowTimer);
    clearTimeout(snowStopTimer);
    clearTimeout(firstSnowTimer);
    clearTimeout(blizzardTimer);
    clearTimeout(blizzardClearTimer);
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
      scheduleBlizzard();
    }, delay);
  }

  function syncSnow() {
    if (!canSnow()) {
      clearSnowTimers();
      hideSnow();
      snowReady = false;
      lastInteractionAt = null;
      if (!document.body.classList.contains('christmas-theme')) snowShownOnce = false;
      return;
    }
    if (snowReady) return;
    snowReady = true;
    lastInteractionAt = Date.now();
    if (snowShownOnce) {
      if (BLIZZARD_PREVIEW) {
        snowing = true;
        document.body.classList.add('christmas-snowing');
        scheduleBlizzard();
        return;
      }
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
    if (BLIZZARD_PREVIEW) scheduleBlizzard();
  }

  function onInteraction(event) {
    if (document.body.dataset.christmasPalette === 'chocolate') scheduleChocolate();
    if (!canSnow()) return;
    lastInteractionAt = Date.now();
    if (firstSnowing) return;
    if (blizzardCanvas) {
      if (event.type === 'pointermove') scratchBlizzard(event);
      beginBlizzardClear();
      return;
    }
    if (snowing) scheduleBlizzard();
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
    syncChristmasTree(enabled, palette);
    syncSilentNightStars(enabled, palette);
    scheduleChocolate();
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
    document.addEventListener('blu:button-copied', onButtonCopied);
    window.addEventListener('resize', () => { sizeBlizzard(); updateTreePosition(); });
    const notificationArea = document.getElementById('notifArea');
    if (notificationArea && window.MutationObserver) {
      new window.MutationObserver(() => requestAnimationFrame(updateTreePosition))
        .observe(notificationArea, { childList: true, subtree: true });
    }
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
