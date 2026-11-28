const grid = document.querySelector('#project-grid');
const filterButtons = [...document.querySelectorAll('.filter')];
const searchInput = document.querySelector('#design-search');
const collectionFilter = document.querySelector('#collection-filter');
const sortSelect = document.querySelector('#design-sort');
const dialog = document.querySelector('#lookbook');
const art = document.querySelector('.lookbook-art');
const artWindow = document.querySelector('#look-art-window');
const zoomButton = document.querySelector('.zoom-button');
let products = [];
let collections = [];
let visibleProducts = [];
let audience = 'all';
let modalProducts = [];
let currentProduct;
let currentView = 0;
let collectionMode = false;
let returnFocus;
let savedOnly = false;
let cardView = 'front';
let toastTimer;
let savedDesigns = new Set();
try {
  const stored = JSON.parse(localStorage.getItem('moments-saved-designs') || '[]');
  if (Array.isArray(stored)) savedDesigns = new Set(stored.filter(id => typeof id === 'string'));
} catch { /* The catalogue also works when browser storage is unavailable. */ }

const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const assetURL = path => `/${path.replace(/^\//, '')}`;
const categoryName = category => category === 'kids' ? 'Kids’ wear' : 'Women’s wear';
const collectionFor = product => collections.find(collection => collection.id === product.collectionId);

function viewFor(product, index = 0) {
  const view = product.views[index] || product.views[0];
  return {...product, ...view};
}

function cropStyles(view) {
  const {x, y, width, height} = view.crop;
  return {
    ratio: width / height,
    image: `width:${view.sourceWidth / width * 100}%;left:${-x / width * 100}%;top:${-y / height * 100}%;height:auto`
  };
}

function artMarkup(product, options = {}) {
  const view = viewFor(product, options.viewIndex || 0);
  const {ratio, image} = cropStyles(view);
  // Approved studio sheets keep one complete figure inside each half.
  const fittedWidth = Math.min(100, ratio / (3 / 4) * 100);
  return `<div class="product-art-frame" style="--product-backdrop:${view.backdropColor || '#fff'}"><div class="art-window" style="aspect-ratio:${ratio};width:${fittedWidth}%;--crop-ratio:${ratio}"><img src="${assetURL(view.source)}" style="${image}" alt="${options.decorative ? '' : escapeHTML(product.name + ' — ' + categoryName(product.category))}" loading="lazy" width="${view.sourceWidth}" height="${view.sourceHeight}"></div></div>`;
}

function backIndex(product) {
  return product.views.findIndex(view => /^back/i.test(view.label));
}

function updateSavedControls() {
  document.querySelector('#saved-count').textContent = String(savedDesigns.size);
  const savedButton = document.querySelector('#show-saved');
  savedButton.setAttribute('aria-pressed', String(savedOnly));
  savedButton.setAttribute('aria-label', `${savedOnly ? 'Show all designs' : 'Show saved designs'}, ${savedDesigns.size} saved`);
  if (currentProduct) {
    const saved = savedDesigns.has(currentProduct.id);
    const button = document.querySelector('#save-design');
    button.setAttribute('aria-pressed', String(saved));
    button.innerHTML = `<span aria-hidden="true">${saved ? '♥' : '♡'}</span> ${saved ? 'Saved design' : 'Save design'}`;
  }
}

