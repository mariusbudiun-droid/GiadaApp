/* KIN · Tappe di sviluppo per età (da spuntare con «Fatto»)
   Fonte: CDC, «Learn the Signs. Act Early.» – Milestone checklist
   https://www.cdc.gov/act-early/milestones/  (pagine 2 mesi … 5 anni, riviste nel 2026)
   Sono cose che la maggior parte dei bambini fa ENTRO quell'età. Traduzione in italiano
   fedele all'originale, con qualche esempio accorciato.
   Se a quell'età una tappa non c'è ancora, la CDC consiglia di parlarne con il pediatra.
   ========================================================= */
'use strict';

const MILESTONE_SOURCE = { label: 'CDC · Learn the Signs. Act Early.', url: 'https://www.cdc.gov/act-early/milestones/' };

/* m = età in mesi del controllo; a = area: soc (sociale/emotivo), lin (linguaggio), cog (cognitivo), mot (movimento) */
const MILESTONE_GROUPS = [
  { m: 2, items: [
    ['soc', 'Si calma quando gli parli o lo prendi in braccio'],
    ['soc', 'Ti guarda in viso'],
    ['soc', 'Sembra contento di vederti quando ti avvicini'],
    ['soc', 'Sorride quando gli parli o gli sorridi'],
    ['lin', 'Fa versi diversi dal pianto'],
    ['lin', 'Reagisce ai rumori forti'],
    ['cog', 'Ti segue con lo sguardo mentre ti muovi'],
    ['cog', 'Guarda un giocattolo per qualche secondo'],
    ['mot', 'A pancia in giù tiene su la testa'],
    ['mot', 'Muove entrambe le braccia e le gambe'],
    ['mot', 'Apre le mani per brevi momenti']
  ]},
  { m: 4, items: [
    ['soc', 'Sorride da solo per attirare la tua attenzione'],
    ['soc', 'Ridacchia (non ancora una risata piena) quando provi a farlo ridere'],
    ['soc', 'Ti guarda, si muove o fa versi per avere la tua attenzione'],
    ['lin', 'Fa vocalizzi come «oooo», «aahh»'],
    ['lin', 'Ti risponde con dei versi quando gli parli'],
    ['lin', 'Gira la testa verso la tua voce'],
    ['cog', 'Se ha fame apre la bocca quando vede il seno o il biberon'],
    ['cog', 'Si guarda le mani con interesse'],
    ['mot', 'In braccio tiene la testa ferma senza sostegno'],
    ['mot', 'Tiene un giocattolo se glielo metti in mano'],
    ['mot', 'Muove il braccio per colpire i giocattoli'],
    ['mot', 'Porta le mani alla bocca'],
    ['mot', 'A pancia in giù si solleva su gomiti e avambracci']
  ]},
  { m: 6, items: [
    ['soc', 'Riconosce le persone di famiglia'],
    ['soc', 'Gli piace guardarsi allo specchio'],
    ['soc', 'Ride'],
    ['lin', 'Fa versi a turno con te'],
    ['lin', 'Fa le pernacchie (lingua fuori e soffia)'],
    ['lin', 'Fa gridolini'],
    ['cog', 'Mette le cose in bocca per esplorarle'],
    ['cog', 'Allunga la mano per prendere un giocattolo che vuole'],
    ['cog', 'Chiude le labbra per dire che non vuole altro cibo'],
    ['mot', 'Si gira da pancia in giù a pancia in su'],
    ['mot', 'A pancia in giù si spinge su a braccia tese'],
    ['mot', 'Da seduto si appoggia sulle mani per sostenersi']
  ]},
  { m: 9, items: [
    ['soc', 'È timido, appiccicoso o impaurito con gli estranei'],
    ['soc', 'Mostra diverse espressioni: felice, triste, arrabbiato, sorpreso'],
    ['soc', 'Si gira quando lo chiami per nome'],
    ['soc', 'Reagisce quando te ne vai (ti guarda, ti cerca o piange)'],
    ['soc', 'Sorride o ride quando giocate a cucù'],
    ['lin', 'Fa tanti suoni diversi come «mamamama» e «babababa»'],
    ['lin', 'Alza le braccia per farsi prendere in braccio'],
    ['cog', 'Cerca gli oggetti caduti fuori dalla sua vista'],
    ['cog', 'Batte due oggetti tra loro'],
    ['mot', 'Si mette seduto da solo'],
    ['mot', 'Passa le cose da una mano all\'altra'],
    ['mot', 'Usa le dita per «rastrellare» il cibo verso di sé'],
    ['mot', 'Sta seduto senza appoggio']
  ]},
  { m: 12, items: [
    ['soc', 'Fa giochi con te, come «batti le manine»'],
    ['lin', 'Fa «ciao ciao» con la mano'],
    ['lin', 'Chiama un genitore «mamma», «papà» o con un altro nome speciale'],
    ['lin', 'Capisce il «no» (si ferma o fa una pausa quando lo dici)'],
    ['cog', 'Mette qualcosa in un contenitore, come un cubo in una tazza'],
    ['cog', 'Cerca le cose che ti vede nascondere, come un gioco sotto una coperta'],
    ['mot', 'Si tira su in piedi'],
    ['mot', 'Cammina tenendosi ai mobili'],
    ['mot', 'Beve da un bicchiere senza coperchio, se glielo tieni tu'],
    ['mot', 'Prende le cose tra pollice e indice, come piccoli pezzi di cibo']
  ]},
  { m: 15, items: [
    ['soc', 'Copia gli altri bambini mentre gioca'],
    ['soc', 'Ti mostra un oggetto che gli piace'],
    ['soc', 'Batte le mani quando è contento'],
    ['soc', 'Abbraccia un peluche o un altro gioco'],
    ['soc', 'Ti dimostra affetto (abbracci, coccole o baci)'],
    ['lin', 'Prova a dire una o due parole oltre a «mamma» e «papà»'],
    ['lin', 'Guarda un oggetto familiare quando lo nomini'],
    ['lin', 'Segue indicazioni date con un gesto e con le parole'],
    ['lin', 'Indica col dito per chiedere qualcosa o farsi aiutare'],
    ['cog', 'Prova a usare le cose nel modo giusto, come telefono, tazza o libro'],
    ['cog', 'Impila almeno due piccoli oggetti, come i cubi'],
    ['mot', 'Fa qualche passo da solo'],
    ['mot', 'Usa le dita per mangiare da solo un po\' di cibo']
  ]},
  { m: 18, items: [
    ['soc', 'Si allontana da te ma controlla che tu sia vicino'],
    ['soc', 'Indica per mostrarti qualcosa di interessante'],
    ['soc', 'Ti porge le mani per farsele lavare'],
    ['soc', 'Guarda qualche pagina di un libro con te'],
    ['soc', 'Ti aiuta a vestirlo infilando il braccio o alzando il piede'],
    ['lin', 'Prova a dire tre o più parole oltre a «mamma» e «papà»'],
    ['lin', 'Segue indicazioni semplici senza gesti, come «dammelo»'],
    ['cog', 'Ti imita nelle faccende, come spazzare'],
    ['cog', 'Gioca con i giocattoli in modo semplice, come spingere una macchinina'],
    ['mot', 'Cammina senza tenersi a niente e a nessuno'],
    ['mot', 'Scarabocchia'],
    ['mot', 'Beve da un bicchiere senza coperchio, a volte rovesciando'],
    ['mot', 'Mangia da solo con le dita'],
    ['mot', 'Prova a usare il cucchiaio'],
    ['mot', 'Sale e scende da divano o sedia senza aiuto']
  ]},
  { m: 24, items: [
    ['soc', 'Si accorge quando qualcuno si fa male o è triste'],
    ['soc', 'In una situazione nuova ti guarda in viso per capire come reagire'],
    ['lin', 'Indica le cose in un libro quando chiedi, come «dov\'è l\'orso?»'],
    ['lin', 'Dice almeno due parole insieme, come «ancora latte»'],
    ['lin', 'Indica almeno due parti del corpo quando glielo chiedi'],
    ['lin', 'Usa altri gesti oltre a salutare e indicare, come mandare un bacio o fare sì con la testa'],
    ['cog', 'Tiene una cosa in una mano e usa l\'altra, come togliere il coperchio a un barattolo'],
    ['cog', 'Prova a usare interruttori, manopole o pulsanti di un gioco'],
    ['cog', 'Gioca con più giocattoli insieme, come cibo finto su un piattino'],
    ['mot', 'Calcia una palla'],
    ['mot', 'Corre'],
    ['mot', 'Sale qualche gradino camminando (non a carponi), con o senza aiuto'],
    ['mot', 'Mangia con il cucchiaio']
  ]},
  { m: 30, items: [
    ['soc', 'Gioca accanto agli altri bambini e a volte con loro'],
    ['soc', 'Ti mostra cosa sa fare dicendo «guarda!»'],
    ['soc', 'Segue semplici routine, come aiutare a mettere in ordine i giochi'],
    ['lin', 'Dice circa 50 parole'],
    ['lin', 'Dice due o più parole insieme con un verbo, come «cane corre»'],
    ['lin', 'Nomina le cose in un libro quando indichi e chiedi «cos\'è?»'],
    ['lin', 'Usa parole come «io», «me» o «noi»'],
    ['cog', 'Usa gli oggetti per fare finta, come dare da mangiare un cubo a una bambola'],
    ['cog', 'Risolve piccoli problemi, come salire su uno sgabello per arrivare a qualcosa'],
    ['cog', 'Segue istruzioni in due passi, come «metti giù il gioco e chiudi la porta»'],
    ['cog', 'Conosce almeno un colore, come indicare il pastello rosso quando chiedi'],
    ['mot', 'Usa le mani per girare, come maniglie o tappi da svitare'],
    ['mot', 'Si toglie da solo qualche vestito, come pantaloni larghi o giacca aperta'],
    ['mot', 'Salta staccando entrambi i piedi da terra'],
    ['mot', 'Gira le pagine di un libro una alla volta']
  ]},
  { m: 36, items: [
    ['soc', 'Si calma entro 10 minuti da quando lo lasci, per esempio al nido'],
    ['soc', 'Nota gli altri bambini e si unisce a loro per giocare'],
    ['lin', 'Fa conversazione con te con almeno due scambi botta e risposta'],
    ['lin', 'Fa domande con «chi», «cosa», «dove» o «perché»'],
    ['lin', 'Dice cosa succede in una figura quando glielo chiedi, come «corre» o «mangia»'],
    ['lin', 'Dice il suo nome se glielo chiedi'],
    ['lin', 'Parla in modo che gli altri lo capiscano quasi sempre'],
    ['cog', 'Disegna un cerchio se gli mostri come'],
    ['cog', 'Non tocca le cose calde, come i fornelli, quando lo avverti'],
    ['mot', 'Infila oggetti, come perline grandi o maccheroni'],
    ['mot', 'Si mette da solo qualche vestito, come pantaloni larghi o giacca'],
    ['mot', 'Usa la forchetta']
  ]},
  { m: 48, items: [
    ['soc', 'Gioca a fare finta di essere qualcos\'altro (maestra, supereroe, cane)'],
    ['soc', 'Chiede di andare a giocare con altri bambini se non ce ne sono'],
    ['soc', 'Consola chi si è fatto male o è triste, per esempio abbracciandolo'],
    ['soc', 'Evita i pericoli, come saltare da posti alti al parco giochi'],
    ['soc', 'Gli piace «aiutare»'],
    ['soc', 'Cambia comportamento in base al posto in cui si trova (biblioteca, parco…)'],
    ['lin', 'Dice frasi di quattro o più parole'],
    ['lin', 'Dice qualche parola di una canzone, una storia o una filastrocca'],
    ['lin', 'Racconta almeno una cosa successa durante la giornata'],
    ['lin', 'Risponde a domande semplici come «a cosa serve un cappotto?»'],
    ['cog', 'Nomina qualche colore'],
    ['cog', 'Dice cosa succede dopo in una storia che conosce bene'],
    ['cog', 'Disegna una persona con tre o più parti del corpo'],
    ['mot', 'Prende al volo una palla grande quasi sempre'],
    ['mot', 'Si serve da solo il cibo o versa l\'acqua, con un adulto vicino'],
    ['mot', 'Sbottona qualche bottone'],
    ['mot', 'Tiene pastello o matita tra dita e pollice (non nel pugno)']
  ]},
  { m: 60, items: [
    ['soc', 'Rispetta le regole o i turni quando gioca con altri bambini'],
    ['soc', 'Canta, balla o recita per te'],
    ['soc', 'Fa piccoli lavori di casa, come abbinare i calzini o sparecchiare'],
    ['lin', 'Racconta una storia sentita o inventata con almeno due avvenimenti'],
    ['lin', 'Risponde a domande semplici su un libro o una storia appena letta'],
    ['lin', 'Porta avanti una conversazione con più di tre scambi'],
    ['lin', 'Usa o riconosce rime semplici (gatto-matto, palla-gialla)'],
    ['cog', 'Conta fino a 10'],
    ['cog', 'Riconosce alcuni numeri tra 1 e 5 quando li indichi'],
    ['cog', 'Usa parole sul tempo, come «ieri», «domani», «mattina» o «notte»'],
    ['cog', 'Resta concentrato 5-10 minuti in un\'attività, come una storia o un lavoretto (gli schermi non contano)'],
    ['cog', 'Scrive alcune lettere del suo nome'],
    ['cog', 'Riconosce alcune lettere quando le indichi'],
    ['mot', 'Abbottona qualche bottone'],
    ['mot', 'Salta su un piede solo']
  ]}
];

