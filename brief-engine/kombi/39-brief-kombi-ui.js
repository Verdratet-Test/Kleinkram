/* Kleinkram · Brief verstehen: Oberflächen-Ergänzungen für die Engine „Kombi“
   ------------------------------------------------------------------------------------------------------------
   Laden NACH 37-brief.js und 38-brief-texte.js. Ändert keine Datei, hängt sich nur an:
   1. Sperre: Meldet die Engine keinUeberweisen (Lastschrift, gerichtlicher Mahnbescheid, Gebühr mit eigenem Bescheid),
      bietet Kleinkram kein Überweisen an – auch wenn der Rechnungs-Leser IBAN und Betrag findet.
   2. Prüfstellen: Lesen die zwei Leser Frist, Termin oder Betrag verschieden (ergebnis.pruefen), gilt das Feld als unsicher
      (Kennung 'leser'): gelb markiert, „Bitte mit dem Brief vergleichen“, nicht still in eine Aufgabe übernommen.
      Den passenden Satz dazu („Die beiden Leser … lesen hier verschieden“) zeigt bvGrund erst nach der einen Zeile in
      37-brief.js, die in UEBERGABE.md steht – bis dahin steht dort der Satz für eine unsicher gelesene Ziffer.
   3. Texte: Kurznamen, Aufgaben-Vorschläge und „Amtsbrief“-Liste für die Briefarten, die die Engine A schon länger kennt
      (Steuerbescheid, Aufforderung, Abholung, Beitragsbescheid, Mahnbescheid, Nachlass) und die vier neuen.
   Ohne Kombi-Engine (z. B. Engine A gewählt) ändert diese Datei nichts am Verhalten. */
"use strict";
(()=>{
 if(typeof bvPruefen!=='function'||typeof BV_KURZ==='undefined')return;
 /* 1 + 2 */
 const vorher=bvPruefen;
 bvPruefen=function(r,q){const g=vorher(r,q);if(!r)return g;
  if(r.keinUeberweisen)g.zahlbar=false;
  (r.pruefen||[]).forEach(p=>{
   if(p.feld==='frist'){if(r.frist&&!g.frist)g.frist='leser';else if(!r.frist&&r.widerspruch&&!g.wid)g.wid='leser'}
   else if(p.feld==='termin'&&r.termin&&!g.termin)g.termin='leser';
   else if(p.feld==='betrag'&&r.betrag&&!g.betrag)g.betrag='leser'});
  return g};
 /* 3 */
 const neu=['steuerbescheid','aufforderung','abholung','beitragsbescheid','mahnbescheid','nachlass','bescheid','bussgeldbescheid'];
 neu.forEach(a=>{if(!BV_AMT.includes(a))BV_AMT.push(a)});
 Object.assign(BV_KURZ,{steuerbescheid:'Steuerbescheid',aufforderung:'Aufforderung mit Frist',abholung:'Abholung',beitragsbescheid:'Beitragsbescheid',mahnbescheid:'Mahnbescheid (Gericht)',
  nachlass:'Nachlass',bescheid:'Bescheid',bestaetigung:'Bestätigung',benachrichtigung:'Mitteilung',bussgeldbescheid:'Bußgeldbescheid'});
 if(typeof bvTexteMelden!=='function')return;
 bvTexteMelden('de',{gLeser:'Die beiden Leser von Kleinkram lesen hier verschieden.'},{steuerbescheid:'Steuerbescheid prüfen, ggf. zahlen',aufforderung:'Verlangtes erledigen',abholung:'Dokument abholen',
  beitragsbescheid:'Beitrag prüfen und zahlen',mahnbescheid:'Mahnbescheid: zahlen oder Widerspruch',nachlass:'Erbe: annehmen oder ausschlagen',bescheid:'Bescheid prüfen',bestaetigung:'Bestätigung prüfen und ablegen',
  benachrichtigung:'Mitteilung lesen und erledigen',bussgeldbescheid:'Bußgeld zahlen oder Einspruch einlegen'});
 bvTexteMelden('tr',{gLeser:'Kleinkram’ın iki okuyucusu burada farklı okuyor.'},{steuerbescheid:'Vergi kararını kontrol et, gerekirse öde',aufforderung:'İsteneni yap',abholung:'Belgeyi teslim al',
  beitragsbescheid:'Katkı payını kontrol et ve öde',mahnbescheid:'Ödeme emri: öde veya itiraz et',nachlass:'Miras: kabul et veya reddet',bescheid:'Kararı kontrol et',bestaetigung:'Onayı kontrol et ve sakla',
  benachrichtigung:'Bildirimi oku ve gereğini yap',bussgeldbescheid:'Para cezasını öde veya itiraz et'});
 bvTexteMelden('en',{gLeser:'Kleinkram’s two readers read this differently.'},{steuerbescheid:'Check the tax assessment, pay if due',aufforderung:'Do what is required',abholung:'Collect the document',
  beitragsbescheid:'Check and pay the contribution',mahnbescheid:'Court payment order: pay or object',nachlass:'Inheritance: accept or disclaim',bescheid:'Check the decision',bestaetigung:'Check and file the confirmation',
  benachrichtigung:'Read the notice and act on it',bussgeldbescheid:'Pay the fine or object'});
})();