function showToast(message) {
  const toast = document.querySelector('#catalog-toast');
  (dialog.open ? dialog : document.body).append(toast);
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

function toggleSaved(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  const wasSaved = savedDesigns.has(id);
  if (wasSaved) savedDesigns.delete(id); else savedDesigns.add(id);
  try { localStorage.setItem('moments-saved-designs', JSON.stringify([...savedDesigns])); } catch { /* Session saving remains available. */ }
  renderProducts();
  updateSavedControls();
  if (!dialog.open) {
    (document.querySelector(`[data-save="${id}"]`) || document.querySelector('#show-saved')).focus({preventScroll:true});
  }
  showToast(wasSaved ? `${product.name} removed from saved designs.` : `${product.name} saved.`);
}

function renderProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  visibleProducts = products.filter(product => {
    const collection = collectionFor(product);
    const matchesAudience = audience === 'all' || product.category === audience;
    const matchesCollection = collectionFilter.value === 'all' || product.collectionId === collectionFilter.value;
    const haystack = `${product.name} ${product.type} ${product.description} ${product.code} ${categoryName(product.category)} ${collection.name} ${collection.originalName} ${collection.palette.map(([name]) => name).join(" ")}`.toLocaleLowerCase();
    return matchesAudience && matchesCollection && (!savedOnly || savedDesigns.has(product.id)) && (!query || haystack.includes(query));
  });
  if (sortSelect.value === 'name') visibleProducts.sort((a, b) => a.name.localeCompare(b.name));
  filterButtons.forEach(button => {
    const active = button.dataset.filter === audience;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  grid.innerHTML = visibleProducts.map(product => {
    const collection = collectionFor(product);
    const reverse = backIndex(product);
    const front = viewFor(product);
    const back = reverse >= 0 ? viewFor(product, reverse) : null;
    const saved = savedDesigns.has(product.id);
    const frontNote = front.generated ? `<span class="product-front-note">${product.collectionId === 'ethnic' ? 'AI studio front' : 'AI-refined front'}</span>` : '';
    const backNote = back ? `<span class="product-image-note">Back · ${back.generated ? 'AI concept' : 'Original artwork'}</span>` : '';
    return `<article class="product" data-id="${product.id}"><div class="product-visual"><button class="product-image-button" data-product="${product.id}" aria-label="View ${escapeHTML(product.name)}">${artMarkup(product)}${back ? `<div class="product-back-preview" aria-hidden="true">${artMarkup(product, {viewIndex:reverse,decorative:true})}</div>` : ''}<span class="product-category">${categoryName(product.category)}</span>${frontNote}${backNote}</button><button class="product-save" data-save="${product.id}" aria-pressed="${saved}" aria-label="${saved ? 'Unsave' : 'Save'} ${escapeHTML(product.name)}">${saved ? '♥' : '♡'}</button><button class="product-quick-view" data-product="${product.id}">Quick view <span aria-hidden="true">↗</span></button></div><div class="product-meta"><p class="product-collection">${escapeHTML(collection.name)} <span class="product-code">${product.code}</span></p><h3 class="product-name"><button data-product="${product.id}">${escapeHTML(product.name)}</button></h3><p class="product-type">${escapeHTML(product.type)}</p><button class="product-view-link" data-product="${product.id}">Explore design <span aria-hidden="true">↗</span></button></div></article>`;
  }).join('');
  grid.dataset.cardView = cardView;
  grid.setAttribute('aria-busy', 'false');
  document.querySelector('#catalog-empty').hidden = visibleProducts.length > 0;
  document.querySelector('#catalog-empty h3').textContent = savedOnly && savedDesigns.size === 0 ? 'Your favourites begin here.' : 'No designs found.';
  document.querySelector('#catalog-empty p').textContent = savedOnly && savedDesigns.size === 0 ? 'Tap the heart on a design to save it to your edit.' : 'Try another name or explore the complete catalogue.';
  const count = visibleProducts.length;
  document.querySelector('.results-count').textContent = `${String(count).padStart(2, '0')} ${count === 1 ? 'DESIGN' : 'DESIGNS'}`;
  updateSavedControls();
}

function resetCatalog() {
  audience = 'all';
  savedOnly = false;
  searchInput.value = '';
  collectionFilter.value = 'all';
  sortSelect.value = 'featured';
  renderProducts();
}

function resetZoom() {
  art.classList.remove('is-zoomed');
  zoomButton.setAttribute('aria-pressed', 'false');
  zoomButton.setAttribute('aria-label', 'Enlarge design');
  zoomButton.innerHTML = '<span aria-hidden="true">⤢</span> Enlarge';
  art.scrollTop = 0;
  art.scrollLeft = 0;
}

function renderView() {
  resetZoom();
  const product = currentProduct;
  const collection = collectionFor(product);
  const hasGroupBoard = ['ethnic', 'ocean', 'folk'].includes(product.collectionId);
  const original = hasGroupBoard ? collection : (product.originalArtwork || product);
  const view = collectionMode
    ? {...original, crop: {x:0, y:0, width:original.sourceWidth, height:original.sourceHeight}, label:hasGroupBoard ? 'Collection overview' : 'Original design sheet'}
    : viewFor(product, currentView);
  const {ratio, image} = cropStyles(view);
  art.style.setProperty('--stage-background', view.backdropColor || '#fff');
  artWindow.style.setProperty('--crop-ratio', ratio);
  artWindow.style.aspectRatio = String(ratio);
  const img = document.querySelector('#look-image');
  img.src = assetURL(view.source);
  img.alt = collectionMode ? `${hasGroupBoard ? collection.originalName : product.name} — complete original artwork` : `${product.name} — ${view.label}`;
  img.style.cssText = image;
  const provenance = document.querySelector('#view-provenance');
  provenance.textContent = collectionMode ? 'Original portfolio artwork' : (view.provenance || 'Original portfolio artwork');
  provenance.dataset.kind = !collectionMode && view.generated ? 'generated' : 'original';
  document.querySelector('#product-views').innerHTML = product.views.map((item, index) => `<button data-view="${index}" aria-pressed="${!collectionMode && index === currentView}">${escapeHTML(item.label)}</button>`).join('');
  const fullButton = document.querySelector('#show-collection');
  fullButton.textContent = collectionMode ? 'Return to this design ↗' : hasGroupBoard ? 'View collection overview ↗' : 'View full design sheet ↗';
  fullButton.setAttribute('aria-pressed', String(collectionMode));
  art.classList.toggle('showing-collection', collectionMode);
}

function showProduct(product, preferredView = 0) {
  currentProduct = product;
  currentView = preferredView;
  collectionMode = false;
  const collection = collectionFor(product);
  document.querySelector('#look-title').textContent = product.name;
  document.querySelector('#look-category').textContent = `${categoryName(product.category).toLocaleUpperCase()} / ${product.type.toLocaleUpperCase()}`;
  document.querySelector('#look-subtitle').textContent = `${collection.name} · ${product.code}`;
  document.querySelector('#look-description').textContent = product.description;
  document.querySelector('#design-facts').innerHTML = [['Collection', collection.name], ['Category', categoryName(product.category)], ['Silhouette', product.type], ['Design reference', product.code]].map(([label,value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join('');
  document.querySelector('#enquire-design').href = 'https://www.behance.net/ishitapriya3';
  document.querySelector('#look-source').href = collection.sourceUrl;
  document.querySelector('#look-source').innerHTML = 'Explore project on Behance <span aria-hidden="true">↗</span>';
  document.querySelector('#look-palette').innerHTML = collection.palette.map(([name, colour]) => `<span style="background:${colour}" title="${escapeHTML(name)}" role="img" aria-label="${escapeHTML(name)}"></span>`).join('');
  const position = modalProducts.findIndex(item => item.id === product.id) + 1;
  document.querySelector('#look-count').textContent = `${String(position).padStart(2, '0')} / ${String(modalProducts.length).padStart(2, '0')} DESIGNS`;
  const singleDesign = modalProducts.length <= 1;
  document.querySelector('#previous-look').disabled = singleDesign;
  document.querySelector('#next-look').disabled = singleDesign;
  renderView();
  updateSavedControls();
}

function openProduct(id, options = {}) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  returnFocus = document.activeElement;
  modalProducts = options.scope === 'collection'
    ? products.filter(item => item.collectionId === product.collectionId)
    : options.scope === 'all' ? products.slice()
    : visibleProducts.some(item => item.id === id) ? visibleProducts.slice() : products.slice();
  const requestedView = options.viewIndex ?? (options.view === 'collection'
    ? product.views.findIndex(view => view.label === 'Collection look')
    : 0);
  showProduct(product, Math.max(0, requestedView));
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('modal-open');
  dialog.scrollTop = 0;
  document.querySelector('.close-lookbook').focus({preventScroll:true});
}

function moveProduct(direction) {
  if (!modalProducts.length) return;
  const focusedElement = document.activeElement;
  const index = modalProducts.findIndex(item => item.id === currentProduct.id);
  const next = (index + direction + modalProducts.length) % modalProducts.length;
  showProduct(modalProducts[next]);
  // View controls are recreated when the design changes.
  // Keep keyboard focus in the dialog when its previous control was replaced.
  if (focusedElement && !focusedElement.isConnected) {
    const target = document.querySelector('#product-views [aria-pressed="true"]')
      || document.querySelector('.close-lookbook');
    target.focus({preventScroll:true});
  }
}

filterButtons.forEach(button => button.addEventListener('click', () => {
  audience = button.dataset.filter;
  if (collectionFilter.value !== 'all' && !products.some(product => product.collectionId === collectionFilter.value && (audience === 'all' || product.category === audience))) collectionFilter.value = 'all';
  renderProducts();
}));
searchInput.addEventListener('input', renderProducts);
collectionFilter.addEventListener('change', renderProducts);
sortSelect.addEventListener('change', renderProducts);
document.querySelector('#reset-catalog').addEventListener('click', () => {
  resetCatalog();
  searchInput.focus();
});

document.addEventListener('click', event => {
  const saveTrigger = event.target.closest('[data-save]');
  if (saveTrigger) {toggleSaved(saveTrigger.dataset.save);return;}
  const productTrigger = event.target.closest('[data-product]');
  if (productTrigger) {
    const product = products.find(item => item.id === productTrigger.dataset.product);
    openProduct(productTrigger.dataset.product, {viewIndex:cardView === 'back' && product ? Math.max(0, backIndex(product)) : 0});
  }
  const collectionTrigger = event.target.closest('[data-collection]');
  if (collectionTrigger) {
    resetCatalog();
    collectionFilter.value = collectionTrigger.dataset.collection;
    renderProducts();
    document.querySelector('#work').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
});
document.querySelector('#open-lookbook').addEventListener('click', () => {
  if (products.length) openProduct(products[0].id, {scope:'all'});
});
document.querySelector('.close-lookbook').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  document.body.classList.remove('modal-open');
  resetZoom();
  document.body.append(document.querySelector('#catalog-toast'));
  if (returnFocus?.isConnected && returnFocus !== document.body) returnFocus.focus({preventScroll:true});
  else searchInput.focus({preventScroll:true});
  const url = new URL(location.href);
  if (url.searchParams.has('design')) {
    url.searchParams.delete('design');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
document.querySelector('#previous-look').addEventListener('click', () => moveProduct(-1));
document.querySelector('#next-look').addEventListener('click', () => moveProduct(1));
document.querySelector('#product-views').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (!button) return;
  currentView = Number(button.dataset.view);
  collectionMode = false;
  renderView();
  document.querySelector(`[data-view="${currentView}"]`)?.focus({preventScroll:true});
});
document.querySelector('#show-collection').addEventListener('click', () => {
  collectionMode = !collectionMode;
  renderView();
});
dialog.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowRight') {event.preventDefault();moveProduct(1);}
  if (event.key === 'ArrowLeft') {event.preventDefault();moveProduct(-1);}
});
zoomButton.addEventListener('click', () => {
  const active = art.classList.toggle('is-zoomed');
  zoomButton.setAttribute('aria-pressed', String(active));
  zoomButton.setAttribute('aria-label', active ? 'Fit design to view' : 'Enlarge design');
  zoomButton.innerHTML = active ? '<span aria-hidden="true">⤡</span> Fit design' : '<span aria-hidden="true">⤢</span> Enlarge';
});

document.querySelector('#show-saved').addEventListener('click', () => {
  savedOnly = !savedOnly;
  audience = 'all';
  searchInput.value = '';
  collectionFilter.value = 'all';
  renderProducts();
  document.querySelector('#work').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
});
document.querySelector('.catalog-view-switch').addEventListener('click', event => {
  const button = event.target.closest('button[data-card-view]');
  if (!button) return;
  cardView = button.dataset.cardView;
  grid.dataset.cardView = cardView;
  document.querySelectorAll('.catalog-view-switch button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
});
document.querySelector('#save-design').addEventListener('click', () => {
  if (currentProduct) toggleSaved(currentProduct.id);
});
document.querySelector('#share-design').addEventListener('click', async () => {
  if (!currentProduct) return;
  const url = new URL(location.href);
  url.searchParams.set('design', currentProduct.id);
  url.hash = 'work';
  try {
    await navigator.clipboard.writeText(url.href);
    showToast(`Link copied for ${currentProduct.name}.`);
  } catch {showToast('This browser could not copy the design link.');}
});
let touchStart;
art.addEventListener('touchstart', event => {
  if (art.classList.contains('is-zoomed') || event.touches.length !== 1) {touchStart = null;return;}
  touchStart = {x:event.touches[0].clientX, y:event.touches[0].clientY};
}, {passive:true});
art.addEventListener('touchend', event => {
  if (!touchStart || !currentProduct || art.classList.contains('is-zoomed')) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4 || currentProduct.views.length < 2) return;
  currentView = (currentView + (dx < 0 ? 1 : -1) + currentProduct.views.length) % currentProduct.views.length;
  collectionMode = false;
  renderView();
});

const processData = [
  ['ethnic-reference-study.webp','Lavender colour, texture and drape references','01 / COLOUR & FORM'],
  ['motif-rose-research.webp','Pink and black ornamental motif with its repeating surface pattern','02 / THE MOTIF STUDY'],
  ['folk-sketches.webp','Six line drawings of the Folk Fusion collection before colour and motif placement','03 / THE SILHOUETTE STUDY']
];
const steps = [...document.querySelectorAll('.process-step')];
steps.forEach(step => step.addEventListener('toggle', () => {
  if (!step.open) return;
  steps.forEach(other => {if (other !== step) other.open = false;});
  const [src, alt, caption] = processData[Number(step.dataset.process)];
  const img = document.querySelector('#process-image');
  img.src = `/assets/${src}`;
  img.alt = alt;
  document.querySelector('#process-image-caption').textContent = caption;
}));
const menuButton = document.querySelector('.menu-button');
const mobileNav = document.querySelector('#mobile-nav');
function closeMenu() {
  menuButton.setAttribute('aria-expanded','false');
  menuButton.setAttribute('aria-label','Open navigation');
  mobileNav.hidden = true;
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  menuButton.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
  mobileNav.hidden = open;
});
mobileNav.addEventListener('click', event => {if (event.target.closest('a')) closeMenu();});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {closeMenu();menuButton.focus();}
});
matchMedia('(min-width:761px)').addEventListener('change', event => {if (event.matches) closeMenu();});

