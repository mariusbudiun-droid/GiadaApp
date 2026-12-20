/* KIN · Grafico di crescita (curve OMS + punti del bambino)
   Disegnato in SVG puro, senza librerie esterne.
   ========================================================= */
'use strict';

let currentGrowthMeasure = 'weight'; // 'weight' | 'height' | 'head'

/* Confronta il percentile di peso e altezza più recenti: se sono entrambi
   alti o entrambi bassi va tutto bene (bambino/a proporzionato/a, solo
   "grande" o "piccolo/a" nel complesso). Se invece divergono parecchio
   (es. peso molto sopra e altezza molto sotto, o viceversa), segnala con
   una nota leggera — non allarmante, solo un promemoria per il pediatra. */
function computeGrowthProportionNote(child, gender) {
  const events = eventsForChild(child.id).filter(e => e.kind === 'growth');
  const weightEvents = events.filter(e => e.data && e.data.weight_kg != null).sort((a,b) => b.ts - a.ts);
  const heightEvents = events.filter(e => e.data && e.data.height_cm != null).sort((a,b) => b.ts - a.ts);

  if (weightEvents.length === 0 && heightEvents.length === 0) return null;

  const weightTable = getGrowthTable('weight', gender);
  const heightTable = getGrowthTable('height', gender);

  let weightPct = null, heightPct = null;
  if (weightEvents.length > 0) {
    const ev = weightEvents[0];
    const age = ageOf(child.birth_date, ev.ts);
    weightPct = percentileToNumber(estimatePercentile(weightTable, age.totalMonths, ev.data.weight_kg));
  }
  if (heightEvents.length > 0) {
    const ev = heightEvents[0];
    const age = ageOf(child.birth_date, ev.ts);
    heightPct = percentileToNumber(estimatePercentile(heightTable, age.totalMonths, ev.data.height_cm));
  }

  // Entrambe le misure disponibili: confronto la divergenza
  if (weightPct != null && heightPct != null) {
    if (weightPct >= 85 && heightPct <= 25) {
      return 'Il peso corre parecchio più avanti dell\'altezza in questo momento. Probabilmente è solo una fase — ma è un buon punto da toccare al prossimo controllo dal pediatra.';
    }
    if (heightPct >= 85 && weightPct <= 25) {
      return 'L\'altezza corre parecchio più avanti del peso in questo momento. Spesso capita durante gli scatti di crescita — vale comunque la pena parlarne al prossimo controllo.';
    }
    return null; // proporzionato, anche se alto/basso nel complesso: nessuna nota
  }

  // Solo una misura disponibile: nota solo se è ai margini estremi della curva
  if (weightPct == null && heightPct == null) return null; // misure oltre le curve OMS
  const soloPct = weightPct != null ? weightPct : heightPct;
  const soloLabel = weightPct != null ? 'peso' : 'altezza';
  if (soloPct <= 3 || soloPct >= 97) {
    return `Il valore più recente di ${soloLabel} è ai margini della curva OMS (fuori dal range 3°-97°). Non è detto sia un problema, ma è un buon argomento per il prossimo controllo.`;
  }
  return null;
}

