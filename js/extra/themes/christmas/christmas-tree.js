function createChristmasTree(updateDecorationPosition) {
  const TREE_LIGHT_COUNT = 8;
  const TREE_LIGHT_DURATION = 3 * 60 * 1000;
  const TREE_BLINK_DELAY = 30 * 1000;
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
    updateDecorationPosition(document.getElementById('christmasTree'), window.innerWidth <= 600 ? 14 : 20);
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

  return { sync: syncChristmasTree, onButtonCopied, updatePosition: updateTreePosition };
}
