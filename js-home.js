/* KIN · Home */
'use strict';

let currentAgeMode = 'ymdw';   // 'ymdw' | 'mwd' | 'wd' | 'd'
let currentAgeShowCorrected = false;

/* Anniversario automatico: rileva se oggi è esattamente un mese o un anno
   di vita (0 settimane e 0 giorni di resto oltre il mese/anno pieno). */
function checkAnniversaryToday(child) {
  const age = ageOf(child.birth_date);
  if (age.isNegative) return null;
  // Prime settimane (utile solo nei primissimi mesi)
  if (age.totalDays === 7) return '1 settimana';
  if (age.totalDays === 14) return '2 settimane';
  if (age.totalDays === 21) return '3 settimane';
  // Esattamente N mesi (ancora nel primo anno)
  if (age.ymdw.years === 0 && age.ymdw.weeks === 0 && age.ymdw.days === 0 && age.ymdw.months >= 1) {
    return age.ymdw.months + (age.ymdw.months === 1 ? ' mese' : ' mesi');
  }
  // Esattamente N anni
  if (age.ymdw.months === 0 && age.ymdw.weeks === 0 && age.ymdw.days === 0 && age.ymdw.years >= 1) {
    return age.ymdw.years === 1 ? '1 anno' : age.ymdw.years + ' anni';
  }
  return null;
}

function renderHome() {
  const c = document.getElementById('homeContent');
  if (!c) return;

  const active = getActiveChild();
  if (!active) {
    c.innerHTML = renderEmptyHome();
    return;
  }

  const child = active;
  const now = new Date();
  const age = ageOf(child.birth_date, now);
  const correctedNeeded = child.due_date && age.totalDays < 730; // < 2 anni
  const corrected = correctedNeeded ? correctedAge(child.birth_date, child.due_date, now) : null;
  const showingAge = (currentAgeShowCorrected && corrected) ? corrected : age;

  const ageStr = formatAge(showingAge, currentAgeMode);
  const ageTypeLabel = (currentAgeShowCorrected && corrected) ? 'età corretta' : 'età reale';

  let html = '';

  // SWITCHER FIGLIO
  html += renderChildSwitcher();

  // IN CIMA: chi è, quanti anni ha e i dati principali
  const greetName = SYNC.profile?.display_name || '';
  const hour = now.getHours();
  let greet = 'buongiorno';
  if (hour >= 12 && hour < 18) greet = 'buon pomeriggio';
  else if (hour >= 18) greet = 'buonasera';
  else if (hour < 6) greet = 'è ancora notte';
  const isNight = (typeof CURRENT_THEME !== 'undefined' && CURRENT_THEME === 'night');
  html += `<div class="hdr-block hdr-with-toggle">
    <div class="hdr-block-text">
      <div class="hdr-eyebrow">${greet}${greetName ? ', ' + escapeHtml(greetName) : ''}</div>
      <h1 class="hdr-title">${escapeHtml(child.name)}</h1>
    </div>
    <button class="night-toggle-btn ${isNight?'active':''}" onclick="toggleNightMode()" aria-label="Modalità notte">${isNight ? '☀️' : '🌙'}</button>
  </div>`;
  html += `<div id="syncPill">${(typeof syncStatusText === 'function' && syncStatusText()) ? `<div class="sync-pill">${SYNC_STATE.offline ? '📴' : '⏳'} ${escapeHtml(syncStatusText())}</div>` : ''}</div>`;

  // ANNIVERSARIO DI OGGI (se capita)
  const anniversary = (typeof checkAnniversaryToday === 'function') ? checkAnniversaryToday(child) : null;
  if (anniversary) {
    html += `<div class="anniversary-card">🎉 Oggi ${escapeHtml(child.name)} compie ${escapeHtml(anniversary)}!</div>`;
  }

  html += `<div class="age-card">
    <div class="age-mode-row">
      <button class="age-mode ${currentAgeMode==='ymdw'?'active':''}" onclick="setAgeMode('ymdw')">anni</button>
      <button class="age-mode ${currentAgeMode==='mwd'?'active':''}" onclick="setAgeMode('mwd')">mesi</button>
      <button class="age-mode ${currentAgeMode==='wd'?'active':''}" onclick="setAgeMode('wd')">settimane</button>
      <button class="age-mode ${currentAgeMode==='d'?'active':''}" onclick="setAgeMode('d')">giorni</button>
    </div>
    <div class="age-main">${escapeHtml(ageStr)}</div>
    ${corrected ? `
      <div class="age-corrected-row">
        <button class="age-corrected-toggle ${!currentAgeShowCorrected?'active':''}" onclick="setCorrectedMode(false)">reale</button>
        <button class="age-corrected-toggle ${currentAgeShowCorrected?'active':''}" onclick="setCorrectedMode(true)">corretta</button>
      </div>
      <div class="age-corrected-hint">Fino ai 2 anni i pediatri usano l'età corretta per i prematuri.</div>
    ` : ''}
    <div class="age-birth-hint">${birthWord(child)} il ${fmtDateLong(parseDateStr(child.birth_date))}</div>
    ${renderHomeKeyStats(child, now)}
  </div>`;

  // REGISTRA — subito a portata di pollice (le note ora stanno in Salute)
  html += `<div class="quick-grid quick-grid-3">
    <button class="quick-btn" onclick="openQuickGrowth()"><span class="quick-ico">📏</span><span>Crescita</span></button>
    <button class="quick-btn" onclick="openQuickTemp()"><span class="quick-ico">🌡️</span><span>Febbre</span></button>
    <button class="quick-btn" onclick="openAppointmentForm()"><span class="quick-ico">📅</span><span>Appuntamento</span></button>
  </div>`;

  // IN ARRIVO (solo di questo figlio)
  html += renderHomeUpcoming(child, now);

  // IN QUESTO PERIODO — tappe da spuntare + schede per età
  const currentPhases = (typeof getCurrentPhases === 'function')
    ? getCurrentPhases(child).filter(p => typeof phaseDismissed !== 'function' || !phaseDismissed(child.id, p.id))
      .filter(p => !HARD_REPLACED.includes(p.id))
    : [];
  const ms = (typeof renderMilestonesHome === 'function') ? renderMilestonesHome(child) : '';
  html += `<div class="card-eyebrow eb-spaced">in questo periodo</div>`;
  const hard = renderHardPhasesHome(child);
  if (ms || hard) html += `<div class="ms-card">${ms}${hard}</div>`;
  if (currentPhases.length > 0) {
    html += `<div class="phase-list-wrap">`;
    currentPhases.forEach(p => { html += renderPhaseTeaser(p, true); });
    html += `</div>`;
  } else if (!ms && !hard) {
    html += `<div class="empty-card"><div class="empty-text">Per questa età non ci sono altre schede: le tappe sono tutte segnate.</div></div>`;
  }

  c.innerHTML = html;
}

