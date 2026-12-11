// Seasonal colors begin on November 30; local preview simulates the handoff.
(() => {
  const START = Date.parse('2026-11-30T13:00:00-03:00');
  const CHRISTMAS_LOGO = 'libs/events/christmas/icons/blu-christmas.svg';
  const PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('christmas-preview') === '1';
  const BLIZZARD_PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('nevasca') === 'true';
  const STEAM_PREVIEW = ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('steam') === 'true';
  const NEXT_SNOW_DELAY = 2 * 60 * 1000;
  const WINTER_SNOW_DELAY = 60 * 1000;
  const FIRST_SNOW_DURATION = 2 * 60 * 1000;
  const SNOW_STOP_DELAY = 60 * 1000;
  const WINTER_SNOW_STOP_DELAY = 30 * 1000;
  const BLIZZARD_DELAY = 15 * 60 * 1000;
  const WINTER_BLIZZARD_DELAY = 7 * 60 * 1000;
  const WINTER_FROST_INTERVAL = 25 * 1000;
  const WINTER_CURSOR_IDLE_DELAY = 3 * 60 * 1000;
  const WINTER_CURSOR_ACTIVE_DURATION = 3 * 60 * 1000;
  const WINTER_CURSOR_BLINK_LEAD = 30 * 1000;
  const WINTER_CURSOR_BLINK_INTERVAL = 450;
  const BLIZZARD_CLEAR_DELAY = 3 * 60 * 1000;
  const CHOCOLATE_IDLE_DELAY = 5 * 60 * 1000;
  const SHOOTING_STAR_DURATION = 1800;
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
  let steamPreviewPending = STEAM_PREVIEW;
  let shootingStar = null;
  let shootingStarTimer = null;
  let snowReady = false;
  let snowPalette = null;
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
  const frostedButtons = new Set();
  const frostedThisSnowfall = new Set();
  const thawTimers = new Map();
  let frostTimer = null;
  let winterCursorIdleTimer = null;
  let winterCursorEndTimer = null;
  let winterCursorBlinkStartTimer = null;
  let winterCursorBlinkTimer = null;
  let winterCursorEndAt = null;
  let winterCursorActive = false;

  function canUseWinterCursor() {
    return document.body.classList.contains('christmas-theme') &&
      document.body.dataset.christmasPalette === 'winter' &&
      !document.body.classList.contains('edit-mode') &&
      document.visibilityState !== 'hidden';
  }

  function clearWinterCursor() {
    [winterCursorIdleTimer, winterCursorEndTimer, winterCursorBlinkStartTimer,
      winterCursorBlinkTimer].forEach(clearTimeout);
    winterCursorIdleTimer = winterCursorEndTimer = winterCursorBlinkStartTimer =
      winterCursorBlinkTimer = winterCursorEndAt = null;
    winterCursorActive = false;
    document.body.classList.remove('christmas-winter-cursor');
    document.body.classList.remove('christmas-winter-cursor-blink-off');
  }

  function activateWinterCursor() {
    clearTimeout(winterCursorIdleTimer);
    winterCursorIdleTimer = null;
    if (winterCursorActive) return;
    winterCursorActive = true;
    document.body.classList.add('christmas-winter-cursor');
  }

  function scheduleWinterCursorIdle() {
    clearTimeout(winterCursorIdleTimer);
    winterCursorIdleTimer = setTimeout(() => {
      winterCursorIdleTimer = null;
      if (canUseWinterCursor()) activateWinterCursor();
    }, WINTER_CURSOR_IDLE_DELAY);
  }

  function expireWinterCursor() {
    winterCursorEndTimer = null;
    if (blizzardCanvas && canUseWinterCursor()) return;
    clearWinterCursor();
    if (canUseWinterCursor()) scheduleWinterCursorIdle();
  }

  function blinkWinterCursor() {
    winterCursorBlinkTimer = null;
    if (!winterCursorActive || !canUseWinterCursor() ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    document.body.classList.toggle('christmas-winter-cursor-blink-off');
    winterCursorBlinkTimer = setTimeout(blinkWinterCursor, WINTER_CURSOR_BLINK_INTERVAL);
  }

  function onWinterCursorInteraction() {
    if (!canUseWinterCursor()) return;
    if (!winterCursorActive) {
      scheduleWinterCursorIdle();
      return;
    }
    if (winterCursorEndAt) return;
    winterCursorEndAt = Date.now() + WINTER_CURSOR_ACTIVE_DURATION;
    winterCursorEndTimer = setTimeout(expireWinterCursor, WINTER_CURSOR_ACTIVE_DURATION);
    winterCursorBlinkStartTimer = setTimeout(() => {
      winterCursorBlinkStartTimer = null;
      blinkWinterCursor();
    }, WINTER_CURSOR_ACTIVE_DURATION - WINTER_CURSOR_BLINK_LEAD);
  }

  function syncWinterCursor() {
    if (!canUseWinterCursor()) {
      clearWinterCursor();
      return;
    }
    if (blizzardCanvas) {
      activateWinterCursor();
      return;
    }
    if (winterCursorEndAt && Date.now() >= winterCursorEndAt) {
      expireWinterCursor();
      return;
    }
    if (!winterCursorActive && !winterCursorIdleTimer) scheduleWinterCursorIdle();
  }

  function nextSnowDelay() {
    return document.body.dataset.christmasPalette === 'winter' ? WINTER_SNOW_DELAY : NEXT_SNOW_DELAY;
  }

  function snowStopDelay() {
    return document.body.dataset.christmasPalette === 'winter' ? WINTER_SNOW_STOP_DELAY : SNOW_STOP_DELAY;
  }

  function blizzardDelay() {
    return document.body.dataset.christmasPalette === 'winter' ? WINTER_BLIZZARD_DELAY : BLIZZARD_DELAY;
  }

  function clearWinterFrost() {
    clearTimeout(frostTimer);
    frostTimer = null;
    frostedButtons.forEach(button => button.classList.remove('winter-frosted'));
    frostedButtons.clear();
    frostedThisSnowfall.clear();
    thawTimers.forEach((timer, button) => {
      clearTimeout(timer);
      button.classList.remove('winter-thaw');
    });
    thawTimers.clear();
  }

  function syncWinterFrost() {
    if (!snowing || document.body.dataset.christmasPalette !== 'winter' ||
        document.body.classList.contains('edit-mode') || document.visibilityState === 'hidden') {
      clearWinterFrost();
      return;
    }
    const open = button => {
      const section = button.closest('.section-wrap');
      const copyButton = button.querySelector('.copy-btn');
      return button.isConnected && section && !section.classList.contains('collapsed') &&
        (blizzardCanvas || (!button.classList.contains('search-hidden') &&
          !section.classList.contains('search-hidden'))) && copyButton &&
        (blizzardCanvas || !copyButton.disabled);
    };
    const visible = button => {
      if (!open(button) || !button.getClientRects().length) return false;
      const rect = button.getBoundingClientRect();
      return (
        rect.bottom > 48 && rect.top < window.innerHeight &&
        rect.right > 0 && rect.left < window.innerWidth);
    };
    frostedButtons.forEach(button => {
      if (open(button) && (blizzardCanvas || visible(button))) return;
      button.classList.remove('winter-frosted');
      frostedButtons.delete(button);
    });
    if (blizzardCanvas) {
      document.querySelectorAll('#sections .btn-wrap').forEach(button => {
        if (!open(button) || frostedThisSnowfall.has(button)) return;
        button.classList.add('winter-frosted');
        frostedButtons.add(button);
        frostedThisSnowfall.add(button);
      });
      return;
    }
    if (frostTimer || frostedThisSnowfall.size >= 2) return;
    frostTimer = setTimeout(() => {
      frostTimer = null;
      const available = [...document.querySelectorAll('#sections .btn-wrap')]
        .filter(button => visible(button) && !frostedThisSnowfall.has(button));
      if (available.length) {
        const button = available[Math.floor(Math.random() * available.length)];
        button.classList.add('winter-frosted');
        frostedButtons.add(button);
        frostedThisSnowfall.add(button);
      }
      syncWinterFrost();
    }, WINTER_FROST_INTERVAL);
  }

  function thawCopiedButton(id) {
    if (document.body.dataset.christmasPalette !== 'winter') return;
    for (const button of frostedButtons) {
      if (button.dataset.id !== String(id)) continue;
      frostedButtons.delete(button);
      button.classList.remove('winter-frosted');
      button.classList.add('winter-thaw');
      const timer = setTimeout(() => {
        button.classList.remove('winter-thaw');
        thawTimers.delete(button);
      }, 700);
      thawTimers.set(button, timer);
      break;
    }
  }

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

  function clearShootingStar() {
    clearTimeout(shootingStarTimer);
    shootingStarTimer = null;
    shootingStar?.remove();
    shootingStar = null;
  }

  function showShootingStar() {
    if (!document.body.classList.contains('christmas-theme') ||
        document.body.dataset.christmasPalette !== 'silent-night' ||
        document.visibilityState === 'hidden' ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    clearShootingStar();
    shootingStar = document.createElement('span');
    shootingStar.id = 'christmasShootingStar';
    shootingStar.className = 'christmas-shooting-star';
    shootingStar.setAttribute('aria-hidden', 'true');
    shootingStar.style.left = `${20 + Math.round(Math.random() * 50)}%`;
    shootingStar.style.top = `${10 + Math.round(Math.random() * 35)}%`;
    document.body.appendChild(shootingStar);
    shootingStarTimer = setTimeout(clearShootingStar, SHOOTING_STAR_DURATION);
  }

  function syncSilentNightStars(enabled, palette) {
    let stars = document.getElementById('christmasStars');
    if (!enabled || palette !== 'silent-night' || document.visibilityState === 'hidden') {
      stars?.remove();
      clearShootingStar();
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
    steamPreviewPending = STEAM_PREVIEW;
    updateCupBlizzardPocket();
  }

  function scheduleChocolate(interaction = false) {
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
      document.body.appendChild(cup);
      updateCupPosition();
    }
    if (!interaction && (chocolateTimer || cup.classList.contains('is-steaming'))) return;
    cup.classList.remove('is-steaming');
    updateCupBlizzardPocket();
    clearTimeout(chocolateTimer);
    if (steamPreviewPending) {
      steamPreviewPending = false;
      cup.classList.add('is-steaming');
      updateCupBlizzardPocket();
      return;
    }
    chocolateTimer = setTimeout(() => {
      chocolateTimer = null;
      if (!document.body.classList.contains('christmas-theme') ||
          document.body.dataset.christmasPalette !== 'chocolate' ||
          document.visibilityState === 'hidden') return;
      cup.classList.add('is-steaming');
      updateCupBlizzardPocket();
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

  function updateDecorationPosition(element, defaultBottom) {
    if (!element) return;
    const area = document.getElementById('notifArea');
    const notification = area?.querySelector('.notif');
    if (!notification) {
      element.style.bottom = '';
      element.classList.remove('opposite-side');
      return;
    }
    const gap = 10;
    const bottom = window.innerHeight - area.getBoundingClientRect().top + gap;
    const roomAbove = window.innerHeight - bottom - element.getBoundingClientRect().height;
    const canMoveUp = roomAbove >= 60;
    element.style.bottom = canMoveUp ? `${Math.max(defaultBottom, Math.ceil(bottom))}px` : '';
    element.classList.toggle('opposite-side', !canMoveUp);
  }

  function updateTreePosition() {
    updateDecorationPosition(document.getElementById('christmasTree'), window.innerWidth <= 600 ? 14 : 20);
  }

  function updateCupPosition() {
    updateDecorationPosition(document.getElementById('christmasChocolateCup'), window.innerWidth <= 600 ? 12 : 16);
    updateCupBlizzardPocket();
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
    document.body.classList.remove('christmas-blizzarding');
    if (winterCursorEndAt && !winterCursorEndTimer) syncWinterCursor();
  }

  function updateCupBlizzardPocket() {
    if (!blizzardCanvas) return;
    const cup = document.getElementById('christmasChocolateCup');
    let mask = '';
    if (cup?.classList.contains('is-steaming')) {
      const rect = cup.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 3 - 48;
      mask = `radial-gradient(ellipse 70px 85px at ${x}px ${y}px, transparent 32%, #000 100%)`;
    }
    blizzardCanvas.style.maskImage = mask;
    blizzardCanvas.style.webkitMaskImage = mask;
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
    updateCupBlizzardPocket();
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
    document.body.classList.add('christmas-blizzarding');
    syncWinterCursor();
    clearTimeout(frostTimer);
    frostTimer = null;
    thawTimers.forEach((timer, button) => {
      clearTimeout(timer);
      button.classList.remove('winter-thaw');
    });
    thawTimers.clear();
    frostedThisSnowfall.clear();
    syncWinterFrost();
    sizeBlizzard();
    requestAnimationFrame(() => blizzardCanvas?.classList.add('is-visible'));
  }

  function scheduleBlizzard() {
    clearTimeout(blizzardTimer);
    const delay = BLIZZARD_PREVIEW ? 1000 :
      Math.max(0, blizzardDelay() - (Date.now() - lastInteractionAt));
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
      if (canSnow()) scheduleSnow(nextSnowDelay());
    }, BLIZZARD_CLEAR_DELAY);
  }

  function hideSnow() {
    snowing = false;
    document.body.classList.toggle('christmas-snowing', false);
    clearWinterFrost();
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
      syncWinterFrost();
      scheduleBlizzard();
    }, delay);
  }

  function syncSnow() {
    const palette = document.body.dataset.christmasPalette;
    if (snowReady && snowPalette !== palette &&
        (snowPalette === 'winter' || palette === 'winter')) {
      clearSnowTimers();
      hideSnow();
      snowReady = false;
    }
    snowPalette = palette;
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
      scheduleSnow(nextSnowDelay());
      return;
    }
    snowShownOnce = true;
    snowing = firstSnowing = true;
    document.body.classList.add('christmas-snowing');
    syncWinterFrost();
    firstSnowTimer = setTimeout(() => {
      firstSnowTimer = null;
      firstSnowing = false;
      hideSnow();
      if (canSnow()) scheduleSnow(nextSnowDelay());
    }, FIRST_SNOW_DURATION);
    if (BLIZZARD_PREVIEW) scheduleBlizzard();
  }

  function onInteraction(event) {
    onWinterCursorInteraction();
    if (document.body.dataset.christmasPalette === 'chocolate') scheduleChocolate(true);
    if (event?.type === 'input' && document.body.dataset.christmasPalette === 'winter') {
      requestAnimationFrame(syncWinterFrost);
    }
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
      }, snowStopDelay());
    }
    scheduleSnow(nextSnowDelay());
    if (document.body.dataset.christmasPalette === 'winter') requestAnimationFrame(syncWinterFrost);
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
    syncWinterFrost();
    syncWinterCursor();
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
    document.addEventListener('blu:button-copied', event => {
      onButtonCopied();
      thawCopiedButton(event?.detail?.id);
      showShootingStar();
    });
    window.addEventListener('resize', () => { sizeBlizzard(); updateTreePosition(); updateCupPosition(); });
    window.addEventListener('scroll', syncWinterFrost, { passive: true });
    const notificationArea = document.getElementById('notifArea');
    if (notificationArea && window.MutationObserver) {
      new window.MutationObserver(() => requestAnimationFrame(() => {
        updateTreePosition();
        updateCupPosition();
      }))
        .observe(notificationArea, { childList: true, subtree: true });
    }
    const sections = document.getElementById('sections');
    if (sections && window.MutationObserver) {
      new window.MutationObserver(() => requestAnimationFrame(syncWinterFrost))
        .observe(sections, { childList: true, subtree: true });
    }
    if (window.MutationObserver) {
      new window.MutationObserver(() => requestAnimationFrame(() => {
        syncWinterFrost();
        syncWinterCursor();
      }))
        .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    ['pointermove', 'pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach(name => {
      document.addEventListener(name, onInteraction, { passive: true });
    });
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', () => {
      syncSnow();
      syncWinterCursor();
    });
    syncChristmasTheme();
  }

  window.initChristmasTheme = initChristmasTheme;
  window.toggleChristmasTheme = toggleChristmasTheme;
  window.setChristmasPalette = setChristmasPalette;
})();
