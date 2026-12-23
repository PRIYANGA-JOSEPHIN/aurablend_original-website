/* ===== EDIT THESE ===== */
const SITE = {
  whatsapp: '917904458769',          // WhatsApp number with country code, no +
  phone: '+917904458769',            // call button number
  phoneShow: '+91 79044 58769',
  instagram: 'aurablend',            // shown as @handle
  instagramUrl: 'https://www.instagram.com/p/Df13YPeBVDG/',
  address: 'AuraBlend, Karur to Dindigul Main Road, Gujiliyamparai, Dindigul – 624703, Tamil Nadu',
  mapQuery: 'Karur to Dindigul Main Road, Gujiliyamparai, Dindigul 624703',
  email: ''
};
const PRODUCTS = [
  { id: 'jar', name: 'Moringa Seed Choco Spread', tag: '200 g glass jar', price: 425, mrp: 500, badge: 'Bestseller',
    img: 'images/jar.webp', pics: ['images/jar.webp', 'images/products/jar_real.jpg', 'images/gal/girl.webp'],
    desc: 'World-class moringa seed choco spread: 80% nuts (moringa seed kernel, cashew, almond), 15% palm-candy jaggery and 5% cocoa powder & cocoa butter. Lab tested, FSSAI compliant, no added preservatives, artificial colours or flavours.',
    pts: ['200 g glass jar', '6 months shelf life (unopened)', 'Store in a cool, dry place away from direct sunlight', 'Suitable for all age groups'],
    tiers: [
      { qty: 1, price: 425, mrp: 500, label: 'Single Jar' },
      { qty: 2, price: 825, mrp: 1000, label: 'Double Delight — 2 Jars' },
      { qty: 3, price: 1200, mrp: 1500, label: 'Family Combo — 3 Jars', best: true },
      { qty: 5, price: 1950, mrp: 2500, label: 'Value Combo — 5 Jars' }
    ] },
  { id: 'gift', name: 'Premium Gift Box', tag: '200 g jar in magnetic gift box', price: 449, badge: 'Gifting',
    img: 'images/products/box_real.jpg', pics: ['images/products/box_real.jpg', 'images/products/box_render.jpg'],
    desc: 'The same Moringa Seed Choco Spread, presented in a black & gold gift box with ribbon. Perfect for festivals, weddings and corporate gifting.',
    pts: ['200 g jar + premium box', 'Gold-foil AuraBlend branding', 'Bulk & custom gifting available', 'Ready to gift'] }
];

/* Live products from the API (admin changes show up automatically).
   Falls back to the list above if the API is unreachable (e.g. page opened as a file). */
const abEsc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const OFFERS = [];
let offersLoaded = false;
const abReady = (async () => {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 3500);
    const r = await fetch('/api/products', { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) throw 0;
    const { products } = await r.json(), img = p => p.image || 'images/logo.png';
    PRODUCTS.splice(0, PRODUCTS.length, ...products.map(p => ({
      id: p.slug, name: abEsc(p.name), price: Number(p.price), stock: p.stock, category: abEsc(p.category),
      tag: abEsc(p.tag || [p.weight, p.packaging].filter(Boolean).join(' · ')), badge: abEsc(p.badge),
      img: abEsc(img(p)), pics: (p.images.length ? p.images : [img(p)]).map(abEsc),
      desc: abEsc(p.description), pts: p.highlights.map(abEsc) })));
  } catch (e) { /* keep fallback list */ }
  try {
    const r = await fetch('/api/offers', { cache: 'no-store' });
    if (!r.ok) throw 0;
    OFFERS.push(...(await r.json()).offers.map(o => ({
      id: 'offer-' + o.id, qty: o.quantity, name: abEsc(o.name), price: o.price == null ? null : Number(o.price), mrp: o.mrp == null ? null : Number(o.mrp),
      stock: o.stock, weight: abEsc(o.weight), badge: o.discountPercentage != null && Number(o.discountPercentage) > 0 ? `${Number(o.discountPercentage)}% OFF` : abEsc(o.badgeText), desc: abEsc(o.description), best: o.isFeatured, img: abEsc(o.image || 'images/logo.png') })));
    offersLoaded = true;
    OFFERS.filter(o => o.price != null).forEach(o => PRODUCTS.push({ ...o, offer: true, tag: `${o.qty} jar${o.qty > 1 ? 's' : ''}${o.weight ? ' · ' + o.weight : ''}`, pics: [o.img], pts: [] }));
  } catch (e) { /* offers need the server; the offers page says so */ }
  /* turn each product's price tiers (if any) into its own purchasable combo product */
  PRODUCTS.slice().forEach(p => { if (!p.tiers) return; p.tiers.forEach(t => {
    if (PRODUCTS.some(x => x.id === p.id + '-x' + t.qty)) return;
    PRODUCTS.push({ id: p.id + '-x' + t.qty, name: p.name, tag: `${t.label} · ${p.tag}`, price: t.price, mrp: t.mrp,
      badge: t.best ? 'Best Value' : (t.qty > 1 ? 'Combo' : ''), img: p.img, pics: p.pics, desc: p.desc, pts: p.pts,
      stock: p.stock != null ? Math.floor(p.stock / t.qty) : 99, comboOf: p.id, comboQty: t.qty });
  }); });
})();