/* Dati principali sotto l'età: ultima misura di peso, altezza e testa */
function renderHomeKeyStats(child, now) {
  const evs = eventsForChild(child.id).filter(e => e.kind === 'growth' && e.data).sort((a, b) => b.ts - a.ts);
  const pick = key => evs.find(e => e.data[key] != null) || null;
  const n = x => String(x).replace('.', ',');
  const items = [['weight_kg', 'peso', 'kg'], ['height_cm', 'altezza', 'cm'], ['head_cm', 'testa', 'cm']]
    .map(([k, lbl, u]) => { const e = pick(k); return e ? { lbl, val: n(e.data[k]) + ' ' + u, ts: e.ts } : null; })
    .filter(Boolean);
  if (!items.length) return '';
  const when = ts => {
    const days = Math.floor((new Date(now).setHours(0, 0, 0, 0) - parseDateStr(dateOf(ts)).getTime()) / 86400000);
    return days <= 0 ? 'oggi' : days === 1 ? 'ieri' : days < 60 ? days + ' g fa' : fmtDateShort(new Date(ts));
  };
  return `<button class="age-stats" onclick="goToHealthTab('crescita')">
    ${items.map(i => `<span class="age-stat"><b>${escapeHtml(i.val)}</b><small>${i.lbl} · ${escapeHtml(when(i.ts))}</small></span>`).join('')}
  </button>`;
}

function renderEmptyHome() {
  return `
    <div class="hdr-block">
      <div class="hdr-eyebrow">benvenuto</div>
      <h1 class="hdr-title">Kin</h1>
    </div>
    <div class="empty-card">
      <div class="empty-text">Non hai ancora aggiunto figli.</div>
      <button class="welcome-primary" onclick="openAddChild()">
        <div class="welcome-btn-title">Aggiungi un figlio</div>
      </button>
    </div>`;
}

function renderChildSwitcher() {
  if (DATA.children.length < 2) return '';
  const activeId = getActiveChildId();
  let html = `<div class="child-switcher">`;
  DATA.children.forEach(c => {
    const age = ageOf(c.birth_date);
    const shortAge = shortAgeLabel(age);
    html += `<button class="child-chip ${c.id === activeId ? 'active' : ''}" onclick="switchChild('${c.id}')">
      <span class="child-chip-name">${escapeHtml(c.name)}</span>
      <span class="child-chip-age">${shortAge}</span>
    </button>`;
  });
  html += `</div>`;
  return html;
}

function shortAgeLabel(age) {
  if (age.isNegative) return '—';
  if (age.d < 14) return `${age.d}g`;
  if (age.totalMonths < 3) return `${age.weeks}s`;
  if (age.totalMonths < 24) return `${age.totalMonths}m`;
  return `${age.ymdw.years}a ${age.ymdw.months}m`;
}

function switchChild(id) {
  setActiveChildId(id);
  currentAgeShowCorrected = false;
  renderHome();
  if (document.getElementById('sec-salute').classList.contains('active')) {
    if (typeof renderHealth === 'function') renderHealth();
  }
  if (document.getElementById('sec-sonno').classList.contains('active')) {
    if (typeof renderSleepPage === 'function') renderSleepPage();
  }
}

