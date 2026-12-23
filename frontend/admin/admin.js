/* AuraBlend admin: dashboard, products, orders. All data comes from /api/admin (JWT protected). */
(() => {
  const token = () => sessionStorage.getItem('ab_admin');
  if (!token()) return location.replace('login.html');

  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const inr = n => '₹' + Number(n).toLocaleString('en-IN');
  const date = d => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  const img = p => !p ? '../images/logo.png' : /^https?:/.test(p) ? p : '../' + p;
  const toast = m => { const t = q('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2800); };
  const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };
  q('#who').textContent = sessionStorage.getItem('ab_admin_name') || '';

  async function api(path, { method = 'GET', json, body, type } = {}) {
    const headers = { Authorization: 'Bearer ' + token() };
    if (json) headers['Content-Type'] = 'application/json';
    if (type) headers['Content-Type'] = type;
    const r = await fetch('/api/admin' + path, { method, headers, body: json ? JSON.stringify(json) : body });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { sessionStorage.clear(); location.replace('login.html'); throw new Error('Session expired'); }
    if (!r.ok) throw new Error(d.errors?.[0] ? `${d.errors[0].field}: ${d.errors[0].message}` : d.message || 'Request failed');
    return d;
  }

  /* ---------- tabs ---------- */
  const titles = { dash: 'Dashboard', products: 'Products', orders: 'Orders', gallery: 'Gallery', settings: 'Settings' };
  let tab = 'dash';
  const loaders = { dash: () => loadDash(), products: () => Promise.all([loadOffers(), loadProducts()]), orders: () => loadOrders(), gallery: () => loadGallery(), settings: () => loadAccount() };
  const reload = () => guard(loaders[tab])();
  function show(t) {
    tab = t; location.hash = t;
    qa('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    Object.keys(titles).forEach(k => q('#' + k).hidden = k !== t);
    q('#title').textContent = titles[t]; reload();
  }
  qa('#tabs button').forEach(b => b.onclick = () => show(b.dataset.tab));
  q('#logout').onclick = () => { sessionStorage.clear(); location.replace('login.html'); };

  /* ---------- dashboard ---------- */
  let statGo = [];
  const orderCache = new Map();
  const ordersTable = list => list.length ? `<div class="tw"><table class="rt"><thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Payment</th><th>Date</th><th></th></tr></thead><tbody>${list.map(o => { orderCache.set(o.id, o); return `<tr>
    <td data-l="Order"><b>${esc(o.orderNumber)}</b></td><td data-l="Customer">${esc(o.customerName)}<small>${esc(o.phone)}</small></td>
    <td data-l="Amount">${inr(o.totalAmount)}</td><td data-l="Status"><span class="pill ${o.orderStatus}">${o.orderStatus}</span></td>
    <td data-l="Payment"><span class="pill ${o.paymentStatus}">${o.paymentStatus}</span></td><td data-l="Date">${date(o.createdAt)}</td>
    <td><button class="btn sm" data-view="${o.id}">View</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">No orders found.</p>';

  async function loadDash() {
    const { stats: s, recentOrders } = await api('/stats');
    // each card opens the matching list with the filter already applied
    q('#stats').innerHTML = [['Products', s.products, 'products'], ['Orders', s.orders, 'orders'], ['Pending orders', s.pending, 'orders', { status: 'PENDING' }],
      ['Order value', inr(s.orderValue), 'orders', { status: 'ACTIVE' }], ['Low stock (≤ 5)', s.lowStock, 'products', { pf: 'low' }]]
      .map(([l, v, t, f], i) => `<button class="stat" data-go="${i}"><small>${l}</small><b>${v}</b><em>View →</em></button>`).join('');
    statGo = [['products'], ['orders'], ['orders', { status: 'PENDING' }], ['orders', { status: 'ACTIVE' }], ['products', { pf: 'low' }]];
    q('#recent').innerHTML = ordersTable(recentOrders);
  }

  /* ---------- reusable image crop editor (used by Products, Offers, Gallery) ----------
     Zoom in/out, drag to reposition, live preview on a canvas; the crop is rasterised
     to a JPEG blob only when the dialog is saved. */
  function makeCropper(canvasId, zoomId, show) {
    const cv = q(canvasId), ctx = cv.getContext('2d'), zoom = q(zoomId);
    let image = null, st = { x: 0, y: 0, zoom: 1, dragging: false };
    function draw() {
      if (!image) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const base = Math.max(cv.width / image.width, cv.height / image.height) * st.zoom;
      const w = image.width * base, h = image.height * base;
      const x = (cv.width - w) / 2 + st.x, y = (cv.height - h) / 2 + st.y;
      ctx.drawImage(image, x, y, w, h);
    }
    zoom.oninput = e => { st.zoom = Number(e.target.value); draw(); };
    cv.onpointerdown = e => { st.dragging = true; st._lx = e.clientX; st._ly = e.clientY; };
    addEventListener('pointerup', () => st.dragging = false);
    addEventListener('pointermove', e => {
      if (!st.dragging) return;
      st.x += e.clientX - st._lx; st.y += e.clientY - st._ly; st._lx = e.clientX; st._ly = e.clientY; draw();
    });
    return {
      load(file) {
        return new Promise((res, rej) => {
          const reader = new FileReader();
          reader.onload = ev => {
            image = new Image();
            image.onload = () => { st = { x: 0, y: 0, zoom: 1, dragging: false }; zoom.value = 1; show(true); draw(); res(); };
            image.onerror = rej;
            image.src = ev.target.result;
          };
          reader.onerror = rej;
          reader.readAsDataURL(file);
        });
      },
      reset() { image = null; show(false); },
      active() { return !!image; },
      blob() { return new Promise(res => cv.toBlob(res, 'image/jpeg', 0.9)); }
    };
  }
  const pCrop = makeCropper('#pcanvas', '#pzoom', show => q('#pcropWrap').hidden = !show);
    const gCrop = makeCropper('#gcanvas', '#gzoom', show => { q('#gcanvas').hidden = !show; q('#gzoom').hidden = !show; });

  /* ---------- products ---------- */
  let productCache = new Map(), editId = null;
  const pf = q('#pform');

  const pLow = p => p.isActive && p.stock <= 5;
  async function loadProducts() {
    const { products } = await api('/products');
    productCache = new Map(products.map(p => [p.id, p]));
    renderProducts();
  }
  function renderProducts() {
    const f = q('#pfilter').value, s = q('#psearch').value.trim().toLowerCase();
    const list = [...productCache.values()].filter(p =>
      (!f || (f === 'active' && p.isActive) || (f === 'hidden' && !p.isActive) || (f === 'low' && pLow(p)) || (f === 'out' && p.stock === 0)) &&
      (!s || (p.name + ' ' + p.category).toLowerCase().includes(s)));
    q('#plist').innerHTML = list.length ? `<div class="tw"><table class="rt"><thead><tr><th></th><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>${list.map(p => `<tr${p.isActive ? '' : ' class="dim"'}>
      <td data-l="Image"><img src="${esc(img(p.image))}" alt=""></td><td data-l="Product"><b>${esc(p.name)}</b><small>${esc(p.category)}</small></td>
      <td data-l="Price">${inr(p.price)}</td><td data-l="Stock">${p.stock}${pLow(p) ? ' <span class="pill PENDING">Low</span>' : ''}</td>
      <td data-l="Status"><span class="pill ${p.isActive ? 'on' : 'off'}">${p.isActive ? 'Available' : 'Hidden'}</span></td>
      <td class="act"><button class="btn sm ghost" data-edit="${p.id}">Edit</button> ${p.isActive ? `<button class="btn sm red" data-del="${p.id}">Delete</button>` : `<button class="btn sm red" data-purge="${p.id}">Delete here</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No products found.</p>';
  }
  q('#pfilter').onchange = renderProducts; q('#psearch').oninput = renderProducts;

  const preview = () => { const v = pf.elements.image.value.trim(), el = q('#pprev'); el.hidden = !v; if (v) el.src = img(v); };
  pf.elements.image.addEventListener('input', preview);

  function openProduct(id) {
    editId = id || null; const p = id ? productCache.get(id) : {};
    q('#ptitle').textContent = id ? 'Edit product' : 'Add product'; q('#perr').textContent = '';
    ['name', 'price', 'stock', 'badge', 'tag', 'description', 'image'].forEach(k => pf.elements[k].value = p[k] ?? '');
    pf.elements.category.value = p.category || 'Food Products';
    pf.elements.isActive.checked = id ? p.isActive : true;
    pCrop.reset();
    preview(); q('#pdlg').showModal();
  }
  q('#addProduct').onclick = () => openProduct();
  q('#pcancel').onclick = () => q('#pdlg').close();

  q('#pfile').onchange = guard(async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) return toast('Image must be under 8 MB');
    await pCrop.load(f);
  });

  pf.onsubmit = async e => {
    e.preventDefault();
    const f = pf.elements, btn = q('#psave'); btn.disabled = true; q('#perr').textContent = '';
    try {
      if (pCrop.active()) {
        const blob = await pCrop.blob();
        f.image.value = (await api('/upload', { method: 'POST', body: blob, type: 'image/jpeg' })).path;
        pCrop.reset(); preview();
      }
      const body = { name: f.name.value, price: f.price.value, stock: f.stock.value, category: f.category.value, badge: f.badge.value,
        tag: f.tag.value, description: f.description.value, image: f.image.value, isActive: f.isActive.checked };
      await api(editId ? '/products/' + editId : '/products', { method: editId ? 'PUT' : 'POST', json: body });
      q('#pdlg').close(); toast('Product saved'); loadProducts();
    } catch (err) { q('#perr').textContent = err.message; }
    finally { btn.disabled = false; }
  };

  const delProduct = guard(async id => {
    if (!confirm(`Remove "${productCache.get(id).name}" from the website?\nIt will be kept as Hidden in admin.`)) return;
    toast((await api('/products/' + id, { method: 'DELETE' })).message); loadProducts();
  });
  const purgeProduct = guard(async id => {
    if (!confirm(`Delete "${productCache.get(id).name}" permanently?\nThis cannot be undone. Past orders keep their details.`)) return;
    toast((await api('/products/' + id + '?permanent=1', { method: 'DELETE' })).message); loadProducts();
  });

  /* ---------- crop dialog for pack product images ---------- */
  const cd = q('#cdlg'), cc = q('#ccanvas'), cz = q('#czoom');
  let cSrc = null, cRatio = 1.25, cx = 0, cy = 0, cDrag = null, cDone = null;
  // draws at full output resolution; CSS only scales the on-screen size
  function cDraw() {
    const k = Math.min(cc.width / cSrc.width, cc.height / cSrc.height) * Number(cz.value);
    const w = cSrc.width * k, h = cSrc.height * k;
    const lx = Math.abs(w - cc.width) / 2, ly = Math.abs(h - cc.height) / 2; // keep the picture in the frame
    cx = Math.max(-lx, Math.min(lx, cx)); cy = Math.max(-ly, Math.min(ly, cy));
    const g = cc.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cc.width, cc.height); g.imageSmoothingQuality = 'high';
    g.drawImage(cSrc, (cc.width - w) / 2 + cx, (cc.height - h) / 2 + cy, w, h);
  }
  function cShape(r) {
    cRatio = r; cc.width = 1200; cc.height = Math.round(1200 / r); cx = cy = 0;
    qa('#cratios button').forEach(b => b.classList.toggle('ghost', Number(b.dataset.ratio) !== r));
    cDraw();
  }
  function cropImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); cSrc = im; cz.value = 1; cDone = resolve; cShape(1.25); cd.showModal(); };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a readable image')); };
      im.src = url;
    });
  }
  const cFinish = blob => { cd.close(); const done = cDone; cDone = null; done?.(blob); };
  qa('#cratios button').forEach(b => b.onclick = () => cShape(Number(b.dataset.ratio)));
  cz.oninput = cDraw;
  cc.onpointerdown = e => { cc.setPointerCapture(e.pointerId); cDrag = [e.clientX, e.clientY]; };
  cc.onpointermove = e => {
    if (!cDrag) return;
    const k = cc.width / cc.getBoundingClientRect().width;
    cx += (e.clientX - cDrag[0]) * k; cy += (e.clientY - cDrag[1]) * k; cDrag = [e.clientX, e.clientY]; cDraw();
  };
  cc.onpointerup = cc.onpointercancel = () => cDrag = null;
  q('#ccancel').onclick = () => cFinish(null);
  cd.oncancel = e => { e.preventDefault(); cFinish(null); };
  q('#cok').onclick = () => cc.toBlob(b => {
    if (b && b.type === 'image/webp') return cFinish(b);
    cc.toBlob(cFinish, 'image/jpeg', 0.92); // browsers that cannot write WEBP
  }, 'image/webp', 0.92);

  /* ---------- quantity offers ---------- */
  let offerCache = new Map(), offerId = null, pending = null;
  const ff = q('#fform');
  const num = v => v === '' || v == null ? null : Number(v);
  const rs = n => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  // savings and price per jar are always calculated, never typed
  const calc = (price, mrp, qty) => ({ save: price && mrp ? mrp - price : null, off: price && mrp ? (mrp - price) / mrp * 100 : null, each: price && qty ? price / qty : null });

  async function loadOffers() {
    const { offers } = await api('/offers');
    offerCache = new Map(offers.map(o => [o.id, o]));
    q('#flist').innerHTML = offers.length ? `<div class="tw"><table class="rt"><thead><tr><th></th><th>Product</th><th>Price</th><th>MRP</th><th>Offer</th><th>Status</th><th></th></tr></thead><tbody>${offers.map((o, i) => {
      const price = num(o.price), mrp = num(o.mrp), off = num(o.discountPercentage);
      return `<tr${o.isActive ? '' : ' class="dim"'}><td data-l="Image"><img src="${esc(img(o.image))}" alt=""></td><td data-l="Product"><b>${esc(o.name)}</b><small>${o.quantity} jar(s) · ${esc(o.weight || '-')}${o.isFeatured ? ' · Best value' : ''}</small></td>
        <td data-l="Price">${price ? rs(price) : 'Not set'}</td><td data-l="MRP">${mrp ? rs(mrp) : '-'}</td><td data-l="Offer">${off ? off + '% OFF' : '-'}</td>
        <td data-l="Status"><span class="pill ${o.isActive ? 'on' : 'off'}">${o.isActive ? 'Enabled' : 'Disabled'}</span></td>
        <td class="act"><button class="btn sm ghost" data-fup="${i}" ${i ? '' : 'disabled'}>▲</button> <button class="btn sm ghost" data-fdown="${i}" ${i < offers.length - 1 ? '' : 'disabled'}>▼</button> <button class="btn sm ghost" data-fedit="${o.id}">Edit</button> <button class="btn sm ghost" data-ftoggle="${o.id}">${o.isActive ? 'Disable' : 'Enable'}</button> <button class="btn sm red" data-fdel="${o.id}">Delete</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">No products yet. Click "+ Add product".</p>';
  }

  const offerBody = o => ({ name: o.name, quantity: o.quantity, image: o.image || '', price: o.price ?? '', mrp: o.mrp ?? '', badgeText: o.badgeText || '', weight: o.weight || '', discountPercentage: o.discountPercentage ?? '', description: o.description || '', sortOrder: o.sortOrder, isActive: o.isActive, isFeatured: o.isFeatured });

  function offerPreview() {
    const f = ff.elements, price = num(f.price.value), mrp = num(f.mrp.value), qty = Number(f.quantity.value) || 1, c = calc(price, mrp, qty);
    const src = pending ? pending.url : f.image.value ? img(f.image.value) : '';
    q('#fthumb').hidden = !src; if (src) q('#fthumb').src = src;
    q('#factual').textContent = c.save > 0 ? `Real saving at these prices: ${rs(c.save)} (${c.off.toFixed(1)}%). The badge % never changes your selling price.` : '';
    q('#fprev').innerHTML = `<div style="border:2px solid ${f.isFeatured.checked ? '#d9a93a' : '#eadfc8'};border-radius:14px;padding:10px;text-align:center;background:#fffaf0">
      ${num(f.discountPercentage.value) ? `<b style="background:#c62828;color:#fff;border-radius:20px;padding:3px 10px;font-size:12px">${esc(f.discountPercentage.value)}% OFF</b><br>` : ''}
      ${src ? `<img src="${esc(src)}" alt="" style="width:130px;height:104px;object-fit:contain">` : ''}
      <div><b>${esc(f.name.value)}</b> · ${qty} jar(s) · ${esc(f.weight.value)}</div><div style="font-size:22px;color:#1b6b2a"><b>${price ? rs(price) : 'Price coming soon'}</b></div>
      ${c.save > 0 ? `<small>MRP <s>${rs(mrp)}</s> · Save ${rs(c.save)}</small>` : ''}</div>`;
  }
  const dropPending = () => { if (pending) URL.revokeObjectURL(pending.url); pending = null; };
  ff.addEventListener('input', e => { if (e.target === ff.elements.image) dropPending(); offerPreview(); });

  function openOffer(id) {
    offerId = id || null; dropPending();
    const o = id ? offerCache.get(id) : { quantity: 1, sortOrder: offerCache.size + 1, isActive: true, isFeatured: false,
      description: 'Enjoy the delicious AuraBlend Moringa Seed Choco Spread, made with Moringa and natural ingredients. A delicious chocolate spread for everyday enjoyment.' };
    q('#ftitle').textContent = id ? 'Edit product' : 'Add product'; q('#ferr').textContent = '';
    ['name', 'quantity', 'weight', 'sortOrder', 'price', 'mrp', 'discountPercentage', 'description', 'image'].forEach(k => ff.elements[k].value = o[k] ?? '');
    ff.elements.isActive.checked = o.isActive; ff.elements.isFeatured.checked = o.isFeatured;
    offerPreview(); q('#fdlg').showModal();
  }
  q('#addOffer').onclick = () => openOffer();
  q('#fcancel').onclick = () => q('#fdlg').close();
  q('#ffile').onchange = guard(async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) return toast('Image must be under 8 MB');
    const blob = await cropImage(f);
    if (!blob) return; // cancelled: keep the current image
    dropPending(); pending = { blob, url: URL.createObjectURL(blob) }; offerPreview();
  });
  ff.onsubmit = async e => {
    e.preventDefault();
    const f = ff.elements, btn = q('#fsave'); btn.disabled = true; q('#ferr').textContent = '';
    try {
      if (pending) {
        f.image.value = (await api('/upload', { method: 'POST', body: pending.blob, type: pending.blob.type })).path;
        dropPending();
      }
      const body = Object.fromEntries(['name', 'quantity', 'weight', 'sortOrder', 'price', 'mrp', 'discountPercentage', 'description', 'image'].map(k => [k, f[k].value]));
      // older offers may carry a text badge; the percentage field replaces it once set
      body.badgeText = body.discountPercentage === '' ? offerCache.get(offerId)?.badgeText || '' : '';
      body.sortOrder = body.sortOrder || 0; body.isActive = f.isActive.checked; body.isFeatured = f.isFeatured.checked;
      await api(offerId ? '/offers/' + offerId : '/offers', { method: offerId ? 'PUT' : 'POST', json: body });
      q('#fdlg').close(); toast('Product saved'); loadOffers();
    } catch (err) { q('#ferr').textContent = err.message; }
    finally { btn.disabled = false; }
  };
  const putOffer = (o, patch) => api('/offers/' + o.id, { method: 'PUT', json: { ...offerBody(o), ...patch } });
  const toggleOffer = guard(async id => { const o = offerCache.get(id); await putOffer(o, { isActive: !o.isActive }); toast(o.isActive ? 'Product disabled' : 'Product enabled'); loadOffers(); });
  const moveOffer = guard(async (i, step) => {
    const list = [...offerCache.values()]; [list[i], list[i + step]] = [list[i + step], list[i]];
    for (const [n, o] of list.entries()) if (o.sortOrder !== n + 1) await putOffer(o, { sortOrder: n + 1 });
    loadOffers();
  });
  const delOffer = guard(async id => {
    if (!confirm(`Delete the product "${offerCache.get(id).name}"?\nPast orders keep their details.`)) return;
    toast((await api('/offers/' + id, { method: 'DELETE' })).message); loadOffers();
  });

  /* ---------- orders ---------- */
  const ORDER = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'], PAY = ['PENDING', 'PAID', 'FAILED'];
  let page = 1;

  async function loadOrders() {
    const qs = new URLSearchParams({ page }), st = q('#ofilter').value, py = q('#opay').value, s = q('#osearch').value.trim();
    if (st) qs.set('status', st); if (py) qs.set('payment', py); if (s) qs.set('q', s);
    const d = await api('/orders?' + qs);
    q('#olist').innerHTML = ordersTable(d.orders);
    q('#pageinfo').textContent = `Page ${d.page} of ${d.pages} · ${d.total} orders`;
    q('#prev').disabled = d.page <= 1; q('#next').disabled = d.page >= d.pages;
  }
  q('#ofilter').onchange = q('#opay').onchange = () => { page = 1; reload(); };
  let timer; q('#osearch').oninput = () => { clearTimeout(timer); timer = setTimeout(() => { page = 1; reload(); }, 350); };
  q('#prev').onclick = () => { page--; reload(); };
  q('#next').onclick = () => { page++; reload(); };

  function openOrder(id) {
    const o = orderCache.get(id), locked = o.orderStatus === 'CANCELLED';
    const opts = (list, cur) => list.map(v => `<option${v === cur ? ' selected' : ''}>${v}</option>`).join('');
    const map = o.latitude != null ? `<br><a href="https://www.google.com/maps?q=${Number(o.latitude)},${Number(o.longitude)}" target="_blank" rel="noopener">📍 View customer location</a>` : '';
    q('#obody').innerHTML = `<h3>${esc(o.orderNumber)}</h3><p>${date(o.createdAt)}</p>
      <div class="box"><b>${esc(o.customerName)}</b><br>📞 <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · ✉ ${esc(o.email)}<br>${esc(o.deliveryAddress)}, ${esc(o.city)}, ${esc(o.state)} – ${esc(o.pincode)}${map}</div>
      <div class="box">${(o.items || []).map(i => `${esc(i.productName)} — ${i.quantity} × ${inr(i.unitPrice)} = <b>${inr(i.unitPrice * i.quantity)}</b>`).join('<br>')}<br><br>Total: <b>${inr(o.totalAmount)}</b></div>
      <div class="two"><label>Order status<select id="ost"${locked ? ' disabled' : ''}>${opts(ORDER, o.orderStatus)}</select></label>
      <label>Payment status<select id="pst"${locked ? ' disabled' : ''}>${opts(PAY, o.paymentStatus)}</select></label></div>
      <p class="err" id="oerr">${locked ? 'Cancelled orders cannot be changed.' : ''}</p>
      <div class="bar" style="justify-content:flex-end;margin:0">${o.paymentStatus === 'PAID' ? `<button class="btn ghost" id="oinv">⬇ Download invoice</button>` : ''}<button class="btn ghost" id="oclose">Close</button>${locked ? '' : '<button class="btn" id="osave">Save changes</button>'}</div>`;
    q('#oclose').onclick = () => q('#odlg').close();
    if (o.paymentStatus === 'PAID') q('#oinv').onclick = guard(async () => {
      const r = await fetch('/api/admin/orders/' + id + '/invoice', { headers: { Authorization: 'Bearer ' + token() } });
      if (!r.ok) throw new Error('Could not download invoice');
      const blob = await r.blob(), url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `Invoice-${o.orderNumber}.pdf`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    });
    if (!locked) q('#osave').onclick = async () => {
      const orderStatus = q('#ost').value, paymentStatus = q('#pst').value;
      if (orderStatus === 'CANCELLED' && !confirm('Cancel this order? Stock will be restored and this cannot be undone.')) return;
      try { await api('/orders/' + id, { method: 'PATCH', json: { orderStatus, paymentStatus } }); q('#odlg').close(); toast('Order updated'); reload(); }
      catch (err) { q('#oerr').textContent = err.message; }
    };
    q('#odlg').showModal();
  }

  /* ---------- gallery ---------- */
  let galleryCache = new Map();
  async function loadGallery() {
    const { images } = await api('/gallery');
    galleryCache = new Map(images.map(g => [g.id, g]));
    q('#glist').innerHTML = images.length ? images.map(g => `<div class="gcell${g.isActive ? '' : ' dim'}">
      <img src="${esc(img(g.image))}" alt="${esc(g.caption || '')}">
      <div class="gcell-bar">
        <button class="btn sm ghost" data-gtoggle="${g.id}">${g.isActive ? 'Hide' : 'Show'}</button>
        <button class="btn sm red" data-gdel="${g.id}">Delete</button>
      </div></div>`).join('') : '<p class="empty">No gallery images yet. Click "+ Add image".</p>';
  }

  q('#gfile').onchange = guard(async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) return toast('Image must be under 8 MB');
    await gCrop.load(f);
  });
  function openGallery() {
    gCrop.reset(); q('#gfile').value = '';
    q('#gform').elements.caption.value = ''; q('#gerr').textContent = '';
    q('#gdlg').showModal();
  }
  q('#addGalleryImg').onclick = openGallery;
  q('#gcancel').onclick = () => q('#gdlg').close();

  q('#gform').onsubmit = async e => {
    e.preventDefault();
    const btn = q('#gsave'); q('#gerr').textContent = '';
    if (!gCrop.active()) { q('#gerr').textContent = 'Choose an image first'; return; }
    btn.disabled = true;
    try {
      const blob = await gCrop.blob();
      const d = await api('/upload', { method: 'POST', body: blob, type: 'image/jpeg' });
      await api('/gallery', { method: 'POST', json: { image: d.path, caption: q('#gform').elements.caption.value } });
      gCrop.reset();
      q('#gdlg').close(); toast('Image added to gallery'); loadGallery();
    } catch (err) { q('#gerr').textContent = err.message; }
    finally { btn.disabled = false; }
  };

  const toggleGallery = guard(async id => {
    const g = galleryCache.get(id);
    await api('/gallery/' + id, { method: 'PATCH', json: { isActive: !g.isActive } });
    toast(g.isActive ? 'Image hidden' : 'Image shown on website'); loadGallery();
  });
  const delGallery = guard(async id => {
    if (!confirm('Delete this gallery image permanently?')) return;
    await api('/gallery/' + id, { method: 'DELETE' }); toast('Image deleted'); loadGallery();
  });

  /* ---------- account settings ---------- */
  const af = q('#aform');
  async function loadAccount() { const { admin } = await api('/me'); ['name', 'email', 'username'].forEach(k => af.elements[k].value = admin[k] || ''); af.elements.newPassword.value = af.elements.confirm.value = af.elements.currentPassword.value = ''; q('#aerr').textContent = ''; }
  af.onsubmit = async e => {
    e.preventDefault();
    const f = af.elements, err = q('#aerr'), btn = q('#asave'); err.textContent = '';
    if (f.newPassword.value !== f.confirm.value) return err.textContent = 'New passwords do not match';
    const json = { currentPassword: f.currentPassword.value, name: f.name.value, email: f.email.value, username: f.username.value };
    if (f.newPassword.value) json.newPassword = f.newPassword.value;
    btn.disabled = true;
    try {
      const d = await api('/account', { method: 'PATCH', json });
      sessionStorage.setItem('ab_admin', d.token); sessionStorage.setItem('ab_admin_name', d.admin.name); q('#who').textContent = d.admin.name;
      toast('Saved. Use the new details next time you sign in.'); f.currentPassword.value = f.newPassword.value = f.confirm.value = '';
    } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  };

  /* ---------- dashboard card -> filtered list ---------- */
  function go(t, f = {}) {
    if (t === 'orders') { q('#ofilter').value = f.status || ''; q('#opay').value = ''; q('#osearch').value = ''; page = 1; }
    else { q('#pfilter').value = f.pf || ''; q('#psearch').value = ''; }
    show(t);
  }

  /* ---------- one click handler for table buttons ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view) openOrder(b.dataset.view);
    if (b.dataset.fedit) openOffer(b.dataset.fedit);
    if (b.dataset.ftoggle) toggleOffer(b.dataset.ftoggle);
    if (b.dataset.fdel) delOffer(b.dataset.fdel);
    if (b.dataset.fup) moveOffer(Number(b.dataset.fup), -1);
    if (b.dataset.fdown) moveOffer(Number(b.dataset.fdown), 1);
    if (b.dataset.edit) openProduct(b.dataset.edit);
    if (b.dataset.del) delProduct(b.dataset.del);
    if (b.dataset.purge) purgeProduct(b.dataset.purge);
    if (b.dataset.go) go(...statGo[b.dataset.go]);
    if (b.dataset.gtoggle) toggleGallery(b.dataset.gtoggle);
    if (b.dataset.gdel) delGallery(b.dataset.gdel);
  });

  show(titles[location.hash.slice(1)] ? location.hash.slice(1) : 'dash');
})();