(async () => {
  await abReady;
  const txt = s => new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const home = document.body.dataset.page === 'home';
  const inr = n => '₹' + n.toLocaleString('en-IN');
  const wa = t => open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(t)}`, '_blank');
  const toast = m => { const t = q('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };

  /* ---------- cart (shared by every page) ---------- */
  let cart = {}; try { cart = JSON.parse(localStorage.getItem('ab_cart2') || '{}'); } catch (e) {}
  const save = () => { try { localStorage.setItem('ab_cart2', JSON.stringify(cart)); } catch (e) {} };
  const P = id => PRODUCTS.find(p => p.id === id);
  Object.keys(cart).forEach(id => { const p = P(id); if (!p) return delete cart[id]; if (cart[id] > p.stock) cart[id] = p.stock; if (!(cart[id] > 0)) delete cart[id]; }); save();
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const total = () => Object.entries(cart).reduce((a, [id, n]) => a + n * P(id).price, 0);
  function renderCart() {
    q('#cartCount').textContent = count(); q('#subtotal').textContent = q('#total').textContent = inr(total());
    q('#cartBody').innerHTML = count() ? Object.entries(cart).map(([id, n]) => `<div class="item"><img src="${P(id).img}" alt=""><div><b>${P(id).name}</b>${P(id).tag} · ${inr(P(id).price)}<br>${inr(P(id).price * n)}</div><span class="qc"><button data-dec="${id}" aria-label="Decrease">−</button><i>${n}</i><button data-inc="${id}" aria-label="Increase">+</button></span><button class="rm" data-del="${id}" aria-label="Remove">✕</button></div>`).join('') : '<p class="empty">Your cart is empty 🍫</p>';
    qa('[data-dec]').forEach(b => b.onclick = () => setQty(b.dataset.dec, cart[b.dataset.dec] - 1));
    qa('[data-inc]').forEach(b => b.onclick = () => setQty(b.dataset.inc, cart[b.dataset.inc] + 1));
    qa('[data-del]').forEach(b => b.onclick = () => setQty(b.dataset.del, 0));
  }
  const setQty = (id, n) => { if (n > P(id).stock) return toast(`Only ${P(id).stock} in stock`); if (n <= 0) delete cart[id]; else cart[id] = n; save(); renderCart(); };
  const dr = q('#drawer'), ov = q('#overlay');
  const openCart = () => { dr.classList.add('open'); ov.classList.add('open'); };
  const closeCart = () => { dr.classList.remove('open'); ov.classList.remove('open'); };
  window.abClearCart = () => { cart = {}; save(); renderCart(); };
  window.abAdd = (id, n = 1) => { if ((cart[id] || 0) + n > P(id).stock) return toast(`Only ${P(id).stock} in stock`); cart[id] = (cart[id] || 0) + n; save(); renderCart(); toast(`Added ${n} × ${txt(P(id).name)}`); const b = q('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); };
  q('#cartBtn').onclick = openCart; q('#closeCart').onclick = closeCart; ov.onclick = closeCart;
  q('#checkout').onclick = e => { if (!count()) { e.preventDefault(); toast('Cart is empty'); } };
  renderCart();
  qa('[data-wa]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); wa(a.dataset.wa); }));

  /* ---------- floating WhatsApp + Call (after the first animations have loaded) ---------- */
  const fab = document.createElement('div'); fab.className = 'fab';
  fab.innerHTML = `<a class="fab-call" href="tel:${SITE.phone}" aria-label="Call us"><svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/></svg></a><a class="fab-wa" href="https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent('Hi AuraBlend!')}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 32 32"><path d="M16 3a13 13 0 0 0-11 19.9L3 29l6.3-2A13 13 0 1 0 16 3zm0 2.4a10.6 10.6 0 1 1-5.6 19.6l-.4-.2-3.7 1.2 1.2-3.6-.3-.4A10.6 10.6 0 0 1 16 5.4zm-4.2 5.5c-.3 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.9c.2.2 2.6 4.1 6.4 5.6 3.2 1.200 3.800 1 4.500.9.700-.1 2.200-.9 2.500-1.800.3-.9.3-1.600.2-1.800-.1-.2-.4-.3-.8-.5l-2.500-1.200c-.3-.1-.6-.2-.8.200l-1.100 1.400c-.2.200-.4.300-.7.100-.4-.2-1.500-.5-2.800-1.700-1-.9-1.700-2-1.900-2.400-.2-.3 0-.5.200-.7l.5-.6c.2-.2.200-.4.400-.6.100-.3.100-.5 0-.7l-1.200-2.900c-.3-.7-.6-.6-.8-.6z"/></svg></a>`;
  document.body.appendChild(fab);
  const showFab = () => fab.classList.add('show');
  if (home) { const iv = setInterval(() => { if (typeof introDone !== 'undefined' && introDone) { showFab(); clearInterval(iv); } }, 300); setTimeout(() => { showFab(); clearInterval(iv); }, 14000); }
  else setTimeout(showFab, 1200);

  /* enjoy cards: play only while visible; sprinkles */
  const spr = q('.ej5 .spr');
  if (spr) { const cl = ['#e8453c', '#f5c518', '#3fa9f5', '#7bc043', '#ff8fb8', '#fff']; for (let i = 0; i < 26; i++) { const s = document.createElement('i'); s.style.cssText = `left:${30 + Math.random() * 42}%;background:${cl[i % 6]};animation-delay:${-Math.random() * 2.4}s;animation-duration:${1.6 + Math.random() * 1}s;--rot:${Math.random() * 360}deg;--dx:${(Math.random() - .5) * 40}px`; spr.appendChild(s); } }
  const ejIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: .35 });
  qa('.ejc').forEach(c => ejIO.observe(c));
  if (home) return;
  /* ---------- sub pages ---------- */
  const nav = q('#nav'); nav.classList.add('solid');
  q('#burger').onclick = () => nav.classList.toggle('open');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  const rv = () => qa('.rv:not(.in)').forEach((el, i) => { el.style.transitionDelay = (i % 6) * 80 + 'ms'; io.observe(el); });

  /* products list */
  const pg = q('#prodGrid');
  if (pg) {
    pg.innerHTML = PRODUCTS.filter(p => !p.offer && p.id !== 'jar' && !p.comboOf && !(p.id || '').startsWith('jar-x')).map(p => `<a class="pcard rv" href="product.html?id=${p.id}">${p.badge ? `<span class="pbadge">${p.badge}</span>` : ''}<div class="pimg"><img src="${p.img}" alt="${p.name}"></div><div class="pinfo"><h3>${p.name}</h3><p>${p.tag}</p><div class="prow"><b>${inr(p.price)}</b><span class="pgo">View details →</span></div></div></a>`).join('')
      + `<a class="pcard pbulk rv" href="contact.html"><div class="pinfo"><span class="pico">📦</span><h3>Bulk, export & private label</h3><p>Custom packaging, FSSAI compliant, international ready.</p><div class="prow"><span class="pgo">Enquire →</span></div></div></a>`;
    qa('.pcard').forEach(c => { c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`; }); c.addEventListener('pointerleave', () => c.style.transform = ''); });
  }
  /* quantity offers */
  const og = q('#offerGrid');
  if (og) {
    const money = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
    og.innerHTML = OFFERS.length ? OFFERS.map((o, i) => {
      const save = o.mrp && o.price != null ? o.mrp - o.price : 0, off = o.price == null || o.stock < 1;
      return `<article class="of${o.best ? ' best' : ''}" id="${o.id}" style="--i:${i}">${o.badge ? `<span class="of-pct">${o.badge}</span>` : ''}${o.best ? '<span class="of-best">👑 Best Value</span>' : ''}
        <div class="of-img"><img src="${o.img}" alt="${o.name}"></div>
        <div class="of-body"><h3>${o.name}</h3><p class="of-qty">${o.qty} Jar${o.qty > 1 ? 's' : ''}${o.weight ? ' · ' + o.weight : ''}</p>
        ${o.price == null ? '<b class="of-price soon">Price coming soon</b>' : `<b class="of-price">${money(o.price)}</b>
        ${save > 0 ? `<p class="of-mrp">MRP <s>${money(o.mrp)}</s> · <em>Save ${money(save)}</em></p>` : ''}
        ${o.qty > 1 ? `<p class="of-each">${money(o.price / o.qty)} per jar</p>` : ''}`}
        ${o.desc ? `<p class="of-desc">${o.desc}</p>` : ''}
        <ul class="of-pts"><li>No Artificial Colours</li><li>No Artificial Flavours</li><li>No Preservatives</li><li>Made from Moringa and Natural Ingredients</li></ul>
        <div class="of-cta"><button class="btn gold" data-cart="${o.id}" ${off ? 'disabled' : ''}>${o.price != null && o.stock < 1 ? 'Out of stock' : 'Add to Cart'}</button><button class="btn buy" data-buy="${o.id}" ${off ? 'disabled' : ''}>Buy Now</button></div></div></article>`;
    }).join('') : `<p class="of-none">${offersLoaded ? 'No products are available right now.' : 'Products could not be loaded. Please refresh the page.'}</p>`;
    og.onclick = e => {
      const cartBtn = e.target.closest('[data-cart]'), buyBtn = e.target.closest('[data-buy]');
      if (cartBtn) return abAdd(cartBtn.dataset.cart, 1);
      if (buyBtn) location.href = `checkout.html?buy=${encodeURIComponent(buyBtn.dataset.buy)}&qty=1`;
    };
    // links such as products.html#offer-<id> scroll to that card once it exists
    if (location.hash.startsWith('#offer-')) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'center' });
  }
  /* product detail */
  const pd = q('#prodDetail');
  const asked = new URLSearchParams(location.search).get('id') || 'jar';
  // the jar and its quantity offers now live on the offers page
  if (pd && OFFERS.length && (asked === 'jar' || asked.startsWith('offer-') || asked.startsWith('jar-x'))) return location.replace('products.html' + (asked.startsWith('offer-') ? '#' + asked : ''));
  if (pd && PRODUCTS.length) {
    const p = P(new URLSearchParams(location.search).get('id')) || PRODUCTS[0]; let qn = 1;
    document.title = txt(p.name) + ' – AuraBlend';

    const base = P(p.comboOf) || p, group = PRODUCTS.filter(x => x.id === base.id || x.comboOf === base.id);
    const offers = group.length > 1 ? `<div class="offers rv"><h4>Special Price Offers</h4><div class="offer-grid">${group.map(g => {
        const save = g.mrp ? g.mrp - g.price : 0;
        return `<a class="ocard${g.id === p.id ? ' on' : ''}${g.badge === 'Best Value' ? ' best' : ''}" href="product.html?id=${g.id}">${g.badge === 'Best Value' ? '<span class="otag">Best Value</span>' : ''}<b>${g.comboQty > 1 ? `${g.comboQty} Jars` : 'Single Jar'}</b>${save ? `<span class="opct">${Math.round(save / g.mrp * 100)}% OFF</span>` : ''}<span class="oprice">${inr(g.price)}</span>${g.mrp ? `<span class="omrp">MRP ${inr(g.mrp)} · Save ${inr(save)}</span>` : ''}${g.comboQty > 1 ? `<span class="oeach">${inr(Math.round(g.price / g.comboQty))} per jar</span>` : ''}</a>`;
      }).join('')}</div></div>` : '';
    pd.innerHTML = `<div class="pd-media rv"><div class="pd-main"><img id="pdMain" src="${p.pics[0]}" alt="${p.name}"></div><div class="pd-thumbs">${p.pics.map((s, i) => `<button class="${i ? '' : 'on'}" data-i="${s}"><img src="${s}" alt=""></button>`).join('')}</div></div>
    <div class="pd-info"><a href="products.html" class="back rv">← All products</a>${p.badge ? `<span class="pbadge rv" style="position:static;display:inline-block">${p.badge}</span>` : ''}<h1 class="rv">${p.name}</h1><p class="pd-tag rv">${p.tag}</p><div class="pd-price rv">${inr(p.price)}${p.mrp ? ` <s class="pd-mrp">${inr(p.mrp)}</s>` : ''} <small>per pack</small></div>${offers}<p class="pd-desc rv">${p.desc}</p><ul class="pd-pts rv">${p.pts.map(t => `<li>✔ ${t}</li>`).join('')}</ul>
    <div class="qty rv"><button id="minus">−</button><span id="qty">1</span><button id="plus">+</button></div>
    <div class="cta rv"><button class="btn gold" id="addCart" ${p.stock === 0 ? 'disabled' : ''}>${p.stock === 0 ? 'Out of stock' : 'Add to Cart →'}</button><button class="btn buy" id="buyNow" ${p.stock === 0 ? 'disabled' : ''}>Buy Now</button><button class="btn ghost-btn dk" id="buyWa">Order on WhatsApp</button></div></div>`;
    q('#plus').onclick = () => { if (qn < (p.stock ?? 99)) q('#qty').textContent = ++qn; else toast(`Only ${p.stock} in stock`); }; q('#minus').onclick = () => q('#qty').textContent = qn = Math.max(1, qn - 1);
    q('#addCart').onclick = () => abAdd(p.id, qn);
    q('#buyNow').onclick = () => location.href = `checkout.html?buy=${encodeURIComponent(p.id)}&qty=${qn}`;
    q('#buyWa').onclick = () => wa(`Hi AuraBlend! I'd like to order ${txt(p.name)} (${txt(p.tag)}) × ${qn} = ${inr(p.price * qn)}.`);
    qa('.pd-thumbs button').forEach(b => b.onclick = () => { q('#pdMain').src = b.dataset.i; qa('.pd-thumbs button').forEach(x => x.classList.toggle('on', x === b)); });
    const m = q('.pd-main'); m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; q('#pdMain').style.transform = `perspective(900px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.04)`; }); m.addEventListener('pointerleave', () => q('#pdMain').style.transform = '');
  }
  /* gallery lightbox */
  const gg = q('#galGrid');
  if (gg) {
    const lb = q('#lb'), li = q('#lbImg'); const imgs = qa('#galGrid img'); let cur = 0;
    const show = i => { cur = (i + imgs.length) % imgs.length; li.src = imgs[cur].src; lb.classList.add('on'); };
    imgs.forEach((im, i) => im.parentElement.onclick = () => show(i));
    q('#lbX').onclick = () => lb.classList.remove('on'); q('#lbP').onclick = () => show(cur - 1); q('#lbN').onclick = () => show(cur + 1);
    lb.onclick = e => { if (e.target === lb) lb.classList.remove('on'); };
    addEventListener('keydown', e => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') lb.classList.remove('on'); if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  }
  /* contact */
  const cf = q('#cform');
  if (cf) cf.addEventListener('submit', e => { e.preventDefault(); wa(`Hi AuraBlend, I'm ${q('#fName').value} (${q('#fPhone').value}). ${q('#fMsg').value}`); });
  rv();
})();
