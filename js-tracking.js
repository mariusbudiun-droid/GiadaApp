/* KIN · Form di crescita, febbre e note (le liste stanno in Salute → Note e febbre) */
'use strict';

/* ---------- OPEN FORMS FROM HOME SHORTCUT ---------- */
function openQuickGrowth(evId) { openEventForm('growth', evId); }
function openQuickTemp(evId) { openEventForm('temperature', evId); }
function openQuickNote(evId) { openEventForm('note', evId); }

let editingEventId = null;

function openEventForm(kind, evId) {
  const child = getActiveChild();
  if (!child) { toast('Aggiungi prima un figlio'); return; }
  editingEventId = evId || null;
  let existing = null;
  if (evId) {
    existing = DATA.events.find(e => e.id === evId);
    if (existing) kind = existing.kind;
  }

  const kindLabels = {
    growth: 'Misurazione',
    temperature: 'Febbre',
    note: 'Nota',
    meds: 'Farmaco'
  };
  document.getElementById('sheetTitle').textContent = existing ? 'Modifica ' + kindLabels[kind].toLowerCase() : kindLabels[kind];
  document.getElementById('sheetSub').textContent = child.name;

  let html = '<div class="ev-form">';

  if (kind === 'growth') html += renderGrowthForm(existing);
  else if (kind === 'temperature') html += renderTempForm(existing);
  else if (kind === 'note') html += renderNoteForm(existing);

  // Ora & data comuni a tutti
  const nowD = existing ? new Date(existing.ts) : new Date();
  const dateStr = dateOf(nowD.getTime());
  const timeStr = String(nowD.getHours()).padStart(2,'0') + ':' + String(nowD.getMinutes()).padStart(2,'0');
  html += `
    <div class="ev-form-row two">
      <div>
        <label class="ev-label">Data</label>
        <input type="date" id="evDate" class="ev-input" value="${dateStr}">
      </div>
      <div>
        <label class="ev-label">Ora</label>
        <input type="time" id="evTime" class="ev-input" value="${timeStr}">
      </div>
    </div>
    <label class="ev-label">Nota (opzionale)</label>
    <textarea id="evNote" class="ev-input" rows="2" maxlength="500">${escapeHtml(existing?.note || '')}</textarea>

    <div class="ev-actions">
      ${existing ? `<button class="ev-delete" onclick="deleteEvent('${existing.id}')">Elimina</button>` : ''}
      <button class="ev-save" onclick="saveEvent('${kind}')">${existing ? 'Salva' : 'Aggiungi'}</button>
    </div>
    </div>`;

  document.getElementById('sheetBody').innerHTML = html;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}

/* ---------- GROWTH ---------- */
function renderGrowthForm(ex) {
  const d = ex?.data || {};
  return `
    <label class="ev-label">Peso (kg)</label>
    <input type="text" id="gwWeight" class="ev-input" inputmode="decimal" value="${d.weight_kg != null ? String(d.weight_kg).replace('.', ',') : ''}" placeholder="es. 4,2">
    <label class="ev-label">Altezza/lunghezza (cm)</label>
    <input type="text" id="gwHeight" class="ev-input" inputmode="decimal" value="${d.height_cm != null ? String(d.height_cm).replace('.', ',') : ''}" placeholder="es. 55">
    <label class="ev-label">Circonferenza cranica (cm) <span class="ev-hint-inline">(opzionale)</span></label>
    <input type="text" id="gwHead" class="ev-input" inputmode="decimal" value="${d.head_cm != null ? String(d.head_cm).replace('.', ',') : ''}" placeholder="es. 36">
    <div class="ev-hint">Puoi compilare solo alcuni campi.</div>
  `;
}