function renderGrowthSection(child) {
  if (!child) return '';
  const gender = child.gender === 'F' ? 'F' : 'M'; // default M se non specificato/altro, solo per la curva di riferimento

  let html = '';

  const proportionNote = computeGrowthProportionNote(child, gender);
  if (proportionNote) {
    html += `<div class="growth-note-card">${escapeHtml(proportionNote)}</div>`;
  }

  html += renderGrowthControls(child);
  html += `<div id="growthChartWrap">${renderGrowthChartSvg(child, currentGrowthMeasure, gender, { tappable: true })}</div>`;

  html += `<button class="add-growth-btn" onclick="openGrowthMeasureForm()">+ aggiungi misurazione</button>`;

  // Lista misurazioni registrate, più recenti prima
  const events = eventsForChild(child.id).filter(e => e.kind === 'growth').sort((a,b) => b.ts - a.ts);
  const relevantKey = currentGrowthMeasure === 'weight' ? 'weight_kg' : (currentGrowthMeasure === 'height' ? 'height_cm' : 'head_cm');
  const withValue = events.filter(e => e.data && e.data[relevantKey] != null);
  if (withValue.length > 0) {
    html += `<div class="card-eyebrow eb-spaced">misurazioni registrate</div>`;
    withValue.slice(0, 10).forEach(e => {
      const d = parseDateStr(dateOf(e.ts));
      const val = e.data[relevantKey];
      const unit = currentGrowthMeasure === 'weight' ? 'kg' : 'cm';
      const age = ageOf(child.birth_date, e.ts);
      const pct = estimatePercentile(getGrowthTable(currentGrowthMeasure, gender), age.totalMonths, val);
      html += `<div class="growth-row" onclick="openEventForm('growth','${e.id}')">
        <div class="growth-row-date">${fmtDateShort(d)}</div>
        <div class="growth-row-val">${val} ${unit}</div>
        <div class="growth-row-pct">${pct == null ? 'oltre le curve OMS' : 'percentile ~' + pct}</div>
      </div>`;
    });
  }

  return html;
}

function setGrowthMeasure(m) {
  currentGrowthMeasure = m;
  refreshGrowthViews();
}

/* ---------- PERIODO DEL GRAFICO ---------- */
let currentGrowthPeriod = null;   // null = scelto in automatico in base all'età
const GROWTH_PERIODS = [
  { id: '6m', label: '0-6 mesi', from: 0, to: 6 },
  { id: '1a', label: '0-1 anno', from: 0, to: 12 },
  { id: '2a', label: '0-2 anni', from: 0, to: 24 },
  { id: '2-5', label: '2-5 anni', from: 24, to: 60, minAge: 24 },
  { id: '5a', label: '0-5 anni', from: 0, to: 60 },
  // Dai 5 anni: curve OMS 2007. Peso solo fino a 10 anni, altezza fino a 19,
  // circonferenza cranica niente (i periodi sopra il massimo della curva si nascondono).
  { id: '10a', label: '0-10 anni', from: 0, to: 120, minAge: 54 },
  { id: '5-10', label: '5-10 anni', from: 60, to: 120, minAge: 54 },
  { id: '5-19', label: '5-19 anni', from: 60, to: 228, minAge: 54 }
];
/* Ultimo mese con curve OMS per la misura (60 cranio, 120 peso, 228 altezza) */
function growthMaxMonth(measure) {
  return growthTableMaxMonth(getGrowthTable(measure || currentGrowthMeasure, 'M'));
}
function childMonthsAt(child, ts) {
  return ageOf(child.birth_date, ts).totalDays / 30.4375;
}
function growthPeriodsFor(child) {
  const m = childMonthsAt(child);
  const max = growthMaxMonth();
  return GROWTH_PERIODS.filter(p => (!p.minAge || m >= p.minAge) && p.to <= max);
}
/* Periodo scelto a mano: da / a in mesi, fino al massimo della curva OMS della misura */
let customGrowthPeriod = null;   // { from, to }
const GROWTH_CUSTOM_STEPS_ALL = [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48, 54, 60,
  72, 84, 96, 108, 120, 132, 144, 156, 168, 180, 192, 204, 216, 228];
function growthCustomSteps() {
  const max = growthMaxMonth();
  return GROWTH_CUSTOM_STEPS_ALL.filter(m => m <= max);
}
function growthMonthLabel(m) {
  if (m < 24) return m === 1 ? '1 mese' : m + ' mesi';
  return m % 12 === 0 ? (m / 12) + ' anni' : (m / 12).toFixed(1).replace('.', ',') + ' anni';
}
function setCustomGrowthPeriod(el) {
  const box = el && el.closest('.growth-custom');
  if (!box) return;
  let a = Number(box.querySelector('.growth-custom-from').value);
  let b = Number(box.querySelector('.growth-custom-to').value);
  if (b <= a) {
    // ho cambiato «da» oltre «a» (o viceversa): sposto l'altro estremo al passo vicino
    const steps = growthCustomSteps();
    if (el.classList.contains('growth-custom-from')) b = steps.find(m => m > a);
    else a = steps.slice().reverse().find(m => m < b);
  }
  customGrowthPeriod = { from: a, to: b };
  currentGrowthPeriod = 'custom';
  refreshGrowthViews();
}
function openCustomGrowthPeriod() {
  if (!customGrowthPeriod) {
    const child = getActiveChild();
    const cur = child ? growthPeriodFor(child) : { from: 0, to: 12 };
    customGrowthPeriod = { from: cur.from, to: cur.to };
  }
  currentGrowthPeriod = 'custom';
  refreshGrowthViews();
}

