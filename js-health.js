/* KIN · Salute
   Tab con 4 sotto-sezioni: Vaccini, Crescita, Appuntamenti, Farmaci/Sintomi
   ========================================================= */
'use strict';

let currentHealthTab = 'crescita'; // 'crescita' | 'pediatra' | 'vaccini' | 'denti' | 'primevolte' | 'appuntamenti' | 'registro'

function renderHealth() {
  const c = document.getElementById('healthContent');
  if (!c) return;
  const child = getActiveChild();
  if (!child) { c.innerHTML = renderEmptyHome(); return; }

  let html = '';
  html += renderChildSwitcher();
  html += `<div class="hdr-block">
    <div class="hdr-eyebrow">salute</div>
    <h1 class="hdr-title">${escapeHtml(child.name)}</h1>
  </div>`;

  if (currentHealthTab === 'farmaci') currentHealthTab = 'registro';
  const tabBtn = (id, label) => `<button class="health-tab ${currentHealthTab === id ? 'active' : ''}" onclick="setHealthTab('${id}')">${label}</button>`;
  html += `<div class="health-tabs">
    ${tabBtn('crescita', 'Crescita')}
    ${tabBtn('pediatra', 'Pediatra')}
    ${tabBtn('vaccini', 'Vaccini')}
    ${tabBtn('denti', 'Denti')}
    ${tabBtn('primevolte', 'Prime volte')}
    ${tabBtn('appuntamenti', 'Appuntamenti')}
    ${tabBtn('registro', 'Note e febbre')}
  </div>`;

  if (currentHealthTab === 'vaccini') html += renderVaccineSection(child);
  else if (currentHealthTab === 'crescita') html += renderGrowthSection(child);
  else if (currentHealthTab === 'denti') html += renderTeethSection(child);
  else if (currentHealthTab === 'primevolte') html += renderFirstsSection(child);
  else if (currentHealthTab === 'pediatra') html += renderPediatricianSection(child);
  else if (currentHealthTab === 'appuntamenti') html += renderAppointmentsSection(child);
  else html += renderMedsSection(child);

  c.innerHTML = html;
}

function setHealthTab(tab) {
  currentHealthTab = tab;
  renderHealth();
}

/* ============================================================
   VACCINI
   ============================================================ */
function renderVaccineSection(child) {
  const schedule = sortedVaccineSchedule();
  const today = new Date(); today.setHours(0,0,0,0);

  let html = '';
  const doneCount = schedule.filter(v => vaccineStatusForChild(child.id, v.id).status === 'done').length;
  html += `<div class="vaccine-progress">
    <div class="vaccine-progress-num">${doneCount} / ${schedule.length}</div>
    <div class="vaccine-progress-label">dosi completate</div>
  </div>`;

  schedule.forEach(v => {
    const st = vaccineStatusForChild(child.id, v.id);
    const suggestedDate = suggestedVaccineDate(child, v);
    const isPast = suggestedDate.getTime() < today.getTime();

    let statusBadge = '';
    let statusClass = '';
    if (st.status === 'done') {
      const doneDate = st.event ? parseDateStr(dateOf(st.event.ts)) : null;
      statusBadge = doneDate ? `fatto il ${fmtDateShort(doneDate)}` : 'fatto';
      statusClass = 'vx-done';
    } else if (st.status === 'scheduled') {
      const schedDate = st.event ? parseDateStr(dateOf(st.event.ts)) : null;
      statusBadge = schedDate ? `programmato per ${fmtDateShort(schedDate)}` : 'programmato';
      statusClass = 'vx-scheduled';
    } else {
      statusBadge = isPast ? `consigliato dal ${fmtDateShort(suggestedDate)}` : `previsto dal ${fmtDateShort(suggestedDate)}`;
      statusClass = isPast ? 'vx-overdue' : 'vx-todo';
    }

    html += `<div class="vaccine-card ${statusClass}" onclick="openVaccineDetail('${v.id}')">
      <div class="vaccine-card-head">
        <div class="vaccine-card-name">${escapeHtml(v.name)}</div>
        <div class="vaccine-card-age">${escapeHtml(v.ageLabel)}</div>
      </div>
      <div class="vaccine-card-status">${escapeHtml(statusBadge)}</div>
    </div>`;
  });

  html += renderOptionalVaccines(child);
  return html;
}