async function loadCatalog() {
  grid.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch('/assets/catalog.json', {cache:'no-store'});
    if (!response.ok) throw new Error(`Catalog returned ${response.status}`);
    const catalog = await response.json();
    products = catalog.products;
    collections = catalog.collections;
    savedDesigns = new Set([...savedDesigns].filter(id => products.some(product => product.id === id)));
    renderProducts();
    const sharedDesign = new URLSearchParams(location.search).get('design');
    if (products.some(product => product.id === sharedDesign)) openProduct(sharedDesign, {scope:'all'});
  } catch (error) {
    grid.setAttribute('aria-busy', 'false');
    grid.innerHTML = '<p class="catalog-error" role="alert">The design edit could not load. Please refresh the page, or explore the selected portfolio below.</p>';
    console.error('Unable to load the design catalog:', error.message);
  }
}
loadCatalog();

function initialiseHomepageMotion() {
  const intro = document.querySelector('#brand-intro');
  const scene = document.querySelector('.hero-scene');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let introPlayed = false;
  let introExitTimer;
  let introHideTimer;
  const introKey = 'moments-ishita-intro-v1';
  try { introPlayed = sessionStorage.getItem(introKey) === 'seen'; } catch { /* Optional session decoration. */ }

  function finishIntro() {
    clearTimeout(introExitTimer);
    clearTimeout(introHideTimer);
    if (intro) {intro.hidden = true;intro.classList.remove('is-leaving');}
    document.documentElement.classList.add('intro-complete');
  }

  function maybePlayIntro() {
    const onHomepage = ['', '#home', '#main'].includes(location.hash);
    const sharedDesign = new URLSearchParams(location.search).has('design');
    if (!intro || reducedMotion.matches || introPlayed || !onHomepage || sharedDesign || dialog.open) {
      finishIntro();
      return;
    }
    introPlayed = true;
    try {sessionStorage.setItem(introKey, 'seen');} catch { /* An in-memory flag still prevents repeats during navigation. */ }
    document.documentElement.classList.remove('intro-complete');
    intro.hidden = false;
    intro.classList.remove('is-leaving');
    introExitTimer = setTimeout(() => intro.classList.add('is-leaving'), 700);
    introHideTimer = setTimeout(finishIntro, 950);
  }

  maybePlayIntro();
  window.addEventListener('hashchange', maybePlayIntro);
  reducedMotion.addEventListener('change', () => {if (reducedMotion.matches) finishIntro();});
  // An intro must never obscure keyboard use or delay a visitor's first action.
  document.addEventListener('keydown', () => {if (intro && !intro.hidden) finishIntro();});
  document.addEventListener('pointerdown', () => {if (intro && !intro.hidden) finishIntro();}, {passive:true});

  if (!scene) return;
  let frame;
  const resetDepth = () => {
    cancelAnimationFrame(frame);
    scene.style.setProperty('--tilt-x', '0deg');
    scene.style.setProperty('--tilt-y', '0deg');
    scene.style.setProperty('--pointer-x', '0px');
    scene.style.setProperty('--pointer-y', '0px');
  };
  scene.addEventListener('pointermove', event => {
    if (reducedMotion.matches || !finePointer.matches || event.pointerType === 'touch') return;
    const bounds = scene.getBoundingClientRect();
    const x = Math.max(-.5, Math.min(.5, (event.clientX - bounds.left) / bounds.width - .5));
    const y = Math.max(-.5, Math.min(.5, (event.clientY - bounds.top) / bounds.height - .5));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      scene.style.setProperty('--tilt-x', `${(-y * 1.5).toFixed(2)}deg`);
      scene.style.setProperty('--tilt-y', `${(x * 2).toFixed(2)}deg`);
      scene.style.setProperty('--pointer-x', `${(x * 10).toFixed(2)}px`);
      scene.style.setProperty('--pointer-y', `${(y * 10).toFixed(2)}px`);
    });
  }, {passive:true});
  scene.addEventListener('pointerleave', resetDepth);
  finePointer.addEventListener('change', resetDepth);
  reducedMotion.addEventListener('change', resetDepth);
  document.addEventListener('visibilitychange', () => {if (document.hidden) resetDepth();});
}
initialiseHomepageMotion();
