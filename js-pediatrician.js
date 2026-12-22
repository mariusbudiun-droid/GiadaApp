/* KIN · Pediatra
   Scheda unica per la famiglia (evento kind='pediatrician', legato al primo figlio):
     data: { name, phone, mobile, whatsapp, address, hours: { '1': [['08:30','12:00'], ...] }, eve_pm_closed, hours_note, pediatotem }
     hours usa i giorni di Date.getDay() (0 = domenica).
   Domande per la visita, una lista per figlio (kind='ped_question'): data: { text, done }
   I contatti stanno solo nel database: il codice è pubblico.
   ========================================================= */
'use strict';

const PED_DAYS = [[1, 'Lunedì'], [2, 'Martedì'], [3, 'Mercoledì'], [4, 'Giovedì'], [5, 'Venerdì'], [6, 'Sabato']];
const PED_DAY_NAMES = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const PED_RECENT_DAYS = 30;
/* Non è noto un link che apra l'app direttamente: la scheda App Store mostra "Apri" se è installata */
const PEDIATOTEM_URL = 'https://apps.apple.com/it/app/pediatotem-paziente/id1493509447';

function getPediatrician() {
  return DATA.events.filter(e => e.kind === 'pediatrician').sort((a, b) => b.ts - a.ts)[0] || null;
}

/* ---------- ORARI ---------- */
function pedMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/* "8:30-12, 15.00–18.30" -> [['08:30','12:00'],['15:00','18:30']]; [] se vuoto; null se non si capisce */
function parsePedHours(text) {
  const t = String(text || '').trim();
  if (!t) return [];
  const slots = [];
  for (const part of t.split(/[,;]/)) {
    const m = part.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*[-–—]\s*(\d{1,2})(?:[:.](\d{2}))?$/);
    if (!m) return null;
    const [h1, m1, h2, m2] = [m[1], m[2] || 0, m[3], m[4] || 0].map(Number);
    if (h1 > 23 || h2 > 23 || m1 > 59 || m2 > 59) return null;
    const fmt = (h, mi) => String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
    const slot = [fmt(h1, m1), fmt(h2, m2)];
    if (slot[0] >= slot[1]) return null;
    slots.push(slot);
  }
  slots.sort((a, b) => a[0].localeCompare(b[0]));
  return slots;
}

function pedSlotsText(slots) {
  return (slots || []).map(s => s[0] + '–' + s[1]).join(', ');
}

/* Festività nazionali (GG-MM) + Pasqua e Pasquetta; il patrono non è incluso */
const PED_HOLIDAYS = {
  '1-1': 'Capodanno', '6-1': 'Epifania', '25-4': 'Festa della Liberazione', '1-5': 'Festa dei lavoratori',
  '2-6': 'Festa della Repubblica', '15-8': 'Ferragosto', '4-10': 'San Francesco', '1-11': 'Ognissanti',
  '8-12': 'Immacolata', '25-12': 'Natale', '26-12': 'Santo Stefano'
};

function pedEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/* Nome della festività, '' se è un giorno normale */
function pedHoliday(d) {
  const e = pedEaster(d.getFullYear());
  const monday = new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1);
  if (d.toDateString() === e.toDateString()) return 'Pasqua';
  if (d.toDateString() === monday.toDateString()) return 'Pasquetta';
  return PED_HOLIDAYS[d.getDate() + '-' + (d.getMonth() + 1)] || '';
}

function pedDayAfter(d, days) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days); }

/* Orari veri di una data: chiuso nei festivi e, se indicato, i pomeriggi prima di un festivo */
function pedSlotsOn(ped, date) {
  if (pedHoliday(date)) return [];
  const slots = (ped.hours || {})[date.getDay()] || [];
  return ped.eve_pm_closed && pedHoliday(pedDayAfter(date, 1)) ? slots.filter(s => pedMinutes(s[0]) < 13 * 60) : slots;
}

