/* Kleinkram · Brief verstehen: Kleinkrams eigene Beschriftungen in den Erklärsprachen
   ------------------------------------------------------------------------------------------------------------
   Die Erklärtexte zu einem Brief kommen aus der Engine (über die Zwischenschicht, 36). Hier stehen nur die Beschriftungen,
   die Kleinkram selbst auf den Brief-Bildschirm, in die Nachfrage „Das ist ein Brief“ und in den Aufgaben-Entwurf schreibt.
   Der Rest der App bleibt Deutsch.

   Eine Sprache wird angeboten, wenn die Engine sie kann UND sie hier gemeldet ist (bvSprachen in 37).
   Neue Sprache: bvTexteMelden('xx', {…dieselben Schlüssel wie bei 'de'…}, {…Aufgaben…}) – in dieser Datei oder in einer
   eigenen, die nach dieser geladen wird. Fehlt ein Schlüssel, zeigt Kleinkram den deutschen Text.
   {x} sind Platzhalter. pruefstand/brief.js prüft, dass jede Sprache alle Schlüssel und dieselben Platzhalter hat.

   Stand der Übersetzungen: Türkisch und Englisch sind von Claude geschrieben und von keinem Muttersprachler geprüft –
   das steht auch in der App (Schlüssel roh, sprRoh). */
"use strict";
const BV_UI={};     /* Sprache → Schlüssel → Text */
const BV_AUFG={};   /* Sprache → Briefart → Vorschlag für die Aufgabe; dazu neg (laut Brief nicht zahlen) und sonst */
function bvTexteMelden(id,texte,aufgaben){BV_UI[id]=Object.assign(BV_UI[id]||{},texte);if(aufgaben)BV_AUFG[id]=Object.assign(BV_AUFG[id]||{},aufgaben)}