function growthPeriodFor(child) {
  const max = growthMaxMonth();
  if (currentGrowthPeriod === 'custom' && customGrowthPeriod && customGrowthPeriod.from < max) {
    // es. 5-12 anni scelto sull'altezza e poi passo al peso: taglio a 10 anni
    return { id: 'custom', label: 'Personalizzato', from: customGrowthPeriod.from, to: Math.min(customGrowthPeriod.to, max) };
  }
  const list = growthPeriodsFor(child);
  const chosen = list.find(p => p.id === currentGrowthPeriod);
  if (chosen) return chosen;
  const m = childMonthsAt(child);
  return list.find(p => p.from === 0 && m <= p.to * 0.9)
    || (m <= 84 && list.find(p => p.id === '10a'))
    || (m <= 108 && list.find(p => p.id === '5-10'))
    || list.find(p => p.id === '5-19')
    || list.find(p => p.id === '5-10')
    || list.find(p => p.id === '5a');
}
function setGrowthPeriod(id) {
  currentGrowthPeriod = id;
  refreshGrowthViews();
}
function renderGrowthControls(child) {
  const per = growthPeriodFor(child);
  return `<div class="growth-tabs">
    <button class="growth-tab ${currentGrowthMeasure==='weight'?'active':''}" onclick="setGrowthMeasure('weight')">Peso</button>
    <button class="growth-tab ${currentGrowthMeasure==='height'?'active':''}" onclick="setGrowthMeasure('height')">Altezza</button>
    <button class="growth-tab ${currentGrowthMeasure==='head'?'active':''}" onclick="setGrowthMeasure('head')">Circonferenza cranica</button>
  </div>
  <div class="growth-period">${growthPeriodsFor(child).map(p => `<button class="${p.id === per.id ? 'active' : ''}" onclick="setGrowthPeriod('${p.id}')">${p.label}</button>`).join('')}<button class="${per.id === 'custom' ? 'active' : ''}" onclick="openCustomGrowthPeriod()">Scegli…</button></div>
  ${per.id === 'custom' ? `<div class="growth-custom">
    <label>da <select class="growth-custom-from ev-input" onchange="setCustomGrowthPeriod(this)">${growthCustomSteps().slice(0, -1).map(m => `<option value="${m}" ${m === per.from ? 'selected' : ''}>${growthMonthLabel(m)}</option>`).join('')}</select></label>
    <label>a <select class="growth-custom-to ev-input" onchange="setCustomGrowthPeriod(this)">${growthCustomSteps().slice(1).map(m => `<option value="${m}" ${m === per.to ? 'selected' : ''}>${growthMonthLabel(m)}</option>`).join('')}</select></label>
  </div>` : ''}`;
}
function refreshGrowthViews() {
  if (typeof renderHealth === 'function') renderHealth();
  if (document.getElementById('growthFull')?.classList.contains('open')) openGrowthFull();
}

/* ---------- VISTA GRANDE (tocco sul grafico) ---------- */
function openGrowthFull() {
  const child = getActiveChild();
  if (!child) return;
  const gender = child.gender === 'F' ? 'F' : 'M';
  let el = document.getElementById('growthFull');
  if (!el) {
    el = document.createElement('div');
    el.id = 'growthFull';
    el.className = 'growth-full';
    document.body.appendChild(el);
  }
  const names = { weight: 'Peso', height: 'Altezza', head: 'Circonferenza cranica' };
  el.innerHTML = `<div class="growth-full-head">
      <div class="growth-full-title">${escapeHtml(child.name)} · ${names[currentGrowthMeasure]}</div>
      <button class="sheet-close" onclick="closeGrowthFull()" aria-label="Chiudi">×</button>
    </div>
    ${renderGrowthControls(child)}
    ${renderGrowthChartSvg(child, currentGrowthMeasure, gender, { big: true })}`;
  el.classList.add('open');
}
function closeGrowthFull() {
  document.getElementById('growthFull')?.classList.remove('open');
}

