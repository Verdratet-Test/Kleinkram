{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const heute = new Date(); heute.setHours(0, 0, 0, 0);
const BRIEFE = beispielBriefe(heute);
BRIEFE.push({ id: 'eigen', name: 'Eigener Text', von: 'einfügen', text: 'Sie werden hiermit aufgefordert, die zur abschließenden Bearbeitung Ihres Antrags erforderlichen Einkommensnachweise bis spätestens zum ' + ENGINE.dmy(ENGINE.plusTage(heute, 15)) + ' nachzureichen. Bei ausbleibender Mitwirkung kann eine Versagung der beantragten Leistung erfolgen.' });
// Übungsbriefe mit festen Daten (Stand 13.12.2026)
for (const [id, name, von] of [['u01', 'Kindergeld bewilligt', 'Familienkasse'], ['u11', 'Antrag abgelehnt', 'Jobcenter'], ['u02', 'Nur Information', 'Krankenkasse'], ['u07', 'Anhörung Bußgeld', 'Bußgeldstelle']]) {
  const u = UEBUNG.find(x => x.id === id); if (u) BRIEFE.push({ id, name, von, text: u.text });
}
BRIEFE.splice(BRIEFE.length - 1, 0, { id: 'verneinung', name: 'Test: Verneinung', von: 'Stadtwerke', text: 'Stadtwerke Musterstadt GmbH\nKraftwerkstraße 1, 12345 Musterstadt\n\nKundennummer: SW-2026-1254\nMusterstadt, ' + ENGINE.dmy(ENGINE.plusTage(heute, -1)) + '\n\nZahlungserinnerung\n\nSehr geehrte Frau Demir,\n\nvielen Dank, Ihre Zahlung über 348,50 EUR ist am ' + ENGINE.dmy(ENGINE.plusTage(heute, -4)) + ' bei uns eingegangen. Unsere Zahlungserinnerung hat sich mit Ihrer Überweisung überschnitten.\n\nSie müssen den Betrag nicht erneut bezahlen.\n\nMit freundlichen Grüßen\nIhre Stadtwerke Musterstadt' });
const ABS = { de: 'Der Absender', tr: 'Gönderen', ar: 'المُرسِل', uk: 'Відправник', en: 'The sender' };
const AUFGABE = { mitwirkung: 'Unterlagen nachreichen', einladung: 'Termin beim Jobcenter', anhoerung: 'Anhörung beantworten', rueck: 'Rückforderung prüfen: Widerspruch oder zahlen', mahnung: 'Mahnung bezahlen', zahlung: 'Rechnung bezahlen', erinnerung: 'Steuererklärung abgeben', bewilligung: 'Bescheid prüfen und aufheben', ablehnung: 'Ablehnung prüfen, ggf. Widerspruch einlegen', information: 'Brief ablegen', unbekannt: 'Brief prüfen' };

let lang = LANGS.some(l => l.id === store.get('kk-bv-lang')) ? store.get('kk-bv-lang') : 'de';
let briefId = BRIEFE.some(b => b.id === store.get('kk-bv-brief')) ? store.get('kk-bv-brief') : 'mitwirkung';
let R = null, frage = null, antwortKey = null, rohText = '', entwurf = false;

const L = () => LANGS.find(l => l.id === lang);
const fmtD = (d, uhr) => new Intl.DateTimeFormat(L().loc, uhr ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
const fmtEUR = n => new Intl.NumberFormat(L().loc, { style: 'currency', currency: 'EUR' }).format(n);
const leftTxt = n => n > 0 ? UI[lang].left(n) : n === 0 ? UI[lang].today : UI[lang].over(-n);
const negiert = () => R.f.zahlung && R.f.zahlung.z !== 'ja';

function fill(t) {
  const u = UI[lang], f = R.f, miss = '(' + u.missing + ')';
  return t.replace(/\{(\w+)\}/g, (m, k) => {
    if (k === 'frist') return f.frist ? fmtD(f.frist.d) : miss;
    if (k === 'wfrist') return f.wfrist ? fmtD(f.wfrist.d) : miss;
    if (k === 'termin') return f.termin ? fmtD(f.termin.d, true) : miss;
    if (k === 'ort') return f.ort ? f.ort.text : miss;
    if (k === 'betrag') return f.betrag ? fmtEUR(f.betrag.wert) : miss;
    if (k === 'jahr') return f.jahr || miss;
    if (k === 'absender') return f.absender ? f.absender.text : ABS[lang];
    return m;
  });
}

// Fundstelle aus dem Brief in der gewählten Sprache darstellen
function capHtml(c) {
  return esc(c).replace(/⟦L?(\d+)⟧/g, (m, i) => {
    const t = R.tk[+i];
    const v = t.art === 'datum' ? fmtD(t.d) : t.art === 'betrag' ? fmtEUR(t.wert) : t.art === 'uhr' ? String(t.h).padStart(2, '0') + ':' + String(t.min).padStart(2, '0') : t.roh;
    return `<span class="tok">${esc(v)}</span>`;
  });
}
function fillMuster(tpl, caps) {
  tpl = tpl.replace(/\[([^\]]*)\]/g, (m, seg) => [...seg.matchAll(/\{(\d)\??\}/g)].every(x => caps[+x[1] - 1]) ? seg : '');
  return esc(tpl).replace(/\{\d\?\}/g, '').replace(/\{(\d)\}/g, (m, n) => capHtml(caps[n - 1] || ''));
}

function zeigeBrief(marks) {
  const t = R.text;
  const list = (marks || R.tk.filter(x => /datum|betrag|uhr|nummer/.test(x.art)).map(x => ({ s: x.s, e: x.e, c: 'tok' }))).slice().sort((a, b) => a.s - b.s);
  let h = '', p = 0;
  for (const m of list) { if (m.s < p) continue; h += esc(t.slice(p, m.s)) + (m.c === 'hl' ? '<mark id="hl">' : '<span class="tok">') + esc(t.slice(m.s, m.e)) + (m.c === 'hl' ? '</mark>' : '</span>'); p = m.e; }
  $('brief').innerHTML = h + esc(t.slice(p));
}
function zeigeStelle(s, e) {
  if (s == null) return;
  $('paper').classList.remove('edit');
  zeigeBrief([{ s, e, c: 'hl' }]);
  const m = $('hl'); if (m) m.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}

function renderChips() {
  $('beispiele').innerHTML = BRIEFE.map(b => `<button type="button" data-id="${b.id}" aria-pressed="${b.id === briefId}">${esc(b.name)}<small>${esc(b.von)}</small></button>`).join('');
  $('langs').innerHTML = LANGS.map(l => `<button type="button" data-l="${l.id}" lang="${l.id}" aria-pressed="${l.id === lang}">${esc(l.name)}</button>`).join('');
}

function analyse(text, typ) {
  rohText = text;
  R = ENGINE.analysieren(text, heute, typ);
  frage = null; antwortKey = null; entwurf = false;
  zeigeBrief();
  render();
}

function render() {
  const u = UI[lang], typ = TYPES[R.typ], b = typ[lang], f = R.f, dir = L().dir;
  for (const id of ['kopf', 'rest']) { $(id).dir = dir; $(id).lang = lang; }
  $('langs').dir = 'ltr';
  // Kopf mit Kennzahlen
  const facts = [];
  if (f.termin) facts.push({ k: u.termin, v: fmtD(f.termin.d, true), t: f.terminTage, src: f.termin });
  if (f.frist) facts.push({ k: u.frist, v: fmtD(f.frist.d), t: f.fristTage, src: f.frist, calc: f.frist.calc, unsicher: !!f.fristKandidaten });
  if (f.wfrist) facts.push({ k: u.wfrist, v: fmtD(f.wfrist.d), t: f.wfristTage, src: f.wfrist, calc: f.wfrist.calc });
  if (f.betrag) facts.push({ k: u.betrag, v: fmtEUR(f.betrag.wert), src: f.betrag, neg: negiert() });
  if (f.antrag) facts.push({ k: '', v: u.antrag[f.antrag.z], src: f.antrag });
  if (!facts.length) facts.push({ k: u.frist, v: u.missing });
  const hot = negiert() ? null : facts.find(x => x.t != null && !x.unsicher);
  const warn = negiert() ? `<div class="warn"><b>${esc(u.achtung)}:</b> ${esc(u.neg[f.zahlung.z])} <button class="link" type="button" id="warnShow">${esc(u.show)}</button></div>` : '';
  const kand = R.art.kandidaten && R.art.kandidaten.length ? `<div class="frage"><b>${esc(u.unsicher)}.</b> ${esc(u.welche)}<div class="opts">${R.art.kandidaten.map(k => `<button type="button" data-typ="${k}">${esc(TYPES[k][lang].name)}</button>`).join('')}<button type="button" data-typ="unbekannt">${esc(u.keins)}</button></div></div>` : '';
  const mehr = f.fristKandidaten ? `<div class="frage">${esc(u.mehrFristen)}<div class="opts">${f.fristKandidaten.map((k, i) => `<button type="button" data-fk="${i}">${esc(fmtD(k.d))}</button>`).join('')}</div></div>` : '';
  $('art').innerHTML = `<small lang="de" dir="ltr">${esc(f.absender ? f.absender.text : 'Absender unbekannt')} · ${esc(typ.label)}${f.datum ? ' · ' + ENGINE.dmy(f.datum.d) : ''}</small>
    <h2>${esc(b.name)}</h2>
    ${R.art.treffer.length ? `<div class="hits" lang="de" dir="ltr">${R.art.gewaehlt ? 'von Ihnen gewählt' : 'erkannt an:'} ${R.art.treffer.map(h => `<span>${esc(h.wort)}</span>`).join('')}</div>` : ''}
    ${kand}${warn}
    <div class="facts">${facts.map((x, i) => `<button type="button" class="fact${x === hot ? ' hot' : ''}" data-fact="${i}">${x.k ? `<b>${esc(x.k)}</b>` : ''}<strong${x.neg ? ' style="text-decoration:line-through"' : ''}>${esc(x.v)}</strong>${x.t != null ? `<em>${esc(leftTxt(x.t))}${x.calc ? ' · ' + esc(u.calc) : ''}${x.unsicher ? ' · ?' : ''}</em>` : ''}</button>`).join('')}</div>
    ${mehr}
    <div class="acts" lang="de" dir="ltr"><button type="button" data-act="aufgabe">Als Aufgabe übernehmen</button><button type="button" data-act="erinnerung">Erinnerung erstellen</button>${'speechSynthesis' in window ? `<button type="button" data-act="vorlesen">${esc(u.read)}</button>` : ''}</div>
    ${entwurf ? entwurfHtml() : ''}`;
  $('art').querySelectorAll('[data-fact]').forEach(el => { const x = facts[+el.dataset.fact]; el.onclick = () => { if (x.src) zeigeStelle(x.src.s, x.src.e); if (x.calc) toast('Berechnet: ' + x.calc); }; });
  if ($('warnShow')) $('warnShow').onclick = () => zeigeStelle(f.zahlung.s, f.zahlung.e);
  // Abschnitte
  $('hWhy').textContent = u.why; $('why').textContent = fill(b.why);
  $('hTodo').textContent = u.todo;
  const todo = negiert() ? u.negTodo : b.todo.map(fill);
  $('todo').innerHTML = todo.map(t => `<li><label><input type="checkbox"><span>${esc(t)}</span></label></li>`).join('');
  $('hIfnot').textContent = u.ifnot; $('ifnot').textContent = fill(b.ifNot);
  $('ifnotShow').textContent = u.show; $('ifnotShow').hidden = !f.folgen;
  $('hAsk').textContent = u.ask;
  $('qs').innerHTML = u.q.map((q, i) => `<button type="button" data-q="${i}" aria-pressed="${frage === i}">${esc(q)}</button>`).join('');
  zeigeAntwort();
  $('hWords').textContent = u.words;
  const li = LANGS.findIndex(l => l.id === lang);
  $('words').innerHTML = R.woerter.length ? R.woerter.map((w, i) => `<div><dt lang="de">${esc(w.g[0])}</dt><dd>${esc(w.g[2 + li])} <button class="link" type="button" data-w="${i}">${esc(u.show)}</button></dd></div>`).join('') : '<p>–</p>';
  // Satz für Satz
  const mitMuster = R.einfach.filter(s => s.muster).length, ganz = R.einfach.filter(s => !s.punkt).length;
  $('saetzeNote').textContent = lang === 'de'
    ? `${mitMuster} von ${ganz} Sätzen stammen aus geprüften Satzmustern, der Rest ist mit Amtsdeutsch-Regeln vereinfacht. Daten, Beträge und Nummern bleiben unverändert.`
    : `${mitMuster} von ${ganz} Sätzen haben eine geprüfte Übersetzung. Sätze ohne Muster stehen hier auf Deutsch; in der App übersetzt sie ML Kit im Handy und markiert sie als maschinell übersetzt. Aufzählungen bleiben deutsch, darunter steht eine kurze Übersetzung.`;
  $('saetze').innerHTML = R.einfach.map((s, i) => {
    let inhalt, d = 'ltr', l = 'de';
    if (s.punkt) inhalt = capHtml(s.x) + (s.liste && lang !== 'de' ? `<span class="gl" lang="${lang}" dir="${dir}">${esc(s.liste[lang])}</span>` : '');
    else if (s.muster) { inhalt = fillMuster(s.muster.vorlagen[lang], s.muster.caps) + `<span class="kenn" dir="ltr">${esc(s.muster.id)}</span>`; d = dir; l = lang; }
    else inhalt = satzHtml(s.x) + (lang !== 'de' ? `<span class="maschinell" lang="de">${esc(u.ungeprueft)} · in der App: ML Kit (maschinell)</span>` : '');
    return `<li><button type="button" data-s="${i}" class="${s.punkt ? 'p' : ''}" dir="${d}" lang="${l}">${inhalt}</button></li>`;
  }).join('');
  // Antworten
  $('hReply').textContent = u.reply;
  $('opts').innerHTML = typ.replies.map(k => `<button type="button" data-r="${k}" aria-pressed="${antwortKey === k}">${esc(REPLIES[k].label[lang])}</button>`).join('');
  zeigeAntwortBrief();
  // Erkennung
  const max = Math.max(14, ...Object.values(R.art.punkte));
  $('bars').innerHTML = Object.entries(R.art.punkte).map(([k, p]) => `<div><span>${esc(TYPES[k].label)}</span><i class="${k === R.typ ? 'win' : ''}" style="width:${Math.max(2, p / max * 100)}%"></i><span>${p}</span></div>`).join('');
  $('stat').textContent = `Sicher erkannt ab 6 Punkten und 2 Punkten Vorsprung, sonst fragt Kleinkram nach. ${R.tk.length} Stellen geschützt (Datum, Uhrzeit, Betrag, Paragraf, IBAN, Nummer), ${mitMuster} geprüfte Satzmuster, ${R.regeln} Regeln, ${R.woerter.length} schwierige Wörter.${f.zahlung ? ' Zahlungsaussage: ' + f.zahlung.z + '.' : ''}`;
}

function satzHtml(x) {
  return capHtml(x).replace(/⟪/g, '<ins>').replace(/⟫/g, '</ins>');
}

function zeigeAntwort() {
  const box = $('ans');
  if (frage == null) { box.hidden = true; return; }
  const u = UI[lang], b = TYPES[R.typ][lang], f = R.f;
  let h = '', src = null;
  if (frage === 0) { h = esc(fill(b.why)); }
  if (frage === 1) { if (negiert()) { h = esc(u.neg[f.zahlung.z]); src = f.zahlung; } else { h = esc(fill(b.pay)); src = f.betrag; } }
  if (frage === 2) {
    const z = [];
    if (f.termin) z.push(`${u.termin}: ${fmtD(f.termin.d, true)} (${leftTxt(f.terminTage)})`);
    if (f.fristKandidaten) z.push(u.mehrFristen + ' ' + f.fristKandidaten.map(k => fmtD(k.d)).join(' · '));
    else if (f.frist) z.push(`${u.frist}: ${fmtD(f.frist.d)} (${leftTxt(f.fristTage)})${f.frist.calc ? ' – ' + u.calc : ''}`);
    if (f.wfrist) z.push(`${u.wfrist}: ${fmtD(f.wfrist.d)} (${leftTxt(f.wfristTage)}) – ${u.calc}`);
    h = z.length ? z.map(esc).join('<br>') : esc(u.noDate);
    src = f.termin || f.frist || f.wfrist;
  }
  if (frage === 3) { h = esc(fill(b.ifNot)); src = f.folgen; }
  if (frage === 4) {
    if (f.unterlagen) { h = `${esc(u.docsNote)}<ul lang="de" dir="ltr">${f.unterlagen.map(x => `<li>${esc(x.text)}</li>`).join('')}</ul>`; src = { s: f.unterlagen[0].s, e: f.unterlagen[f.unterlagen.length - 1].e }; }
    else h = esc(u.noDocs);
  }
  box.innerHTML = `<p>${h}</p>${src ? `<button class="link" type="button" id="ansShow">${esc(u.show)}</button>` : ''}`;
  box.hidden = false;
  if (src) $('ansShow').onclick = () => zeigeStelle(src.s, src.e);
}

// Aufgabe erst als Entwurf – der Nutzer prüft und bestätigt
const isoTag = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function entwurfHtml() {
  const f = R.f, d = f.termin || (f.fristKandidaten ? null : f.frist) || f.wfrist;
  const titel = negiert() ? 'Brief prüfen – laut Brief nicht zahlen' : AUFGABE[R.typ];
  const betrag = !negiert() && f.betrag && (R.typ === 'mahnung' || R.typ === 'zahlung' || R.typ === 'rueck');
  return `<form class="entwurf" id="entwurf" lang="de" dir="ltr"><b>Entwurf – bitte prüfen</b>
    <label>Aufgabe<input id="eTitel" value="${esc(titel)}"></label>
    <label>Fällig am${f.fristKandidaten ? ' (mehrere Fristen im Brief – bitte wählen)' : ''}<input id="eDatum" type="date" value="${d ? isoTag(d.d) : ''}"></label>
    ${betrag ? `<label>Betrag<input id="eBetrag" inputmode="decimal" value="${esc(f.betrag.roh)}"></label>` : ''}
    <div class="acts" style="margin-top:0"><button type="submit" class="go">Stimmt so – übernehmen</button><button type="button" id="eAb">Abbrechen</button></div></form>`;
}

function felderFuerBrief() {
  const f = R.f, d = ENGINE.dmy;
  return {
    typ: R.typ,
    datum: f.datum ? d(f.datum.d) : '…',
    frist: f.frist ? d(f.frist.d) : '',
    fristNeu: f.frist ? d(ENGINE.plusTage(f.frist.d, 14)) : '',
    termin: f.termin ? d(f.termin.d) + ' um ' + String(f.termin.d.getHours()).padStart(2, '0') + ':' + String(f.termin.d.getMinutes()).padStart(2, '0') + ' Uhr' : '',
    betrag: f.betrag ? f.betrag.roh : '',
    liste: f.unterlagen ? f.unterlagen.map(x => '– ' + x.text).join('\n') : '',
    jahr: f.jahr || '',
    rb: f.rechtsbehelf || 'Widerspruch'
  };
}
function antwortText(k) {
  const r = REPLIES[k], ff = felderFuerBrief(), f = R.f;
  return `[Ihr Name]\n[Ihre Anschrift]\n\n${f.absender ? f.absender.text : '[Name des Absenders]'}\n${f.absAdresse || '[Anschrift des Absenders]'}\n\n[Ort], ${ENGINE.dmy(heute)}\n\n${r.betreff(ff)}\n${f.nummer ? f.nummer.label + ': ' + f.nummer.wert + '\n' : ''}\nSehr geehrte Damen und Herren,\n\n${r.body(ff)}\n\nMit freundlichen Grüßen\n\n\n[Unterschrift]`;
}
function zeigeAntwortBrief() {
  const box = $('antwort');
  if (!antwortKey) { box.hidden = true; return; }
  const t = antwortText(antwortKey);
  box.innerHTML = `<div class="sum"><b>${esc(UI[lang].sum)}</b> ${esc(REPLIES[antwortKey].sum[lang])}</div>
    <pre lang="de" dir="ltr">${esc(t).replace(/\[([^\]]+)\]/g, '<span class="blank">$1</span>')}</pre>
    <div class="acts" lang="de" dir="ltr"><button type="button" id="kopie">Kopieren</button><button type="button" id="pdf">Als PDF unterschreiben</button></div>`;
  box.hidden = false;
  $('kopie').onclick = async () => { try { await navigator.clipboard.writeText(t); toast('Antwortbrief kopiert.'); } catch (e) { toast('Kopieren ist hier nicht erlaubt. Bitte den Text markieren.'); } };
  $('pdf').onclick = () => toast('In Kleinkram öffnet sich hier „PDF & Unterschrift“ mit diesem Brief.');
}

let tt;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3400); }