/* ---------- VACCINI FACOLTATIVI ----------
   Eventi kind='vaccine_extra', data: { name, dose, status: 'done'|'scheduled' } */
const VX_EXTRA_SUGGESTIONS = ['Antinfluenzale', 'Anti-COVID-19', 'Meningococco B', 'Meningococco ACWY', 'Varicella', 'Epatite A', 'Rotavirus', 'Anti-RSV'];
const VX_EXTRA_DOSES = ['1ª dose', '2ª dose', '3ª dose', 'Richiamo', 'Dose unica'];

function optionalVaccinesForChild(childId) {
  const evs = eventsForChild(childId).filter(e => e.kind === 'vaccine_extra');
  // Raggruppo per nome (ordine del gruppo = prima dose), dentro il gruppo per data
  const firstTs = {};
  evs.forEach(e => {
    const k = (e.data?.name || '').trim().toLowerCase();
    if (firstTs[k] === undefined || e.ts < firstTs[k]) firstTs[k] = e.ts;
  });
  return evs.sort((a,b) => {
    const ka = (a.data?.name || '').trim().toLowerCase();
    const kb = (b.data?.name || '').trim().toLowerCase();
    if (ka !== kb) return (firstTs[ka] - firstTs[kb]) || ka.localeCompare(kb);
    return a.ts - b.ts;
  });
}

function renderOptionalVaccines(child) {
  const list = optionalVaccinesForChild(child.id);
  let html = `<div class="card-eyebrow eb-spaced">facoltativi</div>`;
  html += `<button class="add-growth-btn" onclick="openOptionalVaccineForm()">+ aggiungi vaccino facoltativo</button>`;
  if (list.length === 0) {
    html += `<div class="empty-card"><div class="empty-text">Nessun vaccino facoltativo registrato (es. antinfluenzale).</div></div>`;
    return html;
  }
  list.forEach(e => {
    const d = parseDateStr(dateOf(e.ts));
    const done = (e.data?.status || 'done') === 'done';
    const badge = done ? `fatto il ${fmtDateShort(d)}` : `programmato per ${fmtDateShort(d)}`;
    html += `<div class="vaccine-card ${done ? 'vx-done' : 'vx-scheduled'}" onclick="openOptionalVaccineForm('${e.id}')">
      <div class="vaccine-card-head">
        <div class="vaccine-card-name">${escapeHtml(e.data?.name || 'Vaccino')}</div>
        <div class="vaccine-card-age">${escapeHtml(e.data?.dose || '')}</div>
      </div>
      <div class="vaccine-card-status">${escapeHtml(badge)}</div>
    </div>`;
  });
  return html;
}