/* ---------- SVG CHART ---------- */
function niceStep(range, n) {
  const raw = range / n;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

function renderGrowthChartSvg(child, measureType, gender, opts) {
  opts = opts || {};
  const big = !!opts.big;
  const table = getGrowthTable(measureType, gender);
  const per = growthPeriodFor(child);
  const W = big ? 360 : 320, H = big ? 460 : 220;
  const padL = 34, padR = 10, padT = 12, padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const x0 = per.from, x1 = per.to;

  const key = measureType === 'weight' ? 'weight_kg' : (measureType === 'height' ? 'height_cm' : 'head_cm');
  const all = eventsForChild(child.id).filter(e => e.kind === 'growth' && e.data && e.data[key] != null);
  const points = all.slice().sort((a, b) => a.ts - b.ts)
    .map(e => ({ months: childMonthsAt(child, e.ts), value: Number(e.data[key]) }))
    .filter(p => p.months >= x0 - 0.01 && p.months <= x1 + 0.01);

  const rows = table.filter(r => r[0] >= x0 && r[0] <= x1);
  let minV = Infinity, maxV = -Infinity;
  rows.forEach(r => { minV = Math.min(minV, r[1]); maxV = Math.max(maxV, r[5]); });
  points.forEach(p => { minV = Math.min(minV, p.value); maxV = Math.max(maxV, p.value); });
  const rangeV = maxV - minV;
  minV -= rangeV * 0.05;
  maxV += rangeV * 0.05;

  const xFor = m => padL + ((m - x0) / (x1 - x0)) * plotW;
  const yFor = v => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;
  const pathFor = idx => rows.map((r, i) => (i === 0 ? 'M' : 'L') + xFor(r[0]).toFixed(1) + ',' + yFor(r[idx]).toFixed(1)).join(' ');

  const bandTop = rows.map((r, i) => (i === 0 ? 'M' : 'L') + xFor(r[0]).toFixed(1) + ',' + yFor(r[5]).toFixed(1)).join(' ');
  const bandBottomRev = rows.slice().reverse().map(r => 'L' + xFor(r[0]).toFixed(1) + ',' + yFor(r[1]).toFixed(1)).join(' ');
  const bandPath = bandTop + ' ' + bandBottomRev + ' Z';

  const fs = big ? 10 : 9;
  const span = x1 - x0;
  const stepX = span <= 6 ? 1 : span <= 12 ? 2 : span <= 24 ? 3 : span <= 36 ? 6 : span <= 96 ? 12 : 24;
  let xLabels = '';
  // passo di 2 anni (5-19 anni): parto dal primo anno intero, così compaiono 5a, 7a … 19a
  const xStart = stepX === 24 && x0 % 12 === 0 ? x0 : Math.ceil(x0 / stepX) * stepX;
  for (let m = xStart; m <= x1 + 0.001; m += stepX) {
    const x = xFor(m);
    const lbl = m >= 24 && m % 12 === 0 ? (m / 12) + 'a' : m + 'm';
    xLabels += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="#00000010" stroke-width="1"/>`;
    xLabels += `<text x="${x}" y="${H - 6}" font-size="${fs}" fill="currentColor" text-anchor="middle" opacity="0.6">${lbl}</text>`;
  }
  const stepY = niceStep(maxV - minV, big ? 8 : 4);
  let yLabels = '';
  for (let v = Math.ceil(minV / stepY) * stepY; v <= maxV; v += stepY) {
    const y = yFor(v);
    const t = stepY < 1 ? v.toFixed(1).replace('.', ',') : String(Math.round(v));
    yLabels += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#00000008" stroke-width="1"/>`;
    yLabels += `<text x="${padL - 4}" y="${y + 3}" font-size="${fs}" text-anchor="end" fill="currentColor" opacity="0.6">${t}</text>`;
  }

  const r = big ? 4.5 : 3.5;
  const childPath = points.map((p, i) => (i === 0 ? 'M' : 'L') + xFor(p.months).toFixed(1) + ',' + yFor(p.value).toFixed(1)).join(' ');
  const childDots = points.map(p =>
    `<circle cx="${xFor(p.months).toFixed(1)}" cy="${yFor(p.value).toFixed(1)}" r="${r}" fill="var(--accent-dark, #A87A2E)" stroke="white" stroke-width="1"/>`
  ).join('');
  let lastLbl = '';
  if (big && points.length) {
    const p = points[points.length - 1];
    const px = xFor(p.months), py = yFor(p.value);
    lastLbl = `<text x="${px.toFixed(1)}" y="${(py - 9).toFixed(1)}" font-size="11" font-weight="600" text-anchor="${px > W - 60 ? 'end' : 'middle'}" fill="var(--accent-dark, #A87A2E)">${String(p.value).replace('.', ',')}</text>`;
  }

  const unit = measureType === 'weight' ? 'kg' : 'cm';
  const maxM = growthTableMaxMonth(table);
  const beyond = all.some(e => childMonthsAt(child, e.ts) > maxM + 0.5)
    || (measureType !== 'height' && childMonthsAt(child) > maxM);
  const beyondNote = measureType === 'head'
    ? ' · l\'OMS ha curve della circonferenza cranica solo fino a 5 anni'
    : measureType === 'weight' ? ' · l\'OMS dà curve del peso solo fino a 10 anni' : ' · le curve OMS arrivano a 19 anni';
  const source = x1 <= 60 ? 'curve OMS 2006 (0-5 anni)' : x0 >= 60 ? 'curve OMS 2007 (dai 5 anni)' : 'curve OMS 2006 fino a 5 anni, OMS 2007 dopo';
  return `
  <div class="growth-chart-card ${opts.tappable ? 'tappable' : ''}" ${opts.tappable ? 'onclick="openGrowthFull()"' : ''}>
    ${opts.tappable ? '<span class="growth-zoom-hint">tocca per ingrandire</span>' : ''}
    <svg viewBox="0 0 ${W} ${H}" class="growth-svg">
      <path d="${bandPath}" fill="var(--accent-soft, #F5EAD2)" opacity="0.6"/>
      ${yLabels}
      <path d="${pathFor(1)}" stroke="#00000022" stroke-width="1" fill="none"/>
      <path d="${pathFor(5)}" stroke="#00000022" stroke-width="1" fill="none"/>
      <path d="${pathFor(2)}" stroke="#00000030" stroke-width="1" stroke-dasharray="2,2" fill="none"/>
      <path d="${pathFor(4)}" stroke="#00000030" stroke-width="1" stroke-dasharray="2,2" fill="none"/>
      <path d="${pathFor(3)}" stroke="var(--text-medium, #5A6B7C)" stroke-width="1.5" fill="none"/>
      ${xLabels}
      <path d="${childPath}" stroke="var(--accent-dark, #A87A2E)" stroke-width="2" fill="none"/>
      ${childDots}
      ${lastLbl}
    </svg>
    <div class="growth-chart-legend">
      <span><span class="lg-swatch lg-band"></span>range 3°-97° OMS</span>
      <span><span class="lg-swatch lg-median"></span>mediana</span>
      <span><span class="lg-swatch lg-child"></span>${escapeHtml(child.name)}</span>
    </div>
    <div class="growth-chart-unit">${unit}${points.length ? '' : ' · nessuna misura in questo periodo'}${beyond ? beyondNote : ''}</div>
    <div class="growth-chart-unit">${source}</div>
  </div>`;
}

/* ---------- FORM AGGIUNGI MISURAZIONE (da sezione Salute) ---------- */
function openGrowthMeasureForm() {
  openEventForm('growth');
}
