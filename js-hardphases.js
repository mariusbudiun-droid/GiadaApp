/* KIN · Fasi difficili e regressioni (Home, insieme alle tappe)
   Età indicative, prese dalle fonti pediatriche citate in ogni scheda.
   Con «Passata» la scheda sparisce per quel figlio (kind phase_done, phaseId hard_<id>).
   ========================================================= */
'use strict';

const HARD_SOURCES = {
msd:['Manuale MSD, ansia da separazione e da estranei (2025)','https://www.msdmanuals.com/it/casa/problemi-di-salute-dei-bambini/sintomi-nei-lattanti-e-nei-bambini/ansia-da-separazione-e-ansia-da-estranei'],
msdc:['Manuale MSD, coliche (2025)','https://www.msdmanuals.com/it/casa/problemi-di-salute-dei-bambini/sintomi-nei-lattanti-e-nei-bambini/colica'],
opbg:['Ospedale Bambino Gesù, pianto nel periodo neonatale (2024)','https://www.ospedalebambinogesu.it/pianto-nel-periodo-neonatale-80531/'],
uppa:['Uppa, pianto del neonato (2022)','https://www.uppa.it/il-pianto-del-neonato/'],
aapcalm:['Pediatri americani (AAP), calmare il bambino (2022)','https://www.healthychildren.org/English/ages-stages/baby/crying-colic/Pages/Calming-A-Fussy-Baby.aspx'],
aapemo:['Pediatri americani (AAP), sviluppo emotivo 8-12 mesi (2026)','https://www.healthychildren.org/English/ages-stages/baby/pages/emotional-and-social-development-8-12-months.aspx'],
aappicky:['Pediatri americani (AAP), bambini selettivi a tavola (2026)','https://healthychildren.org/English/ages-stages/toddler/nutrition/Pages/Picky-Eaters.aspx?form=HealthyChildren'],
aapsib:['Pediatri americani (AAP), arrivo di un fratellino (2026)','https://healthychildren.org/English/ages-stages/prenatal/Pages/Preparing-Your-Family-for-a-New-Baby.aspx'],
cc:['Cleveland Clinic, sonno a 4 mesi (2022)','https://health.clevelandclinic.org/the-4-month-sleep-regression-what-parents-need-to-know'],
hp:['HealthPartners, regressioni del sonno (2026)','https://www.healthpartners.com/blog/baby-sleep-regressions/'],
phx:["Phoenix Children's, sonno 18-24 mesi (2022)",'https://www.phoenixchildrens.org/blog/2022/05/managing-sleep-regression-infants-and-toddlers'],
lll:['La Leche League UK, cosa succede a 4 mesi (2020)','https://laleche.org.uk/what-happens-at-four-months/'],
aba:['Australian Breastfeeding Association, bambino distratto','https://www.breastfeeding.asn.au/resources/distractible-baby'],
strike:['NHS Cambridgeshire, rifiuto improvviso del seno (2023)','https://cambspborochildrenshealth.nhs.uk/feeding-and-eating/breastfeeding/sudden-breast-refusal-and-nursing-strikes/'],
nhssep:['NHS, ansia da separazione (2026)','https://www.nhs.uk/baby/babys-development/behaviour/separation-anxiety/'],
nhstan:['NHS, capricci (2022)','https://www.nhs.uk/baby/babys-development/behaviour/temper-tantrums/'],
medl:['MedlinePlus, capricci (2025)','https://medlineplus.gov/ency/article/001922.htm'],
nhsnt:['NHS, terrori notturni e incubi (2025)','https://www.nhs.uk/conditions/night-terrors/'],
hse:['Servizio sanitario irlandese (HSE), incubi e terrori (2026)','https://www.hse.ie/babies-children/sleep/childrens-nightmares-and-night-terrors/'],
rcnt:['Raising Children Network, terrori notturni (2026)','https://raisingchildren.net.au/preschoolers/sleep/nightmares-night-terrors-sleepwalking/night-terrors'],
rcsep:['Raising Children Network, ansia da separazione (2025)','https://raisingchildren.net.au/babies/behaviour/common-concerns/separation-anxiety'],
rcdad:['Raising Children Network, 10 consigli per i papà (2026)','https://raisingchildren.net.au/grown-ups/fathers/early-days/new-dads-10-tips'],
nhsdad:['NHS Wolverhampton, papà e neonati','https://healthychild.royalwolverhampton.nhs.uk/0-4-years/my-new-baby/dads-and-new-babies'],
adv:['Advocate Health Care, quando preferisce un genitore (2024)','https://ahchealthenews.com/?p=109737'],
stud1:['Studio su 50 bambini e i due genitori, Social Sciences (2022)','https://www.mdpi.com/2076-0760/11/2/51'],
stud2:['Studio su chi cercano i bambini a 2 anni, Infant Behavior and Development (sintesi)','https://www.sciencedirect.com/science/article/abs/pii/S0163638312001117'],
tp:["Today's Parent, bambino che preferisce un genitore (parere di psicologa)",'https://www.todaysparent.com/family/parenting/what-to-do-when-your-child-prefers-one-parent-over-the-other/'],
today:['Today, genitore preferito (parere di psicologhe)','https://www.today.com/parents/favorite-parent-what-do-when-child-only-wants-one-parent-t179002'],
ztt:['Zero to Three, fratelli maggiori e neonato','https://www.zerotothree.org/resources/1798-when-is-he-going-back-in-your-belly-how-to-help-older-siblings-adjust-to-the-new-baby'],
bh:['Better Health Victoria, paure dei bambini (2012)','https://www.betterhealth.vic.gov.au/health/ConditionsAndTreatments/fear-and-anxiety-children'],
nid:['Governo Irlanda del Nord, prime settimane di scuola','https://nidirect.gov.uk/node/1148']};
/* a, b = finestra in mesi; ev = fase legata a un evento e non all'età.
   area = etichetta della riga; r = voci brevi: come si vede, durata, cosa fare, cosa evitare, pediatra.
   [f|m] = testo per femmina | maschio */