/* null se gli orari non sono stati inseriti */
function pedOpenStatus(ped, now) {
  if (!Object.values(ped.hours || {}).some(s => s && s.length)) return null;
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = pedSlotsOn(ped, now);
  const current = today.find(s => mins >= pedMinutes(s[0]) && mins < pedMinutes(s[1]));
  if (current) return { open: true, text: 'Aperto ora · chiude alle ' + current[1] };
  const later = today.find(s => pedMinutes(s[0]) > mins);
  if (later) return { open: false, text: 'Chiuso ora · apre alle ' + later[0] };
  for (let i = 1; i <= 14; i++) {
    const d = pedDayAfter(now, i);
    const slots = pedSlotsOn(ped, d);
    if (slots.length) {
      const when = i === 1 ? 'domani' : PED_DAY_NAMES[d.getDay()] + (i > 6 ? ' ' + fmtDateShort(d) : '');
      return { open: false, text: `Chiuso ora · apre ${when} alle ${slots[0][0]}` };
    }
  }
  return null;
}

/* Avvisi per oggi e domani quando un festivo o un prefestivo cambia gli orari soliti */
function pedClosureNotices(ped, now) {
  const notices = [];
  [['Oggi', now], ['Domani', pedDayAfter(now, 1)]].forEach(([label, date]) => {
    const holiday = pedHoliday(date);
    if (holiday) { notices.push(`${label} chiuso: ${holiday}`); return; }
    const usual = (ped.hours || {})[date.getDay()] || [];
    const actual = pedSlotsOn(ped, date);
    if (actual.length === usual.length) return;
    const eve = `prefestivo (${pedHoliday(pedDayAfter(date, 1))})`;
    notices.push(actual.length ? `${label} chiuso il pomeriggio: ${eve}` : `${label} chiuso: ${eve}`);
  });
  return notices;
}

/* ---------- SCHEDA ---------- */
function pedTel(n) { return String(n || '').replace(/[^\d+]/g, ''); }

function pedWhatsappNumber(n) {
  const t = pedTel(n);
  if (t.startsWith('+')) return t.slice(1);
  if (t.startsWith('00')) return t.slice(2);
  return '39' + t;
}

function renderPediatricianSection(child) {
  const ped = getPediatrician();
  let html = '';
  if (!ped) {
    html += `<button class="add-growth-btn" onclick="openPediatricianForm()">+ aggiungi il pediatra</button>`;
  } else {
    html += renderPediatricianCard(ped.data || {}, new Date());
  }
  html += renderPedQuestions(child);
  html += `<button class="set-row" onclick="openPedAppointment()">
      <div><div class="set-row-label">📅 Nuovo appuntamento dal pediatra</div><div class="set-row-sub">Per ${escapeHtml(child.name)}, con titolo e luogo già scritti</div></div>
      <span class="set-row-caret">›</span>
    </button>`;
  html += renderPedSummary(child);
  html += `<div class="card-eyebrow eb-spaced">se lo studio è chiuso</div>
    <div class="ped-emergency">
      <a class="ped-em-btn" href="tel:116117"><b>116117</b><span>cure non urgenti<br>gratuito, 24 ore su 24</span></a>
      <a class="ped-em-btn urgent" href="tel:112"><b>112</b><span>emergenze<br>pericolo di vita</span></a>
    </div>`;
  return html;
}