function openOptionalVaccineForm(evId) {
  const child = getActiveChild();
  if (!child) return;
  const existing = evId ? DATA.events.find(e => e.id === evId) : null;
  const status = existing?.data?.status || 'done';
  const dose = existing?.data?.dose || '1ª dose';
  const doses = VX_EXTRA_DOSES.includes(dose) ? VX_EXTRA_DOSES : VX_EXTRA_DOSES.concat([dose]);

  document.getElementById('sheetTitle').textContent = existing ? 'Modifica vaccino facoltativo' : 'Nuovo vaccino facoltativo';
  document.getElementById('sheetSub').textContent = child.name;

  const html = `<div class="ev-form">
    <label class="ev-label">Vaccino</label>
    <input type="text" id="vxeName" class="ev-input" maxlength="120" list="vxeNameList" value="${escapeAttr(existing?.data?.name || '')}" placeholder="es. Antinfluenzale">
    <datalist id="vxeNameList">${VX_EXTRA_SUGGESTIONS.map(n => `<option value="${escapeAttr(n)}">`).join('')}</datalist>
    <div class="ev-form-row two">
      <div><label class="ev-label">Dose</label>
        <select id="vxeDose" class="ev-input">${doses.map(o => `<option value="${escapeAttr(o)}" ${o===dose?'selected':''}>${escapeHtml(o)}</option>`).join('')}</select>
      </div>
      <div><label class="ev-label">Data</label><input type="date" id="vxeDate" class="ev-input" value="${existing ? dateOf(existing.ts) : todayStr()}"></div>
    </div>
    <div class="vx-status-row">
      <label class="vx-radio"><input type="radio" name="vxeStatus" value="done" ${status==='done'?'checked':''}> Fatto</label>
      <label class="vx-radio"><input type="radio" name="vxeStatus" value="scheduled" ${status==='scheduled'?'checked':''}> Programmato</label>
    </div>
    <label class="ev-label">Nota (opzionale)</label>
    <textarea id="vxeNote" class="ev-input" rows="2" maxlength="500" placeholder="es. lotto, reazioni">${escapeHtml(existing?.note || '')}</textarea>
    <div class="ev-actions">
      ${existing ? `<button class="ev-delete" onclick="deleteOptionalVaccine('${existing.id}')">Elimina</button>` : ''}
      <button class="ev-save" onclick="saveOptionalVaccine('${existing ? existing.id : ''}')">${existing ? 'Salva' : 'Aggiungi'}</button>
    </div>
  </div>`;

  document.getElementById('sheetBody').innerHTML = html;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}

function saveOptionalVaccine(evId) {
  const child = getActiveChild();
  if (!child) return;
  const name = (document.getElementById('vxeName')?.value || '').trim();
  const dose = document.getElementById('vxeDose')?.value || '';
  const dateStr = document.getElementById('vxeDate')?.value;
  const status = document.querySelector('input[name="vxeStatus"]:checked')?.value || 'done';
  const note = (document.getElementById('vxeNote')?.value || '').trim();
  if (!name) { toast('Serve il nome del vaccino'); return; }
  if (!dateStr) { toast('Serve una data'); return; }
  const ts = parseDateStr(dateStr).getTime();
  const data = { name, dose, status };

  let ev;
  if (evId) {
    const ix = DATA.events.findIndex(e => e.id === evId);
    if (ix >= 0) {
      ev = { ...DATA.events[ix], ts, data, note: note || undefined };
      DATA.events[ix] = ev;
    }
  } else {
    ev = { id: uid(), child_id: child.id, kind: 'vaccine_extra', ts, data, note: note || undefined };
    DATA.events.push(ev);
  }
  saveData();
  if (ev) syncPushEvent(ev);
  closeSheet();
  renderHealth();
  toast('Salvato');
}

function deleteOptionalVaccine(evId) {
  deleteEventUndoable(evId, 'Dose cancellata');
}

function openVaccineDetail(vaccineId) {
  const v = VACCINE_SCHEDULE.find(x => x.id === vaccineId);
  const child = getActiveChild();
  if (!v || !child) return;
  const st = vaccineStatusForChild(child.id, v.id);
  const suggestedDate = suggestedVaccineDate(child, v);

  document.getElementById('sheetTitle').textContent = v.name;
  document.getElementById('sheetSub').textContent = v.ageLabel;

  let html = `<div class="phase-detail">`;
  html += `<div class="phase-section-label">protegge da</div><div class="phase-section-body">${escapeHtml(v.protects)}</div>`;
  html += `<div class="phase-section-label">perché in questo periodo</div><div class="phase-section-body">${escapeHtml(v.why)}</div>`;
  html += `<div class="phase-section-label">cosa aspettarsi dopo</div><div class="phase-section-body">${escapeHtml(v.afterEffects)}</div>`;
  html += `<div class="phase-section-label">cosa puoi fare</div><ul class="phase-list">`;
  v.whatToDo.forEach(tip => { html += `<li>${escapeHtml(tip)}</li>`; });
  html += `</ul>`;
  if (v.flag) {
    html += `<div class="phase-flag"><strong>Quando parlare con il pediatra —</strong> ${escapeHtml(v.flag)}</div>`;
  }

  // Stato attuale + azioni
  html += `<div class="phase-section-label">stato</div>`;
  html += `<div class="vx-status-row">
    <label class="vx-radio"><input type="radio" name="vxStatus" value="todo" ${st.status==='todo'?'checked':''} onchange="setVxStatusUI('todo')"> Da fare</label>
    <label class="vx-radio"><input type="radio" name="vxStatus" value="scheduled" ${st.status==='scheduled'?'checked':''} onchange="setVxStatusUI('scheduled')"> Programmato</label>
    <label class="vx-radio"><input type="radio" name="vxStatus" value="done" ${st.status==='done'?'checked':''} onchange="setVxStatusUI('done')"> Fatto</label>
  </div>`;
  const existingDateStr = st.event ? dateOf(st.event.ts) : dateOf(suggestedDate.getTime());
  html += `<div id="vxDateBox" class="${st.status==='todo'?'hidden':''}">
    <label class="ev-label">Data</label>
    <input type="date" id="vxDate" class="ev-input" value="${existingDateStr}">
  </div>`;
  html += `<div class="ev-actions">
    <button class="ev-save" onclick="saveVaccineStatus('${v.id}')">Salva</button>
  </div>`;
  html += `</div>`;

  document.getElementById('sheetBody').innerHTML = html;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}