const HARD_PHASES = [
{id:'pianto',dur:'Finisce di solito entro 3-4 mesi di età',area:'pianto',t:'Pianto serale (coliche)',a:.5,b:4,eta:'da 2-3 settimane a 3-4 mesi',
r:['Piange forte per ore, spesso di sera, senza una causa chiara.','Picco verso le 6 settimane, finisce entro 3-4 mesi.','Contatto, dondolio, rumore bianco, darsi il cambio.','Mai scuoterlo. Non sovralimentarlo per calmarlo.','Febbre, vomito, sangue nelle feci, pianto tutto il giorno.'],
come:['Pianto intenso più o meno alla stessa ora, che alterna a periodi in cui sta bene.','Di solito mangia e cresce regolarmente.'],
fare:['Controlla prima fame, pannolino, caldo o freddo.','Tienilo in braccio, cullalo, prova il rumore bianco o una passeggiata.','Se sei allo stremo, mettilo al sicuro nella culla, esci 10-15 minuti e poi torna.'],
no:['Scuoterlo, mai e per nessun motivo.','Dargli da mangiare in più solo per farlo smettere.','Cambiare latte senza il parere del pediatra.'],
ped:'Subito se ha febbre oltre 38 °C, vomito verde, a getto o con sangue, sangue o muco nelle feci, respiro difficile, è molto fiacco, cresce poco o piange tutto il giorno. Sentilo anche se nulla lo consola.',
s:['opbg','msdc','aapcalm']},
{id:'sonno4',dur:'Dura spesso 1-2 settimane, a volte di più',area:'sonno',t:'Regressione del sonno dei 4 mesi',a:3,b:6,eta:'intorno ai 4 mesi',
r:['Si sveglia di più, fa pisolini corti, fatica ad addormentarsi.','Spesso 1-2 settimane, a volte di più.','Stessa routine ogni sera, posarlo assonnato.','Schermi e giochi movimentati prima di dormire.','Se non passa, o ha febbre, dolore o altri sintomi.'],
come:['Risvegli improvvisamente più frequenti.','Più irritabile, pisolini più brevi.','Alcuni bambini la saltano del tutto.'],
fare:['Tieni la stessa routine: bagnetto, poppata, coccole, luce bassa.','Fallo mangiare bene di giorno.','Posalo assonnato ma ancora sveglio, a pancia in su.','Di notte aspetta un minuto o due: a volte si riaddormenta. Poi luce bassa e poche parole.'],
no:['Schermi o giochi vivaci prima della nanna.','Anticipare pappe o farine per farlo dormire: non ci sono prove che aiuti.'],
ped:'Se il sonno non si riassesta, se ci sono febbre, dolore o altri sintomi, o se i risvegli vi impediscono di prendervi cura di lui o di voi.',
s:['cc','hp','lll']},
{id:'pasti4',dur:'Dura un paio di settimane, a volte di più',area:'pasti',t:'Si distrae mentre mangia',a:3,b:6,eta:'tra 3 e 6 mesi',
r:['Si stacca, si gira a ogni rumore, fa poppate brevi.','Un paio di settimane, a volte di più. Può tornare a 8-10 mesi.','Stanza tranquilla, poppate prima dei sonni.','Giudicare da una sola poppata.','Se rifiuta di mangiare, bagna meno pannolini o cresce poco.'],
come:['Si attacca, si stacca, sorride e ricomincia.','Può mangiare di più di notte per compensare.','A volte un bambino allattato rifiuta il seno all\'improvviso: di solito dura 2-4 giorni.'],
fare:['Offri il latte in una stanza silenziosa e in penombra.','Sfrutta i momenti in cui è assonnato.','Guarda quanto mangia in 24 ore, non in una poppata.'],
no:['Pensare che voglia svezzarsi: sotto l\'anno è molto improbabile.','Iniziare le pappe solo per questo.'],
ped:'Se rifiuta più poppate di seguito, bagna meno pannolini, è fiacco, ha febbre o non cresce. Un rifiuto improvviso può dipendere da mal d\'orecchio o mughetto.',
s:['lll','aba','strike']},
{id:'estranei',dur:'Passa di solito entro i 2 anni, a volte 3',area:'relazioni',t:'Ansia dell\'estraneo',a:6,b:24,eta:'da 6-9 mesi fino a circa 2 anni',
r:['Piange o si nasconde con chi non conosce, anche con i nonni.','Di solito passa entro i 2 anni, a volte 3.','Dargli tempo, tenerlo in braccio mentre conosce.','Passarlo subito in braccio ad altri.','Se è molto intensa o non si attenua.'],
come:['Prima sorrideva a tutti, ora si aggrappa.','Può trattare i nonni come sconosciuti.','Peggiora se la persona si avvicina in fretta.'],
fare:['Chiedi a chi arriva di avvicinarsi piano.','Resta con lui finché prende confidenza.','Con una persona nuova, passate prima del tempo insieme.'],
no:['Forzarlo a farsi prendere in braccio.','Dirgli che è timido o viziato: è una fase normale.'],
ped:'Se la paura è molto forte, dura a lungo o gli impedisce di stare con gli altri.',
s:['msd','aapemo','nhssep']},
{id:'separazione',dur:'Si attenua verso i 2 anni, a volte 3',area:'relazioni',t:'Ansia da separazione',a:6,b:36,eta:'da 6-9 mesi, più forte tra 10 e 18 mesi',
r:['Piange quando ti allontani, anche per poco.','Si attenua verso i 2 anni, a volte 3.','Saluto breve e sereno, cucù, distacchi brevi.','Sparire di nascosto o allungare i saluti.','Se dopo i 2-3 anni blocca nido, gioco o sonno.'],
come:['Si aggrappa, protesta, ti segue.','Può svegliarsi di notte e cercarti.','È peggio quando è stanco, affamato o malato.'],
fare:['Giocate a cucù: impara che chi va via torna.','Esci quando ha mangiato e riposato.','Saluta con un sorriso, di\' quando torni e vai.','Comincia con assenze brevi e una persona che conosce.','Lascia un oggetto che lo conforta, se è sveglio e con un adulto.'],
no:['Andartene senza salutare.','Tornare indietro a ogni pianto.','Rinunciare a ogni distacco.','Prenderlo in giro perché vuole la mamma.'],
ped:'Se il disagio è molto forte, dura a lungo dopo che sei uscito, o dopo i 2-3 anni gli impedisce di andare al nido o di giocare.',
s:['aapemo','msd','nhssep','rcsep']},
{id:'papa',dur:'Va a periodi, durata non indicata dalle fonti',area:'relazioni',t:'Rifiuta il papà e vuole la mamma',a:0,b:60,eta:'soprattutto tra 9 mesi e 5 anni',
r:['Piange in braccio al papà e si calma con la mamma. Preferire un genitore è molto comune.','Va a periodi e il preferito può cambiare. Le fonti non danno una durata.','Restare calmi, dividersi le routine, ogni giorno tempo da solo con il papà.','Prenderla sul personale o cedere sempre alla preferenza.','Se non lo consola nessuno o il pianto è diverso dal solito.'],
come:['Quando è turbato cerca più spesso la mamma o chi lo accudisce di più. Quando è sereno, negli studi questa preferenza non si vede.','Può dipendere dall\'allattamento o da chi passa più tempo con lui.','In uno studio su 50 bambini di 10-19 mesi, quelli un po\' turbati cercavano di più la mamma, ma il legame con il papà non era meno sicuro.','Non misura l\'affetto né quanto sei bravo.'],
ora:['Controlla fame, pannolino, sonno, caldo o freddo, malessere.','Tienilo contro il petto e parla piano: sente il tuo cuore e la tua voce.','Cammina, dondola, cambia stanza. Dagli qualche minuto con lo stesso gesto.','Se ha fame ed è allattato, portalo alla mamma: non è una sconfitta.','Se sei al limite, passalo a qualcuno o posalo nella culla a pancia in su, allontanati 10-15 minuti e poi torna. Non scuoterlo mai.'],
fare:['Il papà ha un compito fisso ogni giorno: bagnetto, passeggiata o nanna.','State da soli voi due quando ha mangiato e riposato.','Fai a modo tuo: non devi copiare la mamma.'],
altro:['Ti dà il bambino quando è tranquillo, non solo quando piange.','Se va tutto bene, ti lascia provare prima di intervenire.','Quando esce, saluta: non sparisce.'],
no:['Ridarlo sempre alla mamma al primo lamento.','Lasciarlo piangere a lungo per abituarlo a te.','Farne una gara o discuterne davanti a lui.'],
ped:'Se non lo consola nessuno, il pianto è diverso dal solito, o ci sono febbre, vomito, respiro difficile o poco appetito. Se sei tu a sentirti giù o molto irritabile, parlane con il tuo medico.',
s:['adv','tp','today','stud1','stud2','msd','rcdad','nhsdad','aapcalm']},
{id:'sonno8',dur:'Dura da pochi giorni ad alcune settimane',area:'sonno',t:'Regressione del sonno tra 8 e 12 mesi',a:8,b:13,eta:'intorno a 8 e 12 mesi',
r:['Torna a svegliarsi e ti cerca.','Da pochi giorni ad alcune settimane.','Stessa routine, rassicurarlo con poche parole.','Cambiare tutte le abitudini in una notte.','Se ha dolore, febbre o non migliora.'],
come:['Protesta quando esci dalla stanza.','Si esercita ad alzarsi o gattonare nel lettino.','Può coincidere con l\'ansia da separazione.'],
fare:['Tieni una routine di 30-45 minuti con luci basse.','Aspetta un minuto o due, poi rassicuralo nel lettino.','Di giorno fagli provare le nuove abilità.'],
no:['Accendere luci o iniziare a giocare.','Cambiare insieme stanza, orari e modo di addormentarlo.'],
ped:'Se ci sono febbre, dolore o malessere, o se i risvegli vi sfiniscono.',
s:['hp','aapemo']},
{id:'pasti1',dur:'Va a periodi, anche di settimane',area:'pasti',t:'Mangia poco e solo alcune cose',a:12,b:36,eta:'tra 1 e 3 anni',
r:['Rifiuta cibi nuovi o quelli che ieri amava.','Va a periodi, anche di settimane.','Riproporre senza insistere, mangiare insieme.','Forzare, punire, premiare con i dolci.','Se perde peso, non cresce o scarta interi gruppi di cibi.'],
come:['Per settimane vuole solo uno o due cibi.','Ha meno fame: dopo il primo anno cresce più piano.'],
fare:['Metti in tavola almeno una cosa che gli piace.','Riproponi in piccole quantità: possono servire 10 o più assaggi.','Orari regolari, pochi spuntini, niente schermi.','Fallo scegliere e aiutare in cucina.'],
no:['Fare pressione o punirlo se non mangia.','Preparare ogni volta un piatto diverso.','Promettere il dolce.'],
ped:'Se temi che non riceva abbastanza nutrienti, perde peso, cresce poco, tossisce o vomita spesso mangiando.',
s:['aappicky']},
{id:'capricci',dur:'Calano molto dopo i 4 anni',area:'emozioni',t:'Capricci e crisi di rabbia',a:12,b:60,eta:'da 12-18 mesi, molto meno dopo i 4 anni',
r:['Urla, si butta a terra, a volte morde o picchia.','Calano quando parla meglio, rari dopo i 5 anni.','Restare calmi, al sicuro, dare un nome alla rabbia.','Urlare, cedere, alzare le mani.','Se si fa male, trattiene il fiato o peggiora dopo i 5 anni.'],
come:['Arrivano più spesso con fame, stanchezza o gelosia.','Vuole una cosa e non riesce a dirla.'],
fare:['Distrailo appena vedi che sta per iniziare.','Resta vicino e calmo finché passa.','Dai scelte vere, piccole: questa o quella.','Tieni regolari pasti e sonno.'],
no:['Gridare o picchiare.','Cedere per farlo smettere.','Comprare la calma con i dolci.'],
ped:'Se fa male a sé o agli altri, trattiene il fiato fino a svenire, le crisi aumentano dopo i 5 anni o senti di perdere il controllo tu.',
s:['nhstan','medl']},
{id:'sonno18',dur:'Dura di solito 2-4 settimane',area:'sonno',t:'Regressione del sonno dei 18-24 mesi',a:18,b:24,eta:'tra 18 e 24 mesi',
r:['Non vuole andare a letto, chiama, si sveglia.','Di solito 2-4 settimane.','Routine costante, un pupazzo, calma.','Aggiungere schermi alla sera.','Se dura più di un mese o c\'è febbre.'],
come:['Protesta quando si spegne la luce o esci.','Possono comparire paura del buio e primi incubi.'],
fare:['Tieni gli stessi passi ogni sera.','Offri un oggetto che lo conforta.','Rassicuralo con poche parole.'],
no:['Usare TV o tablet per addormentarlo.','Cambiare la routine a ogni protesta.'],
ped:'Se dura più di un mese, ha febbre, dolore all\'orecchio, o russa forte.',
s:['phx','hp']},
{id:'fratellino',dur:'Spesso passa presto, durata non indicata dalle fonti',area:'famiglia',t:'Torna piccol[a|o] dopo l\'arrivo del fratellino',ev:'sib',eta:'soprattutto 2-4 anni, legata alla nascita',
r:['Parla da piccol[a|o], vuole il biberon, qualche pipì addosso.','Nessuna durata precisa: spesso passa presto.','Tempo solo per [lei|lui], coinvolger[la|lo], lodar[la|lo].','Dirle «ormai sei grande» o punir[la|lo].','Se dura, soffre molto o ha bruciore o dolore a fare pipì.'],
come:['Chiede attenzioni e cure da neonato.','Dopo i 5 anni è più raro, ma può pesarle l\'attenzione data al piccolo.'],
fare:['Ritaglia ogni giorno un momento solo vostro.','Tien[ila|ilo] accanto mentre date da mangiare al fratellino.','Rispondi al bisogno, senza dare peso alla vocina.','Pulisci gli incidenti con calma.'],
no:['Pretendere che faccia la grande.','Mostrare delusione o punir[la|lo] per la pipì.'],
ped:'Se era asciutt[a|o] e ricomincia a bagnarsi spesso, ha dolore, beve molto, oppure è triste o cambiat[a|o] per settimane.',
s:['aapsib','ztt']},
{id:'notte',dur:'Terrore: 5-15 minuti, a volte 30. Tornano per settimane o mesi',area:'sonno',t:'Incubi e terrori notturni',a:24,b:96,eta:'terrori soprattutto 3-8 anni, incubi a tutte le età',
r:['Urla nel sonno e non ti riconosce, oppure si sveglia spaventat[a|o].','Un terrore dura circa 5-15 minuti, a volte 30. Gli episodi possono tornare per settimane o mesi.','Terrore: vegliare. Incubo: consolare.','Svegliar[la|lo] durante un terrore.','Se sono frequenti o i terrori iniziano dopo i 5 anni.'],
come:['Terrore: prime ore della notte, occhi aperti, al mattino non ricorda.','Incubo: verso mattina, si sveglia, ricorda e vuole conforto.'],
fare:['Terrore: resta vicino, evita che si faccia male, aspetta.','Incubo: abbracci[ala|alo], [dille|digli] che sei lì, parlatene il giorno dopo.','Routine regolare e sonno a sufficienza.'],
no:['Svegliar[la|lo] o trattener[la|lo] durante un terrore, se non rischia di farsi male.','TV o storie spaventose la sera.'],
ped:'Se gli episodi sono frequenti o violenti, iniziano dopo i 5 anni, gli incubi seguono un evento brutto, o russa e respira male.',
s:['nhsnt','rcnt','hse']},
{id:'paure',dur:'Va a periodi, durata non indicata dalle fonti',area:'emozioni',t:'Paura del buio e dei mostri',a:24,b:96,eta:'da 2-3 anni fino all\'età scolare',
r:['Teme il buio, i mostri, di restare sol[a|o].','Va a periodi. Le fonti non danno una durata.','Prendere sul serio la paura, lucina, piccoli passi.','Prender[la|lo] in giro o costringer[la|lo].','Se la paura limita gioco, sonno o scuola.'],
come:['Chiede compagnia per dormire o la luce accesa.','Alcune paure sono reali, altre inventate: per [lei|lui] contano uguale.'],
fare:['Fall[a|o] parlare della paura.','[Dalle|Dagli] controllo: una lampada che accende [lei|lui].','Un passo alla volta, con lodi per ogni tentativo.'],
no:['Ridicolizzar[la|lo].','Cercare i mostri sotto il letto: suggerisce che possano esserci.','Film e notizie non adatti alla sua età.'],
ped:'Se la paura interferisce con sonno, gioco o scuola, o [la|lo] vedi molto provat[a|o].',
s:['bh']},
{id:'scuola',dur:'Prime settimane, durata non indicata dalle fonti',area:'scuola',t:'Inizio della primaria',ev:'school',eta:'prime settimane di scuola, a circa 6 anni',
r:['Più stanc[a|o], irritabile, a volte torna piccol[a|o].','Prime settimane. Nessuna durata precisa.','Routine fissa, riposo, ascoltar[la|lo].','Riempire i pomeriggi di impegni.','Se resta triste, sta male ogni mattina o non dorme.'],
come:['Più oppositiv[a|o] o più chius[a|o] del solito.','Può preoccuparsi di farsi amici.'],
fare:['Lascia tempo per riposare dopo scuola.','Racconta prima cosa succederà nella giornata.','Favorisci gli incontri con i compagni.'],
no:['Fare un interrogatorio all\'uscita.','Minimizzare le sue preoccupazioni.'],
ped:'Parla prima con la maestra. Senti il pediatra se mal di pancia, tristezza o problemi di sonno continuano.',
s:['nid']}];
/* Schede di js-phases.js sostituite da queste: non si mostrano più in Home */
const HARD_REPLACED = ['inf_colic', 'child_emotions_tantrums', 'child_imagination_fears'];