function renderPediatricianCard(d, now) {
  const status = pedOpenStatus(d, now);
  const actions = [];
  if (d.phone) actions.push(`<a class="ped-btn" href="tel:${escapeAttr(pedTel(d.phone))}"><span class="quick-ico">📞</span><span>Studio</span></a>`);
  if (d.mobile) {
    actions.push(`<a class="ped-btn" href="tel:${escapeAttr(pedTel(d.mobile))}"><span class="quick-ico">📱</span><span>Cellulare</span></a>`);
    actions.push(d.whatsapp
      ? `<a class="ped-btn" href="https://wa.me/${escapeAttr(pedWhatsappNumber(d.mobile))}" target="_blank" rel="noopener"><span class="quick-ico">💬</span><span>WhatsApp</span></a>`
      : `<a class="ped-btn" href="sms:${escapeAttr(pedTel(d.mobile))}"><span class="quick-ico">💬</span><span>Messaggio</span></a>`);
  }
  if (d.address) actions.push(`<button class="ped-btn" onclick="openPedNavigate()"><span class="quick-ico">🧭</span><span>Naviga</span></button>`);

  const today = now.getDay();
  const hours = status
    ? `<div class="ped-hours">${PED_DAYS.map(([n, label]) => `<div class="ped-hours-row ${n === today ? 'today' : ''}">
        <span>${label}</span><span>${escapeHtml(n === today ? pedSlotsText(pedSlotsOn(d, now)) || 'oggi chiuso' : pedSlotsText((d.hours || {})[n]) || 'chiuso')}</span></div>`).join('')}</div>`
    : `<button class="ped-hours-missing" onclick="openPediatricianForm()">Orari da inserire ›</button>`;

  return `<div class="ped-card">
    <div class="ped-head">
      <div>
        <div class="ped-name">${escapeHtml(d.name || 'Pediatra')}</div>
        ${d.address ? `<div class="ped-address">${escapeHtml(d.address)}</div>` : ''}
      </div>
      <button class="ped-edit" onclick="openPediatricianForm()">Modifica</button>
    </div>
    ${status ? `<div class="ped-status ${status.open ? 'open' : ''}">${escapeHtml(status.text)}</div>` : ''}
    ${status ? pedClosureNotices(d, now).map(t => `<div class="ped-closure">⚠️ ${escapeHtml(t)}</div>`).join('') : ''}
    ${actions.length ? `<div class="ped-actions">${actions.join('')}</div>` : ''}
    ${d.pediatotem ? `<a class="ped-app" href="${PEDIATOTEM_URL}" target="_blank" rel="noopener">Prenota con Pediatotem <small>(via App Store)</small> ›</a>` : ''}
    ${hours}
    ${status && d.eve_pm_closed ? `<div class="ped-hours-note">Nei prefestivi il pomeriggio è chiuso.</div>` : ''}
    ${d.hours_note ? `<div class="ped-hours-note">${escapeHtml(d.hours_note)}</div>` : ''}
  </div>`;
}

function openPedSheet(title, sub, body) {
  document.getElementById('sheetTitle').textContent = title;
  document.getElementById('sheetSub').textContent = sub;
  document.getElementById('sheetBody').innerHTML = body;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}

function openPedNavigate() {
  const address = getPediatrician()?.data?.address;
  if (!address) return;
  const q = encodeURIComponent(address);
  const row = (href, label) => `<a class="set-row" href="${href}" target="_blank" rel="noopener" onclick="closeSheet()">
    <div class="set-row-label">${label}</div><span class="set-row-caret">›</span></a>`;
  openPedSheet('Naviga', address,
    row(`https://maps.apple.com/?daddr=${q}&dirflg=d`, 'Mappe di Apple') +
    row(`https://www.google.com/maps/dir/?api=1&destination=${q}`, 'Google Maps'));
}

function openPedAppointment() {
  const d = getPediatrician()?.data || {};
  openAppointmentForm(null, { title: 'Visita dal pediatra', location: d.address || '' });
}