const MILESTONE_AREAS = { soc: 'relazioni', lin: 'linguaggio', cog: 'pensiero', mot: 'movimento' };

/* id stabile per ogni tappa: ms_<mesi>_<n> */
const MILESTONES = [];
MILESTONE_GROUPS.forEach(g => g.items.forEach((it, i) => MILESTONES.push({ id: `ms_${g.m}_${i + 1}`, m: g.m, area: it[0], text: it[1] })));

function milestoneAgeLabel(m) {
  if (m < 24) return m + ' mesi';
  if (m === 30) return '2 anni e mezzo';
  return (m / 12) + ' anni';
}

/* età in mesi (con decimali): corretta se prematuro e sotto i 2 anni, come nel sonno */
function milestoneAgeMonths(child) {
  const real = ageOf(child.birth_date);
  if (real.isNegative) return -1;
  let days = real.totalDays;
  if (child.due_date && real.totalDays < 730) {
    const c = correctedAge(child.birth_date, child.due_date);
    if (c) days = Math.max(0, c.totalDays);
  }
  return days / 30.4375;
}

function milestoneDoneEvent(childId, id) {
  return eventsForChild(childId).find(e => e.kind === 'milestone' && e.data && e.data.mid === id) || null;
}

/* Le tappe da mostrare: l'ultimo controllo già passato + il prossimo.
   Quelle segnate «Fatto» spariscono. */