function setVxStatusUI(status) {
  const box = document.getElementById('vxDateBox');
  if (box) box.classList.toggle('hidden', status === 'todo');
}

function saveVaccineStatus(vaccineId) {
  const child = getActiveChild();
  if (!child) return;
  const status = document.querySelector('input[name="vxStatus"]:checked')?.value || 'todo';
  const dateStr = document.getElementById('vxDate')?.value;

  const existing = eventsForChild(child.id).find(e => e.kind === 'vaccine' && e.data && e.data.vaccineId === vaccineId);

  if (status === 'todo') {
    // Rimuovo l'eventuale evento esistente
    if (existing) {
      DATA.events = DATA.events.filter(e => e.id !== existing.id);
      saveData();
      syncDeleteEvent(child.id, existing.id);
    }
  } else {
    const ts = dateStr ? parseDateStr(dateStr).getTime() : Date.now();
    let ev;
    if (existing) {
      ev = { ...existing, ts, data: { vaccineId, status } };
      const ix = DATA.events.findIndex(e => e.id === existing.id);
      DATA.events[ix] = ev;
    } else {
      ev = { id: uid(), child_id: child.id, kind: 'vaccine', ts, data: { vaccineId, status } };
      DATA.events.push(ev);
    }
    saveData();
    syncPushEvent(ev);
  }

  closeSheet();
  renderHealth();
  toast('Salvato');
}

/* ============================================================
   APPUNTAMENTI
   ============================================================ */
function renderAppointmentsSection(child) {
  const today = new Date(); today.setHours(0,0,0,0);
  const appts = eventsForChild(child.id)
    .filter(e => e.kind === 'appointment')
    .sort((a,b) => a.ts - b.ts);

  const upcoming = appts.filter(a => a.ts >= today.getTime());
  const past = appts.filter(a => a.ts < today.getTime()).sort((a,b) => b.ts - a.ts);

  let html = `<button class="add-growth-btn" onclick="openAppointmentForm()">+ aggiungi appuntamento</button>`;

  html += `<div class="card-eyebrow eb-spaced">prossimi</div>`;
  if (upcoming.length === 0) {
    html += `<div class="empty-card"><div class="empty-text">Nessun appuntamento in programma.</div></div>`;
  } else {
    upcoming.forEach(a => { html += renderAppointmentCard(a); });
  }

  if (past.length > 0) {
    html += `<div class="card-eyebrow eb-spaced">passati</div>`;
    past.slice(0, 10).forEach(a => { html += renderAppointmentCard(a); });
  }

  return html;
}