/* ---------- Deutsch (einfaches Deutsch; ohne Anrede, bis „Sie“ oder „du“ entschieden ist) ---------- */
bvTexteMelden('de',{
 /* Brief-Bildschirm: Rahmen */
 titel:'Brief verstehen',zu:'Schließen',mehr:'Mehr zu diesem Brief',
 tabErkl:'Erklärt',tabOrig:'Original',tabAntw:'Antworten',
 brief:'Brief',briefVom:'Brief vom {d}',abgelegt:'abgelegt',
 /* Reiter „Erklärt“ */
 unsicher:'unsicher gelesen – bitte mit dem Brief vergleichen',unsicherLeser:'zwei Leser lesen verschieden – bitte am Brief prüfen',
 gZwei:'Die zwei Leser lesen „{a}“ und „{b}“.',gEiner:'Nur einer der zwei Leser findet „{a}“.',gZahlung:'Zahlen ja oder nein',gZahlungSatz:'Die zwei Leser lesen das verschieden.',
 gZiffer:'Eine Ziffer ist unsicher gelesen.',gZeile:'Die Zeile ist unscharf gelesen.',gBetraege:'Im Brief stehen mehrere Beträge. Kleinkrams Rechnungs-Leser findet {b}.',vergleichen:'Bitte mit dem Brief vergleichen.',
 hinweis:'Kleinkram erklärt nach festen Regeln – ohne KI, ohne Internet. Der Brief verlässt das Handy nicht. Das ersetzt keine Beratung: Es gilt, was im Brief steht.',
 roh:'',
 /* Reiter „Original“ */
 satz:'Satz für Satz',ganz:'Ganzer Brief',foto:'Foto zeigen',seiten:'{n} Seiten',fotoAlt:'Foto des Briefs',
 seiteFrage:'Hat der Brief noch eine Seite? Die Rechtsbehelfsbelehrung mit der Widerspruchsfrist steht oft auf der letzten.',seiteFoto:'Weitere Seite fotografieren',galerie:'Aus Galerie',
 saetze:'{m} von {n} Sätzen stammen aus festen Satzmustern, der Rest ist nach Regeln vereinfacht. Daten, Beträge und Nummern bleiben unverändert. Antippen zeigt, was im Brief steht.',
 saetzeAlle:'Alle {n} Sätze stammen aus festen Satzmustern. Daten, Beträge und Nummern bleiben unverändert. Antippen zeigt, was im Brief steht.',
 saetzeKeine:'Die Sätze sind nach Regeln vereinfacht. Daten, Beträge und Nummern bleiben unverändert. Antippen zeigt, was im Brief steht.',
 imBrief:'Im Brief steht:',imGanzen:'Im ganzen Brief zeigen',sprDe:'Deutsch',
 /* Reiter „Antworten“ */
 antwIntro:'Kleinkram schreibt den Brief vor – als PDF zum Drucken, Teilen und Unterschreiben. Verschickt wird nichts von allein.',antwDeutsch:'',
 antwLeer:'Für diese Art Brief gibt es keinen fertigen Antwortbrief. Unten lässt sich ein eigener schreiben.',
 alsBrief:'Als Brief schreiben',kopieren:'Text kopieren',eigener:'Eigenen Brief schreiben',
 ueberweisen:'Überweisung vorbereiten',ueberweisenHinweis:'Öffnet Kleinkrams Rechnungs-Fenster mit GiroCode. Überwiesen wird nie von allein.',
 /* Knöpfe unten */
 aufgErledigt:'Aufgabe erledigt',aufgAnsehen:'Aufgabe ansehen',fristAufg:'Frist als Aufgabe',alsAufg:'Als Aufgabe',rechnung:'Rechnung öffnen',erledigt:'Erledigt',alsErledigt:'Als erledigt markieren',ablegen:'Ablegen',
 /* Meldungen */
 kopiert:'Text kopiert.',kopierFehler:'Kopieren ging hier nicht.',nichtAuswertbar:'Diesen Text kann Kleinkram nicht auswerten.',keineZahlung:'Im Brief steht keine Zahlung, die Kleinkram sicher lesen kann.',
 /* Mehr zu diesem Brief */
 artAendern:'Briefart ändern',textKorr:'Text korrigieren',nurDok:'Nur als Dokument ablegen',erkanntAls:'Erkannt als „{a}“',an:' an: {w}',ausgewertet:'Ausgewertet nach festen Regeln im Gerät ({e}).',
 etwasAnderes:'Etwas anderes',textKorrHinweis:'Hat die Texterkennung sich verlesen? Hier lässt sich der Text ändern. Danach wertet Kleinkram neu aus.',neuAuswerten:'Neu auswerten',zuWenig:'Das ist zu wenig Text.',
 /* Schließen ohne Ablegen */
 nichtAbgelegt:'Brief noch nicht abgelegt',bleibtStapel:'Ohne Ablegen bleibt das Blatt im Papier-Stapel.',istWeg:'Ohne Ablegen sind Foto und Erklärung weg.',imStapel:'Im Stapel lassen',nichtAblegen:'Nicht ablegen',
 /* Aufgabe als Entwurf */
 aufgTitel:'Aufgabe – bitte prüfen',aufgEntwurf:'Das ist ein Entwurf. Angelegt wird erst nach der Bestätigung unten.',was:'Was?',faellig:'Fällig am',
 datumUnsicher:'Das Datum ist unsicher gelesen. Bitte mit dem Brief vergleichen und selbst eintragen.',uebernehmen:'{d} übernehmen',mehrFristenAufg:'Im Brief stehen mehrere mögliche Fristen. Welche gilt?',
 imBriefSteht:'{w} im Brief: „{t}“',berechnet:'{w} berechnet. Feiertage bitte selbst prüfen.',betragLaut:'Betrag laut Brief: {b}',betragUnsicher:' (unsicher – bitte vergleichen)',ueberweistNichts:'Kleinkram überweist nichts.',
 schritte:'Schritte ({n})',aufgOk:'Stimmt so – Aufgabe anlegen',brauchtNamen:'Die Aufgabe braucht einen Namen.',angelegtAm:'Aufgabe angelegt, fällig {d}.',angelegtOhne:'Aufgabe angelegt, ohne Datum.',
 /* Nachfrage „Das ist ein Brief“ und Hinweise beim Ablegen */
 erkannt:'Brief erkannt',dasIstBrief:'Das ist ein Brief',vomAmt:'Brief vom Amt',einText:'Kleinkram erklärt ihn in einfachen Worten: worum es geht, was zu tun ist und bis wann. Alles im Gerät, ohne Internet.',
 jetzt:'Jetzt verstehen',nurAblegen:'Nur ablegen',alsRechnung:'Als Rechnung ablegen',pdfOeffnen:'PDF öffnen',
 kannErklaeren:'Kleinkram kann ihn erklären.',verstehen:'Verstehen',briefVerstehen:'Brief verstehen',
 abgelegtKopf:'Abgelegt',warAmt:'Das war ein Brief vom Amt',sollErklaeren:'Soll Kleinkram ihn in einfachen Worten erklären?',neinDanke:'Nein, danke',
 /* Start über „Alles“ */
 papiere:'Papiere & Briefe',startText:'Brief vom Amt, von der Kasse oder vom Vermieter fotografieren. Kleinkram erklärt ihn in einfachen Worten, zeigt die Frist und was zu tun ist.',
 fotografieren:'Brief fotografieren',textStatt:'Text einfügen statt Foto',textPlatz:'Text des Briefs einfügen',erklaeren:'Erklären',zuletzt:'Zuletzt',
 lokal:'Alles läuft im Gerät – ohne Internet, ohne KI. Der Brief verlässt das Handy nicht.',bitteText:'Bitte den Text des Briefs einfügen.',
 /* Foto und PDF lesen */
 bildFehler:'Das Bild ließ sich nicht öffnen.',lese:'Lese den Brief …',erkenne:'Erkenne den Text …',abbrechen:'Abbrechen',kaumText:'Kaum Text erkannt. Bitte bei gutem Licht noch einmal fotografieren.',
 leseSeite:'Lese die Seite …',keinTextSeite:'Auf der Seite wurde kein Text erkannt.',seiteDazu:'Seite {n} ist dazugekommen.',pdfOhneText:'Diese PDF enthält keinen lesbaren Text (z. B. ein Scan). Fotografiere den Brief stattdessen.',
 /* Sprache der Erklärung */
 sprTitel:'Sprache der Erklärung',sprText:'In dieser Sprache erklärt Kleinkram Briefe. Der Rest der App bleibt Deutsch.',sprZeile:'Erklären auf:',sprIntro:'Briefe vom Amt erklären auf:',
 sprNote:'Kleinkram erklärt Briefe vom Amt in einfachem Deutsch.',sprGewaehlt:'Briefe erklärt Kleinkram jetzt in einfachem Deutsch.',
 sprRoh:'Türkisch und Englisch hat noch kein Muttersprachler geprüft. Im Zweifel gilt der deutsche Brief.'
},{mitwirkung:'Unterlagen nachreichen',einladung:'Termin wahrnehmen',anhoerung:'Anhörung beantworten',rueckforderung:'Rückforderung prüfen: Widerspruch oder zahlen',bewilligung:'Bescheid prüfen und aufheben',
 ablehnung:'Ablehnung prüfen, ggf. Widerspruch einlegen',mahnung:'Mahnung bezahlen',zahlungsaufforderung:'Rechnung bezahlen',erinnerung_steuer:'Steuererklärung abgeben',information:'Brief lesen und ablegen',
 sonstiges:'Brief prüfen',sonst:'Brief prüfen',neg:'Brief prüfen – laut Brief nicht zahlen'});