function hardText(s, child) {
  return escapeHtml(s.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, f, m) => child && child.gender === 'F' ? f : m));
}

/* Mesi che mancano all'inizio e alla fine della fase; null se non riguarda questo figlio */
function hardPhaseSpan(child, f) {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const MONTH = 30.4375 * 86400000;
  const until = d => (d - now) / MONTH;
  const birth = parseDateStr(child.birth_date);
  if (f.ev === 'sib') {
    if (ageOf(child.birth_date).totalMonths > 84) return null;
    const last = DATA.children.map(c => parseDateStr(c.birth_date)).filter(b => b > birth && b <= now).sort((a, b) => b - a)[0];
    return last ? [until(last), until(last) + 12] : null;
  }
  if (f.ev === 'school') {
    const y = birth.getFullYear() + 6;
    return [until(new Date(y, 8, 1)), until(new Date(y, 11, 31))];
  }
  const m = milestoneAgeMonths(child);   // età corretta fino ai 2 anni, come le tappe
  return m < 0 ? null : [f.a - m, f.b - m];
}

function hardPhasesFor(child) {
  const ahead = ageOf(child.birth_date).totalDays < 730 ? 6 : 12;
  const all = HARD_PHASES.map(f => ({ f, s: hardPhaseSpan(child, f) }))
    .filter(x => x.s && !phaseDismissed(child.id, 'hard_' + x.f.id));
  return {
    now: all.filter(x => x.s[0] <= 0 && x.s[1] >= 0),
    next: all.filter(x => x.s[0] > 0 && x.s[0] <= ahead).sort((a, b) => a.s[0] - b.s[0])
  };
}

