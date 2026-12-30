(function () {
  const DATA = window.MIST_DATA || { brand: {}, products: [], spaces: [], curations: [], blogs: [] };
  const STORAGE_KEY = 'mist_design_cart_v1';
  const WISH_KEY = 'mist_design_wish_v1';
  const PROMO_KEY = 'mist_design_promo_v1';

  const formatCOP = (val) => '$' + (Number(val) || 0).toLocaleString('es-CO') + ' COP';

  // Mapeo universal de círculos de color y acabado para todas las variantes de productos
  const getVariantSwatch = (label) => {
    if (!label) return '';
    const s = String(label)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    // No mostrar círculo en medidas puras (ej. "0.20 × 0.65 m")
    if (/^\d[\d.,\s*×x]+m?$/.test(s)) return '';

    const rules = [
      [/colores vibrantes|studio 54 color/, 'conic-gradient(#B32428 0deg 90deg, #E2B42D 90deg 180deg, #2D8CA8 180deg 270deg, #2E6B46 270deg 360deg)'],
      [/cromo/, 'linear-gradient(135deg, #F5F7FA 0%, #AEB6BF 48%, #ECEFF3 72%, #7F8C8D 100%)'],
      [/gold|dorado/, 'linear-gradient(135deg, #F6E27A 0%, #C89B3C 55%, #F2D377 100%)'],
      [/wood|madera|nogal|roble/, 'linear-gradient(135deg, #A47148 0%, #6F4518 55%, #8B5A2B 100%)'],
      [/caramel/, '#A86434'],
      [/tabaco/, '#6B3E26'],
      [/hope/, '#8E5B3E'],
      [/onyx|negro|black/, '#1E1E1E'],
      [/white boucle/, '#F3EFE6'],
      [/blanco|white|nube/, '#F8F7F4'],
      [/crema|cream/, '#E9DFCE'],
      [/baby blue/, '#A4CBE2'],
      [/blue navy|navy/, '#1D3557'],
      [/azul caribe/, '#2D8CA8'],
      [/turquoise|turquesa/, '#32949C'],
      [/azul|blue/, '#2B5B84'],
      [/vinotinto/, '#5D1A28'],
      [/borgona/, '#6A1E2A'],
      [/rojo|rubi|red/, '#B32428'],
      [/terracota|terra/, '#B55336'],
      [/naranja|orange/, '#D96B27'],
      [/mostaza|mustard/, '#C99326'],
      [/amarillo|yellow/, '#E2B42D'],
      [/verde oliva|olive/, '#55633B'],
      [/esmeralda|emerald/, '#1B6B4F'],
      [/verde|green/, '#2E6B46'],
      [/morado|purple/, '#6D4378'],
      [/rose pale|rose|rosa/, '#DFB7BC'],
      [/gray|gris/, '#8C9094'],
      [/cuero|leather/, '#7D4B2A'],
      [/tela/, '#D8CEC0']
    ];
    for (const [re, bg] of rules) {
      if (re.test(s)) return bg;
    }
    return '';
  };

  const renderSwatchDot = (label) => {
    const bg = getVariantSwatch(label);
    if (!bg) return '';
    return `<span class="variant-swatch-dot" style="background:${bg};" aria-hidden="true"></span>`;
  };

  const getCart = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; } };
  const saveCart = (items) => { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); updateCartUI(); };

  const getWish = () => { try { return JSON.parse(localStorage.getItem(WISH_KEY) || '[]'); } catch { return []; } };
  const toggleWish = (productId) => {
    let w = getWish();
    if (w.includes(productId)) { w = w.filter(id => id !== productId); toast('Eliminado de favoritos'); }
    else { w.push(productId); toast('Guardado en favoritos ♥'); }
    localStorage.setItem(WISH_KEY, JSON.stringify(w));
    document.querySelectorAll('.js-wish-count').forEach(el => { el.textContent = w.length; });
    document.querySelectorAll(`.prod-heart-btn[data-pid="${productId}"]`).forEach(btn => {
      btn.classList.toggle('liked', w.includes(productId));
      btn.innerHTML = w.includes(productId) ? '♥' : '♡';
    });
  };

  const getPromo = () => localStorage.getItem(PROMO_KEY) === 'MIST10';
  const setPromo = (on) => {
    if (on) localStorage.setItem(PROMO_KEY, 'MIST10');
    else localStorage.removeItem(PROMO_KEY);
    updateCartUI();
  };

  const toast = (msg) => {
    let el = document.getElementById('mistToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mistToast';
      el.className = 'mist-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  };

  const addToCart = (productId, variantIdx = 0, qty = 1) => {
    const p = DATA.products.find(x => x.id === productId);
    if (!p) return;
    const v = (p.variants && p.variants[variantIdx]) || (p.variants && p.variants[0]) || { id: p.id, title: p.title, price: p.price, sku: '' };
    const cart = getCart();
    const key = `${p.id}::${v.id || variantIdx}`;
    const existing = cart.find(c => c.key === key);
    if (existing) existing.qty += qty;
    else {
      cart.push({
        key,
        id: p.id,
        slug: p.slug,
        title: p.title,
        variant: (v.options && v.options.length ? v.options.join(' / ') : (v.title !== p.title ? v.title : 'Edición Estándar')),
        sku: v.sku || '',
        price: v.price || p.price,
        image: v.image || (p.images && p.images[0]) || '',
        qty
      });
    }
    saveCart(cart);
    toast(`Añadido: ${p.title}`);
    openCart();
  };

  const changeQty = (key, delta) => {
    const cart = getCart().map(item => item.key === key ? { ...item, qty: item.qty + delta } : item).filter(item => item.qty > 0);
    saveCart(cart);
  };

  const openCart = () => {
    document.getElementById('cartDrawer')?.classList.add('open');
    document.getElementById('drawerBackdrop')?.classList.add('open');
  };
  const closeCart = () => {
    document.getElementById('cartDrawer')?.classList.remove('open');
    document.getElementById('drawerBackdrop')?.classList.remove('open');
  };

  const updateCartUI = () => {
    const cart = getCart();
    const count = cart.reduce((acc, i) => acc + i.qty, 0);
    document.querySelectorAll('.js-cart-count').forEach(el => { el.textContent = count; });

    const body = document.getElementById('cartDrawerBody');
    const foot = document.getElementById('cartDrawerFoot');
    if (!body || !foot) return;

    if (!cart.length) {
      body.innerHTML = `
        <div style="text-align:center; padding:3rem 1rem; color:var(--muted);">
          <p style="font-size:1.1rem; font-weight:700; color:var(--forest); margin-bottom:0.5rem;">Tu bolsa está vacía</p>
          <p style="font-size:0.86rem; margin-bottom:1.5rem;">Explora nuestra colección de mobiliario artesanal hecho en Colombia.</p>
          <a href="catalogo.html" class="btn-mist">Ver Catálogo &rarr;</a>
        </div>`;
      foot.innerHTML = '';
      return;
    }

    body.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.title}">
        <div style="display:flex; flex-direction:column; gap:0.2rem;">
          <a href="producto.html?slug=${encodeURIComponent(item.slug)}" style="font-size:0.9rem; font-weight:700; color:var(--ink);">${item.title}</a>
          <span style="font-size:0.72rem; color:var(--muted);">${item.variant}${item.sku ? ' · SKU ' + item.sku : ''}</span>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.35rem;">
            <div style="display:inline-flex; align-items:center; gap:0.4rem; border:1px solid var(--hairline); border-radius:999px; padding:0.15rem 0.45rem;">
              <button type="button" onclick="MistApp.changeQty('${item.key}', -1)" style="border:0; background:transparent; font-weight:700;">−</button>
              <span style="font-size:0.78rem; font-weight:700;">${item.qty}</span>
              <button type="button" onclick="MistApp.changeQty('${item.key}', 1)" style="border:0; background:transparent; font-weight:700;">+</button>
            </div>
            <strong style="font-size:0.84rem; color:var(--forest);">${formatCOP(item.price * item.qty)}</strong>
          </div>
        </div>
      </div>
    `).join('');

    const subtotal = cart.reduce((acc, i) => acc + (i.price * i.qty), 0);
    const hasPromo = getPromo();
    const discount = hasPromo ? Math.round(subtotal * 0.10) : 0;
    const total = subtotal - discount;

    const lines = cart.map(i => `• ${i.qty}x ${i.title} (${i.variant}${i.sku ? ' - ' + i.sku : ''}): ${formatCOP(i.price * i.qty)}`).join('%0A');
    const promoNote = hasPromo ? `%0ADescuento Comunidad MIST (-10%): -${formatCOP(discount)}` : '';
    const waText = `Hola Mist Design! Quiero realizar mi compra:%0A%0A${lines}${promoNote}%0A%0ATotal: ${formatCOP(total)}%0A%0A¿Me confirmas el link de pago y tiempos de entrega (20 días hábiles + envío)?`;
    const waUrl = `https://wa.me/${DATA.brand.whatsapp}?text=${waText}`;

    foot.innerHTML = `
      <div style="display:flex; gap:0.4rem; margin-bottom:0.85rem;">
        <input id="promoInput" type="text" placeholder="Código (MIST10)" value="${hasPromo ? 'MIST10' : ''}" style="flex:1; padding:0.55rem 0.9rem; border:1px solid var(--hairline); border-radius:999px; font-size:0.76rem;">
        <button type="button" class="btn-mist-outline" style="padding:0.52rem 0.95rem; font-size:0.7rem;" onclick="MistApp.applyPromo()">${hasPromo ? 'Quitar 10%' : 'Aplicar 10%'}</button>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.82rem; margin-bottom:0.2rem;">
        <span>Subtotal</span><span>${formatCOP(subtotal)}</span>
      </div>
      ${hasPromo ? `<div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--terra); margin-bottom:0.2rem;">
        <span>Comunidad MIST (10% OFF)</span><span>−${formatCOP(discount)}</span>
      </div>` : ''}
      <div style="display:flex; justify-content:space-between; font-size:0.98rem; font-weight:700; color:var(--ink); padding:0.55rem 0; border-top:1px solid var(--hairline); margin-bottom:0.8rem;">
        <span>Total</span><span>${formatCOP(total)}</span>
      </div>
      <a href="${waUrl}" target="_blank" rel="noopener" class="btn-mist" style="width:100%; margin-bottom:0.45rem;">Comprar por WhatsApp &rarr;</a>
      <p style="font-size:0.7rem; color:var(--muted); margin:0; text-align:center;">Producción artesanal: 20 días hábiles + envío (5 a 10 días).</p>
    `;
  };

  const applyPromo = () => {
    if (getPromo()) { setPromo(false); toast('Código MIST10 removido'); return; }
    const val = (document.getElementById('promoInput')?.value || '').trim().toUpperCase();
    if (!val || val === 'MIST10') { setPromo(true); toast('10% OFF Comunidad MIST aplicado'); }
    else { toast('Usa el código MIST10 para obtener 10% OFF'); }
  };

  const getMainSpaceLabel = (p) => {
    const priority = ['Sofás', 'Poltronas', 'Sillas', 'Mesas', 'Iluminación', 'Espejos', 'Cojines', 'Mascotas', 'Verano Atemporal', 'Sala', 'Comedor', 'Habitación', 'Estudio', 'Decoración y Styling'];
    for (const tag of priority) {
      if (p.collections && p.collections.includes(tag)) return tag;
    }
    return (p.collections && p.collections[0]) || 'MIST DESIGN';
  };

  const renderProductCard = (p) => {
    const img1 = (p.images && p.images[0]) || DATA.brand.ambient_img;
    const img2 = (p.images && p.images[1]) || img1;
    const isChrome = p.collections && p.collections.includes('Cromos');
    const isPet = p.collections && p.collections.includes('Mascotas');
    const badge = isChrome ? `<span class="prod-badge chrome">Cromo</span>`
      : isPet ? `<span class="prod-badge">Pet</span>` : '';

    const liked = getWish().includes(p.id);
    const hasVariants = p.variants && p.variants.length > 1;
    const buyAction = hasVariants ? `MistApp.openQuickView('${p.id}')` : `MistApp.addToCart('${p.id}', 0)`;
    const bagPlusSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7V6a4 4 0 0 1 8 0v1"/><path d="M12.5 20H7a3 3 0 0 1-3-3V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3.5"/><line x1="17.5" y1="14.5" x2="17.5" y2="20.5"/><line x1="14.5" y1="17.5" x2="20.5" y2="17.5"/></svg>`;

    return `
      <article class="mist-prod-card">
        <div class="mist-prod-media">
          ${badge}
          <button type="button" class="prod-heart-btn ${liked ? 'liked' : ''}" data-pid="${p.id}" onclick="MistApp.toggleWish('${p.id}')" aria-label="Guardar favorito">${liked ? '♥' : '♡'}</button>
          <a href="producto.html?slug=${encodeURIComponent(p.slug)}" style="display:block; width:100%; height:100%;">
            <img class="img-main" src="${img1}" alt="${p.title}" loading="lazy">
            ${img2 !== img1 ? `<img class="img-hover" src="${img2}" alt="${p.title}" loading="lazy">` : ''}
          </a>
          <button type="button" class="prod-quick-bag-btn" onclick="event.preventDefault(); event.stopPropagation(); ${buyAction}" title="${hasVariants ? 'Elegir color y agregar al carrito' : 'Agregar al carrito'}" aria-label="Agregar ${p.title} al carrito">${bagPlusSvg}</button>
        </div>
        <div style="padding:0.85rem 0.35rem 0; display:flex; flex-direction:column; gap:0.25rem; flex:1;">
          <div style="font-size:0.66rem; font-weight:600; text-transform:uppercase; letter-spacing:0.08em; color:var(--muted);">${getMainSpaceLabel(p)}</div>
          <a href="producto.html?slug=${encodeURIComponent(p.slug)}" style="font-size:0.94rem; font-weight:700; color:var(--ink); line-height:1.25;">${p.title}</a>
          <div style="margin-top:auto; padding-top:0.55rem; display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
            <span style="font-size:0.86rem; font-weight:700; color:var(--forest-btn);">${formatCOP(p.price)}</span>
            <button type="button" class="circle-accent-btn" onclick="${buyAction}" title="${hasVariants ? 'Elegir acabado' : 'Agregar a la bolsa'}" aria-label="Agregar ${p.title}">&rarr;</button>
          </div>
        </div>
      </article>
    `;
  };

  const renderProductCarousel = (targetOrId, products, options = {}) => {
    const host = typeof targetOrId === 'string' ? document.getElementById(targetOrId) : targetOrId;
    if (!host) return;
    if (host._mistCarouselAbort) {
      try { host._mistCarouselAbort.abort(); } catch (_) {}
    }
    const items = Array.isArray(products) ? products.filter(Boolean) : [];
    const label = options.label || 'Carrusel de productos MIST DESIGN';

    host.className = 'mist-side-carousel__shell';
    host.innerHTML = `
      <button type="button" class="mist-side-arrow mist-side-arrow--prev" aria-label="Productos anteriores">&larr;</button>
      <div class="mist-side-track" role="region" tabindex="0" aria-label="${label.replace(/"/g, '&quot;')}">
        ${items.map(renderProductCard).join('')}
      </div>
      <button type="button" class="mist-side-arrow mist-side-arrow--next" aria-label="Siguientes productos">&rarr;</button>
    `;

    const track = host.querySelector('.mist-side-track');
    const prevBtn = host.querySelector('.mist-side-arrow--prev');
    const nextBtn = host.querySelector('.mist-side-arrow--next');
    if (!track || !prevBtn || !nextBtn) return;

    if (typeof options.onRendered === 'function') {
      options.onRendered(track);
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const sig = ctrl ? { signal: ctrl.signal } : {};
    if (ctrl) host._mistCarouselAbort = ctrl;

    const getStep = () => {
      const card = track.querySelector('.mist-prod-card');
      if (!card) return 300;
      const styles = getComputedStyle(track);
      const gap = parseFloat(styles.columnGap || styles.gap || '18') || 18;
      return card.getBoundingClientRect().width + gap;
    };

    const syncArrows = () => {
      const maxScroll = track.scrollWidth - track.clientWidth - 2;
      const noOverflow = maxScroll <= 2;
      prevBtn.disabled = track.scrollLeft <= 2;
      nextBtn.disabled = noOverflow || track.scrollLeft >= maxScroll;
      prevBtn.hidden = noOverflow && items.length <= 4;
      nextBtn.hidden = noOverflow && items.length <= 4;
    };

    const scrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

    prevBtn.addEventListener('click', () => {
      track.scrollBy({ left: -getStep(), behavior: scrollBehavior });
    }, sig);

    nextBtn.addEventListener('click', () => {
      track.scrollBy({ left: getStep(), behavior: scrollBehavior });
    }, sig);

    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        track.scrollBy({ left: getStep(), behavior: scrollBehavior });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        track.scrollBy({ left: -getStep(), behavior: scrollBehavior });
      }
    }, sig);

    track.addEventListener('scroll', syncArrows, Object.assign({ passive: true }, sig));
    window.addEventListener('resize', syncArrows, sig);

    // Arrastre con mouse (sin interferir con clicks en enlaces o botones)
    let isDown = false;
    let startX = 0;
    let scrollStart = 0;

    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('a, button')) return;
      isDown = true;
      track.classList.add('is-dragging');
      startX = e.pageX - track.offsetLeft;
      scrollStart = track.scrollLeft;
    }, sig);

    window.addEventListener('pointerup', () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove('is-dragging');
    }, sig);

    track.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - track.offsetLeft;
      track.scrollLeft = scrollStart - (x - startX) * 1.15;
    }, sig);

    requestAnimationFrame(syncArrows);
  };

  const openQuickView = (productId) => {
    const p = DATA.products.find(x => x.id === productId);
    if (!p) return;
    let modal = document.getElementById('qvModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'qvModal';
      modal.className = 'qv-modal';
      modal.addEventListener('click', (e) => { if (e.target === modal) closeQuickView(); });
      document.body.appendChild(modal);
    }
    let selectedIdx = 0;
    const render = () => {
      const v = (p.variants && p.variants[selectedIdx]) || { price: p.price, image: '', title: p.title, options: [] };
      const img = v.image || (p.images && p.images[0]) || '';
      const hasMultiOpts = Array.isArray(p.options) && p.options.length > 1;
      const optsHtml = hasMultiOpts ? `
        <div style="margin-top:0.75rem; display:flex; flex-direction:column; gap:0.65rem;">
          ${p.options.map((opt, optIdx) => {
            const curVal = (v.options && v.options[optIdx]) || opt.values[0];
            return `
              <div>
                <div style="font-size:0.68rem; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; color:var(--muted);">${opt.name}: <strong style="color:var(--forest);">${curVal}</strong></div>
                <div class="variant-grid">
                  ${opt.values.map(val => `
                    <button type="button" class="variant-btn ${val === curVal ? 'active' : ''}" data-qv-group="${optIdx}" data-qv-val="${val.replace(/"/g, '&quot;')}">
                      ${renderSwatchDot(val)}${val}
                    </button>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>` : (p.variants && p.variants.length > 1) ? `
        <div style="margin-top:0.75rem;">
          <div style="font-size:0.68rem; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; color:var(--muted);">Acabado / Opción</div>
          <div class="variant-grid">
            ${p.variants.map((vr, i) => {
              const lbl = (vr.options && vr.options.length) ? vr.options.join(' / ') : vr.title;
              return `
                <button type="button" class="variant-btn ${i === selectedIdx ? 'active' : ''}" data-vidx="${i}">
                  ${renderSwatchDot(lbl)}${lbl}
                </button>
              `;
            }).join('')}
          </div>
        </div>` : '';

      modal.innerHTML = `
        <div class="qv-dialog">
          <button class="qv-close" type="button" aria-label="Cerrar" onclick="MistApp.closeQuickView()">✕</button>
          <div style="background:var(--bg); min-height:360px;">
            <img src="${img}" alt="${p.title}" style="width:100%; height:100%; object-fit:cover;">
          </div>
          <div style="padding:2rem; display:flex; flex-direction:column; justify-content:center;">
            <span class="mist-kicker">${getMainSpaceLabel(p)}</span>
            <h3 class="mist-h2" style="font-size:1.8rem; margin-bottom:0.4rem;">${p.title}</h3>
            <div style="font-size:1.18rem; font-weight:700; color:var(--forest-btn); margin-bottom:0.75rem;">${formatCOP(v.price || p.price)}</div>
            <p style="font-size:0.84rem; color:var(--muted); margin:0 0 0.85rem;">${p.excerpt}</p>
            ${optsHtml}
            <div style="display:flex; flex-direction:column; gap:0.5rem; margin-top:auto;">
              <button type="button" class="btn-mist" id="qvAddBtn">Agregar a la bolsa &rarr;</button>
              <a href="producto.html?slug=${encodeURIComponent(p.slug)}" class="btn-mist-outline">Ver ficha completa</a>
            </div>
          </div>
        </div>`;

      modal.querySelectorAll('[data-qv-group]').forEach(btn => {
        btn.addEventListener('click', () => {
          const gIdx = Number(btn.dataset.qvGroup);
          const val = btn.dataset.qvVal;
          const curOpts = (v.options && v.options.length === p.options.length) ? [...v.options] : p.options.map(o => o.values[0]);
          curOpts[gIdx] = val;
          const mIdx = p.variants.findIndex(vr => vr.options && curOpts.every((c, i) => vr.options[i] === c));
          if (mIdx !== -1) { selectedIdx = mIdx; render(); }
        });
      });
      modal.querySelectorAll('[data-vidx]').forEach(btn => {
        btn.addEventListener('click', () => { selectedIdx = Number(btn.dataset.vidx); render(); });
      });
      modal.querySelector('#qvAddBtn')?.addEventListener('click', () => {
        closeQuickView();
        addToCart(p.id, selectedIdx);
      });
    };
    render();
    modal.classList.add('open');
  };

  const closeQuickView = () => document.getElementById('qvModal')?.classList.remove('open');

  const mountChrome = () => {
    const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const isHome = (page === 'index.html' || page === '');
    const hasHeroBanner = isHome || page === 'catalogo.html' || page === 'manifiesto.html' || page === 'diario.html' || page === 'verano-atemporal.html' || page === 'contacto.html' || page === 'alianzas.html';
    const furnitureSubs = [
      { label: 'Todo el catálogo', col: '' },
      { label: 'Sala', col: 'Sala' },
      { label: 'Comedor', col: 'Comedor' },
      { label: 'Habitación', col: 'Habitación' },
      { label: 'Un verano atemporal', href: 'verano-atemporal.html' },
      { label: 'Estudio', col: 'Estudio' },
      { label: 'Mascotas', col: 'Mascotas' },
      { label: 'Decoración y Styling', col: 'Decoración y Styling' },
      { label: 'Iluminación', col: 'Iluminación' }
    ];
    const subHref = (s) => s.href || ('catalogo.html' + (s.col ? '?col=' + encodeURIComponent(s.col) : ''));

    const searchSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>`;
    const bagSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>`;
    const wishCount = getWish().length;

    const headerWrap = document.createElement('div');
    headerWrap.innerHTML = `
      <header class="site-header ${hasHeroBanner ? 'is-fixed-home is-hero-top' : ''}" id="siteHeader">
        <div class="header-inner">
          <a href="index.html" aria-label="MIST DESIGN" style="display:inline-flex; align-items:center;">
            <img src="${DATA.brand.logo || ''}" alt="MIST DESIGN" style="height:36px; width:auto; object-fit:contain;">
          </a>

          <nav class="mist-nav-pill" aria-label="Menú Principal">
            <div class="nav-item"><a class="nav-link ${isHome ? 'active' : ''}" href="index.html">Inicio</a></div>
            <div class="nav-item">
              <a class="nav-link ${page === 'catalogo.html' || page === 'producto.html' || page === 'verano-atemporal.html' ? 'active' : ''}" href="catalogo.html">Furniture ▾</a>
              <div class="nav-dropdown">
                ${furnitureSubs.map(s => `<a href="${subHref(s)}"><span>${s.label}</span><span>→</span></a>`).join('')}
              </div>
            </div>
            <div class="nav-item"><a class="nav-link ${page === 'manifiesto.html' ? 'active' : ''}" href="manifiesto.html">Manifiesto</a></div>
            <div class="nav-item"><a class="nav-link ${page === 'diario.html' || page === 'articulo.html' ? 'active' : ''}" href="diario.html">Blog</a></div>
            <div class="nav-item">
              <a class="nav-link ${page === 'contacto.html' || page === 'alianzas.html' ? 'active' : ''}" href="contacto.html">Contacto ▾</a>
              <div class="nav-dropdown" style="min-width:190px;">
                <a href="contacto.html" ${page === 'contacto.html' ? 'style="color:var(--forest-btn); font-weight:800;"' : ''}><span>Contacto</span><span>→</span></a>
                <a href="alianzas.html" ${page === 'alianzas.html' ? 'style="color:var(--forest-btn); font-weight:800;"' : ''}><span>Alianzas</span><span>→</span></a>
              </div>
            </div>
          </nav>

          <div class="header-actions">
            <a href="catalogo.html#buscar" class="mist-circle-btn" title="Buscar" aria-label="Buscar">${searchSvg}</a>
            <a href="catalogo.html?wish=1" class="mist-circle-btn" title="Favoritos" aria-label="Favoritos">
              <span>♡</span>
              <span class="circle-badge js-wish-count">${wishCount}</span>
            </a>
            <button class="mist-circle-btn" type="button" onclick="MistApp.openCart()" title="Bolsa" aria-label="Bolsa">
              ${bagSvg}
              <span class="circle-badge js-cart-count">0</span>
            </button>
            <button class="mobile-toggle" type="button" onclick="document.getElementById('mobileDrawer').classList.toggle('open')">Menú</button>
          </div>
        </div>
      </header>
      <div class="mobile-drawer" id="mobileDrawer">
        <button type="button" onclick="this.parentElement.classList.remove('open')" style="align-self:flex-end; border:1px solid rgba(255,255,255,0.28); background:transparent; color:#fff; padding:0.45rem 0.9rem; border-radius:999px; font-weight:600;">✕ Cerrar</button>
        <a href="index.html" style="font-size:1.25rem; font-weight:700; border-bottom:1px solid rgba(255,255,255,0.14); padding-bottom:0.6rem;">Inicio</a>
        <div style="font-size:0.7rem; font-weight:700; letter-spacing:0.14em; text-transform:uppercase; color:var(--sand); margin-top:0.4rem;">Furniture menú</div>
        ${furnitureSubs.map(s => `<a href="${subHref(s)}" style="font-size:0.95rem; padding-left:0.6rem; color:rgba(255,255,255,0.88);">${s.label}</a>`).join('')}
        <a href="manifiesto.html" style="font-size:1.05rem; font-weight:600; border-top:1px solid rgba(255,255,255,0.14); padding-top:0.7rem;">Manifiesto</a>
        <a href="diario.html" style="font-size:1.05rem; font-weight:600;">Blog</a>
        <div style="font-size:0.7rem; font-weight:700; letter-spacing:0.14em; text-transform:uppercase; color:var(--sand); margin-top:0.4rem;">Contacto</div>
        <a href="contacto.html" style="font-size:1rem; font-weight:600; padding-left:0.6rem;">Contacto &amp; Cita previa</a>
        <a href="alianzas.html" style="font-size:1rem; font-weight:600; padding-left:0.6rem; color:rgba(255,255,255,0.88);">Alianzas · Mist Trade</a>
      </div>
    `;
    document.body.prepend(headerWrap);

    const drawers = document.createElement('div');
    drawers.innerHTML = `
      <div class="drawer-backdrop" id="drawerBackdrop" onclick="MistApp.closeCart()"></div>
      <aside class="cart-drawer" id="cartDrawer" aria-label="Bolsa de compras">
        <div class="drawer-head">
          <div>
            <span class="mist-kicker" style="margin-bottom:0;">tu selección</span>
            <h3 style="font-size:1.18rem; font-weight:700; color:var(--forest); margin:0.15rem 0 0;">Bolsa MIST (<span class="js-cart-count">0</span>)</h3>
          </div>
          <button type="button" onclick="MistApp.closeCart()" style="border:1px solid var(--hairline); background:#fff; width:34px; height:34px; border-radius:50%;">✕</button>
        </div>
        <div class="drawer-body" id="cartDrawerBody"></div>
        <div class="drawer-foot" id="cartDrawerFoot"></div>
      </aside>
      <a class="wa-float" href="https://wa.me/${DATA.brand.whatsapp}?text=hola%20quiero%20mas%20informaci%C3%B3n" target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp ${DATA.brand.whatsapp_display}" title="WhatsApp · ${DATA.brand.whatsapp_display}">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.92 9.92 0 0 0-8.46 15.1L2 22l5.05-1.53A9.93 9.93 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.12.11-1.8-.11-.42-.13-.95-.31-1.63-.6-2.88-1.24-4.76-4.13-4.9-4.32-.14-.2-1.17-1.56-1.17-2.97s.74-2.1 1-2.39c.26-.28.57-.35.76-.35h.55c.18 0 .42-.07.65.5.24.58.82 2 .9 2.15.07.14.12.31.02.5-.1.2-.14.31-.28.48-.14.17-.3.38-.42.51-.14.14-.29.29-.12.57.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.28.14.45.12.62-.07.17-.2.71-.83.9-1.11.2-.29.38-.24.65-.14.26.1 1.66.78 1.95.92.28.14.47.21.54.33.07.12.07.68-.17 1.36Z"/>
        </svg>
      </a>
    `;
    document.body.appendChild(drawers);

    const footer = document.createElement('footer');
    footer.className = 'mist-footer';
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <img src="${DATA.brand.logo || ''}" alt="MIST DESIGN" style="height:38px; margin-bottom:1rem;">
            <p style="font-size:0.84rem; color:rgba(255,255,255,0.82); max-width:320px; margin:0 0 0.85rem;">
              Contamos <span class="font-bimbo" style="font-size:1.45rem; color:var(--sand);">historias</span> a través de piezas únicas.
            </p>
            <p style="font-size:0.76rem; color:rgba(255,255,255,0.62); line-height:1.6; margin:0;">
              ${DATA.brand.company} · NIT ${DATA.brand.nit}<br>
              ${DATA.brand.address}<br>
              ${DATA.brand.hours}
            </p>
          </div>
          <div>
            <h4 class="footer-heading">Menú</h4>
            <ul class="footer-links">
              <li><a href="catalogo.html">Catálogo</a></li>
              <li><a href="manifiesto.html">Manifiesto</a></li>
              <li><a href="diario.html">Blog</a></li>
              <li><a href="alianzas.html">Alianzas Mist</a></li>
              <li><a href="contacto.html">Contacto &amp; Cita individual</a></li>
            </ul>
          </div>
          <div>
            <h4 class="footer-heading">Envíos &amp; Legal</h4>
            <ul class="footer-links">
              <li><a href="politicas.html#terminos">Términos y condiciones</a></li>
              <li><a href="politicas.html#devoluciones">Envíos y reembolsos</a></li>
              <li><a href="politicas.html#privacidad">Privacidad</a></li>
            </ul>
            <img src="https://assets.zyrosite.com/xnVtBOd44LiC4fNz/metodos-de-pago-jWJ8RG8m9NOS1eyl.png" alt="Métodos de pago" style="margin-top:0.9rem; max-width:165px; display:block;">
          </div>
          <div>
            <h4 class="footer-heading">Contacto &amp; Redes</h4>
            <div class="footer-social-row" style="display:flex; align-items:center; gap:0.6rem; margin-bottom:1.15rem; flex-wrap:wrap;">
              <a href="${DATA.brand.instagram}" target="_blank" rel="noopener" aria-label="Instagram @mist.design.co" class="footer-social-icon-btn" title="Instagram @mist.design.co">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
              <a href="https://wa.me/${DATA.brand.whatsapp}?text=Hola%20Mist%20Design" target="_blank" rel="noopener" aria-label="WhatsApp" class="footer-social-icon-btn" title="WhatsApp">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              </a>
              <a href="mailto:${DATA.brand.email}" aria-label="Correo electrónico" class="footer-social-icon-btn" title="Correo">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
              </a>
              <a href="https://www.facebook.com/profile.php?id=61550787479912" target="_blank" rel="noopener" aria-label="Facebook MIST DESIGN" class="footer-social-icon-btn" title="Facebook">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10z"/></svg>
              </a>
              <a href="https://co.pinterest.com/mistdesigncoco/" target="_blank" rel="noopener" aria-label="Pinterest MIST DESIGN" class="footer-social-icon-btn" title="Pinterest">
                <svg width="16" height="18" viewBox="0 0 384 512" fill="currentColor" aria-hidden="true"><path d="M204 6.5C101.4 6.5 0 74.9 0 185.6 0 256 39.6 296 63.6 296c9.9 0 15.6-27.6 15.6-35.4 0-9.3-23.7-29.1-23.7-67.8 0-80.4 61.2-137.4 140.4-137.4 68.1 0 118.5 38.7 118.5 109.8 0 53.1-21.3 152.7-90.3 152.7-24.9 0-46.2-18-46.2-43.8 0-37.8 26.4-74.4 26.4-113.4 0-66.2-93.9-54.2-93.9 25.8 0 16.8 2.1 35.4 9.6 50.7-13.8 59.4-42 147.9-42 209.1 0 18.9 2.7 37.5 4.5 56.4 3.4 3.8 1.7 3.4 6.9 1.5 50.4-69 48.6-82.5 71.4-172.8 12.3 23.4 44.1 36 69.3 36 106.2 0 153.9-103.5 153.9-196.8C384 71.3 298.2 6.5 204 6.5z"/></svg>
              </a>
            </div>
            <ul class="footer-links">
              <li><a href="mailto:${DATA.brand.email}">${DATA.brand.email}</a></li>
              <li><a href="https://wa.me/${DATA.brand.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp ${DATA.brand.whatsapp_display}</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 MIST DESIGN. Todos los derechos reservados.</span>
          <span>Bogotá, Colombia</span>
        </div>
      </div>
    `;
    document.body.appendChild(footer);

    if (hasHeroBanner) {
      const syncHeader = () => {
        const hdr = document.getElementById('siteHeader');
        if (!hdr) return;
        hdr.classList.toggle('is-hero-top', window.scrollY < 60);
      };
      window.addEventListener('scroll', syncHeader, { passive: true });
      syncHeader();
    }

    updateCartUI();
  };

  // Animación de entrada progresiva para tarjetas, imágenes y textos (Reveal + Escritura editorial)
  function initImageReveal() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const cardAndMediaSelector = `
      .mist-prod-card,
      .mist-card,
      .mist-story-card,
      .mist-journal-card,
      .mist-post-featured,
      .mist-post-card,
      .mist-pillar-card,
      .mist-space-card,
      .mist-atelier-block,
      .mist-custom-banner__card,
      .mist-tile,
      .mist-hotspot-card,
      .mist-walnut-thumb,
      .pet-exp-panel,
      .mist-cita-glass-card,
      .mist-contact__card,
      .mist-trade-v2__card,
      .mist-kpi-card,
      .mist-step-item,
      .mist-unified-metric,
      .mist-unified-card,
      .mist-unified-visual,
      .essence-arch-card,
      .review-blob-card,
      .google-review-card,
      .faq-teal-item,
      .mist-faq-item,
      .ig-4-card,
      .metrics-4-grid > div,
      .verano-steps-grid > li,
      .chrome-duet-photos img,
      .project-main-photo,
      .project-duet-imgs img,
      .project-strip-3 img,
      .journal-img img,
      .room-slice,
      .service-item,
      .mist-srv-card,
      .service-big-card img,
      .contacto-art-wrap img,
      .conoce-mist-grid img,
      .alianzas-hero-art img,
      .alianzas-form-photo img,
      .alianzas-beneficio-card,
      .alianzas-kit-card,
      .descubre-mist-band img,
      .ext-banner-panel img,
      .collection-mosaic-card,
      .article-hero-img,
      .article-gallery-img,
      .article-nav-card,
      .verano-blueprint-wrap img,
      .mist-reveal-img
    `;

    const copyFadeSelector = `
      .mist-ed-lead,
      .mist-motion__lead,
      .mist-journal__copy,
      .mist-spaces__lead,
      .catalog-forest-desc,
      .mist-services__copy,
      .mist-services__meta,
      .mist-custom-banner__subtitle,
      .mist-cita-text,
      .mist-atelier-desc,
      .mist-unified-lead,
      .mist-blog-subtitle,
      .mist-community__subtitle,
      .mist-faq__copy,
      .mist-process-b__copy,
      .mist-bento-head p
    `;

    const typeHeadingSelector = `
      h1,
      h2,
      .mist-atelier-title,
      .mist-custom-banner__title,
      .mist-ed-subtitle,
      .mist-cita-heading
    `;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      document.querySelectorAll(cardAndMediaSelector + ',' + copyFadeSelector).forEach(el => {
        el.classList.add('mist-reveal-item', 'is-revealed');
      });
      return;
    }

    document.documentElement.classList.add('mist-anim-ready');

    // 1. Revelado escalonado de tarjetas, imágenes y párrafos al hacer scroll
    const revealElement = (el, delayMs = 0) => {
      if (el.classList.contains('is-revealed')) return;
      el.style.setProperty('--mist-reveal-delay', `${delayMs}ms`);
      requestAnimationFrame(() => {
        el.classList.add('is-revealed');
        setTimeout(() => {
          el.style.removeProperty('--mist-reveal-delay');
        }, delayMs + 900);
      });
    };

    const revealTrackSiblings = (el) => {
      // Si la tarjeta vive en un carrusel horizontal, revela en ola toda la pista cuando entra en pantalla
      const track = el.closest('.mist-side-track, .mist-motion__track, .mist-journal__track');
      if (!track || track.dataset.mistTrackRevealed === '1') return false;
      track.dataset.mistTrackRevealed = '1';
      track.querySelectorAll('.mist-reveal-item:not(.is-revealed)').forEach((card, i) => {
        revealElement(card, Math.min(i * 85, 340));
        revealObserver.unobserve(card);
      });
      return true;
    };

    const revealObserver = new IntersectionObserver((entries, obs) => {
      let stagger = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        obs.unobserve(target);
        if (revealTrackSiblings(target)) return;
        const delay = Math.min(stagger * 90, 360);
        stagger++;
        revealElement(target, delay);
      });
    }, {
      rootMargin: '0px 0px -6% 0px',
      threshold: 0.08
    });

    const observeCardsAndMedia = (root = document) => {
      const vh = window.innerHeight || 800;
      const nodes = root.querySelectorAll(`${cardAndMediaSelector}, ${copyFadeSelector}`);
      let visibleIdx = 0;
      nodes.forEach(el => {
        if (el.closest('header, footer, .cart-drawer, .mobile-drawer, .qv-modal')) return;
        if (el.dataset.mistRevealBound === '1') return;
        el.dataset.mistRevealBound = '1';
        el.classList.add('mist-reveal-item');

        const rect = el.getBoundingClientRect();
        // Solo anima inmediatamente lo que ya está visible en el viewport inicial (arriba del pliegue)
        if (rect.top < vh * 0.92 && rect.bottom > 0) {
          if (revealTrackSiblings(el)) return;
          const delay = 110 + Math.min((visibleIdx % 6) * 85, 360);
          visibleIdx++;
          revealElement(el, delay);
        } else {
          revealObserver.observe(el);
        }
      });
    };

    // 2. Efecto de escritura editorial (Zero-CLS: preserva trazos .font-bimbo y evita saltos de línea)
    const prepareTypewriter = (heading) => {
      if (heading.dataset.mistTwPrepared === '1') return false;
      if (heading.closest('header, footer, .cart-drawer, .mobile-drawer, .qv-modal, .oqps-done, .pet-exp-panel')) return false;
      if (heading.querySelector('input, button, select, textarea, svg, img')) return false;
      const plain = (heading.textContent || '').replace(/\s+/g, ' ').trim();
      if (!plain || plain.length > 110) return false;

      heading.dataset.mistTwPrepared = '1';
      if (!heading.getAttribute('aria-label')) {
        heading.setAttribute('aria-label', plain);
      }

      const steps = [];
      const wrapNode = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const raw = node.nodeValue || '';
          if (!raw.trim()) return;
          const frag = document.createDocumentFragment();
          // Agrupa palabras para no romper saltos de línea mientras oculta caracteres con visibility
          const tokens = raw.split(/(\s+)/);
          tokens.forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) {
              frag.appendChild(document.createTextNode(tok));
            } else {
              const wordSpan = document.createElement('span');
              wordSpan.className = 'mist-tw-word';
              wordSpan.setAttribute('aria-hidden', 'true');
              Array.from(tok).forEach(ch => {
                const chSpan = document.createElement('span');
                chSpan.className = 'mist-tw-char';
                chSpan.textContent = ch;
                wordSpan.appendChild(chSpan);
                steps.push({ type: 'char', el: chSpan });
              });
              frag.appendChild(wordSpan);
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.classList.contains('font-bimbo')) {
            // La tipografía manuscrita .font-bimbo se escribe en trazo continuo de izquierda a derecha
            node.classList.add('mist-tw-script');
            node.setAttribute('aria-hidden', 'true');
            steps.push({ type: 'script', el: node });
            return;
          }
          Array.from(node.childNodes).forEach(wrapNode);
        }
      };

      Array.from(heading.childNodes).forEach(wrapNode);
      if (!steps.length) return false;

      heading._mistTwSteps = steps;
      heading.classList.add('mist-tw-ready');
      return true;
    };

    const runTypewriter = (heading) => {
      if (heading.dataset.mistTwDone === '1') return;
      heading.dataset.mistTwDone = '1';
      const steps = heading._mistTwSteps || [];
      if (!steps.length) {
        heading.classList.add('is-typed');
        return;
      }

      // Velocidad adaptativa: títulos cortos suaves, largos un poco más ágiles (máx ~950ms total)
      const totalChars = steps.length;
      const charMs = Math.max(16, Math.min(34, Math.round(780 / Math.max(totalChars, 1))));
      let cursor = 0;

      const tick = () => {
        if (cursor >= steps.length) {
          heading.classList.add('is-typed');
          heading.classList.remove('is-typing');
          return;
        }
        heading.classList.add('is-typing');
        const step = steps[cursor];
        cursor++;

        if (step.type === 'script') {
          step.el.classList.add('is-drawn');
          setTimeout(tick, 220);
        } else {
          step.el.classList.add('is-shown');
          setTimeout(tick, charMs);
        }
      };

      setTimeout(tick, 80);
    };

    const typeObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          runTypewriter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -6% 0px',
      threshold: 0.08
    });

    const observeHeadings = (root = document) => {
      const vh = window.innerHeight || 800;
      root.querySelectorAll(typeHeadingSelector).forEach(h => {
        if (!prepareTypewriter(h)) return;
        const rect = h.getBoundingClientRect();
        if (rect.top < vh * 0.92 && rect.bottom > 0) {
          runTypewriter(h);
        } else {
          typeObserver.observe(h);
        }
      });
    };

    observeCardsAndMedia();
    observeHeadings();

    // Re-observar tarjetas y bloques inyectados dinámicamente (filtros, carruseles, paginación)
    let moTimer = null;
    const mo = new MutationObserver(() => {
      if (moTimer) return;
      moTimer = requestAnimationFrame(() => {
        moTimer = null;
        observeCardsAndMedia();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Respaldo de scroll suave (solo para elementos que ya entraron claramente en pantalla)
    let scrollTick = false;
    window.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        const vh = window.innerHeight || 800;
        let idx = 0;
        document.querySelectorAll('.mist-reveal-item:not(.is-revealed)').forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.top < vh * 0.9) {
            if (revealTrackSiblings(el)) return;
            revealElement(el, Math.min(idx * 85, 340));
            idx++;
          }
        });
        document.querySelectorAll('.mist-tw-ready:not(.is-typed)').forEach(h => {
          const rect = h.getBoundingClientRect();
          if (rect.top < vh * 0.9) runTypewriter(h);
        });
      });
    }, { passive: true });

    setTimeout(() => {
      const vh = window.innerHeight || 800;
      let idx = 0;
      document.querySelectorAll('.mist-reveal-item:not(.is-revealed)').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.92 && rect.bottom > 0) {
          if (revealTrackSiblings(el)) return;
          revealElement(el, Math.min(idx * 85, 340));
          idx++;
        }
      });
    }, 900);
  }

  // Parallax ligero en 2 capas para todas las páginas (fallback si el navegador no soporta Scroll-Driven Animations)
  function initGlobalParallax() {
    if (CSS.supports && CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const stages = document.querySelectorAll('.chrome-parallax-stage, .mist-parallax-stage');
    if (!stages.length || !('IntersectionObserver' in window)) return;

    const activeStages = new Set();
    let ticking = false;

    const updateAll = () => {
      ticking = false;
      const vh = window.innerHeight || 800;
      activeStages.forEach(stage => {
        const rect = stage.getBoundingClientRect();
        if (rect.bottom < -40 || rect.top > vh + 40) return;
        const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        const centered = progress - 0.5;
        stage.querySelectorAll('.chrome-parallax-layer--slow, .mist-parallax-slow').forEach(el => {
          el.style.transform = `translate3d(0, ${(centered * -24).toFixed(1)}px, 0)`;
        });
        stage.querySelectorAll('.chrome-parallax-layer--fast, .mist-parallax-fast').forEach(el => {
          el.style.transform = `translate3d(0, ${(centered * 28).toFixed(1)}px, 0)`;
        });
      });
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateAll);
      }
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) activeStages.add(entry.target);
        else activeStages.delete(entry.target);
      });
      if (activeStages.size > 0) {
        window.addEventListener('scroll', onScroll, { passive: true });
        updateAll();
      } else {
        window.removeEventListener('scroll', onScroll);
      }
    }, { threshold: 0 });

    stages.forEach(stage => io.observe(stage));
  }

  // Formularios One Question Per Screen (accesibles, validación tras interacción y soporte Enter/IME)
  function initOneQuestionForms() {
    const forms = document.querySelectorAll('form[data-mist-oqps="true"]');
    if (!forms.length) return;

    let announcer = document.getElementById('mistFormAnnouncer');
    if (!announcer) {
      announcer = document.createElement('div');
      announcer.id = 'mistFormAnnouncer';
      announcer.setAttribute('aria-live', 'polite');
      announcer.className = 'visually-hidden';
      document.body.appendChild(announcer);
    }

    const announce = (text) => {
      announcer.textContent = '';
      setTimeout(() => { announcer.textContent = text; }, 80);
    };

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const errEl = document.getElementById(errorId);
      if (errEl) errEl.classList.toggle('is-visible', shown);
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const validateField = (el, forceShow = false) => {
      if (!el || typeof el.checkValidity !== 'function') return true;
      const valid = el.type === 'checkbox'
        ? (!el.required || el.checked)
        : (el.validity.valid && (el.value.trim().length > 0 || !el.required));
      if (!valid && forceShow) {
        el.classList.add('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        const errEl = el.dataset.error ? document.getElementById(el.dataset.error) : null;
        if (errEl) announce(errEl.textContent.trim());
      } else if (valid) {
        el.classList.remove('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
      }
      return valid;
    };

    forms.forEach(form => {
      const steps = Array.from(form.querySelectorAll('.oqps-step'));
      if (!steps.length) return;

      const total = steps.length;
      let idx = 0;
      let highestReached = 0;

      const badge = form.querySelector('.oqps-step-badge');
      const fill = form.querySelector('.oqps-progress-fill');
      const nativeProgress = form.querySelector('progress.oqps-native-progress');
      const dotsWrap = form.querySelector('.oqps-dots');
      const backBtn = form.querySelector('.oqps-btn-back');
      const nextBtn = form.querySelector('.oqps-btn-next');
      const submitBtn = form.querySelector('.oqps-btn-submit');
      const kbdHint = form.querySelector('.oqps-kbd-hint');
      const donePanel = form.querySelector('.oqps-done');
      const stage = form.querySelector('.oqps-stage');
      const actions = form.querySelector('.oqps-actions');
      const header = form.querySelector('.oqps-header');
      const recapBox = form.querySelector('.oqps-recap');

      // Inicializar aria-invalid="false" en todos los controles
      form.querySelectorAll('input, select, textarea').forEach(el => {
        el.setAttribute('aria-invalid', 'false');
        el.addEventListener('input', () => {
          if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('user-invalid-fallback')) {
            validateField(el, false);
          }
        });
        el.addEventListener('blur', () => {
          if (el.value.trim().length > 0) {
            validateField(el, true);
          }
        });
      });

      const updateRecap = () => {
        if (!recapBox) return;
        const chips = [];
        steps.slice(0, -1).forEach(st => {
          const inp = st.querySelector('input, select, textarea');
          if (inp && inp.value.trim()) {
            const val = inp.value.trim();
            chips.push(`<span class="oqps-recap-chip">${val.length > 26 ? val.slice(0, 26) + '…' : val}</span>`);
          }
        });
        recapBox.innerHTML = chips.join('');
      };

      const renderDots = () => {
        if (!dotsWrap) return;
        dotsWrap.innerHTML = steps.map((_, i) => {
          const cls = i === idx ? 'is-current' : (i < idx ? 'is-done' : '');
          const disabled = i > highestReached ? 'disabled' : '';
          const ariaCur = i === idx ? 'aria-current="step"' : '';
          return `<button type="button" class="oqps-dot ${cls}" data-step="${i}" ${disabled} ${ariaCur} aria-label="Ir a pregunta ${i + 1} de ${total}"></button>`;
        }).join('');
      };

      const showStep = (newIdx, shouldFocus = false) => {
        idx = Math.max(0, Math.min(total - 1, newIdx));
        if (idx > highestReached) highestReached = idx;

        steps.forEach((step, i) => {
          step.hidden = i !== idx;
        });

        const pct = Math.round(((idx + 1) / total) * 100);
        if (fill) fill.style.width = `${pct}%`;
        if (nativeProgress) {
          nativeProgress.max = total;
          nativeProgress.value = idx + 1;
        }
        if (badge) badge.textContent = `Pregunta ${idx + 1} de ${total}`;
        if (backBtn) backBtn.hidden = idx === 0;
        const isLast = idx === total - 1;
        if (nextBtn) nextBtn.hidden = isLast;
        if (submitBtn) submitBtn.hidden = !isLast;

        const activeInput = steps[idx].querySelector('input, select, textarea');
        if (kbdHint) {
          const isTa = activeInput && activeInput.tagName === 'TEXTAREA';
          kbdHint.innerHTML = isTa
            ? 'Pulsa <kbd>Ctrl</kbd> + <kbd>Enter</kbd>'
            : 'Pulsa <kbd>Enter ↵</kbd>';
        }
        if (isLast) updateRecap();
        renderDots();

        if (shouldFocus && activeInput) {
          setTimeout(() => {
            try { activeInput.focus({ preventScroll: true }); } catch (_) { activeInput.focus(); }
          }, 40);
        }
      };

      const tryAdvance = () => {
        const fields = Array.from(steps[idx].querySelectorAll('input, select, textarea'));
        for (const f of fields) {
          if (!validateField(f, true)) {
            f.focus();
            return false;
          }
        }
        if (idx < total - 1) {
          showStep(idx + 1, true);
          return true;
        }
        return true;
      };

      if (dotsWrap) {
        dotsWrap.addEventListener('click', (e) => {
          const dot = e.target.closest('.oqps-dot');
          if (!dot || dot.disabled) return;
          const targetIdx = Number(dot.dataset.step);
          if (targetIdx > idx) {
            const activeInput = steps[idx].querySelector('input, select, textarea');
            if (activeInput && !validateField(activeInput, true)) {
              activeInput.focus();
              return;
            }
          }
          showStep(targetIdx, true);
        });
      }

      if (backBtn) {
        backBtn.addEventListener('click', () => {
          if (idx > 0) showStep(idx - 1, true);
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          tryAdvance();
        });
      }

      // Manejo seguro de Enter (respetando composición IME y saltos de línea en textarea)
      form.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key !== 'Enter') return;
        const target = e.target;
        if (!target || !target.matches('input, select, textarea')) return;

        if (target.tagName === 'TEXTAREA') {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            if (idx < total - 1) tryAdvance();
            else form.requestSubmit();
          }
          return;
        }

        e.preventDefault();
        if (idx < total - 1) tryAdvance();
        else form.requestSubmit();
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        // Validar todos los campos de todos los pasos (incluye casilla Ley 1581) antes de enviar
        for (let i = 0; i < total; i++) {
          const fields = Array.from(steps[i].querySelectorAll('input, select, textarea'));
          for (const inp of fields) {
            if (!validateField(inp, true)) {
              showStep(i, false);
              inp.focus();
              return;
            }
          }
        }
        // Disparar evento personalizado para el envío a WhatsApp
        form.dispatchEvent(new CustomEvent('mist:oqps-submit', { bubbles: true }));

        if (donePanel && stage && actions) {
          stage.hidden = true;
          actions.hidden = true;
          if (header) header.hidden = true;
          donePanel.hidden = false;
          announce('Formulario enviado correctamente.');
        }
      });

      const resetBtn = form.querySelector('.oqps-btn-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          form.reset();
          form.querySelectorAll('input, select, textarea').forEach(el => {
            el.classList.remove('user-invalid-fallback');
            el.setAttribute('aria-invalid', 'false');
            linkError(el, false);
          });
          highestReached = 0;
          if (donePanel) donePanel.hidden = true;
          if (stage) stage.hidden = false;
          if (actions) actions.hidden = false;
          if (header) header.hidden = false;
          showStep(0, true);
        });
      }

      showStep(0, false);
    });
  }

  const startApp = () => {
    mountChrome();
    initImageReveal();
    initGlobalParallax();
    initOneQuestionForms();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
  } else {
    startApp();
  }

  window.MistApp = {
    DATA,
    formatCOP,
    getVariantSwatch,
    renderSwatchDot,
    addToCart,
    changeQty,
    openCart,
    closeCart,
    toggleWish,
    getWish,
    applyPromo,
    renderProductCard,
    renderProductCarousel,
    openQuickView,
    closeQuickView,
    toast
  };
})();