function renderAppointmentCard(a) {
  const d = new Date(a.ts);
  const dayLabel = fmtDateShort(d);
  const timeLabel = a.data?.all_day ? 'tutto il giorno' : String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
  const title = a.data?.title || 'Appuntamento';
  const location = a.data?.location || '';
  return `<div class="appt-card" onclick="openAppointmentForm('${a.id}')">
    <div class="appt-when">
      <div class="appt-when-day">${dayLabel}</div>
      <div class="appt-when-time">${timeLabel}</div>
    </div>
    <div class="appt-body">
      <div class="appt-title">${escapeHtml(title)}</div>
      ${location ? `<div class="appt-loc">📍 ${escapeHtml(location)}</div>` : ''}
    </div>
  </div>`;
}

/* preset: { title, location } per un appuntamento nuovo già compilato */
function openAppointmentForm(evId, preset) {
  let existing = null;
  if (evId) existing = DATA.events.find(e => e.id === evId);
  const child = (existing && getChild(existing.child_id)) || getActiveChild();
  if (!child) return;

  document.getElementById('sheetTitle').textContent = existing ? 'Modifica appuntamento' : 'Nuovo appuntamento';
  document.getElementById('sheetSub').textContent = child.name;

  const now = existing ? new Date(existing.ts) : new Date();
  const dateStr = dateOf(now.getTime());
  const timeStr = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');

  const html = `<div class="ev-form">
    <label class="ev-label">Titolo</label>
    <input type="text" id="apTitle" class="ev-input" maxlength="120" value="${escapeAttr(existing?.data?.title || preset?.title || '')}" placeholder="es. Bilancio di salute 6 mesi">
    <div class="ev-form-row two">
      <div><label class="ev-label">Data</label><input type="date" id="apDate" class="ev-input" value="${dateStr}"></div>
      <div><label class="ev-label">Ora</label><input type="time" id="apTime" class="ev-input" value="${timeStr}"></div>
    </div>
    <label class="ev-label">Luogo (opzionale)</label>
    <input type="text" id="apLoc" class="ev-input" maxlength="200" value="${escapeAttr(existing?.data?.location || preset?.location || '')}">
    <label class="ev-label">Nota (opzionale)</label>
    <textarea id="apNote" class="ev-input" rows="2" maxlength="500">${escapeHtml(existing?.note || '')}</textarea>
    <div class="ev-actions">
      ${existing ? `<button class="ev-delete" onclick="deleteAppointment('${existing.id}')">Elimina</button>` : ''}
      <button class="ev-save" onclick="saveAppointment('${existing ? existing.id : ''}')">${existing ? 'Salva' : 'Aggiungi'}</button>
    </div>
  </div>`;

  document.getElementById('sheetBody').innerHTML = html;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}

function saveAppointment(evId) {
  const child = getActiveChild();
  if (!child) return;
  const title = (document.getElementById('apTitle')?.value || '').trim();
  const dateStr = document.getElementById('apDate')?.value;
  const timeStr = document.getElementById('apTime')?.value || '09:00';
  const location = (document.getElementById('apLoc')?.value || '').trim();
  const note = (document.getElementById('apNote')?.value || '').trim();
  if (!title) { toast('Serve un titolo'); return; }
  if (!dateStr) { toast('Serve una data'); return; }
  const [h,m] = timeStr.split(':');
  const d = parseDateStr(dateStr);
  d.setHours(parseInt(h)||9, parseInt(m)||0, 0, 0);
  const ts = d.getTime();

  let ev;
  if (evId) {
    const ix = DATA.events.findIndex(e => e.id === evId);
    if (ix >= 0) {
      ev = { ...DATA.events[ix], ts, data: { ...(DATA.events[ix].data || {}), title, location: location || undefined }, note: note || undefined };
      DATA.events[ix] = ev;
    }
  } else {
    ev = { id: uid(), child_id: child.id, kind: 'appointment', ts, data: { title, location: location || undefined }, note: note || undefined };
    DATA.events.push(ev);
  }
  saveData();
  if (ev) syncPushEvent(ev);
  closeSheet();
  refreshEventViews();
  toast('Salvato');
}

function deleteAppointment(evId) {
  deleteEventUndoable(evId, 'Appuntamento cancellato');
}

/* ============================================================
   FARMACI / SINTOMI
   ============================================================ */
/* ============================================================
   NOTE E FEBBRE: tutte le registrazioni libere (prima stavano in Registro e Diario)
   ============================================================ */