function hardRow(child, id, area, title, dur, right) {
  return `<div class="ms-row">
    <span class="ms-area">${escapeHtml(area)}</span>
    <button class="ms-text hp-open" onclick="openHardPhase('${id}')">${hardText(title, child)} <span class="hp-arrow">›</span><span class="hp-dur">${hardText(dur, child)}</span></button>
    ${right}
  </div>`;
}

/* Gruppo dentro il riquadro delle tappe, con le stesse righe */
function renderHardPhasesHome(child) {
  const { now, next } = hardPhasesFor(child);
  if (!now.length && !next.length) return '';
  let h = `<div class="ms-group"><div class="ms-group-head">fasi difficili possibili ora</div>`;
  now.forEach(x => {
    h += hardRow(child, x.f.id, x.f.area, x.f.t, x.f.dur, `<button class="ms-done" onclick="markPhaseDone('hard_${x.f.id}')">Passata</button>`);
  });
  if (next.length) {
    const open = !!window.__hardOpen;
    if (open) next.forEach(x => {
      const n = Math.max(1, Math.round(x.s[0]));
      h += hardRow(child, x.f.id, n === 1 ? 'tra circa un mese' : `tra circa ${n} mesi`, x.f.t, x.f.dur, '');
    });
    h += `<button class="ms-more" onclick="window.__hardOpen = !window.__hardOpen; renderHome()">${open ? 'mostra meno' : `${next.length} più avanti ›`}</button>`;
  }
  return h + `</div><div class="ms-src">Fasi difficili: età indicative, non tutti i bambini attraversano ogni fase. Tocca una riga per consigli e fonti.</div>`;
}