function currentMilestoneGroups(child) {
  const m = milestoneAgeMonths(child);
  if (m < 0) return [];
  const ages = MILESTONE_GROUPS.map(g => g.m);
  const past = ages.filter(a => a <= m);
  const next = ages.find(a => a > m);
  const show = [];
  if (past.length) show.push(past[past.length - 1]);
  if (next != null) show.push(next);
  return show.map(age => ({
    m: age,
    passed: age <= m,
    items: MILESTONES.filter(x => x.m === age && !milestoneDoneEvent(child.id, x.id))
  })).filter(g => g.items.length);
}

function renderMilestonesHome(child) {
  const groups = currentMilestoneGroups(child);
  if (!groups.length) return '';
  let h = '';
  groups.forEach(g => {
    h += `<div class="ms-group">
      <div class="ms-group-head">${g.passed ? 'tappe dei ' : 'verso i '}${escapeHtml(milestoneAgeLabel(g.m))}</div>`;
    const open = !!(window.__msOpen || {})[g.m];
    const shown = open ? g.items : g.items.slice(0, 3);
    shown.forEach(x => {
      h += `<div class="ms-row">
        <span class="ms-area">${escapeHtml(MILESTONE_AREAS[x.area])}</span>
        <span class="ms-text">${escapeHtml(x.text)}</span>
        <button class="ms-done" onclick="markMilestoneDone('${x.id}')">Fatto</button>
      </div>`;
    });
    if (g.items.length > shown.length) {
      h += `<button class="ms-more" onclick="toggleMilestoneGroup(${g.m})">altre ${g.items.length - shown.length} tappe ›</button>`;
    } else if (open && g.items.length > 3) {
      h += `<button class="ms-more" onclick="toggleMilestoneGroup(${g.m})">mostra meno</button>`;
    }
    h += `</div>`;
  });
  h += `<div class="ms-src">Tocca «Fatto» per quello che fa già: sparisce e resta segnato. Sono cose che la maggior parte dei bambini fa entro quell'età; se a quell'età qualcosa manca ancora, parlane con il pediatra. Fonte: <a href="${MILESTONE_SOURCE.url}" target="_blank" rel="noopener">${escapeHtml(MILESTONE_SOURCE.label)}</a></div>`;
  return h;
}