/* ---------- MODIFICA SCHEDA ---------- */
function openPediatricianForm() {
  const ped = getPediatrician();
  const d = ped?.data || {};
  openPedSheet(ped ? 'Modifica pediatra' : 'Aggiungi il pediatra', 'vale per tutti i figli', `<div class="ev-form">
    <label class="ev-label">Nome</label>
    <input type="text" id="pdName" class="ev-input" maxlength="120" value="${escapeAttr(d.name || '')}">
    <div class="ev-form-row two">
      <div><label class="ev-label">Telefono studio</label><input type="tel" id="pdPhone" class="ev-input" maxlength="30" value="${escapeAttr(d.phone || '')}"></div>
      <div><label class="ev-label">Cellulare</label><input type="tel" id="pdMobile" class="ev-input" maxlength="30" value="${escapeAttr(d.mobile || '')}"></div>
    </div>
    <label class="vx-radio ped-wa"><input type="checkbox" id="pdWhatsapp" ${d.whatsapp ? 'checked' : ''}> Il cellulare usa WhatsApp</label>
    <label class="vx-radio ped-wa"><input type="checkbox" id="pdTotem" ${d.pediatotem ? 'checked' : ''}> Mostra il pulsante Pediatotem</label>
    <label class="ev-label">Indirizzo</label>
    <input type="text" id="pdAddress" class="ev-input" maxlength="200" value="${escapeAttr(d.address || '')}">
    <label class="ev-label">Orari <span class="ev-hint-inline">(es. 8:30-12:00, 15:00-18:00; vuoto = chiuso)</span></label>
    ${PED_DAYS.map(([n, label]) => `<div class="ped-form-day"><label for="pdH${n}">${label}</label>
      <input type="text" id="pdH${n}" class="ev-input" maxlength="60" value="${escapeAttr(pedSlotsText((d.hours || {})[n]))}"></div>`).join('')}
    <label class="vx-radio ped-wa"><input type="checkbox" id="pdEve" ${d.eve_pm_closed ? 'checked' : ''}> Nei prefestivi chiuso il pomeriggio</label>
    <label class="ev-label">Nota sugli orari (opzionale)</label>
    <input type="text" id="pdNote" class="ev-input" maxlength="200" value="${escapeAttr(d.hours_note || '')}" placeholder="es. solo su appuntamento">
    <div class="ev-actions"><button class="ev-save" onclick="savePediatrician()">Salva</button></div>
  </div>`);
}

function savePediatrician() {
  const val = id => (document.getElementById(id)?.value || '').trim();
  const name = val('pdName');
  if (!name) { toast('Serve il nome'); return; }
  const hours = {};
  for (const [n, label] of PED_DAYS) {
    const slots = parsePedHours(val('pdH' + n));
    if (!slots) { toast(`Controlla gli orari di ${label.toLowerCase()}`); return; }
    if (slots.length) hours[n] = slots;
  }
  const existing = getPediatrician();
  const owner = existing ? existing.child_id : DATA.children[0]?.id;
  if (!owner) return;
  const ev = {
    id: existing ? existing.id : uid(), child_id: owner, kind: 'pediatrician', ts: Date.now(),
    data: {
      name, phone: val('pdPhone'), mobile: val('pdMobile'), whatsapp: !!document.getElementById('pdWhatsapp')?.checked,
      address: val('pdAddress'), hours, eve_pm_closed: !!document.getElementById('pdEve')?.checked, hours_note: val('pdNote'),
      pediatotem: !!document.getElementById('pdTotem')?.checked
    }
  };
  storePedEvent(ev);
  closeSheet();
  toast('Salvato');
}

function storePedEvent(ev) {
  const ix = DATA.events.findIndex(e => e.id === ev.id);
  if (ix >= 0) DATA.events[ix] = ev; else DATA.events.push(ev);
  saveData();
  syncPushEvent(ev);
  renderHealth();
}

/* ---------- DOMANDE PER LA VISITA ---------- */
function renderPedQuestions(child) {
  const all = eventsForChild(child.id).filter(e => e.kind === 'ped_question').sort((a, b) => a.ts - b.ts);
  const list = all.filter(q => !q.data?.done).concat(all.filter(q => q.data?.done).slice(-5));
  let html = `<div class="card-eyebrow eb-spaced">da chiedere alla prossima visita</div>`;
  if (list.length) {
    html += `<div class="ped-q-card">${list.map(q => `<div class="ped-q ${q.data?.done ? 'done' : ''}">
      <button class="ped-q-check" onclick="togglePedQuestion('${escapeAttr(q.id)}')" aria-label="${q.data?.done ? 'Segna da chiedere' : 'Segna come chiesta'}">${q.data?.done ? '✓' : ''}</button>
      <button class="ped-q-text" onclick="openPedQuestionForm('${escapeAttr(q.id)}')">${escapeHtml(q.data?.text || '')}</button>
    </div>`).join('')}</div>`;
  }
  html += `<button class="add-growth-btn" onclick="openPedQuestionForm()">+ aggiungi una domanda per ${escapeHtml(child.name)}</button>`;
  return html;
}

function togglePedQuestion(id) {
  const q = DATA.events.find(e => e.id === id);
  if (q) storePedEvent({ ...q, data: { ...q.data, done: !q.data?.done } });
}

