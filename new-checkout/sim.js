// Shared settings for the Birds Park prototype.
// The control panel edits a catalogue (products, option groups, seasons, schedules, capacity,
// price plans, storefronts, discounts) saved in this browser only. The booking page reads the
// settings worked out from it below. With nothing saved, the example settings apply.
(function () {
  const KEY = 'bp_catalog_v1';
  const DEFAULTS = {
    options: {
      'Lorikeet Landing': { title: 'Nectar cup', required: true, choices: [{ id: 'reg', name: 'Regular cup', add: 0 }, { id: 'lg', name: 'Large cup', add: 1.5 }] },
      'Penguin Photo Session': { title: 'Your photos', required: true, choices: [{ id: 'dig', name: 'Digital photos', add: 0 }, { id: 'album', name: 'Digital photos and a printed album', add: 12 }] }
    },
    addon: { 'Penguin Feeding': { name: 'Bucket of fish', price: 3 } },
    limit: { 'Chouette feeding': 6, 'Lorikeet Landing': 6 },
    hidden: [],
    passCovers: ['Penguin Feeding', 'Lorikeet Landing'],
    passOn: true,
    bundle: { on: true, name: 'Parrot Paradise Day', parts: ['Lorikeet Landing', 'Macaw Flight Show', 'Behind the Feathers'], off: 0.15, price: null },
    codesOn: true,
    codes: {
      'GIFT-LORIKEET': { kind: 'gift', covers: 'Lorikeet Landing' },
      'WINTER10': { kind: 'discount', pct: 10 }
    },
    group: { on: true, code: 'SCHOOL24', pupil: 6, teacher: 8, per: 10, min: 10 },
    payAtVenue: true, shopOn: true,
    cutoffMin: 30, cutoff: {}, moveOn: true, moveFee: 2, moveHours: 24,
    deny: {}, seasons: null, window: {}, priceAdj: {}, capLimit: {}
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const WD = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const wd = d => { const [y, m, n] = d.split('-').map(Number); return WD[new Date(y, m - 1, n).getDay()]; };
  const days = (a, b) => { const p = s => { const [y, m, n] = s.split('-').map(Number); return Date.UTC(y, m - 1, n); }; return Math.round((p(b) - p(a)) / 864e5); };

  // Work out the booking page's settings from the catalogue, as the new catalogue's read models would.
  function project(c) {
    const S = clone(DEFAULTS);
    const P = id => c.products.find(p => p.id === id), nm = id => (P(id) || {}).name;
    const web = c.storefronts.find(s => s.id === 'web') || c.storefronts[0];
    const listed = new Set(web.listings);
    const hiddenCol = new Set(web.collections.filter(x => x.hidden).flatMap(x => x.placements.map(p => p.productId)));
    S.shopOn = web.state === 'live';
    S.hidden = c.products.filter(p => p.live && (p.state !== 'active' || !listed.has(p.id) || hiddenCol.has(p.id))).map(p => p.name);
    S.limit = {}; c.products.forEach(p => { if (p.orderLimits.max) S.limit[p.name] = p.orderLimits.max; });
    S.options = {}; S.addon = {};
    c.optionGroups.filter(g => g.state !== 'archived' && g.choices.length).forEach(g => g.productIds.forEach(id => {
      const n = nm(id); if (!n) return;
      if (g.display === 'checkbox' && !g.required) { if (!S.addon[n]) S.addon[n] = { name: g.choices[0].name, price: Number(g.choices[0].price) || 0 }; }
      else if (!S.options[n]) S.options[n] = { title: g.name, required: g.required, choices: g.choices.map(ch => ({ id: ch.id, name: ch.name, add: Number(ch.price) || 0 })) };
    }));
    const pass = c.products.find(p => p.kind === 'pass');
    S.passOn = !!pass && pass.state === 'active';
    S.passCovers = pass ? c.products.filter(p => p.visitBookingFor === pass.id && p.state === 'active').map(p => p.name) : [];
    const b = c.products.find(p => p.kind === 'bundle');
    S.bundle = b ? { on: b.state === 'active' && listed.has(b.id) && !hiddenCol.has(b.id), name: b.name, parts: b.components.map(nm).filter(Boolean), off: 0, price: Number((b.variants[0] || {}).price) || null } : { on: false, name: '', parts: [], off: 0, price: null };
    S.codesOn = web.discountCodes === 'accepted';
    S.codes = {};
    const today = new Date().toISOString().slice(0, 10);
    c.discounts.filter(d => d.state === 'active' && (!d.validTo || d.validTo >= today)).forEach(d => { S.codes[d.code.toUpperCase()] = { kind: 'discount', pct: Number(d.value) || 0 }; });
    c.products.filter(p => p.kind === 'voucher' && p.state === 'active' && p.redeemableFor && p.exampleCode).forEach(p => { S.codes[p.exampleCode.toUpperCase()] = { kind: 'gift', covers: nm(p.redeemableFor) }; });
    const grp = c.storefronts.find(s => s.checkoutMode === 'group'), school = grp && P(grp.listings[0]);
    S.group = { on: !!(grp && grp.state === 'live' && school && school.state === 'active'), code: (grp && grp.accessKey) || '', pupil: Number(((school || {}).variants || [])[0]?.price) || 0, teacher: Number(((school || {}).variants || [])[1]?.price) || 0, per: c.extras.teacherFreePer || 10, min: (school && school.orderLimits.min) || 1 };
    S.payAtVenue = web.payAtVenue === 'allowed';
    S.cutoff = {}; c.schedules.forEach(s => s.productIds.forEach(id => { S.cutoff[nm(id)] = Number(s.cutoffMinutes) || 0; }));
    const self = c.products.filter(p => p.live && p.dateChange.dateChange === 'self_service');
    S.moveOn = self.length > 0;
    S.moveHours = Math.max(0, ...self.map(p => Number(p.dateChange.cutoffHours) || 0));
    S.moveFee = Math.max(0, ...self.map(p => p.dateChange.fee === 'per_move' ? Number(p.dateChange.feeAmount) || 0 : 0));
    S.deny = {}; S.window = {}; S.priceAdj = {}; S.capLimit = {};
    c.products.forEach(p => { S.deny[p.name] = p.validity.filter(v => !v.valid).map(v => [v.dateFrom, v.dateTo]); S.window[p.name] = p.salesWindow; });
    S.seasons = c.seasons.filter(s => s.role === 'main' && s.state !== 'removed').map(s => ({ name: s.name, from: s.dateFrom, to: s.dateTo, products: s.productIds.map(nm) }));
    c.pricePlans.forEach(pl => { const n = nm(pl.productId); if (n) S.priceAdj[n] = pl.exceptions; });
    c.pools.forEach(pool => pool.rules.forEach(r => pool.productIds.forEach(id => { const n = nm(id); (S.capLimit[n] = S.capLimit[n] || []).push(r); })));
    return S;
  }
  function load() {
    try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); return c ? project(c) : clone(DEFAULTS); }
    catch (e) { return clone(DEFAULTS); }
  }
  const inRange = (r, d) => (!r.dateFrom || d >= r.dateFrom) && (!r.dateTo || d <= r.dateTo) && (!r.weekdays || !r.weekdays.length || r.weekdays.includes(wd(d)));
  window.BP = {
    DEFAULTS, load, project, wd, days,
    catalog: () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
    saveCatalog: c => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} },
    reset: () => { try { localStorage.removeItem(KEY); localStorage.removeItem('bp_proto_settings_v1'); } catch (e) {} },
    changed: () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } },
    codeText: (c, x) => x.kind === 'gift' ? `Gift voucher: one ${x.covers} ticket` : `${c}: ${x.pct}% off`,
    // What closes a day for a product before live availability is even asked (plain words).
    blocked(S, name, d, today) {
      const w = S.window[name];
      if (w) { const n = days(today, d); if (w.noticeDays && n < w.noticeDays) return `Must be booked at least ${w.noticeDays} day${w.noticeDays > 1 ? 's' : ''} ahead`; if (w.horizonDays && n > w.horizonDays) return 'Not on sale this far ahead'; }
      if (S.seasons && !S.seasons.some(s => s.products.includes(name) && d >= s.from && d <= s.to)) return 'Outside the season';
      if ((S.deny[name] || []).some(([a, b]) => d >= a && d <= b)) return 'Not valid on this day';
      return null;
    },
    priceFor(S, name, d, price) {
      let p = price;
      for (const x of (S.priceAdj[name] || [])) {
        if (!inRange(x, d)) continue;
        const v = Number(x.value) || 0;
        p = x.type === 'percentage' ? p * (1 + v / 100) : x.type === 'absolute' ? p + v : v;
      }
      return Math.max(0, Math.round(p * 100) / 100);
    },
    capFor(S, name, d, left) {
      let l = left;
      for (const r of (S.capLimit[name] || [])) if (inRange(r, d)) l = l == null ? Number(r.capacity) : Math.min(l, Number(r.capacity));
      return l;
    }
  };
})();
