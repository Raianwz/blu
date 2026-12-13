function createChristmasSilentNight() {
  const SHOOTING_STAR_DURATION = 1800;
  let shootingStar = null;
  let shootingStarTimer = null;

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

  return { sync: syncSilentNightStars, onButtonCopied: showShootingStar };
}