const HEALTH_LOG_KINDS = ['temperature', 'meds', 'symptom', 'note', 'photo'];
window.__healthLogFilter = window.__healthLogFilter || 'all';

function setHealthLogFilter(k) {
  window.__healthLogFilter = k;
  renderHealth();
}

function renderMedsSection(child) {
  const all = eventsForChild(child.id).filter(e => HEALTH_LOG_KINDS.includes(e.kind)).sort((a, b) => b.ts - a.ts);
  const filters = [
    { key: 'all', label: 'Tutto' },
    { key: 'temperature', label: 'Febbre' },
    { key: 'meds', label: 'Farmaci' },
    { key: 'symptom', label: 'Sintomi' },
    { key: 'note', label: 'Note' }
  ];
  if (all.some(e => e.kind === 'photo')) filters.push({ key: 'photo', label: 'Foto' });
  let f = window.__healthLogFilter;
  if (!filters.some(x => x.key === f)) f = 'all';

  let html = `<div class="meds-add-row log-add-row">
    <button class="add-growth-btn" onclick="openQuickTemp()">+ febbre</button>
    <button class="add-growth-btn" onclick="openMedsForm('meds')">+ farmaco</button>
    <button class="add-growth-btn" onclick="openMedsForm('symptom')">+ sintomo</button>
    <button class="add-growth-btn" onclick="openQuickNote()">+ nota</button>
  </div>`;
  html += `<div class="tk-filter">${filters.map(x => `<button class="tk-filter-btn ${f === x.key ? 'active' : ''}" onclick="setHealthLogFilter('${x.key}')">${x.label}</button>`).join('')}</div>`;

  const list = f === 'all' ? all : all.filter(e => e.kind === f);
  if (!list.length) {
    html += `<div class="empty-card"><div class="empty-text">Ancora niente qui. Febbre, farmaci, sintomi e note che segni finiscono in questa pagina.</div></div>`;
    return html;
  }
  const byDay = {};
  list.forEach(e => { (byDay[dateOf(e.ts)] = byDay[dateOf(e.ts)] || []).push(e); });
  const today = todayStr(), yesterday = dateOf(Date.now() - 86400000);
  Object.keys(byDay).sort((a, b) => b.localeCompare(a)).forEach(k => {
    const label = k === today ? 'oggi' : k === yesterday ? 'ieri' : fmtDateLong(parseDateStr(k));
    html += `<div class="tk-day-eyebrow">${label}</div>`;
    byDay[k].forEach(e => { html += renderHealthLogRow(e); });
  });
  return html;
}

function renderHealthLogRow(e) {
  const time = fmtTime(e.ts);
  if (e.kind === 'photo') {
    const caption = e.data && e.data.caption;
    return `<div class="diary-photo-card" onclick="openPhotoFullscreen('${e.id}')">
      <img src="${e.data.image}" class="diary-photo-thumb" alt="foto">
      <div class="diary-photo-meta">
        <div class="diary-card-time">${time}</div>
        ${caption ? `<div class="diary-photo-caption">${escapeHtml(caption)}</div>` : ''}
      </div>
    </div>`;
  }
  let icon = '📝', label = 'Nota', desc = '', open = `openEventForm('note', '${e.id}')`;
  if (e.kind === 'temperature') {
    icon = '🌡️'; label = 'Febbre';
    desc = `${String(e.data?.value_c ?? '').replace('.', ',')}°C${e.data?.method ? ' (' + methodLabel(e.data.method) + ')' : ''}`;
    open = `openEventForm('temperature', '${e.id}')`;
  } else if (e.kind === 'meds') {
    icon = '💊'; label = e.data?.name || 'Farmaco'; desc = e.data?.dose || '';
    open = `openMedsForm('meds','${e.id}')`;
  } else if (e.kind === 'symptom') {
    icon = '🤒'; label = e.data?.name || 'Sintomo'; desc = '';
    open = `openMedsForm('symptom','${e.id}')`;
  } else {
    desc = (e.data?.text || '').slice(0, 300);
  }
  return `<div class="tk-row" onclick="${open}">
    <div class="tk-row-icon">${icon}</div>
    <div class="tk-row-body">
      <div class="tk-row-head"><span class="tk-row-label">${escapeHtml(label)}</span><span class="tk-row-time">${time}</span></div>
      ${desc ? `<div class="tk-row-desc">${escapeHtml(desc)}</div>` : ''}
      ${e.note ? `<div class="tk-row-note">"${escapeHtml(e.note)}"</div>` : ''}
    </div>
  </div>`;
}