/* ---------- Türkçe (Anrede wie in den Engine-Texten: „siz“) ---------- */
bvTexteMelden('tr',{
 titel:'Mektubu anla',zu:'Kapat',mehr:'Bu mektupla ilgili diğer seçenekler',
 tabErkl:'Açıklama',tabOrig:'Asıl metin',tabAntw:'Cevap',
 brief:'Mektup',briefVom:'{d} tarihli mektup',abgelegt:'dosyalandı',
 unsicher:'okuma kesin değil – lütfen mektupla karşılaştırın',unsicherLeser:'iki okuyucu farklı okuyor – lütfen mektupla karşılaştırın',
 gZwei:'İki okuyucu “{a}” ve “{b}” okuyor.',gEiner:'İki okuyucudan yalnızca biri “{a}” buluyor.',gZahlung:'Ödeme var mı, yok mu',gZahlungSatz:'İki okuyucu bunu farklı okuyor.',
 gZiffer:'Bir rakam kesin okunamadı.',gZeile:'Bu satır bulanık okundu.',gBetraege:'Mektupta birden fazla tutar var. Kleinkram’ın fatura okuyucusu {b} buluyor.',vergleichen:'Lütfen mektupla karşılaştırın.',
 hinweis:'Kleinkram sabit kurallarla açıklar – yapay zekâ yok, internet yok. Mektup telefondan dışarı çıkmaz. Bu, danışmanlığın yerini tutmaz: Mektupta ne yazıyorsa o geçerlidir.',
 roh:'Türkçe metinleri henüz ana dili Türkçe olan biri kontrol etmedi. Emin değilseniz Almanca mektup geçerlidir.',
 satz:'Cümle cümle',ganz:'Mektubun tamamı',foto:'Fotoğrafı göster',seiten:'{n} sayfa',fotoAlt:'Mektubun fotoğrafı',
 seiteFrage:'Mektubun başka bir sayfası var mı? İtiraz süresini anlatan bölüm (Rechtsbehelfsbelehrung) çoğu zaman son sayfadadır.',seiteFoto:'Sonraki sayfayı çek',galerie:'Galeriden',
 saetze:'{n} cümleden {m} tanesi sabit cümle kalıplarıyla çevrildi. Diğerleri sade Almanca olarak duruyor; onlar için henüz çeviri yok. Tarihler, tutarlar ve numaralar değişmez. Bir cümleye dokununca mektupta ne yazdığı görünür.',
 saetzeAlle:'Bütün cümleler sabit cümle kalıplarıyla çevrildi. Tarihler, tutarlar ve numaralar değişmez. Bir cümleye dokununca mektupta ne yazdığı görünür.',
 saetzeKeine:'Bu mektubun cümleleri için henüz çeviri yok; sade Almanca olarak duruyorlar. “Açıklama” sekmesi Türkçedir. Bir cümleye dokununca mektupta ne yazdığı görünür.',
 imBrief:'Mektupta şöyle yazıyor:',imGanzen:'Mektubun tamamında göster',sprDe:'Almanca',
 antwIntro:'Kleinkram cevap mektubunu sizin için hazırlar – yazdırmak, paylaşmak ve imzalamak üzere PDF olarak. Hiçbir şey kendiliğinden gönderilmez.',antwDeutsch:'Cevap mektubu Almancadır, çünkü kurum Almanca okur. Ne söylediğini burada Türkçe görürsünüz.',
 antwLeer:'Bu tür mektup için hazır bir cevap mektubu yok. Aşağıdan kendi mektubunuzu yazabilirsiniz.',
 alsBrief:'Mektup olarak yaz',kopieren:'Metni kopyala',eigener:'Farklı bir mektup yaz',
 ueberweisen:'Havaleyi hazırla',ueberweisenHinweis:'Kleinkram’ın GiroCode’lu fatura penceresini açar. Para hiçbir zaman kendiliğinden gönderilmez.',
 aufgErledigt:'Görev tamamlandı',aufgAnsehen:'Görevi göster',fristAufg:'Son tarihi görev yap',alsAufg:'Görev olarak ekle',rechnung:'Faturayı aç',erledigt:'Tamamlandı',alsErledigt:'Tamamlandı olarak işaretle',ablegen:'Dosyala',
 kopiert:'Metin kopyalandı.',kopierFehler:'Kopyalama burada yapılamadı.',nichtAuswertbar:'Kleinkram bu metni değerlendiremiyor.',keineZahlung:'Mektupta Kleinkram’ın kesin okuyabildiği bir ödeme yok.',
 artAendern:'Mektup türünü değiştir',textKorr:'Metni düzelt',nurDok:'Yalnızca belge olarak dosyala',erkanntAls:'“{a}” olarak tanındı',an:' – şu kelimelerden: {w}',ausgewertet:'Cihazda sabit kurallarla değerlendirildi ({e}).',
 etwasAnderes:'Başka bir şey',textKorrHinweis:'Metin tanıma yanlış mı okudu? Metni burada düzeltebilirsiniz. Ardından Kleinkram yeniden değerlendirir.',neuAuswerten:'Yeniden değerlendir',zuWenig:'Bu metin çok kısa.',
 nichtAbgelegt:'Mektup henüz dosyalanmadı',bleibtStapel:'Dosyalamazsanız sayfa kâğıt yığınında kalır.',istWeg:'Dosyalamazsanız fotoğraf ve açıklama kaybolur.',imStapel:'Yığında bırak',nichtAblegen:'Dosyalamadan kapat',
 aufgTitel:'Görev – lütfen kontrol edin',aufgEntwurf:'Bu bir taslaktır. Görev ancak aşağıda onayladıktan sonra oluşturulur.',was:'Ne yapılacak?',faellig:'Son gün',
 datumUnsicher:'Tarih kesin okunamadı. Lütfen mektupla karşılaştırın ve tarihi kendiniz girin.',uebernehmen:'{d} tarihini kullan',mehrFristenAufg:'Mektupta birden fazla olası son tarih var. Hangisi geçerli?',
 imBriefSteht:'{w} – mektupta: “{t}”',berechnet:'Bu tarih hesaplandı. Lütfen resmî tatilleri kendiniz kontrol edin.',betragLaut:'Mektuba göre tutar: {b}',betragUnsicher:' (kesin değil – lütfen karşılaştırın)',ueberweistNichts:'Kleinkram para göndermez.',
 schritte:'Adımlar ({n})',aufgOk:'Doğru – görevi oluştur',brauchtNamen:'Görevin bir adı olmalı.',angelegtAm:'Görev oluşturuldu, son gün: {d}.',angelegtOhne:'Görev oluşturuldu, tarihsiz.',
 erkannt:'Mektup tanındı',dasIstBrief:'Bu bir mektup',vomAmt:'Resmî mektup',einText:'Kleinkram onu sade bir dille açıklar: konu ne, ne yapmanız gerekiyor ve ne zamana kadar. Her şey cihazda, internet olmadan.',
 jetzt:'Şimdi açıkla',nurAblegen:'Yalnızca dosyala',alsRechnung:'Fatura olarak dosyala',pdfOeffnen:'PDF’i aç',
 kannErklaeren:'Kleinkram onu açıklayabilir.',verstehen:'Açıkla',briefVerstehen:'Mektubu açıkla',
 abgelegtKopf:'Dosyalandı',warAmt:'Bu resmî bir mektuptu',sollErklaeren:'Kleinkram onu sade bir dille açıklasın mı?',neinDanke:'Hayır, teşekkürler',
 papiere:'Evrak ve mektuplar',startText:'Kurumdan, sağlık sigortasından veya ev sahibinden gelen mektubun fotoğrafını çekin. Kleinkram onu sade bir dille açıklar, son tarihi ve yapılması gerekenleri gösterir.',
 fotografieren:'Mektubun fotoğrafını çek',textStatt:'Fotoğraf yerine metin yapıştır',textPlatz:'Mektubun metnini buraya yapıştırın',erklaeren:'Açıkla',zuletzt:'Son mektuplar',
 lokal:'Her şey cihazda çalışır – internet yok, yapay zekâ yok. Mektup telefondan dışarı çıkmaz.',bitteText:'Lütfen mektubun metnini yapıştırın.',
 bildFehler:'Resim açılamadı.',lese:'Mektup okunuyor …',erkenne:'Metin tanınıyor …',abbrechen:'İptal',kaumText:'Neredeyse hiç metin tanınmadı. Lütfen iyi ışıkta yeniden çekin.',
 leseSeite:'Sayfa okunuyor …',keinTextSeite:'Sayfada metin tanınmadı.',seiteDazu:'{n}. sayfa eklendi.',pdfOhneText:'Bu PDF’te okunabilir metin yok (örneğin bir tarama). Bunun yerine mektubun fotoğrafını çekin.',
 sprTitel:'Açıklama dili',sprText:'Kleinkram mektupları bu dilde açıklar. Uygulamanın geri kalanı Almanca kalır.',sprZeile:'Açıklama dili:',sprIntro:'Resmî mektupları şu dilde açıkla:',
 sprNote:'Kleinkram resmî mektupları Türkçe açıklar. Uygulamanın geri kalanı Almanca kalır.',sprGewaehlt:'Kleinkram mektupları artık Türkçe açıklıyor.',
 sprRoh:'Çevirileri henüz ana dili konuşan biri kontrol etmedi. Emin değilseniz Almanca mektup geçerlidir.'
},{mitwirkung:'Belgeleri gönder',einladung:'Randevuya git',anhoerung:'Anhörung yazısına cevap ver',rueckforderung:'İade talebini kontrol et: itiraz et veya öde',bewilligung:'Kararı kontrol et ve sakla',
 ablehnung:'Ret kararını kontrol et, gerekirse itiraz et',mahnung:'İhtarı öde',zahlungsaufforderung:'Faturayı öde',erinnerung_steuer:'Vergi beyannamesini ver',information:'Mektubu oku ve dosyala',
 sonstiges:'Mektubu kontrol et',sonst:'Mektubu kontrol et',neg:'Mektubu kontrol et – mektuba göre ödeme yapılmayacak'});

