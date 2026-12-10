// Shared settings for the Birds Park prototype: the checkout reads them, the control panel edits them.
// Saved only in this browser (localStorage). Nothing is sent anywhere.
(function () {
  const KEY = 'bp_proto_settings_v1';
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
    bundle: { on: true, name: 'Parrot Paradise Day', parts: ['Lorikeet Landing', 'Macaw Flight Show', 'Behind the Feathers'], off: 0.15 },
    codesOn: true,
    codes: {
      'GIFT-LORIKEET': { kind: 'gift', covers: 'Lorikeet Landing' },
      'WINTER10': { kind: 'discount', pct: 10 }
    },
    group: { on: true, code: 'SCHOOL24', pupil: 6, teacher: 8, per: 10, min: 10 },
    payAtVenue: true,
    cutoffMin: 30, moveOn: true, moveFee: 2, moveHours: 24
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s ? Object.assign(clone(DEFAULTS), s) : clone(DEFAULTS); }
    catch (e) { return clone(DEFAULTS); }
  }
  window.BP = {
    DEFAULTS, load,
    save: s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} },
    reset: () => { try { localStorage.removeItem(KEY); } catch (e) {} },
    changed: () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } },
    codeText: (c, x) => x.kind === 'gift' ? `Gift voucher: one ${x.covers} ticket` : `${c}: ${x.pct}% off`
  };
})();