function openMedsForm(kind, evId) {
  const child = getActiveChild();
  if (!child) return;
  let existing = null;
  if (evId) existing = DATA.events.find(e => e.id === evId);

  document.getElementById('sheetTitle').textContent = (existing ? 'Modifica ' : 'Nuovo ') + (kind === 'meds' ? 'farmaco' : 'sintomo');
  document.getElementById('sheetSub').textContent = child.name;

  const now = existing ? new Date(existing.ts) : new Date();
  const dateStr = dateOf(now.getTime());
  const timeStr = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');

  let html = `<div class="ev-form">`;
  html += `<label class="ev-label">${kind==='meds' ? 'Nome del farmaco' : 'Sintomo o malattia'}</label>
    <input type="text" id="mdName" class="ev-input" maxlength="120" value="${escapeAttr(existing?.data?.name || '')}" placeholder="${kind==='meds' ? 'es. Paracetamolo' : 'es. Raffreddore'}">`;
  if (kind === 'meds') {
    html += `<label class="ev-label">Dose (opzionale)</label>
      <input type="text" id="mdDose" class="ev-input" maxlength="80" value="${escapeAttr(existing?.data?.dose || '')}" placeholder="es. 2.5 ml">`;
  }
  html += `<div class="ev-form-row two">
      <div><label class="ev-label">Data</label><input type="date" id="mdDate" class="ev-input" value="${dateStr}"></div>
      <div><label class="ev-label">Ora</label><input type="time" id="mdTime" class="ev-input" value="${timeStr}"></div>
    </div>`;
  html += `<label class="ev-label">Nota (opzionale)</label>
    <textarea id="mdNote" class="ev-input" rows="2" maxlength="500">${escapeHtml(existing?.note || '')}</textarea>`;
  html += `<div class="ev-actions">
      ${existing ? `<button class="ev-delete" onclick="deleteMedsEvent('${existing.id}')">Elimina</button>` : ''}
      <button class="ev-save" onclick="saveMedsEvent('${kind}','${existing ? existing.id : ''}')">${existing ? 'Salva' : 'Aggiungi'}</button>
    </div></div>`;

  document.getElementById('sheetBody').innerHTML = html;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}

function saveMedsEvent(kind, evId) {
  const child = getActiveChild();
  if (!child) return;
  const name = (document.getElementById('mdName')?.value || '').trim();
  const dose = kind === 'meds' ? (document.getElementById('mdDose')?.value || '').trim() : undefined;
  const dateStr = document.getElementById('mdDate')?.value;
  const timeStr = document.getElementById('mdTime')?.value || '12:00';
  const note = (document.getElementById('mdNote')?.value || '').trim();
  if (!name) { toast('Serve un nome'); return; }
  const [h,m] = timeStr.split(':');
  const d = parseDateStr(dateStr);
  d.setHours(parseInt(h)||12, parseInt(m)||0, 0, 0);
  const ts = d.getTime();

  let ev;
  const data = kind === 'meds' ? { name, dose: dose || undefined } : { name };
  if (evId) {
    const ix = DATA.events.findIndex(e => e.id === evId);
    if (ix >= 0) {
      ev = { ...DATA.events[ix], ts, data, note: note || undefined };
      DATA.events[ix] = ev;
    }
  } else {
    ev = { id: uid(), child_id: child.id, kind, ts, data, note: note || undefined };
    DATA.events.push(ev);
  }
  saveData();
  if (ev) syncPushEvent(ev);
  closeSheet();
  renderHealth();
  toast('Salvato');
}

function deleteMedsEvent(evId) {
  deleteEventUndoable(evId);
}