function vorlesen() {
  try {
    const b = TYPES[R.typ][lang];
    speechSynthesis.cancel();
    const teile = [b.name, fill(b.why), ...(negiert() ? [UI[lang].neg[R.f.zahlung.z]] : b.todo.map(fill))];
    const u = new SpeechSynthesisUtterance(teile.join('. '));
    u.lang = L().loc.split('-u-')[0];
    if (!speechSynthesis.getVoices().some(v => v.lang.slice(0, 2) === lang)) toast('Auf diesem Gerät fehlt vielleicht eine Stimme für diese Sprache.');
    speechSynthesis.speak(u);
  } catch (e) { toast('Vorlesen geht hier nicht.'); }
}

function waehleBrief(id) {
  briefId = id; store.set('kk-bv-brief', id);
  const b = BRIEFE.find(x => x.id === id);
  $('eingabe').value = b.text;
  $('paper').classList.toggle('edit', id === 'eigen');
  $('auswerten').hidden = id !== 'eigen';
  $('bearb').textContent = id === 'eigen' ? 'Brief zeigen' : 'Text ändern';
  $('ptitel').textContent = id === 'eigen' ? 'Eigener Text' : 'Originalbrief (Beispiel, erfunden)';
  renderChips();
  analyse(b.text);
}

// Ereignisse
$('beispiele').onclick = e => { const b = e.target.closest('button'); if (b) waehleBrief(b.dataset.id); };
$('langs').onclick = e => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.l; store.set('kk-bv-lang', lang); renderChips(); render(); };
$('bearb').onclick = () => {
  const on = !$('paper').classList.contains('edit');
  $('paper').classList.toggle('edit', on);
  $('auswerten').hidden = !on;
  $('bearb').textContent = on ? 'Brief zeigen' : 'Text ändern';
  if (on) $('eingabe').focus(); else analyse($('eingabe').value);
};
$('auswerten').onclick = () => { analyse($('eingabe').value); $('paper').classList.remove('edit'); $('auswerten').hidden = true; $('bearb').textContent = 'Text ändern'; };
$('art').onclick = e => {
  const t = e.target.closest('[data-typ]'); if (t) { analyse(rohText, t.dataset.typ); return; }
  const k = e.target.closest('[data-fk]'); if (k) { const x = R.f.fristKandidaten[+k.dataset.fk]; zeigeStelle(x.s, x.e); return; }
  if (e.target.id === 'eAb') { entwurf = false; render(); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const f = R.f;
  if (a.dataset.act === 'aufgabe') { entwurf = true; render(); const el = $('eTitel'); if (el) el.focus(); }
  if (a.dataset.act === 'erinnerung') { const d = f.termin || (f.fristKandidaten ? null : f.frist) || f.wfrist; toast(d ? `In Kleinkram: Erinnerung am Vortag, ${ENGINE.dmy(ENGINE.plusTage(d.d, -1))}, 18 Uhr.` : 'Kein sicheres Datum im Brief – bitte die Frist selbst wählen.'); }
  if (a.dataset.act === 'vorlesen') vorlesen();
};
$('art').addEventListener('submit', e => {
  e.preventDefault();
  const t = $('eTitel').value.trim() || 'Brief prüfen', d = $('eDatum').value, b = $('eBetrag') ? $('eBetrag').value.trim() : '';
  entwurf = false; render();
  toast(`In Kleinkram angelegt: „${t}“${d ? ', fällig ' + d.split('-').reverse().join('.') : ', ohne Datum'}${b ? ', ' + b : ''}. Es wird nichts bezahlt.`);
});
$('ifnotShow').onclick = () => R.f.folgen && zeigeStelle(R.f.folgen.s, R.f.folgen.e);
$('qs').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; frage = +b.dataset.q; $('qs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); zeigeAntwort(); };
$('words').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { const w = R.woerter[+b.dataset.w]; zeigeStelle(w.s, w.e); } };
$('saetze').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { const s = R.einfach[+b.dataset.s]; zeigeStelle(s.s, s.e); } };
$('opts').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; antwortKey = b.dataset.r; $('opts').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); zeigeAntwortBrief(); };

waehleBrief(briefId);
}