function setAgeMode(m) {
  currentAgeMode = m;
  renderHome();
}
function setCorrectedMode(v) {
  currentAgeShowCorrected = v;
  renderHome();
}

/* ---------- IN ARRIVO (solo il figlio selezionato) ---------- */
function homeDayLabel(ts, now) {
  const day = dateOf(ts);
  if (day === dateOf(now.getTime())) return 'oggi';
  const t = new Date(now); t.setDate(t.getDate() + 1);
  if (day === dateOf(t.getTime())) return 'domani';
  t.setDate(t.getDate() + 1);
  if (day === dateOf(t.getTime())) return 'dopodomani';
  const G = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
  const d = new Date(ts);
  return G[d.getDay()] + ' ' + fmtDateShort(d);
}

function renderHomeUpcoming(child, now) {
  const nowMs = now.getTime();
  const startToday = new Date(now); startToday.setHours(0, 0, 0, 0);
  // solo il figlio selezionato; restano in Home fino al loro orario (quelli "tutto il giorno" fino a fine giornata)
  const appts = DATA.events
    .filter(e => e.kind === 'appointment' && e.child_id === child.id)
    .filter(e => e.data?.all_day ? e.ts >= startToday.getTime() : e.ts >= nowMs - 30 * 60000)
    .sort((a, b) => a.ts - b.ts);

  const rows = [];
  appts.forEach(a => {
    const when = homeDayLabel(a.ts, now) + (a.data?.all_day ? '' : ' · ' + fmtTime(a.ts));
    const soon = a.ts - nowMs < 2 * 86400000;
    rows.push(`<button class="home-up-row ${soon ? 'soon' : ''}" onclick="openAppointmentForm('${a.id}')">
      <span class="home-up-ico">📅</span>
      <span class="home-up-body">
        <span class="home-up-title">${escapeHtml(a.data?.title || 'Appuntamento')}</span>
        <span class="home-up-sub">${escapeHtml(when)}${a.data?.location ? ' · ' + escapeHtml(a.data.location) : ''}</span>
      </span>
    </button>`);
  });

  // Prossimo vaccino: solo se i vaccini di questo figlio sono già seguiti in Kin
  if (typeof sortedVaccineSchedule === 'function') {
    const sched = sortedVaccineSchedule();
    const st = v => vaccineStatusForChild(child.id, v.id);
    if (sched.some(v => st(v).status === 'done')) {
      const planned = sched.map(v => ({ v, s: st(v) })).filter(x => x.s.status === 'scheduled' && x.s.event && x.s.event.ts >= startToday.getTime());
      let next = null, label = '';
      if (planned.length) {
        planned.sort((a, b) => a.s.event.ts - b.s.event.ts);
        next = planned[0].v; label = 'programmato ' + homeDayLabel(planned[0].s.event.ts, now);
      } else {
        const todo = sched.filter(v => st(v).status !== 'done' && st(v).status !== 'scheduled')
          .map(v => ({ v, d: suggestedVaccineDate(child, v) }))
          .filter(x => x.d.getTime() >= startToday.getTime() && x.d.getTime() - nowMs < 60 * 86400000)
          .sort((a, b) => a.d - b.d);
        if (todo.length) { next = todo[0].v; label = 'previsto dal ' + fmtDateShort(todo[0].d); }
      }
      if (next) {
        rows.push(`<button class="home-up-row" onclick="goToHealthTab('vaccini')">
          <span class="home-up-ico">💉</span>
          <span class="home-up-body">
            <span class="home-up-title">${escapeHtml(next.name)}</span>
            <span class="home-up-sub">${escapeHtml(label)}</span>
          </span>
        </button>`);
      }
    }
  }

  // Ultime registrazioni del figlio attivo
  const evs = eventsForChild(child.id);
  const lastFever = evs.filter(e => e.kind === 'temperature').sort((a, b) => b.ts - a.ts)[0];
  if (lastFever && nowMs - lastFever.ts < 3 * 86400000) {
    const v = String(lastFever.data?.value_c ?? '').replace('.', ',');
    rows.push(`<button class="home-up-row" onclick="openEventForm('temperature', '${lastFever.id}')">
      <span class="home-up-ico">🌡️</span>
      <span class="home-up-body">
        <span class="home-up-title">Ultima febbre: ${escapeHtml(v)}°C</span>
        <span class="home-up-sub">${dateOf(lastFever.ts) === dateOf(nowMs) ? 'oggi' : dateOf(lastFever.ts) === dateOf(nowMs - 86400000) ? 'ieri' : fmtDateShort(new Date(lastFever.ts))} · ${fmtTime(lastFever.ts)}</span>
      </span>
    </button>`);
  }
  if (!rows.length) return '';
  const hint = (appts.length && SYNC.householdId && typeof renderPushHomeHint === 'function') ? renderPushHomeHint() : '';
  return `<div class="card-eyebrow eb-spaced">in arrivo</div>
    <div class="home-up-card">${rows.join('')}</div>${hint}`;
}

function goToHealthTab(tab) {
  if (typeof currentHealthTab !== 'undefined') currentHealthTab = tab;
  goTo('salute');
}