function toggleMilestoneGroup(m) {
  window.__msOpen = window.__msOpen || {};
  window.__msOpen[m] = !window.__msOpen[m];
  renderHome();
}

function markMilestoneDone(id) {
  const child = getActiveChild();
  if (!child || milestoneDoneEvent(child.id, id)) return;
  const ev = { id: uid(), child_id: child.id, kind: 'milestone', ts: Date.now(), data: { mid: id } };
  DATA.events.push(ev);
  saveData();
  syncPushEvent(ev);
  renderHome();
  toastUndo('Segnato come fatto', () => {
    DATA.events = DATA.events.filter(e => e.id !== ev.id);
    saveData();
    syncDeleteEvent(ev.child_id, ev.id, ev.kind);
    renderHome();
  });
}

/* Schede «in questo periodo» chiuse con «Fatto» */
function phaseDismissed(childId, phaseId) {
  return eventsForChild(childId).some(e => e.kind === 'phase_done' && e.data && e.data.phaseId === phaseId);
}
function markPhaseDone(phaseId) {
  const child = getActiveChild();
  if (!child || phaseDismissed(child.id, phaseId)) return;
  const ev = { id: uid(), child_id: child.id, kind: 'phase_done', ts: Date.now(), data: { phaseId } };
  DATA.events.push(ev);
  saveData();
  syncPushEvent(ev);
  closeSheet();
  renderHome();
  toastUndo('Scheda nascosta', () => {
    DATA.events = DATA.events.filter(e => e.id !== ev.id);
    saveData();
    syncDeleteEvent(ev.child_id, ev.id, ev.kind);
    renderHome();
  });
}