/* ---------- English ---------- */
bvTexteMelden('en',{
 titel:'Understand a letter',zu:'Close',mehr:'More for this letter',
 tabErkl:'Explained',tabOrig:'Original',tabAntw:'Reply',
 brief:'Letter',briefVom:'Letter of {d}',abgelegt:'filed',
 unsicher:'not read with certainty – please compare with the letter',unsicherLeser:'the two readers differ – please compare with the letter',
 gZwei:'The two readers read “{a}” and “{b}”.',gEiner:'Only one of the two readers finds “{a}”.',gZahlung:'Pay or not',gZahlungSatz:'The two readers read this differently.',
 gZiffer:'One digit was not read with certainty.',gZeile:'This line was blurry when read.',gBetraege:'The letter contains several amounts. Kleinkram’s invoice reader finds {b}.',vergleichen:'Please compare with the letter.',
 hinweis:'Kleinkram explains by fixed rules – no AI, no internet. The letter never leaves your phone. This does not replace advice: what the letter says is what counts.',
 roh:'The English texts have not been checked by a native speaker yet. If in doubt, the German letter counts.',
 satz:'Sentence by sentence',ganz:'Whole letter',foto:'Show photo',seiten:'{n} pages',fotoAlt:'Photo of the letter',
 seiteFrage:'Does the letter have another page? The notice on how to object (Rechtsbehelfsbelehrung), with its deadline, is often on the last one.',seiteFoto:'Photograph another page',galerie:'From gallery',
 saetze:'{m} of {n} sentences are translated from fixed sentence patterns. The others are shown in plain German – there is no translation for them yet. Dates, amounts and numbers stay unchanged. Tap a sentence to see what the letter says.',
 saetzeAlle:'All sentences are translated from fixed sentence patterns. Dates, amounts and numbers stay unchanged. Tap a sentence to see what the letter says.',
 saetzeKeine:'There is no translation for the sentences of this letter yet; they are shown in plain German. The “Explained” tab is in English. Tap a sentence to see what the letter says.',
 imBrief:'The letter says:',imGanzen:'Show in the whole letter',sprDe:'German',
 antwIntro:'Kleinkram drafts the reply for you – as a PDF to print, share and sign. Nothing is ever sent on its own.',antwDeutsch:'The reply letter is in German because the office reads German. What it says is shown here in English.',
 antwLeer:'There is no ready-made reply for this kind of letter. You can write your own below.',
 alsBrief:'Write as a letter',kopieren:'Copy text',eigener:'Write your own letter',
 ueberweisen:'Prepare bank transfer',ueberweisenHinweis:'Opens Kleinkram’s invoice window with a GiroCode. Money is never transferred on its own.',
 aufgErledigt:'Task done',aufgAnsehen:'View task',fristAufg:'Deadline as a task',alsAufg:'Add as a task',rechnung:'Open invoice',erledigt:'Done',alsErledigt:'Mark as done',ablegen:'File it',
 kopiert:'Text copied.',kopierFehler:'Copying did not work here.',nichtAuswertbar:'Kleinkram cannot evaluate this text.',keineZahlung:'The letter contains no payment that Kleinkram can read with certainty.',
 artAendern:'Change letter type',textKorr:'Correct the text',nurDok:'File as a document only',erkanntAls:'Recognised as “{a}”',an:' from: {w}',ausgewertet:'Evaluated by fixed rules on the device ({e}).',
 etwasAnderes:'Something else',textKorrHinweis:'Did the text recognition misread something? You can correct the text here. Kleinkram then evaluates it again.',neuAuswerten:'Evaluate again',zuWenig:'That is too little text.',
 nichtAbgelegt:'Letter not filed yet',bleibtStapel:'If you don’t file it, the sheet stays in the paper pile.',istWeg:'If you don’t file it, the photo and the explanation are gone.',imStapel:'Leave in the pile',nichtAblegen:'Close without filing',
 aufgTitel:'Task – please check',aufgEntwurf:'This is a draft. The task is only created after you confirm below.',was:'What?',faellig:'Due on',
 datumUnsicher:'The date was not read with certainty. Please compare with the letter and enter it yourself.',uebernehmen:'Use {d}',mehrFristenAufg:'The letter contains more than one possible deadline. Which one applies?',
 imBriefSteht:'{w} in the letter: “{t}”',berechnet:'This date is calculated. Please check public holidays yourself.',betragLaut:'Amount according to the letter: {b}',betragUnsicher:' (uncertain – please compare)',ueberweistNichts:'Kleinkram does not transfer money.',
 schritte:'Steps ({n})',aufgOk:'Correct – create task',brauchtNamen:'The task needs a name.',angelegtAm:'Task created, due {d}.',angelegtOhne:'Task created, without a date.',
 erkannt:'Letter recognised',dasIstBrief:'This is a letter',vomAmt:'Official letter',einText:'Kleinkram explains it in plain words: what it is about, what you need to do and by when. All on the device, no internet.',
 jetzt:'Explain it now',nurAblegen:'Just file it',alsRechnung:'File as an invoice',pdfOeffnen:'Open PDF',
 kannErklaeren:'Kleinkram can explain it.',verstehen:'Explain',briefVerstehen:'Explain this letter',
 abgelegtKopf:'Filed',warAmt:'That was an official letter',sollErklaeren:'Shall Kleinkram explain it in plain words?',neinDanke:'No, thanks',
 papiere:'Papers & letters',startText:'Photograph a letter from a public office, your health insurer or your landlord. Kleinkram explains it in plain words and shows the deadline and what to do.',
 fotografieren:'Photograph the letter',textStatt:'Paste text instead of a photo',textPlatz:'Paste the text of the letter',erklaeren:'Explain',zuletzt:'Recent',
 lokal:'Everything runs on the device – no internet, no AI. The letter never leaves your phone.',bitteText:'Please paste the text of the letter.',
 bildFehler:'The picture could not be opened.',lese:'Reading the letter …',erkenne:'Recognising the text …',abbrechen:'Cancel',kaumText:'Hardly any text recognised. Please take the photo again in good light.',
 leseSeite:'Reading the page …',keinTextSeite:'No text was recognised on the page.',seiteDazu:'Page {n} has been added.',pdfOhneText:'This PDF contains no readable text (for example a scan). Photograph the letter instead.',
 sprTitel:'Explanation language',sprText:'Kleinkram explains letters in this language. The rest of the app stays German.',sprZeile:'Explain in:',sprIntro:'Explain official letters in:',
 sprNote:'Kleinkram explains official letters in English. The rest of the app stays German.',sprGewaehlt:'Kleinkram now explains letters in English.',
 sprRoh:'The translations have not been checked by native speakers yet. If in doubt, the German letter counts.'
},{mitwirkung:'Send the documents',einladung:'Go to the appointment',anhoerung:'Reply to the hearing letter',rueckforderung:'Check the repayment demand: object or pay',bewilligung:'Check the decision and keep it',
 ablehnung:'Check the refusal, object if needed',mahnung:'Pay the reminder',zahlungsaufforderung:'Pay the bill',erinnerung_steuer:'File the tax return',information:'Read the letter and file it',
 sonstiges:'Check the letter',sonst:'Check the letter',neg:'Check the letter – it says not to pay'});

/* „Was ist neu?“: Die Sprachen gehören zum Hinweis auf „Brief verstehen“ – nur, wenn es wirklich mehr als eine gibt. */
if(typeof NEU!=='undefined'&&typeof bvEngineListe==='function'){const n=NEU.find(x=>x.id==='verstehen');
 const mehr=bvEngineListe().some(a=>{try{return a.sprachen().filter(l=>BV_UI[l.id]).length>1}catch(e){return false}});
 if(n&&mehr&&!n.p.some(x=>/In deiner Sprache/.test(x)))n.p.splice(3,0,'<b>In deiner Sprache:</b> Die Erklärung gibt es auch auf Türkisch und Englisch. Wählen kannst du beim ersten Brief, oben im Brief und unter Alles → Allgemein. Der Rest der App bleibt Deutsch.')}
