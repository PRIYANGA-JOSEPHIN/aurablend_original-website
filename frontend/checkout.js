/* Checkout page: validation, optional GPS, order summary, POST /api/orders */
(async () => {
  await abReady; // live products (common.js)
  const q = s => document.querySelector(s);
  const inr = n => '₹' + Number(n).toLocaleString('en-IN');
  const toast = m => { const t = q('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); };
  const form = q('#coForm'), P = id => PRODUCTS.find(p => p.id === id);

  /* ---- items: Buy Now (?buy=slug&qty=n) or the saved cart ---- */
  const params = new URLSearchParams(location.search), buy = params.get('buy');
  let items = [];
  if (buy) {
    const p = P(buy);
    if (p) items = [{ p, n: Math.min(Math.max(parseInt(params.get('qty')) || 1, 1), p.stock ?? 50) }];
  } else {
    let cart = {}; try { cart = JSON.parse(localStorage.getItem('ab_cart2') || '{}'); } catch (e) {}
    items = Object.entries(cart).filter(([id]) => P(id)).map(([id, n]) => ({ p: P(id), n }));
  }
  items = items.filter(i => i.n > 0);

  if (!items.length) {
    form.outerHTML = '<div class="co-done"><div class="tick">🛒</div><h2>Nothing to checkout</h2><p>Your cart is empty or the product is out of stock.</p><a class="btn gold" href="products.html">Browse products →</a></div>';
    return;
  }

  const total = items.reduce((a, { p, n }) => a + p.price * n, 0);
  q('#coSum').innerHTML = `<h3>Order summary</h3>${items.map(({ p, n }) => `<div class="co-line"><img src="${p.img}" alt=""><div><b>${p.name}</b>${p.tag}<br>${inr(p.price)} × ${n}</div><b>${inr(p.price * n)}</b></div>`).join('')}
    <div class="co-tot"><span>Subtotal</span><span>${inr(total)}</span></div>
    <div class="co-tot big"><span>Total</span><span>${inr(total)}</span></div>
    <p class="co-note">Demo payment gateway — no real money is charged yet. Your order will be marked paid automatically so you can test the full flow (invoice included).</p>`;

  /* ---- states ---- */
  const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
  form.elements.state.innerHTML += STATES.map(s => `<option>${s}</option>`).join('');

  /* ---- validation (same rules as the server) ---- */
  const normPhone = v => v.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
  const rules = {
    name: v => v.length >= 2 || 'Enter your full name',
    phone: v => /^[6-9]\d{9}$/.test(normPhone(v)) || 'Enter a valid 10-digit mobile number',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email address',
    address: v => v.length >= 10 || 'Enter your full address (house no., street, area)',
    state: v => !!v || 'Select your state',
    city: v => v.length >= 2 || 'Enter your city',
    pincode: v => /^[1-9]\d{5}$/.test(v) || 'Enter a valid 6-digit pincode'
  };
  const check = name => {
    const el = form.elements[name], res = rules[name](el.value.trim()), grp = el.closest('.finput-group');
    grp.classList.toggle('bad', res !== true); grp.querySelector('.err').textContent = res === true ? '' : res;
    return res === true;
  };
  Object.keys(rules).forEach(n => form.elements[n].addEventListener('blur', () => check(n)));

  /* ---- optional GPS ---- */
  let geo = null;
  const gpsMsg = m => q('#gpsMsg').textContent = m;
  q('#gpsBtn').onclick = () => {
    if (!navigator.geolocation) return gpsMsg('Location is not supported on this device – please type your address.');
    gpsMsg('Getting your location…');
    navigator.geolocation.getCurrentPosition(
      pos => { geo = { latitude: +pos.coords.latitude.toFixed(6), longitude: +pos.coords.longitude.toFixed(6) }; gpsMsg('📍 Location captured – thank you! Please still fill in your address.'); },
      err => { geo = null; gpsMsg(err.code === 1 ? 'Location permission denied – no problem, please fill in your address manually.' : 'Could not get your location – please fill in your address manually.'); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  /* ---- submit ---- */
  form.onsubmit = async e => {
    e.preventDefault();
    const bad = Object.keys(rules).filter(n => !check(n));
    if (bad.length) { form.elements[bad[0]].focus(); return toast('Please correct the highlighted fields'); }

    const btn = q('#placeBtn'); btn.disabled = true; btn.textContent = 'Placing order…';
    try {
      const body = { ...Object.fromEntries(Object.keys(rules).map(n => [n, form.elements[n].value.trim()])), ...geo,
        items: items.map(({ p, n }) => ({ slug: p.id, quantity: n })) };
      const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.errors?.[0]?.message || d.message || 'Could not place the order');

      if (!buy) abClearCart();

      /* ---- demo payment: create + auto-verify so the order flips to PAID and an invoice is generated ---- */
      let paid = false;
      try {
        const cr = await fetch('/api/payments/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: d.order.id }) });
        const cd = await cr.json().catch(() => ({}));
        if (cr.ok) {
          const vr = await fetch('/api/payments/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
            orderId: d.order.id, razorpayOrderId: cd.razorpayOrder.id, razorpayPaymentId: `demo_pay_${Date.now()}`, razorpaySignature: 'demo', method: 'Demo Gateway'
          }) });
          paid = vr.ok;
        }
      } catch (e) { /* payment demo failed silently — order still exists as payment pending */ }

      form.style.display = "none"; q('.subhero').hidden = true;
      q('#coDone').innerHTML = `<div class="co-done"><div class="tick">✅</div><h2>Order placed!</h2><p>Order number <b>${d.order.orderNumber}</b><br>Total <b>${inr(d.order.totalAmount)}</b></p>
        <p>${paid ? 'Payment confirmed (demo gateway). Your invoice has been generated.' : 'Thank you for choosing AuraBlend. We will contact you on ' + body.phone + ' to confirm your order.'}</p>
        <a class="btn gold" href="products.html">Continue shopping →</a></div>`;
      scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast(err instanceof TypeError ? 'Cannot reach the server. Please try again.' : err.message);
      btn.disabled = false; btn.textContent = 'Place order →';
    }
  };
})();