/* ---------- TEMPERATURE ---------- */
function renderTempForm(ex) {
  const d = ex?.data || {};
  return `
    <label class="ev-label">Temperatura (°C)</label>
    <input type="text" id="tpVal" class="ev-input" inputmode="decimal" value="${d.value_c != null ? String(d.value_c).replace('.', ',') : ''}" placeholder="es. 37,8">
    <label class="ev-label">Come misurata</label>
    <div class="ev-choice">
      <button type="button" class="ev-choice-btn ${d.method==='axillary'?'selected':''}" data-m="axillary" onclick="setTempMethod('axillary')">Ascellare</button>
      <button type="button" class="ev-choice-btn ${d.method==='rectal'?'selected':''}" data-m="rectal" onclick="setTempMethod('rectal')">Rettale</button>
      <button type="button" class="ev-choice-btn ${d.method==='ear'?'selected':''}" data-m="ear" onclick="setTempMethod('ear')">Auricolare</button>
      <button type="button" class="ev-choice-btn ${d.method==='forehead'?'selected':''}" data-m="forehead" onclick="setTempMethod('forehead')">Fronte</button>
    </div>
    <input type="hidden" id="tpMethod" value="${d.method || 'axillary'}">
  `;
}
function setTempMethod(m) {
  document.getElementById('tpMethod').value = m;
  document.querySelectorAll('.ev-choice-btn[data-m]').forEach(b => b.classList.toggle('selected', b.dataset.m === m));
}

/* ---------- NOTE ---------- */
function renderNoteForm(ex) {
  const d = ex?.data || {};
  return `
    <label class="ev-label">Cosa vuoi ricordare?</label>
    <textarea id="ntText" class="ev-input" rows="4" maxlength="2000" placeholder="Una piccola cosa, un pensiero, un evento…">${escapeHtml(d.text || '')}</textarea>
  `;
}

/* ---------- SAVE ---------- */
function saveEvent(kind) {
  const child = getActiveChild();
  if (!child) return;
  const dateStr = document.getElementById('evDate')?.value;
  const timeStr = document.getElementById('evTime')?.value || '12:00';
  if (!dateStr) { toast('Manca la data'); return; }
  const [h, m] = timeStr.split(':');
  const d = parseDateStr(dateStr);
  d.setHours(parseInt(h) || 12, parseInt(m) || 0, 0, 0);
  const ts = d.getTime();
  const note = (document.getElementById('evNote')?.value || '').trim();

  let data = {};

  if (kind === 'growth') {
    const w = parseDecimalInput(document.getElementById('gwWeight')?.value);
    const h_ = parseDecimalInput(document.getElementById('gwHeight')?.value);
    const hd = parseDecimalInput(document.getElementById('gwHead')?.value);
    if (!isNaN(w)) data.weight_kg = w;
    if (!isNaN(h_)) data.height_cm = h_;
    if (!isNaN(hd)) data.head_cm = hd;
    if (Object.keys(data).length === 0) { toast('Metti almeno un valore'); return; }
  }
  else if (kind === 'temperature') {
    const v = parseDecimalInput(document.getElementById('tpVal')?.value);
    if (isNaN(v)) { toast('Manca il valore'); return; }
    data.value_c = v;
    data.method = document.getElementById('tpMethod').value;
  }
  else if (kind === 'note') {
    const t = (document.getElementById('ntText')?.value || '').trim();
    if (!t) { toast('Scrivi qualcosa'); return; }
    data.text = t;
  }

  let ev;
  if (editingEventId) {
    const ix = DATA.events.findIndex(x => x.id === editingEventId);
    if (ix >= 0) {
      ev = { ...DATA.events[ix], ts, data, note: note || undefined };
      DATA.events[ix] = ev;
    }
  } else {
    ev = {
      id: uid(),
      child_id: child.id,
      kind,
      ts,
      data,
      note: note || undefined
    };
    DATA.events.push(ev);
  }
  saveData();
  if (ev) syncPushEvent(ev);
  editingEventId = null;
  closeSheet();
  toast('Salvato');
  if (typeof renderHome === 'function') renderHome();
  if (typeof renderHealth === 'function') renderHealth();
}

function deleteEvent(id) {
  editingEventId = null;
  deleteEventUndoable(id);
}

function methodLabel(m) {
  return {
    axillary:'ascellare', rectal:'rettale', ear:'auricolare', forehead:'fronte'
  }[m] || m;
}