function openPedQuestionForm(id) {
  const q = id ? DATA.events.find(e => e.id === id) : null;
  const child = q ? getChild(q.child_id) : getActiveChild();
  if (!child) return;
  openPedSheet(q ? 'Modifica domanda' : 'Nuova domanda', child.name, `<div class="ev-form">
    <label class="ev-label">Cosa vuoi chiedere al pediatra</label>
    <textarea id="pqText" class="ev-input" rows="3" maxlength="500">${escapeHtml(q?.data?.text || '')}</textarea>
    <div class="ev-actions">
      ${q ? `<button class="ev-delete" onclick="deleteEventUndoable('${escapeAttr(q.id)}', 'Domanda cancellata')">Elimina</button>` : ''}
      <button class="ev-save" onclick="savePedQuestion('${escapeAttr(child.id)}', '${q ? escapeAttr(q.id) : ''}')">${q ? 'Salva' : 'Aggiungi'}</button>
    </div>
  </div>`);
}

function savePedQuestion(childId, id) {
  const text = (document.getElementById('pqText')?.value || '').trim();
  if (!text) { toast('Scrivi la domanda'); return; }
  const q = id ? DATA.events.find(e => e.id === id) : null;
  storePedEvent(q
    ? { ...q, data: { ...q.data, text } }
    : { id: uid(), child_id: childId, kind: 'ped_question', ts: Date.now(), data: { text, done: false } });
  closeSheet();
  toast('Salvato');
}

/* ---------- RIEPILOGO DA MOSTRARE IN VISITA ---------- */
function renderPedSummary(child) {
  const evs = eventsForChild(child.id).slice().sort((a, b) => b.ts - a.ts);
  const num = x => String(x).replace('.', ',');
  const day = ts => fmtDateShort(new Date(ts));
  const rows = [];
  [['weight_kg', 'Peso', 'kg'], ['height_cm', 'Altezza', 'cm'], ['head_cm', 'Testa', 'cm']].forEach(([key, label, unit]) => {
    const e = evs.find(x => x.kind === 'growth' && x.data?.[key] != null);
    if (e) rows.push([label, `${num(e.data[key])} ${unit}`, day(e.ts)]);
  });
  const recent = evs.filter(e => e.ts >= Date.now() - PED_RECENT_DAYS * 86400000 && e.ts <= Date.now());
  const fevers = recent.filter(e => e.kind === 'temperature' && e.data?.value_c != null);
  if (fevers.length) {
    const max = fevers.reduce((a, b) => Number(b.data.value_c) > Number(a.data.value_c) ? b : a);
    rows.push(['Febbre più alta', num(max.data.value_c) + ' °C', day(max.ts)]);
  } else {
    rows.push(['Febbre', 'nessuna registrata', `ultimi ${PED_RECENT_DAYS} giorni`]);
  }
  recent.filter(e => e.kind === 'meds').slice(0, 3).forEach(e => rows.push(['Farmaco', [e.data?.name, e.data?.dose].filter(Boolean).join(' '), day(e.ts)]));
  recent.filter(e => e.kind === 'symptom').slice(0, 3).forEach(e => rows.push(['Sintomo', e.data?.name || '', day(e.ts)]));
  return `<div class="card-eyebrow eb-spaced">riepilogo da mostrare in visita</div>
    <div class="ped-sum">
      <div class="ped-sum-title">${escapeHtml(child.name)} · ${escapeHtml(formatAge(ageOf(child.birth_date), 'ymdw'))}</div>
      ${rows.map(r => `<div class="ped-sum-row"><span>${r[0]}</span><b>${escapeHtml(r[1])}</b><small>${escapeHtml(r[2])}</small></div>`).join('')}
      <div class="ped-sum-foot">Misure: l'ultima registrata. Febbre, farmaci e sintomi: ultimi ${PED_RECENT_DAYS} giorni.</div>
    </div>
    <button class="set-row" onclick="exportKinPdf()">
      <div><div class="set-row-label">📄 PDF per il pediatra</div><div class="set-row-sub">Crescita, vaccini e traguardi di ${escapeHtml(child.name)}</div></div>
      <span class="set-row-caret">›</span>
    </button>`;
}
