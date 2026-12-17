// Paar-App – Oberfläche (ohne Framework). Spricht nur mit /api/* auf demselben Server.
'use strict';
(() => {
  const SCHLUESSEL = 'paar-app-v1';
  const TAKT = 4000;                 // so oft fragt das Handy nach, solange die App offen ist
  const STORNO_TAGE = 31;
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const SYMBOLE = ['🧹', '🍽️', '🐈', '🧺', '🗑️', '🛒', '🛁', '🚽', '🪴', '🛏️', '👕', '🧽', '🍳', '🚗', '🐕', '🔧', '🍝', '💆', '😴', '📺', '☕', '🎬', '💐', '🎁'];
  const VORSCHLAEGE = {
    verdienen: [
      ['🧺', 'Wäsche waschen', 5], ['🗑️', 'Müll rausbringen', 3], ['🛒', 'Einkaufen', 5], ['🛁', 'Bad putzen', 10],
      ['🍽️', 'Spülmaschine ausräumen', 3], ['🛏️', 'Betten beziehen', 8], ['🪴', 'Pflanzen gießen', 2],
    ],
    ausgeben: [
      ['💆', 'Massage', 20], ['😴', 'Ausschlafen', 15], ['📺', 'Fernbedienung für einen Abend', 10], ['🗑️', 'Einmal nicht den Müll runterbringen', 5],
    ],
  };

  // Gespeichert auf dem Handy: Geräte-Schlüssel, letzter Stand (für den Start ohne Netz), noch nicht gesendete Einträge
  let Z = laden();
  const UI = { ansicht: 'punkte', aendern: false, form: null, online: true, installieren: null, editor: null };

  const $ = (s) => document.querySelector(s);
  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pkt = (n) => `${n} ${Math.abs(n) === 1 ? 'Punkt' : 'Punkte'}`;
  const vz = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  const monat = (t) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));

  function laden() {
    const leer = { token: null, stand: null, ausgang: [] };
    try { return { ...leer, ...JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}') }; } catch { return leer; }
  }
  function sichern() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(Z)); } catch {}
  }

  // ---------- Verbindung zum Server ----------

  async function api(methode, pfad, koerper) {
    let r;
    try {
      r = await fetch(pfad, {
        method: methode,
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...(Z.token ? { Authorization: 'Bearer ' + Z.token } : {}) },
        body: koerper ? JSON.stringify(koerper) : undefined,
      });
    } catch {
      setzeOnline(false);
      throw Object.assign(new Error('Keine Verbindung zum Server.'), { netz: true });
    }
    setzeOnline(true);
    let d = {};
    try { d = await r.json(); } catch {}
    if (r.status === 401 && Z.token && pfad !== '/api/abmelden') abgemeldet();
    if (!r.ok) throw Object.assign(new Error(d.text || `Fehler ${r.status}`), { status: r.status, d, netz: r.status >= 500 });
    return d;
  }

  function setzeOnline(an) {
    if (UI.online === an) return;
    UI.online = an;
    render();
  }

  let laeuft = false;
  async function abgleichen() {
    if (!Z.token || laeuft) return;
    laeuft = true;
    try {
      await ausgangSenden();
      const d = await api('GET', '/api/stand' + (Z.stand ? '?v=' + Z.stand.v : ''));
      if (!d.gleich && Z.token) {
        const alt = Z.stand;
        Z.stand = d;
        sichern();
        if (alt && alt.ich === d.ich) neuigkeiten(alt, d);
        render();
      }
    } catch {
      // Ohne Netz: Anzeige bleibt beim letzten Stand
    } finally {
      laeuft = false;
    }
  }

  // Erledigtes geht zuerst in den Ausgang und wird von dort gesendet – so geht im Funkloch nichts verloren.
  // Der Server zählt jede Buchungs-ID nur einmal, doppeltes Senden schadet also nicht.
  let sendet = null;
  function ausgangSenden() {
    if (!sendet) {
      sendet = (async () => {
        while (Z.ausgang.length && Z.token) {
          const e = Z.ausgang[0];
          try {
            await api('POST', '/api/buchungen', { id: e.id, aufgabe_id: e.aufgabe_id, punkte: e.punkte });
          } catch (err) {
            if (err.netz || err.status === 401) throw err;
            hinweis(`„${e.titel}“ wurde nicht gezählt: ${err.message}`);
          }
          Z.ausgang = Z.ausgang.filter((x) => x.id !== e.id);
          sichern();
        }
      })().finally(() => { sendet = null; });
    }
    return sendet;
  }

  // Stand vom Server plus das, was noch im Ausgang liegt
  function anzeige() {
    const s = Z.stand;
    if (!s) return null;
    const bekannt = new Set(s.buchungen.map((b) => b.id));
    const extra = Z.ausgang.filter((e) => !bekannt.has(e.id)).map((e) => ({
      id: e.id, mitglied_id: s.ich, aufgabe_id: e.aufgabe_id, art: 'verdienen', titel: e.titel, symbol: e.symbol,
      punkte: e.punkte, zeit: e.zeit, storniert: 0, erledigt: null, wartet: true,
    }));
    const plus = extra.reduce((a, b) => a + b.punkte, 0);
    return {
      ...s,
      mitglieder: s.mitglieder.map((m) => (m.id === s.ich ? { ...m, guthaben: m.guthaben + plus } : m)),
      buchungen: [...extra, ...s.buchungen].sort((a, b) => b.zeit - a.zeit),
    };
  }

  function neuigkeiten(alt, neu) {
    const partner = neu.mitglieder.find((m) => m.id !== neu.ich);
    if (!partner) return;
    if (!alt.mitglieder.some((m) => m.id === partner.id)) return hinweis(`${partner.name} ist jetzt dabei! 🎉`);
    const vorher = new Map(alt.buchungen.map((b) => [b.id, b]));
    let text = null;
    for (const b of neu.buchungen.slice().reverse()) {
      const war = vorher.get(b.id);
      if (!war && b.mitglied_id === partner.id && !b.storniert) {
        text = b.art === 'verdienen'
          ? `${partner.name}: ${b.symbol} ${b.titel} ${vz(b.punkte)}`
          : `${partner.name} löst ein: ${b.symbol} ${b.titel}`;
      } else if (war && !war.erledigt && b.erledigt && b.mitglied_id === neu.ich) {
        text = `${partner.name} hat „${b.titel}“ erfüllt ✓`;
      }
    }
    // Ein offener „Rückgängig“-Hinweis geht vor – sonst verschwindet der Knopf unter dem Finger
    if (text && !(hinweis.aktion && !$('#hinweis').hidden)) hinweis(text);
  }

  function abgemeldet() {
    Z = { token: null, stand: null, ausgang: [] };
    sichern();
    UI.form = null;
    schliessen();
    render();
    hinweis('Dieses Handy ist abgemeldet. Mit dem Wiederherstellungs-Code kommst du zurück.');
  }

  // ---------- Darstellung ----------

  function render() {
    const app = $('#app');
    const leiste = $('#leiste');
    if (!Z.token) {
      leiste.hidden = true;
      app.innerHTML = willkommen();
      const f = app.querySelector('input');
      if (f && !f.value) f.focus();
      return;
    }
    const s = anzeige();
    if (!s) {
      leiste.hidden = true;
      app.innerHTML = '<p class="laedt">Einen Moment …</p>';
      return;
    }
    const ansichten = { punkte: vPunkte, einloesen: vEinloesen, verlauf: vVerlauf, wir: vWir };
    app.innerHTML = (UI.online ? '' : '<div class="offline">Offline – Erledigtes wird gesendet, sobald wieder Netz da ist.</div>') + ansichten[UI.ansicht](s);
    app.querySelectorAll('[data-anteil]').forEach((el) => el.style.setProperty('--anteil', el.dataset.anteil));
    leiste.hidden = false;
    leiste.innerHTML = navigation(s);
  }

  function navigation(s) {
    const offen = offeneFuerMich(s).length;
    const punkte = [
      ['punkte', '🏆', 'Punkte'],
      ['einloesen', '🎁', 'Einlösen', offen],
      ['verlauf', '📜', 'Verlauf'],
      ['wir', '💞', 'Wir'],
    ];
    return '<div class="innen">' + punkte.map(([id, ic, t, marke]) =>
      `<button data-a="ansicht" data-id="${id}" ${UI.ansicht === id ? 'aria-current="page"' : ''}>
         <span class="ic" aria-hidden="true">${ic}</span>${t}${marke ? `<span class="marke" aria-label="${marke} offen">${marke}</span>` : ''}
       </button>`).join('') + '</div>';
  }

  function willkommen() {
    const zurueck = '<button class="flach zurueck" data-a="form" data-id="">‹ Zurück</button>';
    if (UI.form === 'anlegen') return `<div class="formular">${zurueck}
      <h1>Schön, dass ihr loslegt</h1>
      <p class="leise">Du legst euer Paar an und bekommst einen Code für dein Gegenüber.</p>
      <form data-f="anlegen"><label for="n">Wie heißt du?</label>
        <input id="n" name="name" type="text" maxlength="30" autocomplete="given-name" required>
        <div class="fehler"></div><div class="knoepfe"><button type="submit">Paar anlegen</button></div></form></div>`;
    if (UI.form === 'beitreten') return `<div class="formular">${zurueck}
      <h1>Mit Code beitreten</h1>
      <p class="leise">Den Code siehst du auf dem Handy deines Partners unter „Wir“.</p>
      <form data-f="beitreten"><label for="c">Code</label>
        <input id="c" name="code" class="code" type="text" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${h(UI.code || '')}" required>
        <label for="n">Wie heißt du?</label>
        <input id="n" name="name" type="text" maxlength="30" autocomplete="given-name" required>
        <div class="fehler"></div><div class="knoepfe"><button type="submit">Beitreten</button></div></form></div>`;
    if (UI.form === 'wiederherstellen') return `<div class="formular">${zurueck}
      <h1>Wiederherstellen</h1>
      <p class="leise">Gib deinen Wiederherstellungs-Code ein. Dein altes Handy wird dabei abgemeldet.</p>
      <form data-f="wiederherstellen"><label for="r">Wiederherstellungs-Code</label>
        <input id="r" name="rettung" class="rettung" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" required>
        <div class="fehler"></div><div class="knoepfe"><button type="submit">Wiederherstellen</button></div></form></div>`;
    return `<div class="willkommen">
      <img src="/icon.svg" alt="">
      <h1>Paar-App</h1>
      <p class="leise">Haushalt als Spiel zu zweit: Wer etwas erledigt, bekommt Punkte.<br>Mit Punkten löst ihr kleine Gefallen beieinander ein.</p>
      <div class="knoepfe">
        <button data-a="form" data-id="anlegen">Wir fangen an</button>
        <button class="zweit" data-a="form" data-id="beitreten">Ich habe einen Code</button>
        <button class="flach" data-a="form" data-id="wiederherstellen">Handy gewechselt? Wiederherstellen</button>
      </div></div>`;
  }

  function personen(s) {
    const [a, b] = s.mitglieder;
    return { a, b, farbe: (id) => (id === a?.id ? 'a' : 'b'), name: (id) => s.mitglieder.find((m) => m.id === id)?.name || '?' };
  }
  const ich = (s) => s.mitglieder.find((m) => m.id === s.ich);
  const partner = (s) => s.mitglieder.find((m) => m.id !== s.ich);

  function wertung(s, m) {
    const p = Object.fromEntries(s.mitglieder.map((x) => [x.id, 0]));
    for (const b of s.buchungen) {
      if (b.art === 'verdienen' && !b.storniert && monat(b.zeit) === m && b.mitglied_id in p) p[b.mitglied_id] += b.punkte;
    }
    return p;
  }

  function vPunkte(s) {
    const P = personen(s);
    const jetzt = new Date();
    const m = monat(jetzt);
    const w = wertung(s, m);
    const pa = w[P.a.id] || 0;
    const pb = P.b ? w[P.b.id] || 0 : 0;
    const summe = pa + pb;
    const restTage = new Date(jetzt.getFullYear(), jetzt.getMonth() + 1, 0).getDate() - jetzt.getDate();

    let stand;
    if (!P.b) stand = 'Sobald dein Partner dabei ist, geht der Wettkampf los.';
    else if (!summe) stand = 'Noch keine Punkte diesen Monat. Wer fängt an?';
    else if (pa === pb) stand = 'Gleichstand!';
    else {
      const vorne = pa > pb ? P.a : P.b;
      stand = `${h(vorne.name)} führt mit ${pkt(Math.abs(pa - pb))}.`;
    }

    let vormonat = '';
    if (P.b && jetzt.getDate() <= 7) {
      const wv = wertung(s, m - 1);
      const va = wv[P.a.id] || 0;
      const vb = wv[P.b.id] || 0;
      if (va + vb) {
        const name = MONATE[(m - 1) % 12];
        vormonat = `<div class="vormonat">${va === vb
          ? `<b>${name}: Unentschieden (${va} : ${vb}).</b> Das nächste Date plant ihr zusammen.`
          : `<b>${name}: ${h((va > vb ? P.a : P.b).name)} gewinnt ${Math.max(va, vb)} : ${Math.min(va, vb)} 🏆</b><br>${h((va > vb ? P.b : P.a).name)} plant das nächste Date.`}</div>`;
      }
    }

    const aufgaben = s.aufgaben.filter((a) => a.art === 'verdienen');
    return `
      ${s.mitglieder.length < 2 ? kopplungKarte(s, true) : ''}
      <section class="karte battle">
        <div class="kopf"><span class="monat">${MONATE[jetzt.getMonth()]}</span><span class="leise klein">${restTage ? `noch ${restTage} ${restTage === 1 ? 'Tag' : 'Tage'}` : 'heute ist Auswertung'}</span></div>
        <div class="spieler">
          <div class="p a"><span class="name"><i class="punkt a"></i>${h(P.a.name)}</span><span class="zahl">${pa}</span></div>
          <span class="gegen">:</span>
          <div class="p b rechts"><span class="name">${P.b ? h(P.b.name) : '…'}<i class="punkt b"></i></span><span class="zahl">${pb}</span></div>
        </div>
        <div class="balken ${summe ? '' : 'leer'}" data-anteil="${summe ? (pa / summe).toFixed(3) : 0.5}"><i></i></div>
        <p class="stand-text">${stand}</p>
        ${vormonat}
      </section>
      <h2>Erledigt? Antippen!${aendernKnopf()}</h2>
      <div class="kacheln ${UI.aendern ? 'aendern' : ''}">
        ${aufgaben.map((a) => `<button class="kachel" data-a="${UI.aendern ? 'bearbeiten' : 'verdienen'}" data-id="${a.id}">
            <span class="sym" aria-hidden="true">${h(a.symbol) || '✨'}</span><span class="titel">${h(a.titel)}</span>
            <span class="wert">+${a.punkte}${a.punkte_bis ? '–' + a.punkte_bis : ''}</span></button>`).join('')}
        <button class="kachel neu" data-a="neu" data-id="verdienen"><span class="sym">＋</span>Neue Aufgabe</button>
      </div>
      <p class="leise klein">Punkte und Aufgaben legt ihr zusammen fest – über „Ändern“ oder „Neue Aufgabe“.</p>`;
  }

  function offeneFuerMich(s) {
    return s.buchungen.filter((b) => b.art === 'ausgeben' && !b.storniert && !b.erledigt && b.mitglied_id !== s.ich);
  }

  function vEinloesen(s) {
    const P = personen(s);
    const du = ich(s);
    const er = partner(s);
    const fuerMich = offeneFuerMich(s);
    const meine = s.buchungen.filter((b) => b.art === 'ausgeben' && !b.storniert && !b.erledigt && b.mitglied_id === s.ich);
    const gefallen = s.aufgaben.filter((a) => a.art === 'ausgeben');
    const datum = (t) => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });

    return `
      <h1>Einlösen</h1>
      <section class="karte guthaben">
        <div><div class="leise klein">Dein Guthaben</div><div class="zahl">${du.guthaben}</div></div>
        ${er ? `<div class="leise klein"><i class="punkt ${P.farbe(er.id)}"></i> ${h(er.name)}: ${pkt(er.guthaben)}</div>` : ''}
      </section>
      ${fuerMich.length ? `<h2>Offen für dich</h2><div class="liste">${fuerMich.map((b) => `
        <div class="zeile"><span class="sym" aria-hidden="true">${h(b.symbol)}</span>
          <div class="mitte"><b>${h(b.titel)}</b><span class="leise klein">${h(P.name(b.mitglied_id))} hat am ${datum(b.zeit)} eingelöst</span></div>
          <button data-a="erledigt" data-id="${b.id}">Erledigt ✓</button></div>`).join('')}</div>` : ''}
      <h2>Gefallen einlösen${aendernKnopf()}</h2>
      ${er ? '' : '<p class="leise">Einlösen geht, sobald dein Partner dabei ist.</p>'}
      <div class="kacheln ${UI.aendern ? 'aendern' : ''}">
        ${gefallen.map((a) => `<button class="kachel ausgeben ${!UI.aendern && du.guthaben < a.punkte ? 'knapp' : ''}" data-a="${UI.aendern ? 'bearbeiten' : 'einloesen'}" data-id="${a.id}">
            <span class="sym" aria-hidden="true">${h(a.symbol) || '🎁'}</span><span class="titel">${h(a.titel)}</span>
            <span class="wert">${pkt(a.punkte)}</span></button>`).join('')}
        <button class="kachel neu" data-a="neu" data-id="ausgeben"><span class="sym">＋</span>Neuer Gefallen</button>
      </div>
      ${meine.length ? `<h2>Wartet bei ${h(er?.name || 'deinem Partner')}</h2><div class="liste">${meine.map((b) => `
        <div class="zeile"><span class="sym" aria-hidden="true">${h(b.symbol)}</span>
          <div class="mitte"><b>${h(b.titel)}</b><span class="leise klein">eingelöst am ${datum(b.zeit)}</span></div>
          <span class="pkt">${vz(b.punkte)}</span></div>`).join('')}</div>` : ''}`;
  }

  function vVerlauf(s) {
    const P = personen(s);
    const grenze = Date.now() - STORNO_TAGE * 864e5;
    const tagName = (t) => {
      const d = new Date(t);
      const heute = new Date();
      const gestern = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - 1);
      if (d.toDateString() === heute.toDateString()) return 'Heute';
      if (d.toDateString() === gestern.toDateString()) return 'Gestern';
      return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    };

    let html = '<h1>Verlauf</h1>';
    if (!s.buchungen.length) html += '<div class="liste"><p class="leer">Noch nichts passiert. Tipp auf eine Aufgabe, wenn du sie erledigt hast.</p></div>';
    let tag = null;
    let offen = false;
    for (const b of s.buchungen) {
      const t = tagName(b.zeit);
      if (t !== tag) {
        if (offen) html += '</div>';
        html += `<div class="tag">${h(t)}</div><div class="liste">`;
        tag = t;
        offen = true;
      }
      const meins = b.mitglied_id === s.ich;
      const kannZurueck = meins && !b.storniert && !b.erledigt && (b.wartet || b.zeit > grenze);
      const zusatz = b.storniert ? ' · zurückgenommen'
        : b.art === 'ausgeben' ? (b.erledigt ? ' · erfüllt ✓' : ' · eingelöst, offen') : '';
      html += `<div class="zeile ${b.storniert ? 'storniert' : ''}">
        <span class="sym" aria-hidden="true">${h(b.symbol) || '✨'}</span>
        <div class="mitte"><b>${h(b.titel)}</b>
          <span class="leise klein"><i class="punkt ${P.farbe(b.mitglied_id)}"></i> ${h(P.name(b.mitglied_id))} · ${new Date(b.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}${zusatz}</span>
          ${b.wartet ? '<span class="wartet">wird gesendet …</span>' : ''}</div>
        <span class="pkt ${b.punkte > 0 ? 'plus' : ''}">${vz(b.punkte)}</span>
        ${kannZurueck ? `<button class="zweit" data-a="zuruecknehmen" data-id="${b.id}" aria-label="${h(b.titel)} zurücknehmen">↩︎</button>` : ''}
      </div>`;
    }
    if (offen) html += '</div>';

    // Wer macht was – ehrlich, damit niemand im Stillen zählt
    const m = monat(Date.now());
    const zeilen = new Map();
    for (const b of s.buchungen) {
      if (b.art !== 'verdienen' || b.storniert || monat(b.zeit) !== m) continue;
      const z = zeilen.get(b.titel) || { symbol: b.symbol, n: {}, gesamt: 0 };
      z.n[b.mitglied_id] = (z.n[b.mitglied_id] || 0) + 1;
      z.gesamt++;
      zeilen.set(b.titel, z);
    }
    if (zeilen.size) {
      const sortiert = [...zeilen.entries()].sort((x, y) => y[1].gesamt - x[1].gesamt);
      html += `<h2>Wer macht was im ${MONATE[new Date().getMonth()]}</h2>
        <div class="karte"><table class="tabelle"><thead><tr><th>Aufgabe</th>${s.mitglieder.map((x) => `<th>${h(x.name)}</th>`).join('')}</tr></thead><tbody>
        ${sortiert.map(([titel, z]) => `<tr><td>${h(z.symbol)} ${h(titel)}</td>${s.mitglieder.map((x) => `<td>${z.n[x.id] ? z.n[x.id] + '×' : '–'}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div>`;
    }
    html += '<p class="leise klein">Eigene Einträge lassen sich einen Monat lang mit ↩︎ zurücknehmen. Einträge des anderen nicht – niemand zieht dem anderen Punkte ab.</p>';
    return html;
  }

  function vWir(s) {
    const P = personen(s);
    const istApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
    let install;
    if (istApp) install = '<p>✓ Läuft als App vom Startbildschirm.</p>';
    else if (UI.installieren) install = '<p class="leise">Dann öffnet sie sich wie eine normale App.</p><button data-a="installieren">Auf den Startbildschirm</button>';
    else if (iphone) install = '<p class="leise">In Safari unten auf „Teilen“ <b>⎙</b> tippen, dann „Zum Home-Bildschirm“.</p>';
    else install = '<p class="leise">Im Browser-Menü (⋮) „Zum Startbildschirm hinzufügen“ oder „App installieren“ wählen.</p>';

    return `
      <h1>Wir zwei</h1>
      <div class="liste">${s.mitglieder.map((m) => `
        <div class="zeile"><i class="punkt ${P.farbe(m.id)}"></i>
          <div class="mitte"><b>${h(m.name)}${m.id === s.ich ? ' (du)' : ''}</b><span class="leise klein">Guthaben: ${pkt(m.guthaben)}</span></div>
          ${m.id === s.ich ? '<button class="zweit" data-a="umbenennen">Name ändern</button>' : ''}</div>`).join('')}
      </div>
      ${s.mitglieder.length < 2 ? kopplungKarte(s, false) : ''}
      <h2>Auf den Startbildschirm</h2>
      <section class="karte">${install}</section>
      <h2>Wiederherstellungs-Code</h2>
      <section class="karte">
        <p class="leise">Mit diesem Code holst du dein Konto auf ein neues Handy, falls dieses kaputtgeht oder verloren ist. Verloren? Dann erzeug hier einen neuen; der alte gilt danach nicht mehr.</p>
        <button class="zweit breit" data-a="neue-rettung">Neuen Code erzeugen</button>
      </section>
      <h2>Dieses Handy</h2>
      <section class="karte">
        <p class="leise">Abmelden löscht hier nur den Zugang. Eure Punkte bleiben erhalten; zurück kommst du mit deinem Wiederherstellungs-Code.</p>
        <button class="gefahr breit" data-a="abmelden">Auf diesem Handy abmelden</button>
      </section>
      <p class="leise klein">Paar-App · Version 1</p>`;
  }

  function kopplungKarte(s, kurz) {
    const k = s.kopplung;
    if (!k) return `<section class="karte kopplung"><b>Der Kopplungs-Code ist abgelaufen.</b>
      <div class="knoepfe"><button data-a="neue-kopplung">Neuen Code erzeugen</button></div></section>`;
    const link = `${location.origin}/#code=${k.code}`;
    const bis = new Date(k.bis).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<section class="karte kopplung">
      <b>Jetzt fehlt noch dein Partner.</b>
      <p class="leise">Auf dem anderen Handy diese Seite öffnen, „Ich habe einen Code“ wählen und eintippen:</p>
      <div class="gross">${h(k.code)}</div>
      ${kurz ? '<button class="flach" data-a="ansicht" data-id="wir">QR-Code zeigen</button>' : `${qrSvg(link)}
        <p class="leise klein">Oder den QR-Code mit der Kamera des anderen Handys scannen. Gültig bis ${bis}.</p>
        <div class="knoepfe reihe"><button class="zweit" data-a="teilen">Link teilen</button><button class="zweit" data-a="neue-kopplung">Neuer Code</button></div>`}
    </section>`;
  }

  function qrSvg(text) {
    if (typeof qrcode !== 'function') return '';
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const rand = 3;
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + rand},${y + rand}h1v1h-1z`;
    const g = n + 2 * rand;
    return `<svg class="qr" viewBox="0 0 ${g} ${g}" role="img" aria-label="QR-Code zum Beitreten" shape-rendering="crispEdges"><rect width="${g}" height="${g}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  function aendernKnopf() {
    return `<button class="flach" data-a="aendern">${UI.aendern ? 'Fertig' : 'Ändern'}</button>`;
  }

  // ---------- Blatt (Fenster von unten) und Hinweis ----------

  let blattFest = false;
  function blatt(html, fest = false) {
    const b = $('#blatt');
    b.innerHTML = `<div class="innen" role="dialog" aria-modal="true">${html}</div>`;
    b.hidden = false;
    blattFest = fest;
    const f = b.querySelector('input:not([type=checkbox])');
    if (f) setTimeout(() => f.focus(), 60);
  }
  function schliessen() {
    const b = $('#blatt');
    b.hidden = true;
    b.innerHTML = '';
    UI.editor = null;
  }

  let hinweisZeit;
  function hinweis(text, knopf, aktion) {
    const el = $('#hinweis');
    el.innerHTML = `<span>${h(text)}</span>${knopf ? `<button data-a="hinweis-aktion">${h(knopf)}</button>` : ''}`;
    el.hidden = false;
    hinweis.aktion = aktion;
    clearTimeout(hinweisZeit);
    hinweisZeit = setTimeout(() => { el.hidden = true; hinweis.aktion = null; }, knopf ? 7000 : 4000);
  }

  function zeigeRettung(code, erstes) {
    blatt(`<h2>${erstes ? 'Noch ein wichtiger Schritt' : 'Dein neuer Code'}</h2>
      <p>Das ist dein <b>Wiederherstellungs-Code</b>. Schreib ihn auf oder speichere ihn im Passwort-Manager. Damit kommst du zurück, falls dein Handy kaputtgeht.</p>
      <div class="rettungscode">${h(code)}</div>
      <p class="leise klein">Er wird nur jetzt angezeigt. Wer ihn hat, kann sich als du anmelden – also nicht weitergeben.</p>
      <div class="knoepfe"><button class="zweit" data-a="kopieren" data-text="${h(code)}">Kopieren</button>
      <button data-a="schliessen">Hab ich aufgeschrieben</button></div>`, true);
  }

  function frage(titel, text, ja, aktion, gefahr) {
    blatt(`<h2>${titel}</h2>${text ? `<p>${text}</p>` : ''}
      <div class="knoepfe"><button class="${gefahr ? 'gefahr' : ''}" data-a="frage-ja">${h(ja)}</button>
      <button class="zweit" data-a="schliessen">Abbrechen</button></div>`);
    frage.aktion = aktion;
  }

  // ---------- Aktionen ----------

  function aufgabe(id) {
    return Z.stand?.aufgaben.find((a) => a.id === id);
  }

  function verdienen(a, punkte) {
    const e = { id: uuid(), aufgabe_id: a.id, punkte: punkte ?? a.punkte, titel: a.titel, symbol: a.symbol, zeit: Date.now() };
    Z.ausgang.push(e);
    sichern();
    render();
    const k = document.querySelector(`.kachel[data-id="${a.id}"]`);
    if (k) k.classList.add('blitz');
    if (navigator.vibrate) navigator.vibrate(15);
    hinweis(`${a.symbol} ${a.titel} ${vz(e.punkte)}`, 'Rückgängig', () => zuruecknehmen(e.id, true));
    ausgangSenden().then(abgleichen, (err) => {
      if (err.netz) hinweis('Kein Netz – wird gesendet, sobald du wieder online bist.', 'Rückgängig', () => zuruecknehmen(e.id, true));
      render();
    });
  }

  async function zuruecknehmen(id, ohneFrage) {
    const s = anzeige();
    const b = s?.buchungen.find((x) => x.id === id);
    if (!b) return;
    if (!ohneFrage) {
      return frage('Zurücknehmen?', `„${h(b.titel)}“ (${vz(b.punkte)}) wird aus der Wertung genommen.`, 'Zurücknehmen', () => zuruecknehmen(id, true));
    }
    const lokal = () => {
      Z.ausgang = Z.ausgang.filter((x) => x.id !== id);
      sichern();
      render();
      hinweis('Zurückgenommen.');
    };
    if (!UI.online && Z.ausgang.some((x) => x.id === id)) return lokal();
    try {
      await ausgangSenden();
      await api('POST', `/api/buchungen/${id}/storno`);
      hinweis('Zurückgenommen.');
    } catch (err) {
      if (err.netz && Z.ausgang.some((x) => x.id === id)) return lokal();
      hinweis(err.message);
    }
    abgleichen();
  }

  function wertWaehlen(a) {
    const werte = [];
    for (let i = a.punkte; i <= a.punkte_bis; i++) werte.push(i);
    blatt(`<h2>${h(a.symbol)} ${h(a.titel)}</h2><p class="leise">Wie viel war es diesmal?</p>
      ${werte.length <= 16
        ? `<div class="werte">${werte.map((w) => `<button data-a="wert" data-id="${a.id}" data-w="${w}">+${w}</button>`).join('')}</div>`
        : `<form data-f="wert" data-id="${a.id}"><input name="w" type="number" inputmode="numeric" min="${a.punkte}" max="${a.punkte_bis}" value="${a.punkte}">
           <div class="knoepfe"><button type="submit">Eintragen</button></div></form>`}
      <div class="knoepfe"><button class="zweit" data-a="schliessen">Abbrechen</button></div>`);
  }

  function einloesen(a) {
    const s = anzeige();
    const du = ich(s);
    const er = partner(s);
    if (!er) return hinweis('Einlösen geht, sobald dein Partner dabei ist.');
    if (!UI.online) return hinweis('Zum Einlösen braucht es Netz.');
    if (du.guthaben < a.punkte) return hinweis(`Dir fehlen noch ${pkt(a.punkte - du.guthaben)}. Zeit für eine Aufgabe!`);
    frage(`${h(a.symbol)} ${h(a.titel)}`, `Einlösen kostet ${pkt(a.punkte)}. ${h(er.name)} sieht es sofort.`, 'Einlösen', async () => {
      try {
        await api('POST', '/api/buchungen', { id: uuid(), aufgabe_id: a.id });
        hinweis(`Eingelöst! ${er.name} ist dran.`);
      } catch (err) {
        hinweis(err.message);
      }
      abgleichen();
    });
  }

  function editor(art, a) {
    const neu = !a;
    UI.editor = { art, id: a?.id || uuid(), symbol: a?.symbol || (art === 'verdienen' ? '🧹' : '🎁') };
    const vor = neu ? `<label>Vorschläge</label><div class="vorschlaege">${VORSCHLAEGE[art].map((v, i) =>
      `<button type="button" data-a="vorschlag" data-i="${i}">${v[0]} ${h(v[1])}</button>`).join('')}</div>` : '';
    blatt(`<h2>${neu ? (art === 'verdienen' ? 'Neue Aufgabe' : 'Neuer Gefallen') : 'Bearbeiten'}</h2>
      ${vor}
      <label>Symbol</label><div class="symbole">${SYMBOLE.map((x) =>
        `<button type="button" data-a="symbol" data-s="${x}" aria-pressed="${x === UI.editor.symbol}">${x}</button>`).join('')}</div>
      <form data-f="aufgabe">
        <label for="t">Name</label>
        <input id="t" name="titel" type="text" maxlength="60" required value="${h(a?.titel || '')}" placeholder="${art === 'verdienen' ? 'z. B. Fenster putzen' : 'z. B. Frühstück ans Bett'}">
        ${art === 'verdienen' ? `
          <div class="zwei">
            <div><label for="p">Punkte</label><input id="p" name="punkte" type="number" inputmode="numeric" min="1" max="999" required value="${a?.punkte ?? 5}"></div>
            <div><label for="b">bis (freiwillig)</label><input id="b" name="bis" type="number" inputmode="numeric" min="1" max="999" value="${a?.punkte_bis ?? ''}"></div>
          </div>
          <p class="leise klein">Mit „bis“ wählt man beim Erledigen, wie viel es war – z. B. Küche 5 bis 10.</p>` : `
          <label for="p">Kostet Punkte</label><input id="p" name="punkte" type="number" inputmode="numeric" min="1" max="999" required value="${a?.punkte ?? 15}">`}
        <div class="fehler"></div>
        <div class="knoepfe"><button type="submit">Speichern</button>
          ${neu ? '' : '<button type="button" class="gefahr" data-a="entfernen">Entfernen</button>'}
          <button type="button" class="zweit" data-a="schliessen">Abbrechen</button></div>
      </form>`);
  }

  async function teilen() {
    const k = Z.stand?.kopplung;
    if (!k) return;
    const url = `${location.origin}/#code=${k.code}`;
    const text = `Mach mit bei unserer Paar-App! Code: ${k.code}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Paar-App', text, url }); } catch {}
    } else kopieren(`${text}\n${url}`);
  }

  async function kopieren(text) {
    try {
      await navigator.clipboard.writeText(text);
      hinweis('Kopiert.');
    } catch {
      hinweis('Kopieren ging nicht – bitte von Hand abschreiben.');
    }
  }

  const AKTIONEN = {
    ansicht: (el) => { UI.ansicht = el.dataset.id; UI.aendern = false; render(); scrollTo(0, 0); },
    form: (el) => { UI.form = el.dataset.id || null; render(); },
    aendern: () => { UI.aendern = !UI.aendern; render(); },
    verdienen: (el) => {
      const a = aufgabe(el.dataset.id);
      if (a) a.punkte_bis ? wertWaehlen(a) : verdienen(a);
    },
    wert: (el) => { const a = aufgabe(el.dataset.id); schliessen(); if (a) verdienen(a, Number(el.dataset.w)); },
    einloesen: (el) => { const a = aufgabe(el.dataset.id); if (a) einloesen(a); },
    bearbeiten: (el) => { const a = aufgabe(el.dataset.id); if (a) editor(a.art, a); },
    neu: (el) => editor(el.dataset.id, null),
    zuruecknehmen: (el) => zuruecknehmen(el.dataset.id),
    erledigt: async (el) => {
      el.disabled = true;
      try { await api('POST', `/api/buchungen/${el.dataset.id}/erledigt`); hinweis('Erledigt ✓ – schön!'); } catch (err) { hinweis(err.message); }
      abgleichen();
    },
    symbol: (el) => {
      UI.editor.symbol = el.dataset.s;
      document.querySelectorAll('.symbole button').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
    },
    vorschlag: (el) => {
      const [sym, titel, p] = VORSCHLAEGE[UI.editor.art][Number(el.dataset.i)];
      const f = document.querySelector('form[data-f=aufgabe]');
      f.titel.value = titel;
      f.punkte.value = p;
      UI.editor.symbol = sym;
      document.querySelectorAll('.symbole button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === sym)));
    },
    entfernen: async (el) => {
      if (!el.dataset.sicher) { el.dataset.sicher = '1'; el.textContent = 'Wirklich entfernen?'; return; }
      const id = UI.editor.id;
      try { await api('DELETE', '/api/aufgaben/' + id); schliessen(); hinweis('Entfernt. Der Verlauf bleibt erhalten.'); } catch (err) { hinweis(err.message); }
      abgleichen();
    },
    schliessen: () => schliessen(),
    'frage-ja': () => { const f = frage.aktion; schliessen(); if (f) f(); },
    'hinweis-aktion': () => {
      const f = hinweis.aktion;
      $('#hinweis').hidden = true;
      hinweis.aktion = null;
      if (f) f();
    },
    kopieren: (el) => kopieren(el.dataset.text),
    teilen: () => teilen(),
    'neue-kopplung': async () => {
      try { await api('POST', '/api/kopplung'); hinweis('Neuer Code ist da.'); } catch (err) { hinweis(err.message); }
      abgleichen();
    },
    'neue-rettung': () => frage('Neuen Wiederherstellungs-Code erzeugen?', 'Der bisherige Code gilt danach nicht mehr.', 'Neuen Code erzeugen', async () => {
      try { const d = await api('POST', '/api/rettung'); zeigeRettung(d.rettung, false); } catch (err) { hinweis(err.message); }
    }),
    umbenennen: () => {
      blatt(`<h2>Dein Name</h2><form data-f="name"><input name="name" type="text" maxlength="30" required value="${h(ich(Z.stand).name)}">
        <div class="fehler"></div><div class="knoepfe"><button type="submit">Speichern</button><button type="button" class="zweit" data-a="schliessen">Abbrechen</button></div></form>`);
    },
    abmelden: () => frage('Auf diesem Handy abmelden?', 'Zurück kommst du nur mit deinem Wiederherstellungs-Code. Hast du ihn aufgeschrieben?', 'Abmelden', async () => {
      try { await api('POST', '/api/abmelden'); } catch {}
      abgemeldet();
    }, true),
    installieren: async () => {
      const e = UI.installieren;
      if (!e) return;
      e.prompt();
      try { await e.userChoice; } catch {}
      UI.installieren = null;
      render();
    },
  };

  const FORMULARE = {
    anlegen: async (f) => {
      const d = await api('POST', '/api/paar', { name: f.name.value });
      anmelden(d.token);
      zeigeRettung(d.rettung, true);
    },
    beitreten: async (f) => {
      const d = await api('POST', '/api/beitreten', { code: f.code.value, name: f.name.value });
      anmelden(d.token);
      zeigeRettung(d.rettung, true);
    },
    wiederherstellen: async (f) => {
      const d = await api('POST', '/api/wiederherstellen', { rettung: f.rettung.value });
      anmelden(d.token);
      hinweis('Willkommen zurück!');
    },
    aufgabe: async (f) => {
      const e = UI.editor;
      const bis = f.bis && f.bis.value !== '' ? Number(f.bis.value) : null;
      await api('PUT', '/api/aufgaben/' + e.id, {
        art: e.art, titel: f.titel.value, symbol: e.symbol, punkte: Number(f.punkte.value), punkte_bis: bis,
      });
      schliessen();
      hinweis('Gespeichert.');
      abgleichen();
    },
    name: async (f) => {
      await api('PUT', '/api/ich', { name: f.name.value });
      schliessen();
      abgleichen();
    },
    wert: async (f) => {
      const a = aufgabe(f.dataset.id);
      const w = Number(f.w.value);
      if (!a || !Number.isInteger(w) || w < a.punkte || w > a.punkte_bis) throw new Error(`Bitte eine Zahl von ${a.punkte} bis ${a.punkte_bis}.`);
      schliessen();
      verdienen(a, w);
    },
  };

  function anmelden(token) {
    Z = { token, stand: null, ausgang: [] };
    sichern();
    UI.form = null;
    UI.ansicht = 'punkte';
    history.replaceState(null, '', location.pathname);
    render();
    abgleichen();
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (el && AKTIONEN[el.dataset.a]) {
      e.preventDefault();
      AKTIONEN[el.dataset.a](el, e);
    } else if (e.target.id === 'blatt' && !blattFest) schliessen();
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    const fn = FORMULARE[f.dataset.f];
    if (!fn) return;
    e.preventDefault();
    const knopf = f.querySelector('[type=submit]');
    const fehler = f.querySelector('.fehler');
    if (knopf) knopf.disabled = true;
    if (fehler) fehler.textContent = '';
    try {
      await fn(f);
    } catch (err) {
      if (fehler) fehler.textContent = err.message;
      else hinweis(err.message);
    } finally {
      if (knopf && knopf.isConnected) knopf.disabled = false;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#blatt').hidden && !blattFest) schliessen();
  });

  // ---------- Start ----------

  const m = location.hash.match(/code=([A-Za-z0-9]{6})/);
  if (m) {
    if (Z.token) {
      history.replaceState(null, '', location.pathname);
      setTimeout(() => hinweis('Dieses Handy ist schon gekoppelt.'), 300);
    } else {
      UI.form = 'beitreten';
      UI.code = m[1].toUpperCase();
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    UI.installieren = e;
    if (UI.ansicht === 'wir') render();
  });
  window.addEventListener('online', abgleichen);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') abgleichen(); });
  setInterval(() => { if (document.visibilityState === 'visible') abgleichen(); }, TAKT);

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

  render();
  abgleichen();
})();
