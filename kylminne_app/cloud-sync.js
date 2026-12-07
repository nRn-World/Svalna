(function () {
  'use strict';

  const firebaseConfig = {
    apiKey: 'AIzaSyDFGJhMaUeRi0kUOMqzu3JEdoQ621m5_LI',
    authDomain: 'svalna-nrnworld.firebaseapp.com',
    projectId: 'svalna-nrnworld',
    storageBucket: 'svalna-nrnworld.firebasestorage.app',
    messagingSenderId: '731246825054',
    appId: '1:731246825054:web:8e1cff0745788933632ecf'
  };

  const copy = {
    en: {
      local: 'Local only', connecting: 'Connecting…', synced: 'Live sync active', offline: 'Offline — changes are queued', error: 'Could not connect',
      create: 'Create household', join: 'Join household', placeholder: 'Enter household code', joining: 'Joining…', created: 'Household created', joined: 'Household joined',
      invalid: 'Check the household code', missing: 'No household was found for that code', leave: 'Disconnect this device', live: 'Everyone using this code sees the same fridge automatically.',
      codeHelp: 'Share this private code or show the QR code to family members.', lead: 'Create a shared household or enter/scan the private code from another family member.', liveTitle: 'Live sync.', data: 'A local copy stays on this device. Household items and settings sync when live sync is active.', privacyTitle: 'Photos sync within your household.', privacy: 'Svalna uses no AI, analytics or personal account. Item details and product photos sync securely through your private household code.'
    },
    sv: {
      local: 'Endast lokalt', connecting: 'Ansluter…', synced: 'Live-synk är aktiv', offline: 'Offline – ändringar köas', error: 'Kunde inte ansluta',
      create: 'Skapa hushåll', join: 'Anslut till hushåll', placeholder: 'Skriv hushållskoden', joining: 'Ansluter…', created: 'Hushållet skapades', joined: 'Ansluten till hushållet',
      invalid: 'Kontrollera hushållskoden', missing: 'Inget hushåll hittades med den koden', leave: 'Koppla från den här enheten', live: 'Alla som använder koden ser samma kyl automatiskt.',
      codeHelp: 'Dela den privata koden eller visa QR-koden för familjen.', lead: 'Skapa ett gemensamt hushåll eller skriv/skanna den privata koden från en familjemedlem.', liveTitle: 'Live-synk.', data: 'En lokal kopia finns kvar på enheten. Hushållets varor och inställningar synkas när live-synk är aktiv.', privacyTitle: 'Bilder synkas inom hushållet.', privacy: 'Svalna använder ingen AI, analys eller personligt konto. Varuuppgifter och produktbilder synkas säkert via den privata hushållskoden.'
    },
    es: {
      local: 'Solo local', connecting: 'Conectando…', synced: 'Sincronización activa', offline: 'Sin conexión; los cambios están en cola', error: 'No se pudo conectar',
      create: 'Crear hogar', join: 'Unirse al hogar', placeholder: 'Introduce el código del hogar', joining: 'Uniéndose…', created: 'Hogar creado', joined: 'Te has unido al hogar',
      invalid: 'Revisa el código del hogar', missing: 'No se encontró ningún hogar con ese código', leave: 'Desconectar este dispositivo', live: 'Todos los que usan este código ven la misma nevera automáticamente.',
      codeHelp: 'Comparte este código privado o muestra el código QR a tu familia.', lead: 'Crea un hogar compartido o introduce/escanea el código privado de otro familiar.', liveTitle: 'Sincronización en directo.', data: 'Una copia local permanece en este dispositivo. Los productos y ajustes del hogar se sincronizan cuando la sincronización está activa.', privacyTitle: 'Las fotos se sincronizan dentro del hogar.', privacy: 'Svalna no usa IA, analítica ni una cuenta personal. Los datos compartidos y las fotos se sincronizan de forma segura mediante el código privado del hogar.'
    },
    tr: {
      local: 'Yalnızca yerel', connecting: 'Bağlanıyor…', synced: 'Canlı eşitleme etkin', offline: 'Çevrimdışı — değişiklikler sırada', error: 'Bağlanılamadı',
      create: 'Hane oluştur', join: 'Haneye katıl', placeholder: 'Hane kodunu gir', joining: 'Katılıyor…', created: 'Hane oluşturuldu', joined: 'Haneye katıldın',
      invalid: 'Hane kodunu kontrol et', missing: 'Bu kodla bir hane bulunamadı', leave: 'Bu cihazın bağlantısını kes', live: 'Bu kodu kullanan herkes aynı buzdolabını otomatik olarak görür.',
      codeHelp: 'Bu özel kodu paylaş veya ailene QR kodunu göster.', lead: 'Ortak bir hane oluştur veya bir aile üyesinin özel kodunu gir/tara.', liveTitle: 'Canlı eşitleme.', data: 'Yerel bir kopya bu cihazda kalır. Canlı eşitleme açıkken hane ürünleri ve ayarları eşitlenir.', privacyTitle: 'Fotoğraflar hane içinde eşitlenir.', privacy: 'Svalna yapay zekâ, analiz veya kişisel hesap kullanmaz. Ürün bilgileri ve fotoğraflar özel hane koduyla güvenli şekilde eşitlenir.'
    }
  };

  let bridge;
  let db;
  let user;
  let householdCode = '';
  let unsubscribeDoc;
  let unsubscribeItems;
  let writeTimer;
  let applyingRemote = false;
  let firebaseReady = false;
  let subcolSupported = true;
  let cachedDocData = null;
  let cachedSubItems = null;

  const $ = selector => document.querySelector(selector);
  const lang = () => bridge?.language?.() || 'en';
  const words = () => copy[lang()] || copy.en;

  function setStatus(kind, label) {
    const el = $('#cloudStatus');
    if (!el) return;
    el.className = `cloud-status ${kind}`;
    el.textContent = label;
  }

  function normalizeCode(value) {
    const cleaned = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleaned.startsWith('SVAL') || cleaned.length !== 16) return '';
    return `SVAL-${cleaned.slice(4, 8)}-${cleaned.slice(8, 12)}-${cleaned.slice(12, 16)}`;
  }

  function generateCode() {
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    const token = [...bytes].map(byte => alphabet[byte % alphabet.length]).join('');
    return `SVAL-${token.slice(0, 4)}-${token.slice(4, 8)}-${token.slice(8, 12)}`;
  }

  function safeItem(item, maxPhotoChars = 650000) {
    const clean = JSON.parse(JSON.stringify(item));
    if (clean.photo && clean.photo.length > maxPhotoChars) clean.photo = '';
    return clean;
  }

  function stripPhoto(item) {
    const clean = JSON.parse(JSON.stringify(item));
    clean.photo = '';
    return clean;
  }

  function buildDocPayload(state, includeInlinePhotos = false) {
    const rawItems = (state.items || []).map(item =>
      includeInlinePhotos ? safeItem(item, 450000) : stripPhoto(item)
    );
    const payload = {
      name: state.household?.name || 'Our fridge',
      code: householdCode,
      storageV2: subcolSupported && !includeInlinePhotos,
      temperature: Number(state.settings?.temperature ?? 4),
      warning: Number(state.settings?.warning ?? 3),
      items: subcolSupported && !includeInlinePhotos ? [] : rawItems,
      shopping: state.shopping || [],
      deletedShop: state.deletedShop || {},
      activity: (state.activity || []).slice(0, 100),
      mealPlan: (state.mealPlan || []).slice(0, 80),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (JSON.stringify(payload).length > 850000) {
      payload.items = (state.items || []).map(stripPhoto);
    }
    return payload;
  }

  function renderConnection() {
    const connected = Boolean(householdCode);
    $('#connectedHousehold')?.toggleAttribute('hidden', !connected);
    $('#joinHouseholdPanel')?.toggleAttribute('hidden', connected);
    if ($('#inviteCode')) $('#inviteCode').textContent = householdCode || '—';
    bridge?.onHouseholdChange?.(householdCode);
    if (connected && navigator.onLine) setStatus('online', words().synced);
    else if (connected) setStatus('offline', words().offline);
    else setStatus('local', firebaseReady ? words().local : words().connecting);
    applyLanguage();
  }

  function applyLanguage() {
    const w = words();
    const create = $('#createHousehold');
    const join = $('#joinHousehold');
    const input = $('#joinCode');
    const leave = $('#leaveHousehold');
    if (create) create.textContent = w.create;
    if (join) join.textContent = w.join;
    if (input) input.placeholder = w.placeholder;
    if (leave) leave.textContent = w.leave;
    if ($('.family-lead')) $('.family-lead').textContent = w.lead;
    if ($('.live-note b')) $('.live-note b').textContent = w.liveTitle;
    if ($('#liveSyncHelp')) $('#liveSyncHelp').textContent = w.live;
    if ($('#cloudCodeHelp')) $('#cloudCodeHelp').textContent = w.codeHelp;
    if ($('.data-card > div > p:not(.eyebrow)')) $('.data-card > div > p:not(.eyebrow)').textContent = w.data;
    if ($('.privacy-panel h2')) $('.privacy-panel h2').textContent = w.privacyTitle;
    if ($('.privacy-panel > p:last-child')) $('.privacy-panel > p:last-child').textContent = w.privacy;
  }

  async function enableOfflineCache() {
    try {
      await db.enablePersistence({ synchronizeTabs: true });
    } catch (error) {
      if (!['failed-precondition', 'unimplemented'].includes(error.code)) console.warn('Firestore cache:', error);
    }
  }

  async function flushMergedRemote(fromCache = false) {
    if (!cachedDocData) return;
    const combined = { ...cachedDocData };
    if (Array.isArray(cachedSubItems) && (cachedSubItems.length > 0 || cachedDocData.storageV2)) {
      // Combine subcollection items (which include full photos) with any legacy items missing in subcollection
      const subById = new Map(cachedSubItems.map(i => [i.id, i]));
      const docIds = new Set((cachedDocData.items || []).map(i => i.id));
      if (docIds.size > 0) {
        combined.items = (cachedDocData.items || []).map(docItem => subById.get(docItem.id) || docItem);
        cachedSubItems.forEach(subItem => {
          if (!docIds.has(subItem.id)) combined.items.push(subItem);
        });
      } else {
        combined.items = cachedSubItems;
      }
    }
    applyingRemote = true;
    try {
      await bridge.applyRemote(combined);
    } finally {
      applyingRemote = false;
    }
    const snap = bridge.snapshot();
    if ((snap?.dirty || []).length || Object.keys(snap?.dirtyShop || {}).length) queueState();
    setStatus(fromCache ? 'offline' : 'online', fromCache ? words().offline : words().synced);
    renderConnection();
  }

  function detachListeners() {
    unsubscribeDoc?.();
    unsubscribeItems?.();
    unsubscribeDoc = undefined;
    unsubscribeItems = undefined;
    cachedDocData = null;
    cachedSubItems = null;
  }

  async function attach(code, shouldApplyImmediately = true) {
    householdCode = code;
    bridge.setHousehold(code, true);
    detachListeners();

    const ref = db.collection('households').doc(code);

    unsubscribeDoc = ref.onSnapshot({ includeMetadataChanges: true }, async snapshot => {
      if (!snapshot.exists) return;
      if (snapshot.metadata.hasPendingWrites) {
        setStatus(navigator.onLine ? 'online' : 'offline', navigator.onLine ? words().synced : words().offline);
        return;
      }
      cachedDocData = snapshot.data();
      await flushMergedRemote(snapshot.metadata.fromCache);
    }, error => {
      console.error('Household sync:', error);
      setStatus('error', words().error);
    });

    if (subcolSupported) {
      unsubscribeItems = ref.collection('items').onSnapshot(async querySnap => {
        if (querySnap.metadata.hasPendingWrites) return;
        cachedSubItems = querySnap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (cachedDocData) await flushMergedRemote(querySnap.metadata.fromCache);
      }, err => {
        // Graceful fallback if deployed Firestore rules haven't added subcollection permissions yet
        if (err?.code === 'permission-denied') {
          subcolSupported = false;
          unsubscribeItems?.();
          unsubscribeItems = undefined;
        } else {
          console.warn('Items subcollection sync:', err);
        }
      });
    }

    renderConnection();
    if (shouldApplyImmediately) {
      const first = await ref.get();
      if (first.exists) {
        cachedDocData = first.data();
        if (subcolSupported) {
          try {
            const subSnap = await ref.collection('items').get();
            cachedSubItems = subSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          } catch (e) {
            if (e?.code === 'permission-denied') subcolSupported = false;
          }
        }
        await flushMergedRemote(first.metadata.fromCache);
      }
    }
  }

  async function syncItemsSubcollection(ref, current) {
    if (!subcolSupported) return false;
    try {
      const dirtyIds = new Set(current.dirty || []);
      const itemsById = new Map((current.items || []).map(i => [i.id, i]));
      const idsToProcess = dirtyIds.size > 0
        ? [...dirtyIds]
        : (current.items || []).map(i => i.id);

      if (!idsToProcess.length) return true;

      // Firestore batch max is 500 ops
      const chunks = [];
      for (let i = 0; i < idsToProcess.length; i += 400) {
        chunks.push(idsToProcess.slice(i, i + 400));
      }
      for (const chunk of chunks) {
        const batch = db.batch();
        for (const id of chunk) {
          const itemRef = ref.collection('items').doc(id);
          if (itemsById.has(id)) {
            batch.set(itemRef, {
              ...safeItem(itemsById.get(id), 850000),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
          } else {
            batch.delete(itemRef);
          }
        }
        await batch.commit();
      }
      return true;
    } catch (err) {
      if (err?.code === 'permission-denied') {
        subcolSupported = false;
      } else {
        console.warn('Subcollection write fallback:', err);
      }
      return false;
    }
  }

  async function createHousehold() {
    if (!firebaseReady || !user) return;
    const button = $('#createHousehold');
    button.disabled = true;
    setStatus('working', words().connecting);
    try {
      const code = generateCode();
      householdCode = code;
      const snap = bridge.snapshot();
      const ref = db.collection('households').doc(code);
      const payload = buildDocPayload(snap, false);
      payload.ownerId = user.uid;
      payload.memberIds = [user.uid];
      payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await ref.set(payload);
      const subOk = await syncItemsSubcollection(ref, snap);
      if (!subOk) {
        await ref.set(buildDocPayload(snap, true), { merge: true });
      }
      await attach(code, false);
      bridge.notify(words().created);
    } catch (error) {
      console.error('Create household:', error);
      setStatus('error', words().error);
      householdCode = '';
    } finally {
      button.disabled = false;
      renderConnection();
    }
  }

  async function joinHouseholdByCode(rawCode) {
    if (!firebaseReady || !user) return false;
    const code = normalizeCode(rawCode ?? $('#joinCode')?.value);
    if (!code) {
      bridge.notify(words().invalid);
      return false;
    }
    if ($('#joinCode')) $('#joinCode').value = code;
    const button = $('#joinHousehold');
    if (button) {
      button.disabled = true;
      button.textContent = words().joining;
    }
    setStatus('working', words().connecting);
    try {
      const ref = db.collection('households').doc(code);
      const snapshot = await ref.get({ source: 'server' });
      if (!snapshot.exists) {
        bridge.notify(words().missing);
        return false;
      }
      await ref.update({
        memberIds: firebase.firestore.FieldValue.arrayUnion(user.uid),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      await attach(code, true);
      bridge.notify(words().joined);
      return true;
    } catch (error) {
      console.error('Join household:', error);
      bridge.notify(error.code === 'permission-denied' ? words().invalid : words().error);
      setStatus('error', words().error);
      return false;
    } finally {
      if (button) button.disabled = false;
      applyLanguage();
    }
  }

  function queueState() {
    if (!firebaseReady || !householdCode || applyingRemote) return;
    clearTimeout(writeTimer);
    writeTimer = setTimeout(async () => {
      try {
        const current = bridge.snapshot();
        bridge.markPending?.(current);
        const ref = db.collection('households').doc(householdCode);
        const subOk = await syncItemsSubcollection(ref, current);
        const payload = buildDocPayload(current, !subOk);
        await ref.set(payload, { merge: true });
        bridge.clearDirtyShop?.(current);
      } catch (error) {
        console.error('Queue household update:', error);
        setStatus(navigator.onLine ? 'error' : 'offline', navigator.onLine ? words().error : words().offline);
      }
    }, 180);
  }

  function disconnect() {
    detachListeners();
    householdCode = '';
    bridge.setHousehold('', false);
    renderConnection();
    bridge.notify(words().local);
  }

  async function init(appBridge) {
    bridge = appBridge;
    renderConnection();
    try {
      firebase.initializeApp(firebaseConfig);
      db = firebase.firestore();
      await enableOfflineCache();
      const credential = await firebase.auth().signInAnonymously();
      user = credential.user;
      firebaseReady = true;
      const savedCode = savedHouseholdCode();
      if (savedCode) await attach(savedCode, true);
      else renderConnection();
    } catch (error) {
      console.error('Firebase init:', error);
      firebaseReady = false;
      setStatus('error', words().error);
    }
  }

  function savedHouseholdCode() {
    return normalizeCode(bridge.snapshot().household?.cloud ? bridge.snapshot().household.code : '');
  }

  function ensureAttached() {
    if (unsubscribeDoc || !firebaseReady) return;
    const code = savedHouseholdCode();
    if (code) attach(code, true).catch(error => console.error('Re-attach household:', error));
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#createHousehold')?.addEventListener('click', createHousehold);
    $('#joinHousehold')?.addEventListener('click', () => joinHouseholdByCode());
    $('#joinCode')?.addEventListener('keydown', event => {
      if (event.key === 'Enter') joinHouseholdByCode();
    });
    $('#leaveHousehold')?.addEventListener('click', disconnect);
    window.addEventListener('online', () => { renderConnection(); ensureAttached(); });
    window.addEventListener('offline', renderConnection);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ensureAttached(); });
  });

  window.SvalnaCloud = { init, queueState, applyLanguage, joinByCode: joinHouseholdByCode, normalizeCode };
})();
