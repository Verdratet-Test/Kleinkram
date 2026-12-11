/* Für Prüfungen, die die Einführung nicht brauchen: stellt die Seite so, als wäre sie längst erledigt (bisheriger Nutzer) –
   Einführung weg, keine Erklärungen beim ersten Öffnen, alle „Neu“-Hinweise gesehen. Läuft in der Seite: p.evaluate(OHNE). */
const OHNE=()=>{const s=document.getElementById('setupScr');s&&s.remove();if(typeof INTRO!=='undefined')INTRO=null;S.intro={alt:true};S.set.setupDone=true;if(typeof NEU!=='undefined')S.set.neu=NEU.map(x=>x.id);save()};
module.exports={OHNE};
