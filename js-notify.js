/* KIN · Notifiche: appuntamenti e sonno (ora di dormire, «potresti posarlo»)
   Le manda il server (lo stesso di MAGS): a mezzogiorno del giorno prima e 2 ore prima.
   Qui il telefono si iscrive e salva l'iscrizione in kin_push_subscriptions. */
'use strict';

const KIN_VAPID_PUBLIC_KEY = 'BBTjnRMmGdig-5cKJnOeDwxRoi6nGBf1oyA29dlTnEmdZMNlRz3hwXTWFiy41zMQ7TmXWJ8TWFBA8FwtfN0prK0';
const PUSH_OK_KEY = 'kin_push_ok_v1';

function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }

/* 'on' | 'off' | 'denied' | 'install' (iPhone: va aggiunta alla schermata Home) | 'unsupported' */
function pushState() {
  if (isIOS() && !isStandalone()) return 'install';
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted' && localStorage.getItem(PUSH_OK_KEY)) return 'on';
  return 'off';
}

function pushKeyBytes(b64) {
  const pad = '='.repeat((4 - b64.length % 4) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}

async function enablePush() {
  const st = pushState();
  if (st === 'install') { toast('Prima aggiungi Kin alla schermata Home (Condividi › Aggiungi a Home)'); return; }
  if (st === 'unsupported') { toast('Questo telefono non supporta le notifiche'); return; }
  if (!SYNC.householdId) { toast('Prima collega la famiglia'); return; }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Notifiche non permesse: attivale nelle impostazioni del telefono'); refreshPushUi(); return; }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes(KIN_VAPID_PUBLIC_KEY) });
    const j = sub.toJSON();
    await supaReq('kin_push_subscriptions?on_conflict=endpoint', {
      method: 'POST',
      body: { household_id: SYNC.householdId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
              who: SYNC.profile?.display_name || null },
      prefer: 'resolution=merge-duplicates,return=minimal'
    });
    localStorage.setItem(PUSH_OK_KEY, '1');
    try { await reg.showNotification('Kin', { body: 'Notifiche attive ✓ Ti avviso degli appuntamenti (mezzogiorno del giorno prima e 2 ore prima), quando è ora di dormire e quando potresti provare a posarlo.', icon: 'icon-192.png' }); } catch (_) {}
    toast('Notifiche attive');
  } catch (e) {
    console.warn('push', e);
    toast('Non riesco ad attivarle: riprova con la rete');
  }
  refreshPushUi();
}

function pushStatusText() {
  return {
    on: 'Attive su questo telefono: appuntamenti, ora di dormire e quando provare a posarlo',
    off: 'Non attive su questo telefono',
    denied: 'Bloccate: attivale nelle impostazioni del telefono',
    install: 'Su iPhone servono Kin aggiunta alla schermata Home (Condividi › Aggiungi a Home)',
    unsupported: 'Questo browser non supporta le notifiche'
  }[pushState()];
}

function refreshPushUi() {
  try { if (document.getElementById('sec-altro')?.classList.contains('active')) renderSettings(); } catch (_) {}
  try { renderHome(); } catch (_) {}
}

/* Riga per Altro */
function renderPushSettingsRow() {
  const st = pushState();
  const can = st === 'off' || st === 'on';
  return `<div class="card-eyebrow eb-spaced">notifiche</div>
    <div class="set-row" ${can ? 'onclick="enablePush()"' : 'style="cursor:default"'}>
      <div><div class="set-row-label">🔔 Appuntamenti e sonno</div><div class="set-row-sub">${escapeHtml(pushStatusText())}</div></div>
      ${st === 'off' ? '<span class="push-cta">Attiva</span>' : ''}
    </div>`;
}

/* Invito in Home, solo se ci sono appuntamenti e le notifiche sono spente */
function renderPushHomeHint() {
  const st = pushState();
  if (st !== 'off' && st !== 'install') return '';
  if (localStorage.getItem('kin_push_hint_hidden_v1')) return '';
  return `<div class="push-hint">
    <span>🔔 Vuoi un avviso a mezzogiorno del giorno prima e 2 ore prima?</span>
    <span class="push-hint-actions">
      <button class="push-hint-btn" onclick="${st === 'install' ? "toast('Prima aggiungi Kin alla schermata Home (Condividi › Aggiungi a Home)')" : 'enablePush()'}">Attiva</button>
      <button class="push-hint-no" onclick="localStorage.setItem('kin_push_hint_hidden_v1','1');renderHome()">No</button>
    </span>
  </div>`;
}