/* Scheda: prima le voci brevi, poi «più dettagli» */
function openHardPhase(id) {
  const child = getActiveChild();
  const f = HARD_PHASES.find(x => x.id === id);
  if (!f) return;
  const x = s => hardText(s, child);
  const ul = (a, tag = 'ul') => `<${tag} class="phase-list">${a.map(s => `<li>${x(s)}</li>`).join('')}</${tag}>`;
  const sec = (label, body) => `<div class="phase-section-label">${label}</div>${body}`;
  const p = s => `<div class="phase-section-body">${x(s)}</div>`;
  const flag = s => `<div class="phase-flag"><strong>Quando sentire il pediatra:</strong> ${x(s)}</div>`;
  const src = a => sec('fonti', `<ul class="phase-list hp-src">${a.map(k => `<li><a href="${HARD_SOURCES[k][1]}" target="_blank" rel="noopener">${escapeHtml(HARD_SOURCES[k][0])}</a></li>`).join('')}</ul>`);
  const h = sec('come si manifesta', p(f.r[0])) + sec('quanto dura', p(f.r[1])) + sec('cosa fare', p(f.r[2]))
      + sec('cosa evitare', p(f.r[3])) + flag(f.r[4])
      + `<details class="hp-more"><summary>più dettagli</summary>`
      + (f.ora ? sec('adesso, mentre piange', ul(f.ora, 'ol')) : '')
      + sec('come riconoscerla', ul(f.come)) + sec(f.ora ? 'ogni giorno' : 'cosa fare', ul(f.fare))
      + (f.altro ? sec('come aiuta la mamma', ul(f.altro)) : '') + sec('cosa evitare', ul(f.no))
      + flag(f.ped) + src(f.s) + `</details>`;
  document.getElementById('sheetTitle').innerHTML = x(f.t);
  document.getElementById('sheetSub').innerHTML = 'di solito: ' + x(f.eta);
  const body = document.getElementById('sheetBody');
  body.innerHTML = `<div class="phase-detail">${h}</div>`;
  body.scrollTop = 0;
  document.getElementById('sheetOverlay').classList.add('open');
  document.getElementById('sheet').classList.add('open');
}
