/* Kleinkram – Brief verstehen: Engine (regelbasiert, ohne KI, alles im Gerät)
   Gebaut aus data.js, muster.js, engine.js am 13.12.2026. Nicht von Hand ändern – Quellen ändern und neu bauen (node bauen.js).
   Nach außen nur ein Name: BRIEF (im Browser window.BRIEF, in Node module.exports). */
(function () {
'use strict';
// ===== data.js =====
// Kleinkram – Brief verstehen: Daten (Bausteine, Wörter, Antworten, Beispielbriefe)
const LANGS = [
  { id: 'de', name: 'Einfaches Deutsch', loc: 'de-DE', dir: 'ltr' },
  { id: 'tr', name: 'Türkçe', loc: 'tr-TR', dir: 'ltr' },
  { id: 'ar', name: 'العربية', loc: 'ar-u-nu-latn', dir: 'rtl' },
  { id: 'uk', name: 'Українська', loc: 'uk-UA', dir: 'ltr' },
  { id: 'en', name: 'English', loc: 'en-GB', dir: 'ltr' }
];

const UI = {
  de: { why: 'Einfach erklärt', todo: 'Das müssen Sie tun', ifnot: 'Was passiert, wenn nicht?', ask: 'Fragen an den Brief', words: 'Schwierige Wörter aus dem Brief', reply: 'Antworten', frist: 'Frist', termin: 'Termin', wfrist: 'Widerspruch bis', betrag: 'Betrag', missing: 'steht nicht im Brief', calc: 'berechnet', show: 'Stelle im Brief zeigen', left: n => n === 1 ? 'Noch 1 Tag' : `Noch ${n} Tage`, today: 'Heute', over: n => `Seit ${n} ${n === 1 ? 'Tag' : 'Tagen'} vorbei`, sum: 'Ihr Antwortbrief sagt:', read: 'Vorlesen', noDate: 'Im Brief steht kein Datum, bis wann Sie reagieren müssen.', noDocs: 'Im Brief steht keine Liste mit Unterlagen.', docsNote: 'So steht es im Brief:', q: ['Warum habe ich diesen Brief bekommen?', 'Muss ich etwas bezahlen?', 'Bis wann muss ich reagieren?', 'Was passiert, wenn ich nicht reagiere?', 'Welche Unterlagen brauche ich?'] },
  tr: { why: 'Kısaca açıklama', todo: 'Yapmanız gerekenler', ifnot: 'Yapmazsanız ne olur?', ask: 'Mektuba sorun', words: 'Mektuptaki zor kelimeler', reply: 'Cevap yazın', frist: 'Son tarih', termin: 'Randevu', wfrist: 'İtiraz için son tarih', betrag: 'Tutar', missing: 'mektupta yazmıyor', calc: 'hesaplandı', show: 'Mektuptaki yeri göster', left: n => `${n} gün kaldı`, today: 'Bugün', over: n => `${n} gün önce geçti`, sum: 'Cevap mektubunuz şunu söylüyor:', read: 'Sesli oku', noDate: 'Mektupta ne zamana kadar cevap vermeniz gerektiğine dair bir tarih yok.', noDocs: 'Mektupta belge listesi yok.', docsNote: 'Mektupta yazdığı gibi (Almanca):', q: ['Bu mektubu neden aldım?', 'Bir şey ödemem gerekiyor mu?', 'Ne zamana kadar cevap vermeliyim?', 'Cevap vermezsem ne olur?', 'Hangi belgelere ihtiyacım var?'] },
  ar: { why: 'شرح مبسّط', todo: 'ما يجب عليك فعله', ifnot: 'ماذا يحدث إن لم تفعل؟', ask: 'اسأل الرسالة', words: 'كلمات صعبة في الرسالة', reply: 'الرد', frist: 'آخر موعد', termin: 'الموعد', wfrist: 'آخر موعد للاعتراض', betrag: 'المبلغ', missing: 'غير مذكور في الرسالة', calc: 'محسوب', show: 'أظهر المكان في الرسالة', left: n => `الأيام المتبقية: ${n}`, today: 'اليوم', over: n => `انتهى منذ ${n} يوم`, sum: 'رسالة ردّك تقول:', read: 'اقرأ بصوت عالٍ', noDate: 'لا يوجد في الرسالة تاريخ محدد للرد.', noDocs: 'لا توجد في الرسالة قائمة مستندات.', docsNote: 'كما ورد في الرسالة (بالألمانية):', q: ['لماذا وصلتني هذه الرسالة؟', 'هل يجب أن أدفع شيئًا؟', 'حتى متى يجب أن أرد؟', 'ماذا يحدث إذا لم أرد؟', 'ما المستندات التي أحتاجها؟'] },
  uk: { why: 'Простими словами', todo: 'Що потрібно зробити', ifnot: 'Що буде, якщо ні?', ask: 'Запитайте лист', words: 'Складні слова з листа', reply: 'Відповісти', frist: 'Строк', termin: 'Зустріч', wfrist: 'Заперечення до', betrag: 'Сума', missing: 'у листі не вказано', calc: 'розраховано', show: 'Показати місце в листі', left: n => `Залишилось днів: ${n}`, today: 'Сьогодні', over: n => `Минуло днів: ${n}`, sum: 'Ваш лист-відповідь каже:', read: 'Прочитати вголос', noDate: 'У листі немає дати, до якої треба відповісти.', noDocs: 'У листі немає списку документів.', docsNote: 'Як написано в листі (німецькою):', q: ['Чому я отримав(ла) цей лист?', 'Чи потрібно щось платити?', 'До коли треба відповісти?', 'Що буде, якщо я не відповім?', 'Які документи мені потрібні?'] },
  en: { why: 'In plain words', todo: 'What you need to do', ifnot: 'What happens if not?', ask: 'Ask the letter', words: 'Difficult words in the letter', reply: 'Reply', frist: 'Deadline', termin: 'Appointment', wfrist: 'Objection by', betrag: 'Amount', missing: 'not stated in the letter', calc: 'calculated', show: 'Show in letter', left: n => n === 1 ? '1 day left' : `${n} days left`, today: 'Today', over: n => `${n} days ago`, sum: 'Your reply letter says:', read: 'Read aloud', noDate: 'The letter gives no date by which you must respond.', noDocs: 'The letter contains no list of documents.', docsNote: 'As written in the letter (German):', q: ['Why did I get this letter?', 'Do I have to pay anything?', 'By when must I respond?', 'What happens if I don\'t respond?', 'Which documents do I need?'] }
};

// Bausteine je Briefart. Platzhalter: {frist} {termin} {ort} {betrag} {wfrist} {jahr}
const TYPES = {
  mitwirkung: {
    label: 'Aufforderung zur Mitwirkung',
    replies: ['beigefuegt', 'verlaengern'],
    de: { name: 'Das Amt braucht noch Unterlagen', why: 'Sie haben einen Antrag gestellt. Das Amt kann ihn erst fertig bearbeiten, wenn es diese Unterlagen hat.', todo: ['Die Unterlagen aus der Liste im Brief zusammensuchen', 'Kopien machen oder einscannen – die Originale behalten', 'Ihre Nummer aus dem Brief auf jedes Blatt schreiben', 'Bis {frist} beim Amt einreichen', 'Beleg aufheben: Eingangsbestätigung oder Foto vom Einwurf'], ifNot: 'Das Amt darf das Geld ganz oder teilweise nicht zahlen, bis die Unterlagen da sind. Schaffen Sie es nicht rechtzeitig, bitten Sie vor der Frist um mehr Zeit.', pay: 'Nein. In diesem Brief geht es um Unterlagen, nicht um eine Zahlung.' },
    tr: { name: 'Kurum hâlâ belge istiyor', why: 'Bir başvuru yaptınız. Kurum, bu belgeler olmadan başvurunuzu sonuçlandıramaz.', todo: ['Mektuptaki listede yazan belgeleri bir araya getirin', 'Fotokopi çekin veya tarayın – asıllarını saklayın', 'Mektuptaki numaranızı her sayfaya yazın', 'Belgeleri {frist} tarihine kadar kuruma teslim edin', 'Kanıt saklayın: teslim belgesi veya posta kutusuna atarken çekilmiş fotoğraf'], ifNot: 'Belgeler gelene kadar kurum ödemeyi tamamen veya kısmen yapmayabilir. Zamanında yetişemeyecekseniz, süre dolmadan ek süre isteyin.', pay: 'Hayır. Bu mektup bir ödemeyle değil, belgelerle ilgili.' },
    ar: { name: 'الجهة تحتاج إلى مستندات إضافية', why: 'لقد قدّمت طلبًا. لا تستطيع الجهة إنهاء معالجة طلبك قبل أن تصلها هذه المستندات.', todo: ['اجمع المستندات المذكورة في قائمة الرسالة', 'اصنع نسخًا أو امسحها ضوئيًا – واحتفظ بالأصول', 'اكتب رقمك المذكور في الرسالة على كل ورقة', 'سلّم المستندات إلى الجهة قبل {frist}', 'احتفظ بإثبات: وصل الاستلام أو صورة عند وضعها في صندوق البريد'], ifNot: 'يمكن للجهة ألا تدفع المال كليًا أو جزئيًا حتى تصل المستندات. إذا لم تستطع الالتزام بالموعد، فاطلب مهلة إضافية قبل انتهائه.', pay: 'لا. هذه الرسالة تتعلق بمستندات، وليس بدفع مبلغ.' },
    uk: { name: 'Установі ще потрібні документи', why: 'Ви подали заяву. Установа зможе завершити її розгляд лише тоді, коли отримає ці документи.', todo: ['Зберіть документи зі списку в листі', 'Зробіть копії або скани – оригінали залиште собі', 'Напишіть свій номер із листа на кожному аркуші', 'Подайте документи до установи до {frist}', 'Збережіть підтвердження: квитанцію або фото, як кидаєте лист у скриньку'], ifNot: 'Поки документів немає, установа може повністю або частково не виплачувати гроші. Якщо не встигаєте, попросіть більше часу ще до кінця строку.', pay: 'Ні. Цей лист стосується документів, а не оплати.' },
    en: { name: 'The office still needs documents', why: 'You made an application. The office can only finish processing it once it has these documents.', todo: ['Gather the documents listed in the letter', 'Make copies or scans – keep the originals', 'Write your number from the letter on every page', 'Hand them in to the office by {frist}', 'Keep proof: a receipt or a photo of you posting them'], ifNot: 'Until the documents arrive, the office may withhold payments fully or partly. If you can\'t make it in time, ask for more time before the deadline.', pay: 'No. This letter is about documents, not about a payment.' }
  },
  einladung: {
    label: 'Einladung zum Termin',
    replies: ['termin_krank', 'termin_arbeit'],
    de: { name: 'Sie haben einen Termin beim Amt', why: 'Das Jobcenter lädt Sie zu einem Gespräch ein. Sie müssen zu diesem Termin kommen.', todo: ['Termin eintragen: {termin}', 'Ort merken: {ort}', 'Mitbringen, was im Brief steht', 'Können Sie nicht kommen? Vorher Bescheid geben und den Grund nachweisen (z. B. Krankmeldung vom Arzt)', 'Pünktlich da sein – die Einladung mitnehmen'], ifNot: 'Kommen Sie ohne wichtigen Grund nicht, kann das Amt Ihr Geld kürzen. Was genau passiert, steht im Abschnitt „Rechtsfolgenbelehrung“ des Briefs.', pay: 'Nein. In diesem Brief geht es um einen Termin.' },
    tr: { name: 'Kurumda randevunuz var', why: 'Jobcenter sizi bir görüşmeye çağırıyor. Bu randevuya gitmeniz gerekiyor.', todo: ['Randevuyu not edin: {termin}', 'Yeri unutmayın: {ort}', 'Mektupta yazanları yanınıza alın', 'Gelemiyor musunuz? Önceden haber verin ve nedenini belgeleyin (örn. doktor raporu)', 'Zamanında orada olun – davet mektubunu yanınıza alın'], ifNot: 'Önemli bir neden olmadan gitmezseniz kurum paranızda kesinti yapabilir. Tam olarak ne olacağı mektubun „Rechtsfolgenbelehrung“ bölümünde yazıyor.', pay: 'Hayır. Bu mektup bir randevuyla ilgili.' },
    ar: { name: 'لديك موعد في الجهة الحكومية', why: 'يدعوك مركز العمل (Jobcenter) إلى مقابلة. يجب عليك الحضور إلى هذا الموعد.', todo: ['سجّل الموعد: {termin}', 'تذكّر المكان: {ort}', 'أحضر معك ما هو مذكور في الرسالة', 'لا تستطيع الحضور؟ أبلغ الجهة مسبقًا وقدّم إثباتًا للسبب (مثل شهادة مرضية من الطبيب)', 'كن هناك في الوقت المحدد – وخذ الرسالة معك'], ifNot: 'إذا لم تحضر دون سبب مهم، يمكن للجهة أن تخفّض مبلغك. ما سيحدث بالضبط مكتوب في قسم „Rechtsfolgenbelehrung“ في الرسالة.', pay: 'لا. هذه الرسالة تتعلق بموعد.' },
    uk: { name: 'У вас зустріч в установі', why: 'Джобцентр запрошує вас на розмову. На цю зустріч потрібно прийти.', todo: ['Запишіть зустріч: {termin}', 'Запам\'ятайте місце: {ort}', 'Візьміть із собою те, що вказано в листі', 'Не можете прийти? Повідомте заздалегідь і підтвердьте причину (наприклад, лікарняним)', 'Прийдіть вчасно – візьміть запрошення з собою'], ifNot: 'Якщо ви не прийдете без поважної причини, установа може зменшити ваші виплати. Що саме станеться, написано в розділі „Rechtsfolgenbelehrung“ у листі.', pay: 'Ні. Цей лист стосується зустрічі.' },
    en: { name: 'You have an appointment at the office', why: 'The Jobcenter is inviting you to a meeting. You have to attend.', todo: ['Note the appointment: {termin}', 'Remember the place: {ort}', 'Bring what the letter lists', 'Can\'t come? Tell them beforehand and prove the reason (e.g. a doctor\'s sick note)', 'Be on time – bring the letter'], ifNot: 'If you stay away without an important reason, the office may cut your money. What exactly happens is in the „Rechtsfolgenbelehrung“ section of the letter.', pay: 'No. This letter is about an appointment.' }
  },
  anhoerung: {
    label: 'Anhörung',
    replies: ['stellungnahme', 'verlaengern'],
    de: { name: 'Das Amt will Geld zurück – Sie dürfen vorher etwas sagen', why: 'Das Amt glaubt, dass Sie zu viel Geld bekommen haben. Bevor es entscheidet, dürfen Sie Ihre Sicht schreiben. Das ist noch kein Bescheid.', todo: ['Prüfen: Stimmen die Zeiträume und der Betrag ({betrag})?', 'Eigene Unterlagen heraussuchen (z. B. Arbeitsvertrag, Lohnabrechnung, Nachweis, wann Sie etwas gemeldet haben)', 'Antwort schreiben oder den Anhörungsbogen ausfüllen', 'Bis {frist} abschicken', 'Kopie Ihrer Antwort aufheben'], ifNot: 'Sie müssen nicht antworten. Dann entscheidet das Amt nur mit den Unterlagen, die es schon hat – meist kommt danach ein Bescheid mit einer Rückforderung.', pay: 'Noch nicht. Das Amt plant eine Rückforderung von {betrag}. Bezahlt wird erst, wenn ein Bescheid kommt.' },
    tr: { name: 'Kurum para geri istiyor – önce görüşünüzü bildirebilirsiniz', why: 'Kurum size fazla para ödendiğini düşünüyor. Karar vermeden önce kendi görüşünüzü yazabilirsiniz. Bu henüz bir karar (Bescheid) değil.', todo: ['Kontrol edin: Tarihler ve tutar ({betrag}) doğru mu?', 'Kendi belgelerinizi bulun (örn. iş sözleşmesi, maaş bordrosu, bir şeyi ne zaman bildirdiğinizin kanıtı)', 'Cevap yazın veya ekteki formu (Anhörungsbogen) doldurun', '{frist} tarihine kadar gönderin', 'Cevabınızın bir kopyasını saklayın'], ifNot: 'Cevap vermek zorunda değilsiniz. O zaman kurum yalnızca elindeki belgelerle karar verir – genellikle ardından geri ödeme isteyen bir karar gelir.', pay: 'Henüz değil. Kurum {betrag} geri istemeyi planlıyor. Ödeme ancak bir karar (Bescheid) gelince yapılır.' },
    ar: { name: 'الجهة تريد استرداد مال – يمكنك أن تبدي رأيك أولًا', why: 'تعتقد الجهة أنك حصلت على مال أكثر من المستحق. قبل أن تقرر، يحق لك أن تكتب وجهة نظرك. هذا ليس قرارًا (Bescheid) بعد.', todo: ['تحقّق: هل الفترات والمبلغ ({betrag}) صحيحة؟', 'ابحث عن مستنداتك (مثل عقد العمل، كشف الراتب، إثبات متى أبلغت عن الأمر)', 'اكتب ردًا أو املأ استمارة الاستماع (Anhörungsbogen)', 'أرسل الرد قبل {frist}', 'احتفظ بنسخة من ردّك'], ifNot: 'لست مُلزمًا بالرد. عندها تقرر الجهة بناءً على المستندات الموجودة لديها فقط – وغالبًا يأتي بعد ذلك قرار باسترداد المبلغ.', pay: 'ليس بعد. تخطط الجهة لاسترداد {betrag}. الدفع يكون فقط بعد صدور قرار (Bescheid).' },
    uk: { name: 'Установа хоче повернення грошей – спершу ви можете висловитися', why: 'Установа вважає, що ви отримали забагато грошей. Перш ніж ухвалити рішення, вона дає вам змогу письмово пояснити свою позицію. Це ще не рішення (Bescheid).', todo: ['Перевірте: чи правильні періоди та сума ({betrag})?', 'Знайдіть свої документи (наприклад, трудовий договір, розрахунковий лист, доказ, коли ви про щось повідомили)', 'Напишіть відповідь або заповніть бланк (Anhörungsbogen)', 'Надішліть до {frist}', 'Збережіть копію своєї відповіді'], ifNot: 'Відповідати не обов\'язково. Тоді установа вирішить лише на підставі документів, які вже має – зазвичай після цього надходить рішення про повернення коштів.', pay: 'Поки що ні. Установа планує вимагати повернення {betrag}. Платити потрібно лише після рішення (Bescheid).' },
    en: { name: 'The office wants money back – you can respond first', why: 'The office thinks you were paid too much. Before it decides, you may explain your side in writing. This is not a decision (Bescheid) yet.', todo: ['Check: are the periods and the amount ({betrag}) correct?', 'Find your own papers (e.g. work contract, payslip, proof of when you reported something)', 'Write a reply or fill in the enclosed form (Anhörungsbogen)', 'Send it by {frist}', 'Keep a copy of your reply'], ifNot: 'You don\'t have to reply. Then the office decides only on the papers it already has – usually a decision demanding repayment follows.', pay: 'Not yet. The office plans to reclaim {betrag}. You only pay once a decision (Bescheid) arrives.' }
  },
  rueck: {
    label: 'Aufhebungs- und Erstattungsbescheid',
    replies: ['widerspruch', 'raten'],
    de: { name: 'Bescheid: Sie sollen Geld zurückzahlen', why: 'Das Amt hat entschieden: Sie haben zu viel Geld bekommen und sollen {betrag} zurückzahlen. Das ist ein Bescheid – dagegen können Sie sich wehren (Widerspruch).', todo: ['Prüfen: Stimmen Zeitraum und Betrag?', 'Nicht einverstanden? Widerspruch einlegen – bis {wfrist}', 'Einverstanden? {betrag} bis {frist} überweisen – mit dem Verwendungszweck aus dem Brief', 'Können Sie nicht auf einmal zahlen? Ratenzahlung beantragen', 'Umschlag des Briefs aufheben (wegen des Zugangsdatums)'], ifNot: 'Zahlen Sie nicht und legen keinen Widerspruch ein, wird der Bescheid endgültig. Dann kann das Amt das Geld eintreiben oder von laufenden Zahlungen abziehen.', pay: 'Ja, laut Bescheid {betrag} – fällig bis {frist}. Mit einem Widerspruch können Sie den Bescheid prüfen lassen.' },
    tr: { name: 'Karar (Bescheid): Para iade etmeniz isteniyor', why: 'Kurum karar verdi: Size fazla para ödenmiş ve {betrag} geri ödemeniz isteniyor. Bu bir karardır – itiraz (Widerspruch) edebilirsiniz.', todo: ['Kontrol edin: Dönem ve tutar doğru mu?', 'Katılmıyor musunuz? {wfrist} tarihine kadar itiraz (Widerspruch) edin', 'Katılıyor musunuz? {betrag} tutarını {frist} tarihine kadar, mektuptaki ödeme açıklamasıyla havale edin', 'Tek seferde ödeyemiyor musunuz? Taksitle ödeme isteyin', 'Mektubun zarfını saklayın (teslim tarihi için)'], ifNot: 'Ödemez ve itiraz etmezseniz karar kesinleşir. O zaman kurum parayı zorla tahsil edebilir veya devam eden ödemelerden kesebilir.', pay: 'Evet, karara göre {betrag} – son tarih {frist}. İtiraz ederek kararı kontrol ettirebilirsiniz.' },
    ar: { name: 'قرار (Bescheid): مطلوب منك إعادة مبلغ', why: 'قررت الجهة أنك حصلت على مال أكثر من المستحق، وعليك إعادة {betrag}. هذا قرار رسمي – ويمكنك الاعتراض عليه (Widerspruch).', todo: ['تحقّق: هل الفترة والمبلغ صحيحان؟', 'غير موافق؟ قدّم اعتراضًا (Widerspruch) قبل {wfrist}', 'موافق؟ حوّل {betrag} قبل {frist} مع ذكر سبب التحويل المكتوب في الرسالة', 'لا تستطيع الدفع دفعة واحدة؟ اطلب الدفع بالتقسيط', 'احتفظ بظرف الرسالة (لإثبات تاريخ الاستلام)'], ifNot: 'إذا لم تدفع ولم تعترض، يصبح القرار نهائيًا. عندها يمكن للجهة تحصيل المبلغ أو خصمه من المدفوعات الجارية.', pay: 'نعم، وفق القرار {betrag} – آخر موعد {frist}. بالاعتراض يمكنك أن تطلب مراجعة القرار.' },
    uk: { name: 'Рішення (Bescheid): від вас вимагають повернути гроші', why: 'Установа вирішила: ви отримали забагато грошей і маєте повернути {betrag}. Це офіційне рішення – його можна оскаржити (Widerspruch).', todo: ['Перевірте: чи правильні період і сума?', 'Не згодні? Подайте заперечення (Widerspruch) до {wfrist}', 'Згодні? Перекажіть {betrag} до {frist} із призначенням платежу з листа', 'Не можете сплатити одразу? Попросіть розстрочку', 'Збережіть конверт (через дату отримання)'], ifNot: 'Якщо не заплатите і не оскаржите, рішення стане остаточним. Тоді установа може стягнути гроші або утримати їх із поточних виплат.', pay: 'Так, згідно з рішенням {betrag} – до {frist}. Запереченням можна домогтися перевірки рішення.' },
    en: { name: 'Decision (Bescheid): you\'re asked to pay money back', why: 'The office has decided you were paid too much and must repay {betrag}. This is a formal decision – you can object to it (Widerspruch).', todo: ['Check: are the period and amount correct?', 'Disagree? File an objection (Widerspruch) by {wfrist}', 'Agree? Transfer {betrag} by {frist} with the payment reference from the letter', 'Can\'t pay at once? Ask to pay in instalments', 'Keep the envelope (for the date you received it)'], ifNot: 'If you neither pay nor object, the decision becomes final. The office can then collect the money or deduct it from ongoing payments.', pay: 'Yes, according to the decision {betrag} – due by {frist}. An objection gets the decision reviewed.' }
  },
  mahnung: {
    label: 'Mahnung',
    replies: ['bezahlt', 'raten'],
    de: { name: 'Mahnung: Eine Zahlung ist noch offen', why: 'Das Amt hat eine fällige Zahlung noch nicht bekommen. Insgesamt offen: {betrag}.', todo: ['Prüfen: Haben Sie schon bezahlt? Dann den Kontoauszug bereithalten', 'Sonst {betrag} bis {frist} überweisen – mit der Nummer aus dem Brief als Verwendungszweck', 'Säumniszuschläge (Strafgebühr fürs Zuspätzahlen) mitbezahlen', 'Können Sie nicht zahlen? Sofort Ratenzahlung oder Stundung beantragen'], ifNot: 'Jeden Monat kommt eine weitere Strafgebühr dazu. Danach darf das Amt das Geld mit Zwang holen, zum Beispiel vom Konto oder Lohn – das kostet zusätzlich.', pay: 'Ja: {betrag} bis {frist}.' },
    tr: { name: 'İhtar (Mahnung): Bir ödeme hâlâ açık', why: 'Kurum vadesi gelen bir ödemeyi henüz almadı. Toplam açık tutar: {betrag}.', todo: ['Kontrol edin: Zaten ödediniz mi? O zaman hesap dökümünüzü hazır tutun', 'Ödemediyseniz {betrag} tutarını {frist} tarihine kadar havale edin – açıklamaya mektuptaki numarayı yazın', 'Gecikme zamlarını (Säumniszuschläge) da ödeyin', 'Ödeyemiyor musunuz? Hemen taksit veya erteleme isteyin'], ifNot: 'Her ay yeni bir gecikme zammı eklenir. Ardından kurum parayı zorla alabilir, örneğin hesabınızdan veya maaşınızdan – bu ek masraf demektir.', pay: 'Evet: {betrag}, son tarih {frist}.' },
    ar: { name: 'إنذار بالدفع (Mahnung): دفعة لم تُسدَّد بعد', why: 'لم تستلم الجهة دفعة مستحقة بعد. المبلغ المفتوح الإجمالي: {betrag}.', todo: ['تحقّق: هل دفعت بالفعل؟ إذن جهّز كشف الحساب', 'وإلا فحوّل {betrag} قبل {frist} – واكتب الرقم المذكور في الرسالة في سبب التحويل', 'ادفع أيضًا غرامات التأخير (Säumniszuschläge)', 'لا تستطيع الدفع؟ اطلب فورًا التقسيط أو التأجيل'], ifNot: 'كل شهر تُضاف غرامة تأخير جديدة. بعد ذلك يحق للجهة تحصيل المال بالإكراه، مثلًا من حسابك أو راتبك – وهذا يكلّف أكثر.', pay: 'نعم: {betrag} قبل {frist}.' },
    uk: { name: 'Нагадування (Mahnung): платіж ще не сплачено', why: 'Установа ще не отримала належний платіж. Загалом до сплати: {betrag}.', todo: ['Перевірте: ви вже заплатили? Тоді тримайте виписку з рахунку напоготові', 'Інакше перекажіть {betrag} до {frist} – номер із листа в призначенні платежу', 'Сплатіть також пені за прострочення (Säumniszuschläge)', 'Не можете заплатити? Негайно попросіть розстрочку або відстрочку'], ifNot: 'Щомісяця додається нова пеня. Потім установа може стягнути гроші примусово, наприклад з рахунку чи зарплати – це коштує додатково.', pay: 'Так: {betrag} до {frist}.' },
    en: { name: 'Reminder (Mahnung): a payment is still open', why: 'The office hasn\'t received a payment that was due. Total outstanding: {betrag}.', todo: ['Check: have you already paid? Then keep your bank statement ready', 'Otherwise transfer {betrag} by {frist} – with the number from the letter as payment reference', 'Pay the late-payment surcharges (Säumniszuschläge) too', 'Can\'t pay? Ask straight away for instalments or a deferral'], ifNot: 'A new surcharge is added every month. After that the office may collect the money by force, e.g. from your account or wages – which costs extra.', pay: 'Yes: {betrag} by {frist}.' }
  },
  erinnerung: {
    label: 'Erinnerung Steuererklärung',
    replies: ['erledigt_st', 'verlaengern'],
    de: { name: 'Erinnerung: Steuererklärung fehlt', why: 'Das Finanzamt meint, dass Sie eine Steuererklärung für {jahr} abgeben müssen. Sie ist bisher nicht angekommen.', todo: ['Unterlagen für {jahr} sammeln (Lohnsteuerbescheinigung, Belege)', 'Steuererklärung bis {frist} abgeben – z. B. über ELSTER', 'Schaffen Sie es nicht? Vor der Frist schriftlich um Verlängerung bitten', 'Schon abgegeben? Datum und Bestätigung aufheben'], ifNot: 'Das Finanzamt kann eine Strafgebühr für die Verspätung verlangen (Verspätungszuschlag), ein Strafgeld festsetzen, bis Sie abgeben (Zwangsgeld), oder Ihre Steuer schätzen.', pay: 'Jetzt nicht. Aber wenn Sie nicht abgeben, können Strafgebühren dazukommen.' },
    tr: { name: 'Hatırlatma: Vergi beyannamesi eksik', why: 'Vergi dairesi {jahr} yılı için vergi beyannamesi vermeniz gerektiğini düşünüyor. Beyanname şimdiye kadar ulaşmadı.', todo: ['{jahr} yılı belgelerini toplayın (Lohnsteuerbescheinigung, makbuzlar)', 'Beyannameyi {frist} tarihine kadar verin – örneğin ELSTER üzerinden', 'Yetişemiyor musunuz? Süre dolmadan yazılı olarak uzatma isteyin', 'Zaten verdiniz mi? Tarihi ve onayı saklayın'], ifNot: 'Vergi dairesi gecikme cezası (Verspätungszuschlag) isteyebilir, beyannameyi verene kadar zorlama parası (Zwangsgeld) koyabilir veya verginizi tahmini olarak hesaplayabilir.', pay: 'Şu an hayır. Ama beyanname vermezseniz cezalar eklenebilir.' },
    ar: { name: 'تذكير: الإقرار الضريبي غير موجود', why: 'ترى مصلحة الضرائب أن عليك تقديم إقرار ضريبي عن سنة {jahr}. لم يصل الإقرار حتى الآن.', todo: ['اجمع مستندات سنة {jahr} (شهادة ضريبة الأجور Lohnsteuerbescheinigung والإيصالات)', 'قدّم الإقرار قبل {frist} – مثلًا عبر ELSTER', 'لا تستطيع الالتزام بالموعد؟ اطلب التمديد كتابيًا قبل انتهائه', 'قدّمته بالفعل؟ احتفظ بالتاريخ وبالتأكيد'], ifNot: 'يمكن لمصلحة الضرائب أن تفرض غرامة تأخير (Verspätungszuschlag)، أو غرامة إجبارية حتى تقدّم الإقرار (Zwangsgeld)، أو أن تقدّر ضريبتك تقديرًا.', pay: 'ليس الآن. لكن إذا لم تقدّم الإقرار فقد تُضاف غرامات.' },
    uk: { name: 'Нагадування: немає податкової декларації', why: 'Податкова вважає, що ви маєте подати декларацію за {jahr} рік. Вона досі не надійшла.', todo: ['Зберіть документи за {jahr} рік (Lohnsteuerbescheinigung, квитанції)', 'Подайте декларацію до {frist} – наприклад, через ELSTER', 'Не встигаєте? Ще до кінця строку письмово попросіть продовження', 'Уже подали? Збережіть дату й підтвердження'], ifNot: 'Податкова може нарахувати штраф за запізнення (Verspätungszuschlag), призначити примусовий штраф, доки ви не подасте (Zwangsgeld), або оцінити ваш податок самостійно.', pay: 'Зараз ні. Але якщо не подасте декларацію, можуть додатися штрафи.' },
    en: { name: 'Reminder: tax return missing', why: 'The tax office believes you must file a tax return for {jahr}. It hasn\'t arrived yet.', todo: ['Gather your papers for {jahr} (Lohnsteuerbescheinigung, receipts)', 'File the return by {frist} – e.g. via ELSTER', 'Can\'t make it? Ask in writing for an extension before the deadline', 'Already filed? Keep the date and confirmation'], ifNot: 'The tax office can charge a late-filing penalty (Verspätungszuschlag), set a coercive fine until you file (Zwangsgeld), or estimate your tax.', pay: 'Not now. But if you don\'t file, penalties may be added.' }
  },
  unbekannt: {
    label: 'nicht sicher erkannt',
    replies: ['verlaengern'],
    de: { name: 'Briefart nicht sicher erkannt', why: 'Diese Briefart kennt Kleinkram noch nicht sicher. Unten stehen die gefundene Frist, schwierige Wörter und die vereinfachten Sätze.', todo: ['Frist prüfen: {frist}', 'Im Zweifel beim Absender nachfragen oder eine Beratungsstelle fragen'], ifNot: 'Das kann Kleinkram bei dieser Briefart nicht sicher sagen.', pay: 'Gefundener Betrag: {betrag}. Ob Sie zahlen müssen, kann Kleinkram hier nicht sicher sagen.' },
    tr: { name: 'Mektup türü kesin tanınamadı', why: 'Kleinkram bu mektup türünü henüz kesin tanımıyor. Aşağıda bulunan son tarih, zor kelimeler ve sadeleştirilmiş cümleler var.', todo: ['Son tarihi kontrol edin: {frist}', 'Emin değilseniz gönderene veya bir danışma merkezine sorun'], ifNot: 'Kleinkram bunu bu mektup türü için kesin söyleyemez.', pay: 'Bulunan tutar: {betrag}. Ödemeniz gerekip gerekmediğini Kleinkram burada kesin söyleyemez.' },
    ar: { name: 'لم يتم التعرف على نوع الرسالة بشكل مؤكد', why: 'لا يعرف Kleinkram هذا النوع من الرسائل بشكل مؤكد بعد. في الأسفل تجد الموعد الذي وُجد، والكلمات الصعبة، والجمل المبسّطة.', todo: ['تحقّق من الموعد: {frist}', 'عند الشك اسأل المُرسِل أو مركز استشارة'], ifNot: 'لا يستطيع Kleinkram قول ذلك بثقة لهذا النوع من الرسائل.', pay: 'المبلغ الذي وُجد: {betrag}. لا يستطيع Kleinkram أن يحدد هنا بثقة إن كان عليك الدفع.' },
    uk: { name: 'Тип листа не розпізнано напевно', why: 'Kleinkram ще не знає цей тип листа напевно. Нижче – знайдений строк, складні слова і спрощені речення.', todo: ['Перевірте строк: {frist}', 'Якщо сумніваєтеся, запитайте відправника або консультаційний центр'], ifNot: 'Для цього типу листа Kleinkram не може сказати це напевно.', pay: 'Знайдена сума: {betrag}. Чи треба платити, Kleinkram тут напевно сказати не може.' },
    en: { name: 'Letter type not recognised for sure', why: 'Kleinkram doesn\'t know this kind of letter for sure yet. Below are the deadline found, difficult words and the simplified sentences.', todo: ['Check the deadline: {frist}', 'If in doubt, ask the sender or an advice centre'], ifNot: 'Kleinkram can\'t say this for sure for this kind of letter.', pay: 'Amount found: {betrag}. Kleinkram can\'t say for sure here whether you have to pay.' }
  }
};

// Schwierige Wörter: [Wort, Muster, de, tr, ar, uk, en]
const GLOSSAR = [
  ['Mitwirkung', /mitwirk/i, 'Mithilfe: Sie geben dem Amt Auskunft und Unterlagen.', 'İşbirliği: Kuruma bilgi ve belge vermeniz.', 'التعاون: أن تقدّم للجهة المعلومات والمستندات.', 'Співпраця: ви надаєте установі відомості та документи.', 'Cooperation: giving the office information and documents.'],
  ['Versagung', /versag/i, 'Ablehnung: Das Amt zahlt (vorerst) nicht.', 'Ret: Kurum (şimdilik) ödeme yapmaz.', 'الرفض: الجهة لا تدفع (مؤقتًا).', 'Відмова: установа (поки що) не платить.', 'Refusal: the office does not pay (for now).'],
  ['Entziehung', /entzieh|entzogen/i, 'Laufendes Geld wird gestoppt.', 'Devam eden ödeme durdurulur.', 'يتم إيقاف المبلغ الجاري.', 'Поточні виплати припиняють.', 'Ongoing payments are stopped.'],
  ['Bescheid', /bescheid(?!igung)/i, 'Schriftliche Entscheidung des Amts. Dagegen kann man sich wehren.', 'Kurumun yazılı kararı. Buna itiraz edilebilir.', 'قرار مكتوب من الجهة. يمكن الاعتراض عليه.', 'Письмове рішення установи. Його можна оскаржити.', 'A written decision by the office. It can be challenged.'],
  ['Widerspruch', /widerspruch/i, 'So wehren Sie sich gegen einen Bescheid: schriftlich und innerhalb der Frist.', 'Bir karara itiraz etmenin yolu: yazılı ve süresi içinde.', 'طريقة الاعتراض على قرار: كتابيًا وخلال المهلة.', 'Спосіб оскаржити рішення: письмово і в межах строку.', 'How to challenge a decision: in writing, within the deadline.'],
  ['Rechtsbehelfsbelehrung', /rechtsbehelfsbelehrung/i, 'Abschnitt am Ende: Er sagt, wie und bis wann Sie sich wehren können.', 'Sondaki bölüm: Nasıl ve ne zamana kadar itiraz edebileceğinizi söyler.', 'القسم في النهاية: يوضّح كيف وحتى متى يمكنك الاعتراض.', 'Розділ наприкінці: як і до якого часу можна оскаржити.', 'Section at the end: how and until when you can object.'],
  ['Rechtsfolgenbelehrung', /rechtsfolgenbelehrung/i, 'Abschnitt: Er sagt, was passiert, wenn Sie nicht reagieren.', 'Bölüm: Tepki vermezseniz ne olacağını söyler.', 'قسم يوضّح ما يحدث إذا لم تتصرّف.', 'Розділ: що станеться, якщо ви не відреагуєте.', 'Section: what happens if you don\'t act.'],
  ['Anhörung', /anhörung/i, 'Sie dürfen Ihre Sicht schreiben, bevor das Amt entscheidet.', 'Kurum karar vermeden önce görüşünüzü yazabilirsiniz.', 'يحق لك كتابة وجهة نظرك قبل أن تقرر الجهة.', 'Ви можете висловитися письмово, перш ніж установа вирішить.', 'You may give your side before the office decides.'],
  ['Aktenlage', /aktenlage/i, 'Nur mit den Unterlagen, die das Amt schon hat.', 'Yalnızca kurumun elindeki belgelerle.', 'فقط بالمستندات الموجودة لدى الجهة.', 'Лише за документами, які вже є в установи.', 'Only with the papers the office already has.'],
  ['Überzahlung', /überzahl|zu unrecht/i, 'Sie haben mehr Geld bekommen, als Ihnen zustand.', 'Hak ettiğinizden fazla para almışsınız.', 'حصلت على مال أكثر مما يحق لك.', 'Ви отримали більше грошей, ніж належало.', 'You received more money than you were entitled to.'],
  ['Erstattung', /erstatt/i, 'Geld wird zurückgezahlt – je nach Satz an Sie oder von Ihnen.', 'Para iadesi – cümleye göre size veya sizden.', 'إعادة مال – حسب الجملة إليك أو منك.', 'Повернення грошей – залежно від речення вам або від вас.', 'Money is paid back – to you or by you, depending on the sentence.'],
  ['Aufhebung', /aufheb|aufgehoben/i, 'Das Amt nimmt eine frühere Entscheidung ganz oder teilweise zurück.', 'Kurum önceki bir kararını tamamen veya kısmen geri alır.', 'تلغي الجهة قرارًا سابقًا كليًا أو جزئيًا.', 'Установа повністю або частково скасовує попереднє рішення.', 'The office cancels an earlier decision fully or partly.'],
  ['Bekanntgabe', /bekanntgabe/i, 'Der Tag, ab dem der Brief als angekommen gilt – meist 4 Tage nach dem Absenden.', 'Mektubun teslim edilmiş sayıldığı gün – genellikle postaya verildikten 4 gün sonra.', 'اليوم الذي تُعتبر فيه الرسالة مستلمة – عادةً بعد 4 أيام من إرسالها.', 'День, коли лист вважається отриманим – зазвичай через 4 дні після відправлення.', 'The day the letter counts as received – usually 4 days after posting.'],
  ['Meldeversäumnis', /meldeversäumnis/i, 'Ein verpasster Termin beim Jobcenter.', 'Jobcenter\'daki bir randevuya gitmemek.', 'موعد فائت في مركز العمل.', 'Пропущена зустріч у джобцентрі.', 'A missed appointment at the Jobcenter.'],
  ['Minderung', /gemindert|minderung/i, 'Das Geld wird gekürzt.', 'Paranız kesintiye uğrar.', 'يتم تخفيض المبلغ.', 'Виплати зменшують.', 'Your money is reduced.'],
  ['Regelbedarf', /regelbedarf/i, 'Grundbetrag zum Leben (ohne Miete).', 'Geçim için temel tutar (kira hariç).', 'المبلغ الأساسي للمعيشة (بدون الإيجار).', 'Базова сума на життя (без оренди).', 'Basic amount for living costs (without rent).'],
  ['Grundsicherungsgeld', /grundsicherungsgeld|bürgergeld/i, 'Geld vom Jobcenter zum Leben. Seit Juli 2026 heißt das frühere Bürgergeld so.', 'Jobcenter\'dan geçim parası. Temmuz 2026\'dan beri eski Bürgergeld bu adı taşıyor.', 'مال من مركز العمل للمعيشة. منذ يوليو 2026 صار هذا اسم Bürgergeld السابق.', 'Гроші від джобцентру на життя. З липня 2026 так називається колишній Bürgergeld.', 'Money from the Jobcenter to live on. Since July 2026 this is the new name of Bürgergeld.'],
  ['BG-Nummer', /bg-nummer|bedarfsgemeinschaft/i, 'Ihre Kundennummer beim Jobcenter. Sie gilt für alle im Haushalt, die zusammen Geld bekommen.', 'Jobcenter\'daki müşteri numaranız. Birlikte para alan tüm hane için geçerlidir.', 'رقمك لدى مركز العمل. يشمل كل من في البيت ويحصلون على المال معًا.', 'Ваш номер клієнта в джобцентрі. Він діє для всіх у домогосподарстві, хто разом отримує гроші.', 'Your customer number at the Jobcenter, shared by everyone in the household who gets money together.'],
  ['Säumniszuschlag', /säumniszuschl/i, 'Strafgebühr fürs Zuspätzahlen: beim Finanzamt 1 % pro angefangenem Monat.', 'Geç ödeme cezası: vergi dairesinde başlayan her ay için %1.', 'غرامة التأخر في الدفع: لدى مصلحة الضرائب 1% عن كل شهر بدأ.', 'Пеня за прострочення: у податковій 1 % за кожен розпочатий місяць.', 'Late-payment surcharge: at the tax office 1 % per month started.'],
  ['Vollstreckung', /vollstreck/i, 'Das Amt holt sich das Geld mit Zwang, z. B. durch Pfändung vom Konto.', 'Kurum parayı zorla alır, örn. hesaptan haciz yoluyla.', 'تحصّل الجهة المال بالإكراه، مثل الحجز على الحساب.', 'Установа стягує гроші примусово, наприклад арештом рахунку.', 'The office collects the money by force, e.g. by seizing your account.'],
  ['Verspätungszuschlag', /verspätungszuschlag/i, 'Strafgebühr, weil die Steuererklärung zu spät kommt.', 'Vergi beyannamesi geç verildiği için ceza.', 'غرامة لأن الإقرار الضريبي جاء متأخرًا.', 'Штраф за те, що декларацію подано запізно.', 'Penalty because the tax return is late.'],
  ['Zwangsgeld', /zwangsgeld/i, 'Strafgeld, damit Sie etwas erledigen.', 'Bir şeyi yapmanız için konan para cezası.', 'غرامة لإجبارك على القيام بشيء.', 'Штраф, щоб змусити вас щось зробити.', 'A fine to make you do something.'],
  ['Schätzung', /schätz/i, 'Das Finanzamt rechnet Ihre Steuer selbst aus, ohne Ihre Angaben.', 'Vergi dairesi verginizi sizin bilgileriniz olmadan kendisi hesaplar.', 'تحسب مصلحة الضرائب ضريبتك بنفسها دون بياناتك.', 'Податкова сама розраховує ваш податок без ваших даних.', 'The tax office works out your tax itself, without your figures.'],
  ['unverzüglich', /unverzüglich|umgehend/i, 'Sofort, ohne zu warten.', 'Hemen, beklemeden.', 'فورًا، دون انتظار.', 'Негайно, без зволікань.', 'Immediately, without waiting.'],
  ['fristgerecht', /fristgerecht/i, 'Pünktlich, vor Ende der Frist.', 'Zamanında, süre bitmeden.', 'في الوقت المحدد، قبل انتهاء المهلة.', 'Вчасно, до кінця строку.', 'On time, before the deadline ends.'],
  ['gegenstandslos', /gegenstandslos/i, 'Erledigt – Sie müssen dann nichts mehr tun.', 'Geçersiz – o zaman bir şey yapmanız gerekmez.', 'لاغٍ – عندها لا يلزمك فعل شيء.', 'Неактуально – тоді нічого робити не треба.', 'Void – then you don\'t need to do anything.']
];

// Antworten per Antippen. body/betreff bekommen die Felder f (siehe engine).
const REPLIES = {
  verlaengern: {
    label: { de: 'Ich brauche mehr Zeit', tr: 'Daha fazla zamana ihtiyacım var', ar: 'أحتاج إلى مزيد من الوقت', uk: 'Мені потрібно більше часу', en: 'I need more time' },
    sum: { de: 'Sie bitten um zwei Wochen mehr Zeit und um eine kurze Bestätigung.', tr: 'İki hafta ek süre ve kısa bir onay istiyorsunuz.', ar: 'تطلب مهلة إضافية لمدة أسبوعين وتأكيدًا قصيرًا.', uk: 'Ви просите на два тижні більше часу та коротке підтвердження.', en: 'You ask for two more weeks and a short confirmation.' },
    betreff: f => 'Antrag auf Fristverlängerung',
    body: f => {
      const grund = { mitwirkung: 'Mir liegen noch nicht alle angeforderten Unterlagen vor. Ich reiche sie ein, sobald ich sie habe.', anhoerung: 'Ich möchte mich zu der Anhörung äußern und brauche dafür noch Zeit, um meine Unterlagen zusammenzustellen.', erinnerung: 'Mir liegen noch nicht alle Unterlagen für die Steuererklärung vor.' }[f.typ] || 'Ich benötige mehr Zeit, um mich um die Angelegenheit zu kümmern.';
      const bis = f.fristNeu ? `bis zum ${f.fristNeu}` : 'um zwei Wochen';
      return `mit Ihrem Schreiben vom ${f.datum} haben Sie mir eine Frist${f.frist ? ' bis zum ' + f.frist : ''} gesetzt. Ich bitte höflich um Verlängerung der Frist ${bis}.\n\n${grund}\n\nBitte bestätigen Sie mir die Fristverlängerung kurz schriftlich.`;
    }
  },
  beigefuegt: {
    label: { de: 'Ich schicke die Unterlagen', tr: 'Belgeleri gönderiyorum', ar: 'أرسل المستندات', uk: 'Я надсилаю документи', en: 'I\'m sending the documents' },
    sum: { de: 'Sie schicken die verlangten Unterlagen und bitten um eine Eingangsbestätigung.', tr: 'İstenen belgeleri gönderiyor ve alındığının onaylanmasını istiyorsunuz.', ar: 'ترسل المستندات المطلوبة وتطلب تأكيد الاستلام.', uk: 'Ви надсилаєте потрібні документи й просите підтвердити отримання.', en: 'You send the requested documents and ask for confirmation of receipt.' },
    betreff: f => 'Nachreichung von Unterlagen',
    body: f => `anbei sende ich Ihnen die mit Ihrem Schreiben vom ${f.datum} angeforderten Unterlagen:\n\n${f.liste || '– (bitte Unterlagen auflisten)'}\n\nBitte bestätigen Sie mir den Eingang.`
  },
  termin_krank: {
    label: { de: 'Ich bin krank', tr: 'Hastayım', ar: 'أنا مريض', uk: 'Я хворію', en: 'I\'m ill' },
    sum: { de: 'Sie sagen den Termin ab, weil Sie krank sind, reichen die Krankmeldung nach und bitten um einen neuen Termin.', tr: 'Hasta olduğunuz için randevuyu iptal ediyor, raporu sonra gönderiyor ve yeni randevu istiyorsunuz.', ar: 'تلغي الموعد لأنك مريض، وسترسل الشهادة المرضية لاحقًا، وتطلب موعدًا جديدًا.', uk: 'Ви скасовуєте зустріч через хворобу, пізніше надішлете лікарняний і просите новий час.', en: 'You cancel because you\'re ill, will send the sick note and ask for a new appointment.' },
    betreff: f => `Termin am ${f.termin || '…'}`,
    body: f => `zu dem Termin am ${f.termin || '…'} kann ich leider nicht kommen, weil ich arbeitsunfähig erkrankt bin. Die ärztliche Bescheinigung reiche ich nach.\n\nBitte geben Sie mir einen neuen Termin.`
  },
  termin_arbeit: {
    label: { de: 'Ich muss arbeiten', tr: 'Çalışmam gerekiyor', ar: 'لدي عمل في ذلك الوقت', uk: 'Я маю працювати', en: 'I have to work' },
    sum: { de: 'Sie können wegen Ihrer Arbeit nicht kommen, legen einen Nachweis bei und bitten um einen Termin außerhalb der Arbeitszeit.', tr: 'İşiniz nedeniyle gelemiyor, bir kanıt ekliyor ve mesai dışında bir randevu istiyorsunuz.', ar: 'لا تستطيع الحضور بسبب عملك، وترفق إثباتًا، وتطلب موعدًا خارج وقت العمل.', uk: 'Ви не можете прийти через роботу, додаєте підтвердження і просите час поза робочими годинами.', en: 'You can\'t come because of work, add proof and ask for a time outside working hours.' },
    betreff: f => `Termin am ${f.termin || '…'}`,
    body: f => `zu dem Termin am ${f.termin || '…'} kann ich leider nicht kommen, weil ich zu dieser Zeit arbeite. Einen Nachweis meines Arbeitgebers lege ich bei.\n\nBitte geben Sie mir einen neuen Termin, möglichst außerhalb meiner Arbeitszeit.`
  },
  stellungnahme: {
    label: { de: 'Ich schreibe meine Sicht', tr: 'Görüşümü yazıyorum', ar: 'أكتب وجهة نظري', uk: 'Я пишу свою позицію', en: 'I\'ll give my side' },
    sum: { de: 'Sie antworten auf die Anhörung. In die freie Zeile schreiben Sie selbst, was passiert ist. Außerdem bitten Sie um Einsicht in Ihre Akte.', tr: 'Anhörung\'a cevap veriyorsunuz. Boş satıra ne olduğunu kendiniz yazarsınız. Ayrıca dosyanızı görmek istiyorsunuz.', ar: 'تردّ على الاستماع. في السطر الفارغ تكتب بنفسك ما حدث. وتطلب أيضًا الاطلاع على ملفك.', uk: 'Ви відповідаєте на Anhörung. У порожньому рядку самі пишете, що сталося. Також просите доступ до своєї справи.', en: 'You reply to the hearing. You write what happened in the blank line yourself, and ask to see your file.' },
    betreff: f => 'Stellungnahme zur Anhörung',
    body: f => `zu Ihrer Anhörung vom ${f.datum} nehme ich wie folgt Stellung:\n\n[Hier in eigenen Worten: Was ist passiert? Wann haben Sie was gemeldet?]\n\nUm die Berechnung prüfen zu können, bitte ich außerdem um Einsicht in meine Akte (§ 25 SGB X).`
  },
  widerspruch: {
    label: { de: 'Ich bin nicht einverstanden', tr: 'Katılmıyorum', ar: 'لست موافقًا', uk: 'Я не згоден / не згодна', en: 'I disagree' },
    sum: { de: 'Sie legen Widerspruch gegen den Bescheid ein, reichen die Begründung später nach und bitten um Akteneinsicht.', tr: 'Karara itiraz ediyor, gerekçeyi sonra gönderiyor ve dosyayı görmek istiyorsunuz.', ar: 'تقدّم اعتراضًا على القرار، وسترسل الأسباب لاحقًا، وتطلب الاطلاع على الملف.', uk: 'Ви подаєте заперечення проти рішення, обґрунтування надішлете пізніше і просите доступ до справи.', en: 'You object to the decision, will send your reasons later and ask to see your file.' },
    betreff: f => `${f.rb || 'Widerspruch'} gegen den Bescheid vom ${f.datum}`,
    body: f => `gegen Ihren Bescheid vom ${f.datum} lege ich ${f.rb || 'Widerspruch'} ein.\n\nDie Begründung reiche ich nach. Dazu bitte ich um Einsicht in meine Akte und um die Berechnungsgrundlagen.\n\nBitte bestätigen Sie mir den Eingang dieses ${f.rb === 'Einspruch' ? 'Einspruchs' : 'Widerspruchs'}.`
  },
  raten: {
    label: { de: 'Ich kann nur in Raten zahlen', tr: 'Sadece taksitle ödeyebilirim', ar: 'أستطيع الدفع بالتقسيط فقط', uk: 'Можу платити лише частинами', en: 'I can only pay in instalments' },
    sum: { de: 'Sie bitten darum, den Betrag in monatlichen Raten zu zahlen. Die Höhe der Rate tragen Sie selbst ein.', tr: 'Tutarı aylık taksitlerle ödemek istiyorsunuz. Taksit miktarını kendiniz yazarsınız.', ar: 'تطلب دفع المبلغ على أقساط شهرية. تكتب قيمة القسط بنفسك.', uk: 'Ви просите сплачувати суму щомісячними частинами. Розмір частини вписуєте самі.', en: 'You ask to pay the amount in monthly instalments. You fill in the instalment yourself.' },
    betreff: f => f.typ === 'mahnung' ? 'Antrag auf Stundung / Ratenzahlung' : 'Antrag auf Ratenzahlung',
    body: f => f.typ === 'mahnung'
      ? `zu Ihrer Mahnung vom ${f.datum}${f.betrag ? ' über ' + f.betrag : ''}: Ich kann den Betrag derzeit nicht vollständig zahlen. Ich beantrage daher Stundung mit Ratenzahlung (§ 222 AO) in Höhe von [Betrag] Euro monatlich.\n\nMeine wirtschaftliche Lage lege ich gern dar.`
      : `zu der Forderung aus Ihrem Schreiben vom ${f.datum}${f.betrag ? ' über ' + f.betrag : ''}: Ich kann den Betrag nicht auf einmal zahlen. Ich beantrage daher Ratenzahlung in Höhe von [Betrag] Euro monatlich.\n\nMeine aktuelle Einkommenssituation lege ich gern dar.`
  },
  bezahlt: {
    label: { de: 'Ich habe schon bezahlt', tr: 'Zaten ödedim', ar: 'لقد دفعت بالفعل', uk: 'Я вже заплатив / заплатила', en: 'I\'ve already paid' },
    sum: { de: 'Sie teilen mit, wann Sie bezahlt haben, legen den Beleg bei und bitten um Prüfung.', tr: 'Ne zaman ödediğinizi bildiriyor, makbuzu ekliyor ve kontrol edilmesini istiyorsunuz.', ar: 'تخبر متى دفعت، وترفق الإيصال، وتطلب التحقق.', uk: 'Ви повідомляєте, коли заплатили, додаєте квитанцію і просите перевірити.', en: 'You say when you paid, attach proof and ask them to check.' },
    betreff: f => `Ihr Schreiben vom ${f.datum}`,
    body: f => `zu Ihrem Schreiben vom ${f.datum}: Den Betrag habe ich bereits am [Datum der Zahlung] überwiesen. Einen Nachweis lege ich bei.\n\nBitte prüfen Sie den Zahlungseingang.`
  },
  erledigt_st: {
    label: { de: 'Schon abgegeben', tr: 'Zaten verdim', ar: 'قدّمته بالفعل', uk: 'Уже подав / подала', en: 'Already filed' },
    sum: { de: 'Sie teilen mit, dass die Steuererklärung schon über ELSTER abgegeben wurde, und bitten um Prüfung.', tr: 'Beyannamenin ELSTER üzerinden zaten verildiğini bildiriyor ve kontrol edilmesini istiyorsunuz.', ar: 'تخبر أن الإقرار قُدّم بالفعل عبر ELSTER وتطلب التحقق.', uk: 'Ви повідомляєте, що декларацію вже подано через ELSTER, і просите перевірити.', en: 'You say the return was already filed via ELSTER and ask them to check.' },
    betreff: f => `Einkommensteuererklärung ${f.jahr || ''}`.trim(),
    body: f => `zu Ihrem Schreiben vom ${f.datum}: Die Einkommensteuererklärung${f.jahr ? ' ' + f.jahr : ''} habe ich bereits am [Datum] über ELSTER übermittelt.\n\nBitte prüfen Sie den Eingang.`
  }
};

// Beispielbriefe – erfunden, aufgebaut wie echte Schreiben. d(n) = heute + n Tage.
function beispielBriefe(heute) {
  const add = n => { const x = new Date(heute); x.setDate(x.getDate() + n); return x; };
  const f = x => String(x.getDate()).padStart(2, '0') + '.' + String(x.getMonth() + 1).padStart(2, '0') + '.' + x.getFullYear();
  const d = n => f(add(n));
  const werktag = n => { let x = add(n); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const tag = x => ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][x.getDay()];
  const t = werktag(9);
  const jc = 'Jobcenter Musterstadt\nBeispielallee 10, 12345 Musterstadt\n\nFrau\nElif Demir\nBeispielweg 3\n12345 Musterstadt\n';
  const fa = 'Finanzamt Musterstadt\nAm Steuerplatz 1, 12345 Musterstadt\n\nFrau\nElif Demir\nBeispielweg 3\n12345 Musterstadt\n';
  const y = heute.getFullYear();
  return [
    { id: 'mitwirkung', name: 'Unterlagen nachreichen', von: 'Jobcenter', text:
`${jc}
BG-Nummer: 12345BG0067890
Musterstadt, ${d(-3)}

Mitwirkungspflichten im Zweiten Buch Sozialgesetzbuch (SGB II)
hier: Aufforderung zur Mitwirkung nach §§ 60 ff. SGB I

Sehr geehrte Frau Demir,

Sie haben am ${d(-24)} einen Antrag auf Weiterbewilligung von Leistungen zur Sicherung des Lebensunterhalts (Grundsicherungsgeld) gestellt. Zur abschließenden Bearbeitung Ihres Antrags werden die nachfolgend aufgeführten Unterlagen benötigt.

Sie werden hiermit gebeten, folgende Unterlagen bis zum ${d(15)} nachzureichen:
- Einkommensnachweise (Lohn- und Gehaltsabrechnungen) der letzten drei Monate
- Kontoauszüge aller Konten der letzten drei Monate
- aktuelle Nebenkostenabrechnung Ihres Vermieters

Bitte reichen Sie die Unterlagen in Kopie ein und geben Sie auf jeder Seite Ihre BG-Nummer an.

Rechtsfolgenbelehrung:
Kommen Sie Ihrer Pflicht zur Mitwirkung bis zum genannten Termin nicht nach, können die Geldleistungen ganz oder teilweise bis zur Nachholung der Mitwirkung versagt werden (§§ 60, 66 SGB I). Wird die Mitwirkung nachgeholt und liegen die Leistungsvoraussetzungen vor, kann die Leistung nachträglich ganz oder teilweise erbracht werden (§ 67 SGB I).

Mit freundlichen Grüßen
Im Auftrag
Ihr Jobcenter Musterstadt` },
    { id: 'einladung', name: 'Einladung zum Termin', von: 'Jobcenter', text:
`${jc}
BG-Nummer: 12345BG0067890
Musterstadt, ${d(-2)}

Einladung

Sehr geehrte Frau Demir,

bitte kommen Sie am ${tag(t)}, ${f(t)} um 09:30 Uhr in das Jobcenter Musterstadt, Beispielallee 10, 2. Etage, Zimmer 214.

Ich möchte mit Ihnen über Ihre aktuelle berufliche Situation und über ein Stellenangebot sprechen.

Bitte bringen Sie folgende Unterlagen mit:
- diese Einladung
- Ihren Personalausweis oder Reisepass
- Ihren aktuellen Lebenslauf

Können Sie den Termin aus wichtigem Grund nicht wahrnehmen, teilen Sie dies bitte unverzüglich mit. Bei Arbeitsunfähigkeit legen Sie bitte eine ärztliche Bescheinigung vor. Fahrkosten können auf Antrag erstattet werden.

Die Einladung erfolgt auf Grundlage des § 59 SGB II in Verbindung mit § 309 SGB III.

Rechtsfolgenbelehrung:
Wenn Sie ohne wichtigen Grund nicht zu diesem Termin erscheinen, wird dies durch Bescheid festgestellt (Meldeversäumnis). Bei einem weiteren Meldeversäumnis wird Ihr Grundsicherungsgeld um 30 Prozent des maßgebenden Regelbedarfs für einen Monat gemindert.

Mit freundlichen Grüßen
Ihre Arbeitsvermittlerin` },
    { id: 'anhoerung', name: 'Anhörung zur Überzahlung', von: 'Jobcenter', text:
`${jc}
BG-Nummer: 12345BG0067890
Musterstadt, ${d(-4)}

Anhörung nach § 24 Zehntes Buch Sozialgesetzbuch (SGB X)

Sehr geehrte Frau Demir,

nach den mir vorliegenden Unterlagen haben Sie in der Zeit vom 01.09.${y} bis 31.10.${y} Grundsicherungsgeld in Höhe von insgesamt 412,80 EUR zu Unrecht erhalten.

Sie haben ab 01.09.${y} Einkommen aus einer Beschäftigung bei der Firma Beispiel GmbH erzielt. Dieses Einkommen wurde bei der Berechnung Ihrer Leistungen nicht berücksichtigt, weil Sie die Arbeitsaufnahme erst am 05.11.${y} mitgeteilt haben.

Es ist beabsichtigt, die Entscheidung über die Bewilligung von Leistungen für diesen Zeitraum teilweise aufzuheben und die überzahlten Leistungen zurückzufordern (§§ 48, 50 SGB X).

Bevor ich eine Entscheidung treffe, erhalten Sie Gelegenheit, sich zu den für die Entscheidung erheblichen Tatsachen zu äußern. Bitte nutzen Sie hierzu den beigefügten Anhörungsbogen und senden Sie ihn bis zum ${d(12)} zurück.

Äußern Sie sich bis zu diesem Termin nicht, entscheide ich nach Aktenlage.

Mit freundlichen Grüßen
Im Auftrag` },
    { id: 'rueck', name: 'Rückforderung (Bescheid)', von: 'Jobcenter', text:
`${jc}
BG-Nummer: 12345BG0067890
Musterstadt, ${d(-5)}

Aufhebungs- und Erstattungsbescheid

Sehr geehrte Frau Demir,

die Entscheidung vom 14.06.${y} über die Bewilligung von Leistungen zur Sicherung des Lebensunterhalts wird für die Zeit vom 01.09.${y} bis 31.10.${y} teilweise in Höhe von 412,80 EUR aufgehoben.

Begründung:
Sie haben ab 01.09.${y} Einkommen erzielt, das zum Wegfall des Anspruchs in dieser Höhe geführt hat (§ 48 Abs. 1 Satz 2 Nr. 3 SGB X).

Die überzahlten Leistungen in Höhe von 412,80 EUR sind nach § 50 SGB X zu erstatten. Der Betrag ist bis zum ${d(30)} unter Angabe der BG-Nummer auf folgendes Konto zu überweisen: Jobcenter Musterstadt, IBAN DE00 1234 5678 0000 1111 22.

Rechtsbehelfsbelehrung:
Gegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erhoben werden. Der Widerspruch ist schriftlich oder zur Niederschrift beim Jobcenter Musterstadt, Beispielallee 10, 12345 Musterstadt einzulegen.

Mit freundlichen Grüßen
Im Auftrag` },
    { id: 'mahnung', name: 'Mahnung', von: 'Finanzamt', text:
`${fa}
Steuernummer: 99/123/45678
Musterstadt, ${d(-1)}

Mahnung

Sehr geehrte Frau Demir,

bei Ihrem Steuerkonto sind folgende Beträge rückständig:
- Einkommensteuer ${y - 1}, fällig am ${d(-25)}: 1.240,00 EUR
- Säumniszuschläge: 12,00 EUR
- Gesamtbetrag: 1.252,00 EUR

Bitte zahlen Sie den Gesamtbetrag innerhalb einer Woche nach Erhalt dieses Schreibens.

Für jeden angefangenen Monat der Säumnis entstehen weitere Säumniszuschläge in Höhe von 1 Prozent des abgerundeten rückständigen Steuerbetrags (§ 240 AO).

Sollte der Betrag nicht fristgerecht eingehen, muss ich Vollstreckungsmaßnahmen einleiten, zum Beispiel eine Pfändung Ihres Bankkontos oder Ihres Arbeitslohns. Hierdurch entstehen Ihnen weitere Kosten.

Haben Sie den Betrag bereits gezahlt, betrachten Sie dieses Schreiben bitte als gegenstandslos.

Finanzkasse Musterstadt, IBAN DE00 9876 5432 0000 3333 44, Verwendungszweck: Steuernummer` },
    { id: 'zahlung', name: 'Zahlungsaufforderung', von: 'Stadtwerke', text:
`Stadtwerke Musterstadt GmbH
Kraftwerkstraße 1, 12345 Musterstadt

Frau
Elif Demir
Beispielweg 3
12345 Musterstadt

Kundennummer: SW-2026-1254
Musterstadt, ${d(-3)}

Zahlungserinnerung

Sehr geehrte Frau Demir,

leider konnten wir bis heute keinen Zahlungseingang zu unserer Rechnung vom ${d(-40)} feststellen.

- Rechnung Stromverbrauch: 343,50 EUR
- Mahngebühr: 5,00 EUR
- Gesamtbetrag: 348,50 EUR

Sie werden hiermit aufgefordert, den ausstehenden Betrag in Höhe von 348,50 EUR bis zum ${d(15)} zu begleichen.

Für diese Mahnung berechnen wir Ihnen eine Mahngebühr in Höhe von 5,00 EUR.

Sollte der Betrag nicht fristgerecht eingehen, werden wir die Forderung an ein Inkassounternehmen übergeben.

Haben Sie den Betrag bereits gezahlt, betrachten Sie dieses Schreiben bitte als gegenstandslos.

Mit freundlichen Grüßen
Ihre Stadtwerke Musterstadt
IBAN DE00 5555 6666 0000 7777 88` },
    { id: 'erinnerung', name: 'Steuererklärung fehlt', von: 'Finanzamt', text:
`${fa}
Steuernummer: 99/123/45678
Musterstadt, ${d(-2)}

Erinnerung an die Abgabe der Einkommensteuererklärung ${y - 1}

Sehr geehrte Frau Demir,

nach meinen Unterlagen sind Sie verpflichtet, eine Einkommensteuererklärung für das Jahr ${y - 1} abzugeben (§ 149 AO in Verbindung mit § 25 Abs. 3 EStG). Die gesetzliche Frist zur Abgabe ist abgelaufen. Ihre Erklärung ist bisher nicht eingegangen.

Ich bitte Sie, die Steuererklärung bis zum ${d(28)} elektronisch über ELSTER einzureichen.

Wird die Erklärung nicht fristgerecht abgegeben, muss ich einen Verspätungszuschlag festsetzen (§ 152 AO). Außerdem kann ich die Abgabe durch die Festsetzung von Zwangsgeld erzwingen (§ 328 AO) oder die Besteuerungsgrundlagen schätzen (§ 162 AO).

Sollten Sie die Erklärung zwischenzeitlich abgegeben haben, betrachten Sie dieses Schreiben bitte als gegenstandslos.

Mit freundlichen Grüßen
Im Auftrag` }
  ];
}



// ===== muster.js =====
// Kleinkram – Brief verstehen: geprüfte Satzmuster, Listenwörter, Zusätze
// Platzhalter: {1} = 1. Fundstelle (Datum/Betrag werden je Sprache formatiert),
// [ … ] = Teil erscheint nur, wenn die Platzhalter darin gefunden wurden, {n?} = nur Bedingung.
const MUSTER = [
  ['H-RFB', /^Rechtsfolgenbelehrung:?$/i, { de: 'Was passiert, wenn Sie nicht reagieren:', tr: 'Tepki vermezseniz ne olur:', ar: 'ماذا يحدث إذا لم تتصرّف:', uk: 'Що буде, якщо ви не відреагуєте:', en: 'What happens if you don\'t act:' }],
  ['H-RBB', /^Rechtsbehelfsbelehrung:?$/i, { de: 'So können Sie sich wehren:', tr: 'Nasıl itiraz edebilirsiniz:', ar: 'كيف يمكنك الاعتراض:', uk: 'Як можна оскаржити:', en: 'How you can object:' }],
  ['H-BEG', /^Begründung:?$/i, { de: 'Der Grund:', tr: 'Gerekçe:', ar: 'السبب:', uk: 'Причина:', en: 'Reason:' }],

  ['M-ANTRAG', /^Sie haben am (⟦\d+⟧) einen Antrag auf (?:Weiter)?[Bb]ewilligung von Leistungen zur Sicherung des Lebensunterhalts(?: \((?:Grundsicherungsgeld|Bürgergeld)\))? gestellt[.]?$/, { de: 'Sie haben am {1} Geld zum Leben beantragt (Grundsicherungsgeld).', tr: '{1} tarihinde geçim parası (Grundsicherungsgeld) için başvuru yaptınız.', ar: 'قدّمت في {1} طلبًا للحصول على مال المعيشة (Grundsicherungsgeld).', uk: '{1} ви подали заяву на гроші на життя (Grundsicherungsgeld).', en: 'On {1} you applied for money to live on (Grundsicherungsgeld).' }],
  ['M-BENOETIGT', /^Zur (?:abschließenden |weiteren )?(?:Bearbeitung|Prüfung) Ihres Antrags werden (?:die )?(?:nachfolgend |unten )?(?:aufgeführten |genannten |folgenden )?Unterlagen benötigt[.]?$/i, { de: 'Um Ihren Antrag fertig zu bearbeiten, braucht das Amt noch Unterlagen.', tr: 'Kurum başvurunuzu sonuçlandırmak için hâlâ belgelere ihtiyaç duyuyor.', ar: 'تحتاج الجهة إلى مستندات أخرى لإنهاء معالجة طلبك.', uk: 'Щоб завершити розгляд вашої заяви, установі ще потрібні документи.', en: 'To finish processing your application, the office still needs documents.' }],
  ['M-LISTE-BIS', /^(?:Sie werden (?:hiermit )?(?:gebeten|aufgefordert),|Ich bitte Sie,) (?:folgende|die folgenden|die nachstehenden) Unterlagen bis (?:spätestens )?(?:zum )?(⟦\d+⟧) (?:nachzureichen|einzureichen|vorzulegen)[.:]?$/i, { de: 'Bitte schicken Sie diese Unterlagen bis {1}:', tr: 'Lütfen şu belgeleri {1} tarihine kadar gönderin:', ar: 'يرجى إرسال المستندات التالية قبل {1}:', uk: 'Будь ласка, надішліть ці документи до {1}:', en: 'Please send these documents by {1}:' }],
  ['M-NACHREICHEN', /^Sie werden (?:hiermit )?(?:gebeten|aufgefordert), die (?:zur (?:abschließenden )?Bearbeitung Ihres Antrags )?(?:erforderlichen|fehlenden|notwendigen|benötigten) (\S+) bis (?:spätestens )?(?:zum )?(⟦\d+⟧) (?:nachzureichen|einzureichen|vorzulegen)[.]?$/i, { de: 'Bitte schicken Sie die fehlenden Unterlagen ({1}) bis {2}.', tr: 'Lütfen eksik belgeleri ({1}) {2} tarihine kadar gönderin.', ar: 'يرجى إرسال المستندات الناقصة ({1}) قبل {2}.', uk: 'Будь ласка, надішліть відсутні документи ({1}) до {2}.', en: 'Please send the missing documents ({1}) by {2}.' }],
  ['M-KOPIE', /^Bitte reichen Sie die Unterlagen in Kopie ein und geben Sie auf jeder Seite Ihre (BG-Nummer|Kundennummer|Steuernummer|Aktenzeichen) an[.]?$/i, { de: 'Bitte schicken Sie Kopien, nicht die Originale. Schreiben Sie Ihre {1} auf jede Seite.', tr: 'Lütfen asıllarını değil, fotokopilerini gönderin. Numaranızı ({1}) her sayfaya yazın.', ar: 'يرجى إرسال نسخ وليس الأصول. اكتب رقمك ({1}) على كل صفحة.', uk: 'Будь ласка, надсилайте копії, а не оригінали. Напишіть свій номер ({1}) на кожній сторінці.', en: 'Please send copies, not originals. Write your {1} on every page.' }],
  ['M-FOLGE', /^Kommen Sie Ihrer (?:Pflicht zur Mitwirkung|Mitwirkungspflicht) (?:bis zum genannten Termin |bis (?:zum )?⟦\d+⟧ )?nicht nach, (?:können|kann|werden|wird) die (?:Geld)?[Ll]eistung(?:en)? ganz oder teilweise (?:bis zur Nachholung der Mitwirkung )?(?:versagt|entzogen)(?: oder entzogen)? werden[.]?$/, { de: 'Schicken Sie die Unterlagen nicht rechtzeitig, kann das Amt das Geld ganz oder teilweise stoppen, bis die Unterlagen da sind.', tr: 'Belgeleri zamanında göndermezseniz, kurum belgeler gelene kadar ödemeyi tamamen veya kısmen durdurabilir.', ar: 'إذا لم ترسل المستندات في الوقت المحدد، يمكن للجهة إيقاف المال كليًا أو جزئيًا حتى تصل المستندات.', uk: 'Якщо ви не надішлете документи вчасно, установа може повністю або частково зупинити виплати, доки документи не надійдуть.', en: 'If you don\'t send the documents in time, the office can stop the money fully or partly until they arrive.' }],
  ['M-NACHHOLEN', /^Wird die Mitwirkung nachgeholt und liegen die Leistungsvoraussetzungen vor, kann die Leistung nachträglich ganz oder teilweise erbracht werden[.]?$/, { de: 'Schicken Sie die Unterlagen später und haben Sie Anspruch, kann das Amt das Geld nachzahlen.', tr: 'Belgeleri sonradan gönderir ve hak sahibiyseniz, kurum parayı sonradan ödeyebilir.', ar: 'إذا أرسلت المستندات لاحقًا وكان لك حق، يمكن للجهة دفع المال بأثر رجعي.', uk: 'Якщо надішлете документи пізніше і маєте право на виплати, установа може доплатити гроші.', en: 'If you send the documents later and are entitled, the office can pay the money retroactively.' }],
  ['M-AUSBLEIBEND', /^Bei ausbleibender Mitwirkung kann (?:eine|die) Versagung der (?:beantragten )?Leistung(?:en)? erfolgen[.]?$/i, { de: 'Wenn Sie das nicht tun, kann das Amt Ihren Antrag ablehnen.', tr: 'Bunu yapmazsanız kurum başvurunuzu reddedebilir.', ar: 'إذا لم تفعل ذلك، يمكن للجهة رفض طلبك.', uk: 'Якщо ви цього не зробите, установа може відхилити вашу заяву.', en: 'If you don\'t, the office can refuse your application.' }],

  ['E-KOMMEN', /^[Bb]itte kommen Sie am (?:\w+, )?(⟦\d+⟧) um (⟦\d+⟧) in (?:das|die|den) (.+?)[.]?$/, { de: 'Bitte kommen Sie am {1} um {2} hierhin: {3}.', tr: 'Lütfen {1} günü saat {2} şu adrese gelin: {3}.', ar: 'يرجى الحضور في {1} الساعة {2} إلى: {3}.', uk: 'Будь ласка, прийдіть {1} о {2} за адресою: {3}.', en: 'Please come on {1} at {2} to: {3}.' }],
  ['E-GESPRAECH', /^Ich möchte mit Ihnen über Ihre (?:aktuelle )?berufliche Situation( und über ein Stellenangebot)? sprechen[.]?$/, { de: 'Das Jobcenter möchte mit Ihnen über Ihre Arbeitssituation sprechen[{1?} und über ein Stellenangebot].', tr: 'Jobcenter sizinle iş durumunuz[{1?} ve bir iş teklifi] hakkında konuşmak istiyor.', ar: 'يريد مركز العمل التحدث معك عن وضعك المهني[{1?} وعن عرض عمل].', uk: 'Джобцентр хоче поговорити з вами про вашу робочу ситуацію[{1?} і про вакансію].', en: 'The Jobcenter wants to talk with you about your work situation[{1?} and a job offer].' }],
  ['E-MITBRINGEN', /^Bitte bringen Sie (?:folgende Unterlagen|Folgendes|folgende Dokumente) mit[.:]?$/i, { de: 'Bitte bringen Sie mit:', tr: 'Lütfen yanınıza şunları alın:', ar: 'يرجى إحضار ما يلي:', uk: 'Будь ласка, візьміть із собою:', en: 'Please bring:' }],
  ['E-VERHINDERT', /^Können Sie den Termin aus wichtigem Grund nicht wahrnehmen, teilen Sie dies bitte (?:unverzüglich|umgehend|sofort|rechtzeitig) mit[.]?$/i, { de: 'Können Sie aus einem wichtigen Grund nicht kommen, sagen Sie bitte sofort Bescheid.', tr: 'Önemli bir nedenle gelemiyorsanız lütfen hemen haber verin.', ar: 'إذا لم تستطع الحضور لسبب مهم، فأبلغ الجهة فورًا.', uk: 'Якщо ви не можете прийти з поважної причини, негайно повідомте.', en: 'If you can\'t come for an important reason, let them know straight away.' }],
  ['E-KRANK', /^Bei Arbeitsunfähigkeit legen Sie bitte eine ärztliche Bescheinigung vor[.]?$/i, { de: 'Sind Sie krank, schicken Sie bitte eine Krankmeldung vom Arzt.', tr: 'Hastaysanız lütfen doktor raporu gönderin.', ar: 'إذا كنت مريضًا، فأرسل شهادة مرضية من الطبيب.', uk: 'Якщо ви хворієте, надішліть лікарняний від лікаря.', en: 'If you are ill, please send a doctor\'s sick note.' }],
  ['E-FAHRKOSTEN', /^Fahrkosten können auf Antrag erstattet werden[.]?$/i, { de: 'Fahrkosten bekommen Sie zurück, wenn Sie das beantragen.', tr: 'Yol masraflarını başvurursanız geri alabilirsiniz.', ar: 'يمكنك استرداد تكاليف المواصلات إذا قدّمت طلبًا.', uk: 'Витрати на проїзд можуть відшкодувати, якщо ви подасте заяву.', en: 'Travel costs can be refunded if you apply.' }],
  ['E-GRUNDLAGE', /^Die Einladung erfolgt[.]?$/i, { de: 'Das Gesetz erlaubt dem Jobcenter, Sie einzuladen.', tr: 'Yasa, Jobcenter\'a sizi davet etme hakkı veriyor.', ar: 'يسمح القانون لمركز العمل بدعوتك.', uk: 'Закон дозволяє джобцентру вас запрошувати.', en: 'The law allows the Jobcenter to invite you.' }],
  ['E-VERSAEUMNIS', /^Wenn Sie ohne wichtigen Grund nicht zu diesem Termin erscheinen, wird dies durch Bescheid festgestellt(?: \(Meldeversäumnis\))?[.]?$/i, { de: 'Kommen Sie ohne wichtigen Grund nicht, hält das Amt das in einem Bescheid fest (Meldeversäumnis).', tr: 'Önemli bir neden olmadan gelmezseniz, kurum bunu resmi bir kararla kayda geçirir (Meldeversäumnis).', ar: 'إذا لم تحضر دون سبب مهم، تسجّل الجهة ذلك في قرار رسمي (Meldeversäumnis).', uk: 'Якщо ви не прийдете без поважної причини, установа зафіксує це в рішенні (Meldeversäumnis).', en: 'If you stay away without an important reason, the office records this in a decision (Meldeversäumnis).' }],
  ['E-MINDERUNG', /^Bei einem weiteren Meldeversäumnis wird Ihr (?:Grundsicherungsgeld|Bürgergeld) um (\d+) Prozent des maßgebenden Regelbedarfs für einen Monat gemindert[.]?$/i, { de: 'Verpassen Sie danach noch einen Termin, wird Ihr Geld einen Monat lang um {1} Prozent vom Grundbetrag gekürzt.', tr: 'Bundan sonra bir randevuyu daha kaçırırsanız, paranızdan bir ay boyunca temel tutarın yüzde {1} oranında kesinti yapılır.', ar: 'إذا فوّت موعدًا آخر بعد ذلك، يُخفَّض مبلغك لمدة شهر بنسبة {1} بالمئة من المبلغ الأساسي.', uk: 'Якщо після цього ви пропустите ще одну зустріч, ваші виплати на місяць зменшать на {1} відсотків базової суми.', en: 'If you miss another appointment after that, your money is cut by {1} percent of the basic amount for one month.' }],

  ['A-ZUVIEL', /^(?:Nach den mir vorliegenden Unterlagen|Nach meinen Unterlagen|Nach den vorliegenden Unterlagen) haben Sie in der Zeit vom (⟦\d+⟧) bis (?:zum )?(⟦\d+⟧) (?:Grundsicherungsgeld|Bürgergeld|Leistungen) in Höhe von (?:insgesamt )?(⟦\d+⟧) zu Unrecht erhalten[.]?$/i, { de: 'Laut den Unterlagen des Amts haben Sie von {1} bis {2} insgesamt {3} zu viel bekommen.', tr: 'Kurumun belgelerine göre {1} ile {2} arasında toplam {3} fazla para almışsınız.', ar: 'وفق مستندات الجهة، حصلت في الفترة من {1} إلى {2} على {3} زيادة عن المستحق.', uk: 'За документами установи з {1} по {2} ви отримали на {3} більше, ніж належало.', en: 'According to the office\'s records, from {1} to {2} you received {3} too much.' }],
  ['A-LOHN', /^Sie haben ab (⟦\d+⟧) Einkommen aus einer Beschäftigung bei (?:der )?(.+?) erzielt[.]?$/, { de: 'Sie haben ab {1} Lohn von {2} bekommen.', tr: '{1} tarihinden itibaren {2} şirketinden maaş aldınız.', ar: 'منذ {1} تحصل على راتب من {2}.', uk: 'З {1} ви отримували зарплату від {2}.', en: 'From {1} you received wages from {2}.' }],
  ['A-ZUSPAET', /^Dieses Einkommen wurde bei der Berechnung Ihrer Leistungen nicht berücksichtigt, weil Sie die Arbeitsaufnahme erst am (⟦\d+⟧) mitgeteilt haben[.]?$/, { de: 'Das Amt hat diesen Lohn beim Berechnen nicht mitgezählt, weil Sie erst am {1} gemeldet haben, dass Sie arbeiten.', tr: 'Kurum bu maaşı hesaba katmadı, çünkü çalışmaya başladığınızı ancak {1} tarihinde bildirdiniz.', ar: 'لم تحتسب الجهة هذا الراتب، لأنك أبلغت عن بدء العمل في {1} فقط.', uk: 'Установа не врахувала цю зарплату, бо ви повідомили про початок роботи лише {1}.', en: 'The office didn\'t count this income because you only reported starting work on {1}.' }],
  ['A-PLAN', /^Es ist beabsichtigt, die Entscheidung über die Bewilligung von Leistungen für diesen Zeitraum (?:teilweise |ganz )?aufzuheben und die überzahlten Leistungen zurückzufordern[.]?$/, { de: 'Das Amt plant, für diese Zeit Geld von Ihnen zurückzufordern.', tr: 'Kurum bu dönem için sizden para geri istemeyi planlıyor.', ar: 'تخطط الجهة لاسترداد مال منك عن هذه الفترة.', uk: 'Установа планує вимагати від вас повернення грошей за цей період.', en: 'The office plans to reclaim money from you for this period.' }],
  ['A-AEUSSERN', /^Bevor ich eine Entscheidung treffe, erhalten Sie Gelegenheit, sich zu den für die Entscheidung erheblichen Tatsachen zu äußern[.]?$/, { de: 'Bevor das Amt entscheidet, dürfen Sie schreiben, wie Sie die Sache sehen.', tr: 'Kurum karar vermeden önce, konuya nasıl baktığınızı yazabilirsiniz.', ar: 'قبل أن تقرر الجهة، يحق لك أن تكتب كيف ترى الأمر.', uk: 'Перш ніж установа вирішить, ви можете написати, як бачите ситуацію.', en: 'Before the office decides, you may write how you see the matter.' }],
  ['A-BOGEN', /^Bitte nutzen Sie hierzu den beigefügten Anhörungsbogen und senden Sie ihn bis (?:zum )?(⟦\d+⟧) zurück[.]?$/, { de: 'Bitte füllen Sie dafür den beigelegten Bogen aus und schicken Sie ihn bis {1} zurück.', tr: 'Lütfen bunun için ekteki formu doldurun ve {1} tarihine kadar geri gönderin.', ar: 'يرجى ملء الاستمارة المرفقة وإعادتها قبل {1}.', uk: 'Будь ласка, заповніть доданий бланк і поверніть його до {1}.', en: 'Please fill in the enclosed form and send it back by {1}.' }],
  ['A-AKTENLAGE', /^Äußern Sie sich bis zu diesem (?:Termin|Zeitpunkt|Datum) nicht, entscheide ich nach Aktenlage[.]?$/, { de: 'Schreiben Sie bis dahin nichts, entscheidet das Amt nur mit den Unterlagen, die es schon hat.', tr: 'O tarihe kadar bir şey yazmazsanız, kurum yalnızca elindeki belgelerle karar verir.', ar: 'إذا لم تكتب شيئًا حتى ذلك الحين، تقرر الجهة بالمستندات الموجودة لديها فقط.', uk: 'Якщо до того часу ви нічого не напишете, установа вирішить лише за наявними документами.', en: 'If you write nothing by then, the office decides only on the papers it already has.' }],

  ['R-AUFHEBUNG', /^[Dd]ie Entscheidung vom (⟦\d+⟧) über die Bewilligung von Leistungen zur Sicherung des Lebensunterhalts wird für die Zeit vom (⟦\d+⟧) bis (?:zum )?(⟦\d+⟧) teilweise in Höhe von (⟦\d+⟧) aufgehoben[.]?$/, { de: 'Das Amt nimmt seine Zusage vom {1} teilweise zurück: Für {2} bis {3} bekommen Sie {4} weniger.', tr: 'Kurum {1} tarihli kararını kısmen geri alıyor: {2} ile {3} arası için {4} daha az alıyorsunuz.', ar: 'تلغي الجهة جزئيًا قرارها الصادر في {1}: عن الفترة من {2} إلى {3} تحصل على {4} أقل.', uk: 'Установа частково скасовує своє рішення від {1}: за період з {2} по {3} ви отримуєте на {4} менше.', en: 'The office partly cancels its decision of {1}: for {2} to {3} you get {4} less.' }],
  ['R-GRUND', /^Sie haben ab (⟦\d+⟧) Einkommen erzielt, das zum Wegfall des Anspruchs in dieser Höhe geführt hat[.]?$/, { de: 'Sie hatten ab {1} eigenes Einkommen. Deshalb stand Ihnen dieser Betrag nicht zu.', tr: '{1} tarihinden itibaren kendi geliriniz vardı. Bu yüzden bu tutar size ait değildi.', ar: 'منذ {1} كان لديك دخل خاص. لذلك لم يكن هذا المبلغ من حقك.', uk: 'З {1} у вас був власний дохід. Тому ця сума вам не належала.', en: 'From {1} you had your own income. So this amount was not due to you.' }],
  ['R-ERSTATTEN', /^Die überzahlten Leistungen in Höhe von (⟦\d+⟧) sind zu erstatten[.]?$/, { de: 'Sie müssen {1} zurückzahlen.', tr: '{1} geri ödemeniz gerekiyor.', ar: 'يجب عليك إعادة {1}.', uk: 'Ви маєте повернути {1}.', en: 'You must pay back {1}.' }],
  ['R-KONTO', /^Der Betrag ist bis (?:zum )?(⟦\d+⟧) unter Angabe der (BG-Nummer|Steuernummer|Kundennummer|Aktenzeichen) auf folgendes Konto zu überweisen: (.+?)[.]?$/, { de: 'Überweisen Sie den Betrag bis {1} mit Ihrer {2} auf dieses Konto: {3}.', tr: 'Tutarı {1} tarihine kadar, numaranızı ({2}) belirterek şu hesaba havale edin: {3}.', ar: 'حوّل المبلغ قبل {1} مع ذكر رقمك ({2}) إلى هذا الحساب: {3}.', uk: 'Перекажіть суму до {1}, вказавши свій номер ({2}), на цей рахунок: {3}.', en: 'Transfer the amount by {1}, quoting your {2}, to this account: {3}.' }],
  ['R-WIDERSPRUCH', /^Gegen diesen Bescheid kann innerhalb eines Monats nach (?:seiner|dessen) Bekanntgabe Widerspruch erhoben werden[.]?$/i, { de: 'Sind Sie nicht einverstanden, können Sie Widerspruch einlegen – innerhalb eines Monats, nachdem der Brief angekommen ist.', tr: 'Katılmıyorsanız, mektup size ulaştıktan sonra bir ay içinde itiraz (Widerspruch) edebilirsiniz.', ar: 'إذا لم تكن موافقًا، يمكنك تقديم اعتراض (Widerspruch) خلال شهر من وصول الرسالة.', uk: 'Якщо ви не згодні, можете подати заперечення (Widerspruch) протягом місяця після отримання листа.', en: 'If you disagree, you can object (Widerspruch) within one month after the letter arrived.' }],
  ['R-WO', /^Der Widerspruch ist schriftlich(?:, elektronisch)? oder zur Niederschrift beim (.+?) einzulegen[.]?$/, { de: 'Schicken Sie den Widerspruch schriftlich an: {1}. Oder gehen Sie hin und lassen Sie ihn dort aufschreiben.', tr: 'İtirazı yazılı olarak şuraya gönderin: {1}. Ya da oraya gidip kayda geçirtin.', ar: 'أرسل الاعتراض كتابيًا إلى: {1}. أو اذهب إلى هناك ودعهم يسجّلونه.', uk: 'Надішліть заперечення письмово на адресу: {1}. Або прийдіть особисто, і його запишуть.', en: 'Send the objection in writing to: {1}. Or go there and have it written down.' }],

  ['K-RUECKSTAND', /^[Bb]ei Ihrem Steuerkonto sind folgende Beträge rückständig:?$/, { de: 'Diese Beträge haben Sie noch nicht bezahlt:', tr: 'Şu tutarları henüz ödemediniz:', ar: 'هذه المبالغ لم تدفعها بعد:', uk: 'Ці суми ви ще не сплатили:', en: 'You haven\'t paid these amounts yet:' }],
  ['K-WOCHE', /^Bitte zahlen Sie den Gesamtbetrag innerhalb einer Woche nach (?:Erhalt|Zugang) dieses Schreibens[.]?$/i, { de: 'Bitte zahlen Sie alles innerhalb einer Woche, nachdem Sie diesen Brief bekommen haben.', tr: 'Lütfen toplam tutarı bu mektubu aldıktan sonra bir hafta içinde ödeyin.', ar: 'يرجى دفع المبلغ كله خلال أسبوع من استلام هذه الرسالة.', uk: 'Будь ласка, сплатіть усю суму протягом тижня після отримання цього листа.', en: 'Please pay the full amount within a week of receiving this letter.' }],
  ['K-ZUSCHLAG', /^Für jeden angefangenen Monat der Säumnis entstehen weitere Säumniszuschläge in Höhe von (\d+) Prozent des abgerundeten rückständigen Steuerbetrags[.]?$/i, { de: 'Für jeden Monat, den Sie zu spät zahlen, kommt eine Strafgebühr von {1} Prozent der offenen Steuer dazu.', tr: 'Geç ödediğiniz her ay için açık verginin yüzde {1} oranında bir gecikme zammı eklenir.', ar: 'عن كل شهر تتأخر فيه بالدفع تُضاف غرامة بنسبة {1} بالمئة من الضريبة المستحقة.', uk: 'За кожен місяць прострочення додається пеня у розмірі {1} відсотка від несплаченого податку.', en: 'For each month you pay late, a surcharge of {1} percent of the unpaid tax is added.' }],
  ['K-VOLLSTRECKUNG', /^Sollte der Betrag nicht (?:fristgerecht|rechtzeitig|pünktlich) eingehen, muss ich Vollstreckungsmaßnahmen einleiten, zum Beispiel eine Pfändung Ihres Bankkontos oder Ihres Arbeitslohns[.]?$/i, { de: 'Kommt das Geld nicht pünktlich an, holt sich das Amt das Geld mit Zwang, zum Beispiel von Ihrem Konto oder Lohn.', tr: 'Para zamanında gelmezse kurum parayı zorla alır, örneğin hesabınızdan veya maaşınızdan.', ar: 'إذا لم يصل المال في الوقت المحدد، تحصّله الجهة بالإكراه، مثلًا من حسابك أو راتبك.', uk: 'Якщо гроші не надійдуть вчасно, установа стягне їх примусово, наприклад з рахунку чи зарплати.', en: 'If the money doesn\'t arrive on time, the office collects it by force, e.g. from your account or wages.' }],
  ['K-KOSTEN', /^Hierdurch entstehen Ihnen weitere Kosten[.]?$/i, { de: 'Das kostet Sie zusätzlich Geld.', tr: 'Bu size ek masraf çıkarır.', ar: 'وهذا يكلّفك مالًا إضافيًا.', uk: 'Це коштуватиме вам додаткових грошей.', en: 'This costs you extra money.' }],
  ['K-GEZAHLT', /^(?:Haben Sie den Betrag bereits (?:gezahlt|bezahlt|überwiesen)|Sollten Sie den Betrag bereits (?:gezahlt|bezahlt|überwiesen) haben), betrachten Sie dieses Schreiben (?:bitte )?als gegenstandslos[.]?$/i, { de: 'Haben Sie schon bezahlt, ist dieser Brief erledigt.', tr: 'Zaten ödediyseniz bu mektup geçersizdir.', ar: 'إذا كنت قد دفعت بالفعل، فهذه الرسالة لاغية.', uk: 'Якщо ви вже заплатили, цей лист неактуальний.', en: 'If you have already paid, you can ignore this letter.' }],

  ['S-PFLICHT', /^(?:Nach meinen Unterlagen|Nach den mir vorliegenden Unterlagen) sind Sie verpflichtet, eine (Einkommensteuererklärung|Steuererklärung|Umsatzsteuererklärung) für (?:das Jahr )?(20\d\d) abzugeben[.]?$/i, { de: 'Laut den Unterlagen des Amts müssen Sie für {2} eine {1} abgeben.', tr: 'Kurumun belgelerine göre {2} yılı için vergi beyannamesi ({1}) vermeniz gerekiyor.', ar: 'وفق مستندات الجهة، يجب عليك تقديم إقرار ضريبي ({1}) عن سنة {2}.', uk: 'За документами установи ви маєте подати податкову декларацію ({1}) за {2} рік.', en: 'According to the office\'s records, you must file a tax return ({1}) for {2}.' }],
  ['S-ABGELAUFEN', /^Die gesetzliche Frist zur Abgabe ist abgelaufen[.]?$/i, { de: 'Die normale Frist zur Abgabe ist schon vorbei.', tr: 'Normal teslim süresi zaten doldu.', ar: 'المهلة القانونية للتقديم انتهت بالفعل.', uk: 'Звичайний строк подання вже минув.', en: 'The normal filing deadline has already passed.' }],
  ['S-FEHLT', /^Ihre Erklärung ist bisher nicht eingegangen[.]?$/i, { de: 'Ihre Erklärung ist noch nicht angekommen.', tr: 'Beyannameniz henüz ulaşmadı.', ar: 'إقرارك لم يصل بعد.', uk: 'Ваша декларація ще не надійшла.', en: 'Your return hasn\'t arrived yet.' }],
  ['S-BIS', /^Ich bitte Sie, die Steuererklärung bis (?:zum )?(⟦\d+⟧) ((?:elektronisch )?über ELSTER )?(?:einzureichen|abzugeben)[.]?$/i, { de: 'Bitte geben Sie die Steuererklärung bis {1} ab[{2?} (online über ELSTER)].', tr: 'Lütfen vergi beyannamesini {1} tarihine kadar verin[{2?} (ELSTER üzerinden, internetten)].', ar: 'يرجى تقديم الإقرار الضريبي قبل {1}[{2?} (عبر الإنترنت من خلال ELSTER)].', uk: 'Будь ласка, подайте декларацію до {1}[{2?} (онлайн через ELSTER)].', en: 'Please file the tax return by {1}[{2?} (online via ELSTER)].' }],
  ['S-ZUSCHLAG', /^Wird die Erklärung nicht (?:fristgerecht|rechtzeitig) abgegeben, muss ich einen Verspätungszuschlag festsetzen[.]?$/i, { de: 'Geben Sie nicht pünktlich ab, muss das Amt eine Strafgebühr verlangen (Verspätungszuschlag).', tr: 'Zamanında vermezseniz kurum gecikme cezası (Verspätungszuschlag) kesmek zorundadır.', ar: 'إذا لم تقدّمه في الوقت المحدد، يجب على الجهة فرض غرامة تأخير (Verspätungszuschlag).', uk: 'Якщо не подасте вчасно, установа мусить нарахувати штраф за запізнення (Verspätungszuschlag).', en: 'If you don\'t file on time, the office must charge a late-filing penalty (Verspätungszuschlag).' }],
  ['S-ZWANG', /^Außerdem kann ich die Abgabe durch die Festsetzung von Zwangsgeld erzwingen oder die Besteuerungsgrundlagen schätzen[.]?$/i, { de: 'Außerdem kann das Amt ein Strafgeld verlangen, bis Sie abgeben (Zwangsgeld), oder Ihre Steuer selbst schätzen.', tr: 'Ayrıca kurum, beyanname verene kadar zorlama parası (Zwangsgeld) koyabilir veya verginizi kendisi tahmin edebilir.', ar: 'ويمكن للجهة أيضًا فرض غرامة إجبارية حتى تقدّم الإقرار (Zwangsgeld) أو تقدير ضريبتك بنفسها.', uk: 'Крім того, установа може призначити примусовий штраф, доки ви не подасте (Zwangsgeld), або сама оцінити ваш податок.', en: 'The office can also set a coercive fine until you file (Zwangsgeld), or estimate your tax itself.' }],
  ['S-ERLEDIGT', /^Sollten Sie die Erklärung (?:zwischenzeitlich|bereits) abgegeben haben, betrachten Sie dieses Schreiben (?:bitte )?als gegenstandslos[.]?$/i, { de: 'Haben Sie die Erklärung schon abgegeben, ist dieser Brief erledigt.', tr: 'Beyannameyi zaten verdiyseniz bu mektup geçersizdir.', ar: 'إذا كنت قد قدّمت الإقرار بالفعل، فهذه الرسالة لاغية.', uk: 'Якщо ви вже подали декларацію, цей лист неактуальний.', en: 'If you have already filed, you can ignore this letter.' }],

  ['Z-AUFFORDERUNG', /^Sie werden (?:hiermit )?aufgefordert, den (?:ausstehenden|offenen|fälligen|rückständigen) Betrag (?:in Höhe )?von (⟦\d+⟧) bis (?:spätestens )?(?:zum )?(⟦\d+⟧) zu (?:begleichen|zahlen|bezahlen|überweisen)[.]?$/i, { de: 'Bitte zahlen Sie den offenen Betrag von {1} bis {2}.', tr: 'Ödenmemiş {1} tutarını {2} tarihine kadar ödemeniz isteniyor.', ar: 'يُطلب منك دفع المبلغ المفتوح {1} قبل {2}.', uk: 'Вас просять сплатити заборговану суму {1} до {2}.', en: 'You are asked to pay the outstanding amount of {1} by {2}.' }],
  ['Z-RECHNUNG', /^Leider konnten wir (?:bis heute |bisher )?keinen Zahlungseingang (?:zu (?:unserer|der) Rechnung (?:Nr\. \S+ )?vom (⟦\d+⟧) )?feststellen[.]?$/i, { de: 'Für die Rechnung[ vom {1}] ist noch kein Geld angekommen.', tr: '[{1} tarihli ]fatura için henüz ödeme gelmedi.', ar: 'لم يصل بعد أي دفع للفاتورة[ الصادرة في {1}].', uk: 'Оплата за рахунок[ від {1}] ще не надійшла.', en: 'No payment has arrived yet for the invoice[ of {1}].' }],
  ['Z-MAHNGEBUEHR', /^Für diese Mahnung berechnen wir (?:Ihnen )?(?:eine )?Mahngebühr(?:en)? (?:in Höhe )?von (⟦\d+⟧)[.]?$/i, { de: 'Für diese Mahnung verlangt der Absender {1} Gebühr.', tr: 'Gönderen bu ihtar için {1} ücret istiyor.', ar: 'يطلب المُرسِل رسومًا قدرها {1} مقابل هذا الإنذار.', uk: 'За це нагадування відправник бере {1} збору.', en: 'The sender charges a fee of {1} for this reminder.' }],
  ['Z-INKASSO', /^Sollte der Betrag nicht (?:fristgerecht|rechtzeitig|bis (?:zum )?⟦\d+⟧) (?:bei uns )?eingehen, (?:werden wir|müssen wir) (?:die Forderung )?(?:an ein Inkassounternehmen (?:abgeben|übergeben)|ein gerichtliches Mahnverfahren einleiten)[.]?$/i, { de: 'Kommt das Geld nicht pünktlich an, gibt der Absender die Forderung an ein Inkasso-Büro oder ans Gericht weiter. Das kostet zusätzlich.', tr: 'Para zamanında gelmezse gönderen alacağı bir tahsilat şirketine veya mahkemeye devreder. Bu ek masraf demektir.', ar: 'إذا لم يصل المال في الوقت المحدد، يحيل المُرسِل المطالبة إلى شركة تحصيل أو إلى المحكمة. وهذا يكلّف أكثر.', uk: 'Якщо гроші не надійдуть вчасно, відправник передасть борг колекторам або до суду. Це коштує додатково.', en: 'If the money doesn\'t arrive on time, the sender passes the claim to a collection agency or to court. That costs extra.' }],

  ['X-KONTO', /^([^,]{3,60}), IBAN (⟦\d+⟧)(?:, Verwendungszweck: (.+?))?[.]?$/, { de: 'Konto von {1}: {2}[ – Verwendungszweck: {3}]', tr: '{1} hesabı: {2}[ – ödeme açıklaması: {3}]', ar: 'حساب {1}: {2}[ – سبب التحويل: {3}]', uk: 'Рахунок {1}: {2}[ – призначення платежу: {3}]', en: 'Account of {1}: {2}[ – payment reference: {3}]' }],

  // Verneinungen: jede Form ist ein eigenes Muster
  ['P-JA', /^Sie müssen den Betrag (?:von (⟦\d+⟧) )?(?:be)?zahlen[.]?$/i, { de: 'Sie müssen den Betrag[ von {1}] bezahlen.', tr: 'Tutarı[ ({1})] ödemeniz gerekiyor.', ar: 'يجب عليك دفع المبلغ[ ({1})].', uk: 'Ви маєте сплатити суму[ ({1})].', en: 'You must pay the amount[ of {1}].' }],
  ['P-NEIN', /^Sie müssen den Betrag (?:von (⟦\d+⟧) )?nicht (?:be)?zahlen[.]?$/i, { de: 'Sie müssen den Betrag[ von {1}] nicht bezahlen.', tr: 'Tutarı[ ({1})] ödemeniz gerekmiyor.', ar: 'لا يلزمك دفع المبلغ[ ({1})].', uk: 'Вам не потрібно сплачувати суму[ ({1})].', en: 'You do not have to pay the amount[ of {1}].' }],
  ['P-NOCHNICHT', /^Sie müssen den Betrag (?:von (⟦\d+⟧) )?noch nicht (?:be)?zahlen[.]?$/i, { de: 'Sie müssen den Betrag[ von {1}] noch nicht bezahlen.', tr: 'Tutarı[ ({1})] henüz ödemeniz gerekmiyor.', ar: 'لا يلزمك دفع المبلغ[ ({1})] بعد.', uk: 'Вам поки що не потрібно сплачувати суму[ ({1})].', en: 'You don\'t have to pay the amount[ of {1}] yet.' }],
  ['P-NICHTERNEUT', /^Sie müssen den Betrag (?:von (⟦\d+⟧) )?nicht (?:erneut|nochmals|noch einmal) (?:be)?zahlen[.]?$/i, { de: 'Sie müssen den Betrag[ von {1}] nicht noch einmal bezahlen.', tr: 'Tutarı[ ({1})] tekrar ödemeniz gerekmiyor.', ar: 'لا يلزمك دفع المبلغ[ ({1})] مرة أخرى.', uk: 'Вам не потрібно сплачувати суму[ ({1})] повторно.', en: 'You don\'t have to pay the amount[ of {1}] again.' }],
  ['T-JA', /^(?:Dem|Ihrem) Antrag(?: vom (⟦\d+⟧))? wird stattgegeben[.]?$/i, { de: 'Ihr Antrag[ vom {1}] wurde genehmigt.', tr: '[{1} tarihli ]başvurunuz onaylandı.', ar: 'تمت الموافقة على طلبك[ المقدّم في {1}].', uk: 'Вашу заяву[ від {1}] схвалено.', en: 'Your application[ of {1}] has been approved.' }],
  ['T-NEIN', /^(?:Dem|Ihrem) Antrag(?: vom (⟦\d+⟧))? wird nicht stattgegeben[.]?$/i, { de: 'Ihr Antrag[ vom {1}] wurde abgelehnt.', tr: '[{1} tarihli ]başvurunuz reddedildi.', ar: 'تم رفض طلبك[ المقدّم في {1}].', uk: 'Вашу заяву[ від {1}] відхилено.', en: 'Your application[ of {1}] has been refused.' }]
];

// Aufzählungspunkte: deutsches Original bleibt stehen, dazu eine kurze Übersetzung
const LISTE = [
  [/personalausweis|reisepass/i, { de: 'Ausweis oder Reisepass', tr: 'kimlik kartı veya pasaport', ar: 'بطاقة الهوية أو جواز السفر', uk: 'посвідчення особи або паспорт', en: 'ID card or passport' }],
  [/lebenslauf/i, { de: 'Lebenslauf', tr: 'özgeçmiş (CV)', ar: 'السيرة الذاتية', uk: 'резюме (CV)', en: 'CV' }],
  [/diese einladung/i, { de: 'diese Einladung', tr: 'bu davet mektubu', ar: 'رسالة الدعوة هذه', uk: 'це запрошення', en: 'this invitation' }],
  [/einkommensnachweis|lohn|gehalt/i, { de: 'Lohnabrechnungen (Nachweis über Ihr Einkommen)', tr: 'maaş bordroları (gelir belgesi)', ar: 'كشوف الرواتب (إثبات الدخل)', uk: 'розрахункові листи (підтвердження доходу)', en: 'payslips (proof of income)' }],
  [/kontoauszüge/i, { de: 'Kontoauszüge', tr: 'banka hesap dökümleri', ar: 'كشوف الحساب البنكي', uk: 'банківські виписки', en: 'bank statements' }],
  [/nebenkostenabrechnung/i, { de: 'Nebenkostenabrechnung vom Vermieter', tr: 'ev sahibinden yan gider hesap dökümü', ar: 'كشف التكاليف الإضافية للسكن من المالك', uk: 'розрахунок комунальних платежів від орендодавця', en: 'service charge statement from your landlord' }],
  [/säumniszuschl/i, { de: 'Strafgebühr fürs Zuspätzahlen', tr: 'gecikme zammı', ar: 'غرامة التأخير', uk: 'пеня за прострочення', en: 'late-payment surcharge' }],
  [/mahngebühr/i, { de: 'Gebühr für die Mahnung', tr: 'ihtar ücreti', ar: 'رسوم الإنذار', uk: 'збір за нагадування', en: 'reminder fee' }],
  [/gesamtbetrag|gesamt/i, { de: 'Gesamtbetrag', tr: 'toplam tutar', ar: 'المبلغ الإجمالي', uk: 'загальна сума', en: 'total' }],
  [/einkommensteuer/i, { de: 'Einkommensteuer', tr: 'gelir vergisi', ar: 'ضريبة الدخل', uk: 'податок на доходи', en: 'income tax' }],
  [/rechnung|stromverbrauch|abschlag/i, { de: 'Rechnungsbetrag', tr: 'fatura tutarı', ar: 'مبلغ الفاتورة', uk: 'сума рахунку', en: 'invoice amount' }]
];

// Neue Briefart: Zahlungsaufforderung (auch private Absender)
TYPES.zahlung = {
  label: 'Zahlungsaufforderung',
  replies: ['bezahlt', 'raten'],
  de: { name: 'Sie sollen eine Rechnung bezahlen', why: '{absender} wartet auf Geld von Ihnen: {betrag}.', todo: ['Prüfen: Stimmt die Rechnung? Haben Sie schon bezahlt?', 'Stimmt sie und ist sie offen: {betrag} bis {frist} überweisen – mit der Nummer aus dem Brief als Verwendungszweck', 'Stimmt die Forderung nicht? Schriftlich widersprechen und um eine Erklärung bitten', 'Können Sie nicht auf einmal zahlen? Nach Ratenzahlung fragen'], ifNot: 'Es können Mahngebühren und Zinsen dazukommen. Später kann der Absender ein Inkasso-Büro oder ein gerichtliches Mahnverfahren einschalten.', pay: 'Laut Brief: {betrag} bis {frist}.' },
  tr: { name: 'Bir faturayı ödemeniz isteniyor', why: '{absender} sizden para bekliyor: {betrag}.', todo: ['Kontrol edin: Fatura doğru mu? Zaten ödediniz mi?', 'Doğruysa ve açıksa: {betrag} tutarını {frist} tarihine kadar, mektuptaki numarayı açıklamaya yazarak havale edin', 'Alacak yanlış mı? Yazılı itiraz edin ve açıklama isteyin', 'Tek seferde ödeyemiyor musunuz? Taksit isteyin'], ifNot: 'İhtar ücretleri ve faiz eklenebilir. Daha sonra gönderen bir tahsilat şirketine veya mahkemeye başvurabilir.', pay: 'Mektuba göre: {betrag}, son tarih {frist}.' },
  ar: { name: 'مطلوب منك دفع فاتورة', why: '{absender} ينتظر منك مبلغًا: {betrag}.', todo: ['تحقّق: هل الفاتورة صحيحة؟ هل دفعت بالفعل؟', 'إذا كانت صحيحة وغير مدفوعة: حوّل {betrag} قبل {frist} مع الرقم المذكور في الرسالة كسبب للتحويل', 'المطالبة غير صحيحة؟ اعترض كتابيًا واطلب توضيحًا', 'لا تستطيع الدفع دفعة واحدة؟ اسأل عن التقسيط'], ifNot: 'قد تُضاف رسوم إنذار وفوائد. لاحقًا يمكن للمُرسِل الاستعانة بشركة تحصيل أو بإجراء مطالبة قضائية.', pay: 'وفق الرسالة: {betrag} قبل {frist}.' },
  uk: { name: 'Вас просять оплатити рахунок', why: '{absender} чекає від вас гроші: {betrag}.', todo: ['Перевірте: чи правильний рахунок? Чи ви вже заплатили?', 'Якщо правильний і не сплачений: перекажіть {betrag} до {frist}, вказавши номер із листа в призначенні платежу', 'Вимога неправильна? Письмово заперечте й попросіть пояснення', 'Не можете заплатити одразу? Запитайте про розстрочку'], ifNot: 'Можуть додатися збори за нагадування та відсотки. Згодом відправник може залучити колекторів або подати до суду.', pay: 'Згідно з листом: {betrag} до {frist}.' },
  en: { name: 'You\'re asked to pay a bill', why: '{absender} is waiting for money from you: {betrag}.', todo: ['Check: is the bill correct? Have you already paid?', 'If it\'s correct and open: transfer {betrag} by {frist} with the number from the letter as payment reference', 'Is the claim wrong? Object in writing and ask for an explanation', 'Can\'t pay at once? Ask about instalments'], ifNot: 'Reminder fees and interest may be added. Later the sender can involve a collection agency or start a court payment procedure.', pay: 'According to the letter: {betrag} by {frist}.' }
};

// Zusätze zu den Oberflächentexten
Object.assign(UI.de, { achtung: 'Achtung', neg: { nein: 'Laut Brief müssen Sie diesen Betrag nicht bezahlen.', nochnicht: 'Laut Brief müssen Sie diesen Betrag noch nicht bezahlen.', nichterneut: 'Laut Brief müssen Sie diesen Betrag nicht noch einmal bezahlen.', konflikt: 'Der Brief sagt an einer Stelle „zahlen“ und an einer anderen „nicht zahlen“. Bitte selbst lesen – Kleinkram schlägt keine Zahlung vor.' }, negTodo: ['Den markierten Satz im Brief lesen', 'Nichts überweisen, solange das nicht klar ist', 'Brief aufheben', 'Unklar? Beim Absender nachfragen'], antrag: { ja: 'Ihr Antrag wurde genehmigt.', nein: 'Ihr Antrag wurde abgelehnt.' }, welche: 'Welche Art Brief ist das?', keins: 'Keins davon', unsicher: 'Kleinkram ist nicht sicher', mehrFristen: 'Im Brief stehen mehrere mögliche Fristen. Bitte prüfen:', ungeprueft: 'noch keine geprüfte Übersetzung' });
Object.assign(UI.tr, { achtung: 'Dikkat', neg: { nein: 'Mektuba göre bu tutarı ödemeniz gerekmiyor.', nochnicht: 'Mektuba göre bu tutarı henüz ödemeniz gerekmiyor.', nichterneut: 'Mektuba göre bu tutarı tekrar ödemeniz gerekmiyor.', konflikt: 'Mektup bir yerde „ödeyin“, başka bir yerde „ödemeyin“ diyor. Lütfen kendiniz okuyun – Kleinkram ödeme önermiyor.' }, negTodo: ['Mektuptaki işaretli cümleyi okuyun', 'Durum netleşene kadar para göndermeyin', 'Mektubu saklayın', 'Emin değil misiniz? Gönderene sorun'], antrag: { ja: 'Başvurunuz onaylandı.', nein: 'Başvurunuz reddedildi.' }, welche: 'Bu ne tür bir mektup?', keins: 'Hiçbiri', unsicher: 'Kleinkram emin değil', mehrFristen: 'Mektupta birden fazla olası son tarih var. Lütfen kontrol edin:', ungeprueft: 'henüz kontrol edilmiş çeviri yok' });
Object.assign(UI.ar, { achtung: 'تنبيه', neg: { nein: 'وفق الرسالة لا يلزمك دفع هذا المبلغ.', nochnicht: 'وفق الرسالة لا يلزمك دفع هذا المبلغ بعد.', nichterneut: 'وفق الرسالة لا يلزمك دفع هذا المبلغ مرة أخرى.', konflikt: 'تقول الرسالة في مكان „ادفع“ وفي مكان آخر „لا تدفع“. يرجى القراءة بنفسك – لا يقترح Kleinkram أي دفع.' }, negTodo: ['اقرأ الجملة المحدّدة في الرسالة', 'لا تحوّل أي مال حتى يتضح الأمر', 'احتفظ بالرسالة', 'غير واضح؟ اسأل المُرسِل'], antrag: { ja: 'تمت الموافقة على طلبك.', nein: 'تم رفض طلبك.' }, welche: 'ما نوع هذه الرسالة؟', keins: 'لا شيء مما سبق', unsicher: 'Kleinkram غير متأكد', mehrFristen: 'في الرسالة أكثر من موعد محتمل. يرجى التحقق:', ungeprueft: 'لا توجد ترجمة مُراجَعة بعد' });
Object.assign(UI.uk, { achtung: 'Увага', neg: { nein: 'Згідно з листом вам не потрібно сплачувати цю суму.', nochnicht: 'Згідно з листом вам поки що не потрібно сплачувати цю суму.', nichterneut: 'Згідно з листом вам не потрібно сплачувати цю суму повторно.', konflikt: 'В одному місці лист каже „платіть“, а в іншому „не платіть“. Прочитайте самі – Kleinkram не пропонує оплату.' }, negTodo: ['Прочитайте позначене речення в листі', 'Нічого не переказуйте, доки це не з’ясується', 'Збережіть лист', 'Незрозуміло? Запитайте відправника'], antrag: { ja: 'Вашу заяву схвалено.', nein: 'Вашу заяву відхилено.' }, welche: 'Що це за лист?', keins: 'Жоден із цих', unsicher: 'Kleinkram не впевнений', mehrFristen: 'У листі кілька можливих строків. Перевірте:', ungeprueft: 'ще немає перевіреного перекладу' });
Object.assign(UI.en, { achtung: 'Note', neg: { nein: 'According to the letter you do not have to pay this amount.', nochnicht: 'According to the letter you don\'t have to pay this amount yet.', nichterneut: 'According to the letter you don\'t have to pay this amount again.', konflikt: 'The letter says “pay” in one place and “don\'t pay” in another. Please read it yourself – Kleinkram suggests no payment.' }, negTodo: ['Read the highlighted sentence in the letter', 'Don\'t transfer anything until this is clear', 'Keep the letter', 'Unclear? Ask the sender'], antrag: { ja: 'Your application has been approved.', nein: 'Your application has been refused.' }, welche: 'What kind of letter is this?', keins: 'None of these', unsicher: 'Kleinkram isn\'t sure', mehrFristen: 'The letter contains more than one possible deadline. Please check:', ungeprueft: 'no checked translation yet' });

// Glossar: „unverzüglich“ genauer, neue Wörter
for (const g of GLOSSAR) if (g[0] === 'unverzüglich') g.splice(2, 5, 'So schnell es geht, ohne vermeidbares Warten.', 'Mümkün olan en kısa sürede, gereksiz beklemeden.', 'في أسرع وقت ممكن، دون تأخير يمكن تجنّبه.', 'Якнайшвидше, без зайвих зволікань.', 'As soon as possible, without avoidable delay.');
GLOSSAR.push(
  ['stattgeben', /stattgegeben|stattzugeben/i, 'Das Amt sagt Ja zu Ihrem Antrag. Achtung: „nicht stattgegeben“ heißt Nein.', 'Kurum başvurunuza evet diyor. Dikkat: „nicht stattgegeben“ hayır demektir.', 'الجهة توافق على طلبك. انتبه: „nicht stattgegeben“ تعني الرفض.', 'Установа каже «так» вашій заяві. Увага: „nicht stattgegeben“ означає «ні».', 'The office says yes to your application. Careful: „nicht stattgegeben“ means no.'],
  ['fruchtloser Fristablauf', /fruchtlos/i, 'Die Frist ist vorbei, ohne dass Sie reagiert haben.', 'Siz tepki vermeden süre doldu.', 'انتهت المهلة دون أن تتصرّف.', 'Строк минув, а ви не відреагували.', 'The deadline passed without you responding.'],
  ['zur Kenntnisnahme', /zur kenntnis/i, 'Nur zur Information – Sie müssen nichts tun.', 'Sadece bilgi için – bir şey yapmanız gerekmez.', 'للعلم فقط – لا يلزمك فعل شيء.', 'Лише для інформації – нічого робити не треба.', 'For information only – you don\'t need to do anything.'],
  ['Mahngebühr', /mahngebühr/i, 'Gebühr, die der Absender für die Mahnung verlangt.', 'Gönderenin ihtar için istediği ücret.', 'رسوم يطلبها المُرسِل مقابل الإنذار.', 'Збір, який відправник бере за нагадування.', 'A fee the sender charges for the reminder.'],
  ['Inkasso', /inkasso/i, 'Firma, die offene Rechnungen für andere eintreibt.', 'Başkaları adına açık faturaları tahsil eden şirket.', 'شركة تحصّل الفواتير غير المدفوعة نيابة عن غيرها.', 'Фірма, яка стягує борги за інших.', 'A company that collects unpaid bills for others.']
);


// ---- Ergänzung 13.12. abends: neue Briefarten, allgemeinere Anhörung, häufige Sätze ----
TYPES.bewilligung = {
  label: 'Bewilligung', replies: ['widerspruch'],
  de: { name: 'Ihr Antrag wurde genehmigt', why: 'Das Amt hat entschieden: Sie bekommen, was Sie beantragt haben.', todo: ['Prüfen: Stimmen Betrag, Zeitraum und Ihre Daten? Betrag laut Brief: {betrag}', 'Den Bescheid gut aufheben – Sie brauchen ihn vielleicht später', 'Ist die Leistung befristet? Rechtzeitig einen neuen Antrag stellen', 'Ist etwas falsch? Bis {wfrist} Widerspruch oder Einspruch einlegen'], ifNot: 'Sie müssen nichts tun. Ist im Bescheid etwas falsch und Sie reagieren nicht bis zur Frist, gilt er so, wie er ist.', pay: 'Nein. Der Bescheid genehmigt Ihren Antrag.' },
  tr: { name: 'Başvurunuz onaylandı', why: 'Kurum karar verdi: Başvurduğunuz şeyi alıyorsunuz.', todo: ['Kontrol edin: Tutar, dönem ve bilgileriniz doğru mu? Mektuptaki tutar: {betrag}', 'Kararı (Bescheid) iyi saklayın – daha sonra gerekebilir', 'Süreli bir hak mı? Zamanında yeni başvuru yapın', 'Bir şey yanlış mı? {wfrist} tarihine kadar itiraz edin (Widerspruch veya Einspruch)'], ifNot: 'Bir şey yapmanız gerekmiyor. Kararda bir hata varsa ve süre içinde itiraz etmezseniz, karar olduğu gibi geçerli olur.', pay: 'Hayır. Karar başvurunuzu onaylıyor.' },
  ar: { name: 'تمت الموافقة على طلبك', why: 'قررت الجهة: ستحصل على ما طلبته.', todo: ['تحقّق: هل المبلغ والفترة وبياناتك صحيحة؟ المبلغ في الرسالة: {betrag}', 'احتفظ بالقرار (Bescheid) جيدًا – قد تحتاجه لاحقًا', 'هل الموافقة محدّدة بمدة؟ قدّم طلبًا جديدًا في الوقت المناسب', 'هناك خطأ؟ قدّم اعتراضًا قبل {wfrist} (Widerspruch أو Einspruch)'], ifNot: 'لا يلزمك فعل شيء. إذا كان في القرار خطأ ولم تعترض خلال المهلة، يبقى القرار كما هو.', pay: 'لا. القرار يوافق على طلبك.' },
  uk: { name: 'Вашу заяву схвалено', why: 'Установа вирішила: ви отримуєте те, про що просили.', todo: ['Перевірте: чи правильні сума, період і ваші дані? Сума в листі: {betrag}', 'Добре збережіть рішення (Bescheid) – воно може знадобитися', 'Виплата обмежена в часі? Вчасно подайте нову заяву', 'Щось не так? Подайте заперечення до {wfrist} (Widerspruch або Einspruch)'], ifNot: 'Нічого робити не потрібно. Якщо в рішенні є помилка і ви не заперечите вчасно, воно залишиться чинним.', pay: 'Ні. Рішення схвалює вашу заяву.' },
  en: { name: 'Your application was approved', why: 'The office has decided: you get what you applied for.', todo: ['Check: are the amount, period and your details correct? Amount in the letter: {betrag}', 'Keep the decision (Bescheid) safe – you may need it later', 'Is it time-limited? Apply again in good time', 'Something wrong? Object by {wfrist} (Widerspruch or Einspruch)'], ifNot: 'You don\'t need to do anything. If the decision contains a mistake and you don\'t object in time, it stays as it is.', pay: 'No. The decision approves your application.' }
};
TYPES.ablehnung = {
  label: 'Ablehnung', replies: ['widerspruch'],
  de: { name: 'Ihr Antrag wurde abgelehnt', why: 'Das Amt hat Ihren Antrag abgelehnt. Den Grund finden Sie im Brief unter „Begründung“. Sie können sich dagegen wehren.', todo: ['Die Begründung lesen: Warum wurde abgelehnt?', 'Prüfen: Stimmen die Angaben, auf die sich das Amt stützt?', 'Nicht einverstanden? Bis {wfrist} Widerspruch oder Einspruch einlegen', 'Unsicher? Eine Beratungsstelle fragen'], ifNot: 'Legen Sie bis zur Frist nichts ein, wird die Ablehnung endgültig.', pay: 'Nein. In diesem Brief wird ein Antrag abgelehnt.' },
  tr: { name: 'Başvurunuz reddedildi', why: 'Kurum başvurunuzu reddetti. Nedenini mektupta „Begründung“ bölümünde bulabilirsiniz. Buna itiraz edebilirsiniz.', todo: ['Gerekçeyi okuyun: Neden reddedildi?', 'Kontrol edin: Kurumun dayandığı bilgiler doğru mu?', 'Katılmıyor musunuz? {wfrist} tarihine kadar itiraz edin (Widerspruch veya Einspruch)', 'Emin değil misiniz? Bir danışma merkezine sorun'], ifNot: 'Süre içinde itiraz etmezseniz ret kesinleşir.', pay: 'Hayır. Bu mektupta bir başvuru reddediliyor.' },
  ar: { name: 'تم رفض طلبك', why: 'رفضت الجهة طلبك. تجد السبب في الرسالة تحت „Begründung“. يمكنك الاعتراض على ذلك.', todo: ['اقرأ الأسباب: لماذا رُفض الطلب؟', 'تحقّق: هل المعلومات التي استندت إليها الجهة صحيحة؟', 'غير موافق؟ قدّم اعتراضًا قبل {wfrist} (Widerspruch أو Einspruch)', 'غير متأكد؟ اسأل مركز استشارة'], ifNot: 'إذا لم تعترض خلال المهلة، يصبح الرفض نهائيًا.', pay: 'لا. في هذه الرسالة يُرفض طلب.' },
  uk: { name: 'Вашу заяву відхилено', why: 'Установа відхилила вашу заяву. Причину знайдете в листі в розділі „Begründung“. Це рішення можна оскаржити.', todo: ['Прочитайте обґрунтування: чому відмовили?', 'Перевірте: чи правильні дані, на які спирається установа?', 'Не згодні? Подайте заперечення до {wfrist} (Widerspruch або Einspruch)', 'Сумніваєтеся? Зверніться до консультаційного центру'], ifNot: 'Якщо до кінця строку не подати заперечення, відмова стане остаточною.', pay: 'Ні. У цьому листі відхиляють заяву.' },
  en: { name: 'Your application was refused', why: 'The office has refused your application. The reason is in the letter under „Begründung“. You can challenge this.', todo: ['Read the reasons: why was it refused?', 'Check: are the facts the office relies on correct?', 'Disagree? Object by {wfrist} (Widerspruch or Einspruch)', 'Unsure? Ask an advice centre'], ifNot: 'If you don\'t object by the deadline, the refusal becomes final.', pay: 'No. This letter refuses an application.' }
};
TYPES.information = {
  label: 'Information', replies: [],
  de: { name: 'Nur zur Information', why: 'Das Schreiben informiert Sie über etwas, zum Beispiel eine Änderung. Laut Brief müssen Sie nichts tun.', todo: ['Lesen: Was ändert sich und ab wann?', 'Prüfen: Betrifft Sie die Änderung, zum Beispiel beim Geld?', 'Brief aufheben'], ifNot: 'Meist passiert nichts – das Schreiben verlangt nichts von Ihnen.', pay: 'Laut Brief nicht.' },
  tr: { name: 'Sadece bilgi için', why: 'Bu yazı sizi bir konuda, örneğin bir değişiklik hakkında bilgilendiriyor. Mektuba göre bir şey yapmanız gerekmiyor.', todo: ['Okuyun: Ne değişiyor ve ne zamandan itibaren?', 'Kontrol edin: Değişiklik sizi, örneğin para açısından, etkiliyor mu?', 'Mektubu saklayın'], ifNot: 'Genellikle bir şey olmaz – yazı sizden bir şey istemiyor.', pay: 'Mektuba göre hayır.' },
  ar: { name: 'للعلم فقط', why: 'تُعلمك هذه الرسالة بأمر ما، مثل تغيير. وفق الرسالة لا يلزمك فعل شيء.', todo: ['اقرأ: ما الذي يتغير ومنذ متى؟', 'تحقّق: هل يخصّك التغيير، مثلًا من ناحية المال؟', 'احتفظ بالرسالة'], ifNot: 'في الغالب لا يحدث شيء – الرسالة لا تطلب منك شيئًا.', pay: 'وفق الرسالة لا.' },
  uk: { name: 'Лише для інформації', why: 'Цей лист повідомляє вас про щось, наприклад про зміну. Згідно з листом робити нічого не потрібно.', todo: ['Прочитайте: що змінюється і з якого часу?', 'Перевірте: чи стосується зміна вас, наприклад щодо грошей?', 'Збережіть лист'], ifNot: 'Зазвичай нічого не стається – лист нічого від вас не вимагає.', pay: 'Згідно з листом ні.' },
  en: { name: 'For information only', why: 'This letter informs you about something, e.g. a change. According to the letter you don\'t need to do anything.', todo: ['Read: what changes and from when?', 'Check: does the change affect you, e.g. financially?', 'Keep the letter'], ifNot: 'Usually nothing happens – the letter asks nothing of you.', pay: 'According to the letter, no.' }
};
// Anhörung allgemein (Jobcenter, Bußgeld, Krankenkasse …)
Object.assign(TYPES.anhoerung, {
  de: { name: 'Anhörung: Sie dürfen sich äußern, bevor entschieden wird', why: 'Das Amt will etwas entscheiden, das Sie betrifft – zum Beispiel eine Rückforderung oder ein Bußgeld. Vorher dürfen Sie Ihre Sicht schreiben. Das ist noch keine Entscheidung.', todo: ['Lesen: Worum geht es, was wirft Ihnen das Amt vor oder was will es entscheiden?', 'Prüfen: Stimmen Zeiträume, Beträge und Angaben?', 'Eigene Unterlagen heraussuchen, die Ihre Sicht belegen', 'Antwort schreiben oder den beigelegten Bogen ausfüllen und bis {frist} abschicken', 'Kopie Ihrer Antwort aufheben'], ifNot: 'Sie müssen nicht antworten. Dann entscheidet das Amt nur mit den Unterlagen, die es schon hat – danach kommt meist ein Bescheid.', pay: 'Noch nicht. Erst wenn ein Bescheid kommt, kann eine Zahlung fällig werden.' },
  tr: { name: 'Dinleme (Anhörung): Karar verilmeden önce görüşünüzü bildirebilirsiniz', why: 'Kurum sizi ilgilendiren bir karar vermek istiyor – örneğin geri ödeme veya para cezası. Önce kendi görüşünüzü yazabilirsiniz. Bu henüz bir karar değil.', todo: ['Okuyun: Konu ne, kurum sizi neyle suçluyor veya neye karar vermek istiyor?', 'Kontrol edin: Tarihler, tutarlar ve bilgiler doğru mu?', 'Görüşünüzü destekleyen kendi belgelerinizi bulun', 'Cevap yazın veya ekteki formu doldurup {frist} tarihine kadar gönderin', 'Cevabınızın bir kopyasını saklayın'], ifNot: 'Cevap vermek zorunda değilsiniz. O zaman kurum yalnızca elindeki belgelerle karar verir – ardından genellikle bir karar (Bescheid) gelir.', pay: 'Henüz değil. Ödeme ancak bir karar (Bescheid) gelince gündeme gelebilir.' },
  ar: { name: 'الاستماع (Anhörung): يمكنك إبداء رأيك قبل اتخاذ القرار', why: 'تريد الجهة اتخاذ قرار يخصّك – مثل استرداد مال أو غرامة. قبل ذلك يحق لك أن تكتب وجهة نظرك. هذا ليس قرارًا بعد.', todo: ['اقرأ: ما الموضوع، وبماذا تتهمك الجهة أو ماذا تريد أن تقرر؟', 'تحقّق: هل الفترات والمبالغ والمعلومات صحيحة؟', 'ابحث عن مستنداتك التي تدعم وجهة نظرك', 'اكتب ردًا أو املأ الاستمارة المرفقة وأرسلها قبل {frist}', 'احتفظ بنسخة من ردّك'], ifNot: 'لست مُلزمًا بالرد. عندها تقرر الجهة بالمستندات الموجودة لديها فقط – وبعدها يأتي غالبًا قرار (Bescheid).', pay: 'ليس بعد. قد يصبح الدفع مستحقًا فقط بعد صدور قرار (Bescheid).' },
  uk: { name: 'Слухання (Anhörung): ви можете висловитися до ухвалення рішення', why: 'Установа хоче ухвалити рішення, яке вас стосується, – наприклад, про повернення грошей чи штраф. Перед цим ви можете письмово пояснити свою позицію. Це ще не рішення.', todo: ['Прочитайте: про що йдеться, у чому вас звинувачують або що хочуть вирішити?', 'Перевірте: чи правильні періоди, суми та дані?', 'Знайдіть свої документи, які підтверджують вашу позицію', 'Напишіть відповідь або заповніть доданий бланк і надішліть до {frist}', 'Збережіть копію своєї відповіді'], ifNot: 'Відповідати не обов\'язково. Тоді установа вирішить лише за наявними документами – після цього зазвичай надходить рішення (Bescheid).', pay: 'Поки що ні. Платіж може стати обов\'язковим лише після рішення (Bescheid).' },
  en: { name: 'Hearing (Anhörung): you can respond before a decision', why: 'The office wants to decide something that affects you – e.g. a repayment or a fine. Before that you may give your side in writing. This is not a decision yet.', todo: ['Read: what is it about, what are you accused of or what will be decided?', 'Check: are the periods, amounts and details correct?', 'Find your own papers that support your side', 'Write a reply or fill in the enclosed form and send it by {frist}', 'Keep a copy of your reply'], ifNot: 'You don\'t have to reply. Then the office decides only on the papers it already has – usually a decision (Bescheid) follows.', pay: 'Not yet. A payment can only become due once a decision (Bescheid) arrives.' }
});

// Häufige Sätze aus vielen Behördenbriefen
const W = { de: 'Sind Sie nicht einverstanden, können Sie Widerspruch einlegen – innerhalb eines Monats, nachdem der Brief angekommen ist.', tr: 'Katılmıyorsanız, mektup size ulaştıktan sonra bir ay içinde itiraz (Widerspruch) edebilirsiniz.', ar: 'إذا لم تكن موافقًا، يمكنك تقديم اعتراض (Widerspruch) خلال شهر من وصول الرسالة.', uk: 'Якщо ви не згодні, можете подати заперечення (Widerspruch) протягом місяця після отримання листа.', en: 'If you disagree, you can object (Widerspruch) within one month after the letter arrived.' };
const T_NEIN = { de: 'Ihr Antrag[ vom {1}][ auf {2}] wurde abgelehnt.', tr: '[{1} tarihli ]başvurunuz[ ({2})] reddedildi.', ar: 'تم رفض طلبك[ ({2})][ المقدّم في {1}].', uk: 'Вашу заяву[ ({2})][ від {1}] відхилено.', en: 'Your application[ ({2})][ of {1}] has been refused.' };
MUSTER.push(
  ['R-WIDERSPRUCH2', /^Gegen diesen Bescheid können Sie innerhalb eines Monats nach (?:seiner |dessen )?Bekanntgabe Widerspruch (?:einlegen|erheben)[.]?$/i, W],
  ['R-EINSPRUCH', /^Gegen diesen Bescheid (?:kann|können Sie) innerhalb eines Monats nach (?:seiner |dessen )?Bekanntgabe Einspruch (?:eingelegt werden|einlegen)[.]?$/i, { de: 'Sind Sie nicht einverstanden, können Sie Einspruch einlegen – innerhalb eines Monats, nachdem der Brief angekommen ist.', tr: 'Katılmıyorsanız, mektup size ulaştıktan sonra bir ay içinde itiraz (Einspruch) edebilirsiniz.', ar: 'إذا لم تكن موافقًا، يمكنك تقديم اعتراض (Einspruch) خلال شهر من وصول الرسالة.', uk: 'Якщо ви не згодні, можете подати заперечення (Einspruch) протягом місяця після отримання листа.', en: 'If you disagree, you can object (Einspruch) within one month after the letter arrived.' }],
  ['I-NICHTSTUN', /^Sie müssen nichts (?:weiter |mehr )?(?:tun|unternehmen|veranlassen)[.]?$/i, { de: 'Sie müssen nichts tun.', tr: 'Bir şey yapmanız gerekmiyor.', ar: 'لا يلزمك فعل شيء.', uk: 'Вам нічого не потрібно робити.', en: 'You don\'t need to do anything.' }],
  ['I-NICHTSZAHLEN', /^Sie müssen nichts (?:zahlen|bezahlen|überweisen)[.]?$/i, { de: 'Sie müssen nichts bezahlen.', tr: 'Bir şey ödemeniz gerekmiyor.', ar: 'لا يلزمك دفع أي شيء.', uk: 'Вам нічого не потрібно платити.', en: 'You don\'t need to pay anything.' }],
  ['Z-BITTE-BIS', /^Bitte (?:überweisen|zahlen) Sie den (?:Gesamtbetrag|Betrag|offenen Betrag|Rechnungsbetrag)(?: von (⟦\d+⟧))? bis (?:spätestens )?(?:zum )?(⟦\d+⟧)(?: auf (?:unser|das (?:unten )?(?:genannte|angegebene)) Konto)?[.]?$/i, { de: 'Bitte zahlen Sie den Betrag[ von {1}] bis {2}.', tr: 'Lütfen tutarı[ ({1})] {2} tarihine kadar ödeyin.', ar: 'يرجى دفع المبلغ[ ({1})] قبل {2}.', uk: 'Будь ласка, сплатіть суму[ ({1})] до {2}.', en: 'Please pay the amount[ of {1}] by {2}.' }],
  ['T-NEIN2', /^Ihr Antrag(?: vom (⟦\d+⟧))?(?: auf ([^.]+?))? wird abgelehnt[.]?$/i, T_NEIN],
  ['T-JA2', /^(?:Dem|Ihrem) Antrag auf ([^.]+?)(?: vom (⟦\d+⟧))? wird stattgegeben[.]?$/i, { de: 'Ihr Antrag auf {1}[ vom {2}] wurde genehmigt.', tr: '[{2} tarihli ]başvurunuz ({1}) onaylandı.', ar: 'تمت الموافقة على طلبك ({1})[ المقدّم في {2}].', uk: 'Вашу заяву ({1})[ від {2}] схвалено.', en: 'Your application ({1})[ of {2}] has been approved.' }],
  ['G-FRAGEN', /^Bei Fragen (?:stehen wir Ihnen|steht Ihnen [^.]+?) gerne zur Verfügung[.]?$/i, { de: 'Bei Fragen können Sie sich melden.', tr: 'Sorularınız olursa iletişime geçebilirsiniz.', ar: 'إذا كانت لديك أسئلة، يمكنك التواصل معهم.', uk: 'Якщо маєте запитання, можете звернутися.', en: 'If you have questions, you can get in touch.' }],
  ['I-AENDERUNG', /^Bitte teilen Sie uns (?:alle )?Änderungen(?:, zum Beispiel [^.]+?,)? (?:unverzüglich|umgehend|sofort) mit[.]?$/i, { de: 'Bitte melden Sie Änderungen sofort.', tr: 'Lütfen değişiklikleri hemen bildirin.', ar: 'يرجى الإبلاغ عن أي تغييرات فورًا.', uk: 'Будь ласка, негайно повідомляйте про зміни.', en: 'Please report any changes immediately.' }]
);


// ===== engine.js =====
// Kleinkram – Brief verstehen: Regelwerk (ohne KI, läuft komplett im Gerät)
const ENGINE = (() => {
  const MONATE = { januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
  const ABK = new Set(['abs', 'nr', 'str', 'ggf', 'bzw', 'ca', 'vgl', 'gem', 'inkl', 'evtl', 'usw', 'dr', 'hr', 'fr', 'st', 'tel', 'az', 'anl', 'bspw', 'ff', 'z', 'b', 'u', 'a', 'i', 'v', 'm', 's', 'd', 'h', 'o', 'e', 'g', 'n']);

  const tagOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const plusMonat = d => { const x = new Date(d.getFullYear(), d.getMonth() + 1, 1); const letzter = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), letzter)); return x; };
  const werktag = d => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const tageBis = (d, heute) => Math.round((tagOnly(d) - tagOnly(heute)) / 864e5);
  const dmy = d => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();

  // 1. Text glätten: harte Zeilenumbrüche mitten im Satz zusammenfügen
  function glaetten(raw) {
    const zeilen = raw.replace(/\r/g, '').replace(/\t/g, ' ').split('\n').map(z => z.replace(/ {2,}/g, ' ').trimEnd());
    const PUNKT = /^\s*([-•–*]|\d+[.)])\s+/;
    // Leerzeile zwischen zwei Teilen desselben Satzes entfernen (z. B. Texterkennung mit Leerzeilen zwischen allen Zeilen)
    let anrede = false;
    for (let i = 1; i < zeilen.length - 1; i++) {
      if (/^\s*(sehr geehrte|guten tag|hallo)/i.test(zeilen[i - 1])) anrede = true;
      if (/^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(zeilen[i + 1])) anrede = false;
      const v = zeilen[i - 1].trim(), n = zeilen[i + 1].trim();
      if (anrede && !zeilen[i].trim() && v && n && !/[.!?:;]$/.test(v) && v.split(' ').length >= 4 && !PUNKT.test(zeilen[i + 1]) && !PUNKT.test(zeilen[i - 1]) && !/^\s*(mit freundlichen|freundliche grüße)/i.test(n)) { zeilen.splice(i, 1); i--; }
    }
    const out = [];
    let imText = false;
    for (const z of zeilen) {
      const prev = out.length ? out[out.length - 1] : '';
      const p = prev.trim(), istPunkt = PUNKT.test(z);
      if (/^\s*(sehr geehrte|guten tag|hallo)/i.test(z)) imText = true;
      const gruss = /^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(z);
      if (gruss) imText = false;
      // Im Brieftext: Zeile ohne Satzende gehört zur nächsten (auch nach „:“ mitten im Satz, aber nicht vor Aufzählungen)
      const imSatz = imText && p && z.trim() && !istPunkt && !PUNKT.test(prev) && !gruss
        && !/^\s*(sehr geehrte|guten tag|hallo)/i.test(p) && !/[.!?;]$/.test(p) && (!/:$/.test(p) || p.split(' ').length > 3);
      const umbruch = imSatz || (prev && z.trim() && !istPunkt && !/[.:!?;,]$/.test(p) && !PUNKT.test(prev)
        && /^\s*[a-zäöüß(„"]/.test(z) && p.split(' ').length > 3);
      if (prev && /[a-zäöüß]-$/.test(prev) && /^\s*[a-zäöüß]/.test(z)) out[out.length - 1] = prev.slice(0, -1) + z.trim();
      else if (umbruch) out[out.length - 1] = prev + ' ' + z.trim();
      else out.push(z);
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  // 2. Sätze mit Positionen
  function saetze(text) {
    const res = [];
    let pos = 0;
    for (const zeile of text.split('\n')) {
      const start = pos; pos += zeile.length + 1;
      if (!zeile.trim()) continue;
      if (/^\s*([-•–*]|\d+[.)])\s+/.test(zeile)) { res.push({ s: start, e: start + zeile.length, punkt: true }); continue; }
      let a = 0;
      const re = /[.!?](?=\s+["„(]?[A-ZÄÖÜ0-9])/g;
      let m;
      while ((m = re.exec(zeile))) {
        const wort = zeile.slice(a, m.index).split(/\s+/).pop();
        const vor = wort.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
        if (!/[)"“]$/.test(wort) && (ABK.has(vor) || /^\d{1,3}$/.test(vor))) continue;
        res.push({ s: start + a, e: start + m.index + 1 });
        a = m.index + 1; while (zeile[a] === ' ') a++;
      }
      if (a < zeile.length) res.push({ s: start + a, e: start + zeile.length });
    }
    res.forEach(r => { r.t = text.slice(r.s, r.e); });
    return res;
  }

  // 3. Schützenswertes finden: Datum, Uhrzeit, Betrag, Paragraf, IBAN, Nummern
  //    „O“ statt „0“ (Texterkennung) wird in Datum und Betrag erkannt und als unsicher markiert.
  function tokens(text) {
    const list = [];
    const add = (art, s, e, extra) => list.push(Object.assign({ art, s, e, roh: text.slice(s, e) }, extra));
    const z = x => +String(x).replace(/O/g, '0');
    let m;
    const reD = /\b([\dO]{1,2})\.\s?([\dO]{1,2})\.\s?([\dO]{4}|\d{2})\b/g;
    while ((m = reD.exec(text))) {
      if (![m[1], m[2], m[3]].every(p => /\d/.test(p))) continue;
      const y = z(m[3]) < 100 ? 2000 + z(m[3]) : z(m[3]); const d = new Date(y, z(m[2]) - 1, z(m[1]));
      if (d.getMonth() === z(m[2]) - 1) add('datum', m.index, m.index + m[0].length, { d, ocr: /O/.test(m[0]) });
    }
    const reDW = /\b(\d{1,2})\.\s?(Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(\d{4})\b/gi;
    while ((m = reDW.exec(text))) add('datum', m.index, m.index + m[0].length, { d: new Date(+m[3], MONATE[m[2].toLowerCase()] - 1, +m[1]) });
    const reU = /\b(\d{1,2})[:.](\d{2})\s?Uhr\b/g;
    while ((m = reU.exec(text))) add('uhr', m.index, m.index + m[0].length, { h: +m[1], min: +m[2] });
    const reU2 = /\b(\d{1,2})\s?Uhr\b/g;
    while ((m = reU2.exec(text))) if (+m[1] <= 23) add('uhr', m.index, m.index + m[0].length, { h: +m[1], min: 0 });
    const reB = /[\dO]{1,3}(?:\.[\dO]{3})*,[\dO]{2}\s?(?:EUR|Euro|€)|(?:EUR|€)\s?[\dO]{1,3}(?:\.[\dO]{3})*,[\dO]{2}/g;
    while ((m = reB.exec(text))) {
      const zahlteil = m[0].replace(/EUR|Euro|€/g, '');
      if (!/\d/.test(zahlteil)) continue;
      add('betrag', m.index, m.index + m[0].length, { wert: +zahlteil.replace(/O/g, '0').replace(/[^\d,]/g, '').replace(',', '.'), ocr: /O/.test(zahlteil) });
    }
    const reP = /§§?\s?\d+[a-z]?(?:\s?(?:ff\.|f\.))?(?:\s?(?:Abs\.|Absatz)\s?\d+)?(?:\s?(?:Satz|S\.)\s?\d+)?(?:\s?Nr\.\s?\d+)?(?:\s?,\s?\d+[a-z]?)*(?:\s(?:Erstes|Zweites|Drittes|Zehntes|Zwölftes)\s(?:Buch\s)?Sozialgesetzbuch)?(?:\s?\((?:SGB\s?[IVX]+|AO|BGB|SGG|EStG|VwGO|BetrKV|OWiG)\)|\s(?:SGB\s?[IVX]+|AO|BGB|SGG|EStG|VwGO|BetrKV|OWiG)\b)?/g;
    while ((m = reP.exec(text))) add('gesetz', m.index, m.index + m[0].replace(/\s+$/, '').length);
    const reI = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g;
    while ((m = reI.exec(text))) add('iban', m.index, m.index + m[0].length);
    const reN = /(BG-Nummer|Nummer der Bedarfsgemeinschaft|Steuernummer|St\.-?Nr\.|Aktenzeichen|Az\.|Kundennummer|Kassenzeichen|Vorgangsnummer|Kindergeldnummer|Versichertennummer|Versicherungsnummer|Beitragsnummer|Unser Zeichen|Mein Zeichen)\s*:?\s*([A-Z0-9][A-Z0-9/\-.]{3,30}(?: [A-Z0-9]{1,8}){0,3})/gi;
    while ((m = reN.exec(text))) { const s = m.index + m[0].lastIndexOf(m[2]); add('nummer', s, s + m[2].length, { label: m[1] }); }
    list.sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
    const out = [];
    for (const t of list) if (!out.length || t.s >= out[out.length - 1].e) out.push(t);
    out.forEach((t, i) => { t.i = i; });
    return out;
  }

  // 4. Aussagen prüfen: ganzer Satz, Bedingungen und Verneinungen
  const ZAHLWORT = /\b(?:be)?zahlen\b|\bbezahlen\b|(?<![a-zäöüß])überweisen\b|\bbegleichen\b|\bentrichten\b|zu erstatten|zurückzuzahlen|zurückzahlen|zahlung (?:ist|wird) (?:nicht )?(?:erforderlich|fällig|notwendig)/i;
  const ANTRAG_NEIN = /nicht (?:stattgegeben|bewilligt|genehmigt|gewährt)|\babgelehnt\b|lehnen wir[^.]{0,60}\bab\b|antrag[^.]{0,60}ablehnen|nicht entsprochen/i;
  const ANTRAG_JA = /stattgegeben|\bbewilligt\b|bewilligen wir|\bgenehmigt\b|genehmigen wir|\bgewährt\b|(?:kindergeld|leistungen|grundsicherungsgeld|wohngeld|elterngeld|bafög|rente)[^.]{0,80}festgesetzt/i;
  function aussagen(ss) {
    const zahl = [], antr = [];
    for (const st of ss) {
      const t = st.t;
      const bedingt = /^\s*(wenn|falls|sofern|sollte|sollten|haben sie|hast du|ist der|sind die)\b/i.test(t) || /gegenstandslos|betrachten sie/i.test(t) || /^\s*(?:wird|werden|zahlen sie|überweisen sie|geht|gehen|erfolgt)\b[^.]*\bnicht\b[^.]*,/i.test(t);
      if (!bedingt && ZAHLWORT.test(t) && !/für jeden|säumniszuschläge in höhe|entstehen/i.test(t)) {
        let z = 'ja';
        if (/\bnicht (?:erneut|nochmals|noch einmal|ein zweites mal)\b/i.test(t)) z = 'nichterneut';
        else if (/\bnoch nicht\b|\bvorerst nicht\b|\bderzeit nicht\b|\berst (?:dann|wenn|nach)\b/i.test(t)) z = 'nochnicht';
        else if (/\bnicht\b|\bnichts\b|\bkein(?:e|en|er|em)?\b|\bentfällt\b|\berlassen\b/i.test(t)) z = 'nein';
        zahl.push({ z, s: st.s, e: st.e });
      }
      const bedingtA = /\b(andernfalls|anderenfalls|ansonsten|sonst|falls|wenn|sofern|sollte|sollten)\b/i.test(t) || (/\b(kann|können|könnte|könnten|würde|würden)\b/i.test(t) && !/nicht entsprochen/i.test(t));
      if (!bedingtA && (ANTRAG_NEIN.test(t) || ANTRAG_JA.test(t))) antr.push({ z: ANTRAG_NEIN.test(t) ? 'nein' : 'ja', s: st.s, e: st.e });
    }
    const a = {};
    if (zahl.length) { const neg = zahl.find(x => x.z !== 'ja'), pos = zahl.find(x => x.z === 'ja'); a.zahlung = neg && pos ? { z: 'konflikt', s: neg.s, e: neg.e } : (neg || pos); a.zahlSaetze = zahl; }
    if (antr.length) a.antrag = antr.find(x => x.z === 'nein') || antr[0];
    return a;
  }

  // 5. Briefart erkennen – Punkte je Stichwort, dazu Punkte aus den Aussagen
  const ARTEN = {
    mitwirkung: [[/mitwirkung/i, 3], [/§§?\s?60/, 2], [/§§?\s?(?:60,\s?)?66/, 2], [/nachzureichen|einzureichen|vorzulegen|nachreichen|reichen sie(?:[^.\n]|(?<=\d)\.|\.(?=\s?\d)){0,100}\bein\b/i, 2], [/unterlagen|nachweise|angaben/i, 1], [/versag|entzieh|entzogen/i, 3], [/aufgefordert|gebeten/i, 1], [/fehlen (?:noch )?(?:folgende |die )?(?:unterlagen|nachweise|angaben)|benötigen (?:wir|ich)/i, 3], [/bitte (?:senden|schicken|reichen|legen) sie|senden sie uns|fragebogen|vordruck|rücksendung/i, 2], [/rückfrage/i, 2]],
    einladung: [[/einladung|laden sie .* ein/i, 3], [/meldetermin|persönlich(?:es|en)? erscheinen|vorsprache|bitte kommen sie/i, 3], [/\bihr termin\b|termin zur|terminbestätigung|termin am|zum termin\b/i, 3], [/§\s?59 SGB II|§\s?309 SGB III/, 2], [/\d\s?Uhr/, 1], [/zimmer|raum \w|etage/i, 1], [/meldeversäumnis/i, 2], [/mitbringen|bringen sie/i, 1]],
    anhoerung: [[/anhörung/i, 4], [/§\s?24 (?:Zehntes|SGB X)/, 3], [/äußern|stellung (?:zu )?nehmen|stellungnahme/i, 2], [/überzahl|zu unrecht/i, 2], [/beabsichtig/i, 2], [/aktenlage/i, 1], [/anhörungsbogen|vorgeworfen|ordnungswidrigkeit/i, 2]],
    rueck: [[/aufhebungs- und erstattungsbescheid|erstattungsbescheid|aufhebungsbescheid/i, 4], [/§§?\s?(?:45|48|50) SGB X/, 2], [/zu erstatten|zurückzuzahlen|rückforderung/i, 2], [/rechtsbehelfsbelehrung/i, 2], [/aufgehoben|hebe .* auf/i, 2], [/widerspruch/i, 1]],
    zahlung: [[/zahlungsaufforderung|zahlungserinnerung/i, 4], [/\bmahnung\b/i, 2], [/ausstehend|offene[nr]? (?:betrag|rechnung|forderung)|begleichen/i, 2], [/mahngebühr|inkasso|mahnverfahren/i, 2], [/rechnung/i, 1], [/stadtwerke|vermieter|versicherung|energie|telekom|bank/i, 1], [/nachzahlung|forderung|überweisen sie|zahlen sie (?:bitte )?(?:den|die)/i, 2], [/geldbuße|bußgeld|rückständige (?:rundfunk)?beiträge|gesamtbetrag|gesamtforderung/i, 2], [/beitragsservice|rundfunkbeitr|hausverwaltung/i, 1]],
    mahnung: [[/\bmahnung\b/i, 3], [/finanzamt|steuernummer/i, 1], [/säumniszuschl/i, 3], [/rückständig|rückstand/i, 2], [/vollstreck|pfändung/i, 2], [/§\s?2(?:40|59) AO/, 2], [/finanzkasse|steuerkonto/i, 1]],
    erinnerung: [[/steuererklärung/i, 3], [/erinnerung|erinnern/i, 2], [/verspätungszuschlag/i, 3], [/zwangsgeld/i, 2], [/§\s?(?:149|152|328) AO/, 2], [/schätz/i, 1], [/abzugeben|abgabe/i, 1]],
    bewilligung: [[/bewilligungsbescheid/i, 4], [/kindergeld|elterngeld|wohngeld|befreiung/i, 1], [/festgesetzt|gewährt/i, 1]],
    ablehnung: [[/ablehnungsbescheid/i, 4], [/nicht entsprochen werden/i, 3]],
    information: [[/sie müssen nichts (?:weiter |mehr )?(?:tun|unternehmen|veranlassen|zahlen|überweisen)/i, 4], [/nur zu ihrer information|zur kenntnis(?:nahme)?|zu ihrer information|dient (?:nur )?(?:zu ihrer |der )?information/i, 3], [/wir informieren sie|informieren wir sie|teilen (?:wir )?ihnen mit|renteninformation/i, 2], [/änderung/i, 1]]
  };
  function erkennen(text, au) {
    const punkte = {}, treffer = {};
    for (const [art, regeln] of Object.entries(ARTEN)) {
      punkte[art] = 0; treffer[art] = [];
      for (const [re, w] of regeln) {
        const m = re.exec(text);
        if (m) { punkte[art] += w; treffer[art].push({ s: m.index, e: m.index + m[0].length, wort: m[0] }); }
      }
    }
    if (au) {
      if (au.antrag && au.antrag.z === 'ja') { punkte.bewilligung += 5; treffer.bewilligung.push({ s: au.antrag.s, e: au.antrag.e, wort: 'Antrag genehmigt' }); }
      if (au.antrag && au.antrag.z === 'nein') { punkte.ablehnung += 6; treffer.ablehnung.push({ s: au.antrag.s, e: au.antrag.e, wort: 'Antrag abgelehnt' }); }
      if (au.zahlung && au.zahlung.z === 'ja') punkte.zahlung += 2;
    }
    const sortiert = Object.entries(punkte).sort((a, b) => b[1] - a[1]);
    const [best, p] = sortiert[0];
    const zweit = sortiert[1][1];
    const sicher = p >= 6 && p - zweit >= 2;
    const kandidaten = !sicher && p >= 6 ? sortiert.filter(([, q]) => q >= 6 && p - q < 2).map(([k]) => k) : [];
    return { typ: sicher ? best : 'unbekannt', punkte, treffer: sicher ? treffer[best] : [], best, sicher, kandidaten, alleTreffer: treffer };
  }

  // 6. Felder auslesen
  const ABSENDER = /jobcenter|finanzamt|familienkasse|agentur für arbeit|krankenkasse|kasse\b|landratsamt|\bstadt\b|gemeinde|beitragsservice|amt\b|behörde|bußgeldstelle|versicherung|stadtwerke|hausverwaltung|vermiet|inkasso|gmbh|\bag\b|e\.\s?v\.|gericht|polizei/i;
  function felder(text, ss, tk, typ, heute, au) {
    const satzVon = pos => ss.find(s => pos >= s.s && pos < s.e) || null;
    const daten = tk.filter(t => t.art === 'datum');
    const f = {};
    // Absender: Zeile mit Behörde/Firma vor dem Empfängerblock
    const zeilen = text.split('\n');
    const empf = zeilen.findIndex(l => /^\s*(frau|herrn?|familie|eheleute)\b/i.test(l));
    const grenze = empf > 0 ? empf : Math.min(8, zeilen.length);
    let pos = 0;
    for (let i = 0; i < grenze; i++) {
      const l = zeilen[i];
      if (l.trim() && ABSENDER.test(l) && !/^\s*\d{5}\b/.test(l)) {
        f.absender = { text: l.trim().split(/\s+[·•|]\s+/)[0].replace(/\s+[-–:]\s*\d{5}\b.*$/, '').trim(), s: pos, e: pos + l.length };
        if (/\b\d{5}\b/.test(zeilen[i + 1] || '')) f.absAdresse = zeilen[i + 1].trim();
        break;
      }
      pos += l.length + 1;
    }
    // Briefdatum: „Ort, (den) Datum“, „Datum: …“ oder Datum allein in einer Zeile
    for (const t of daten) {
      const zs = text.lastIndexOf('\n', t.s - 1) + 1;
      const ze = text.indexOf('\n', t.e); const rest = text.slice(t.e, ze < 0 ? text.length : ze).trim();
      const vor = text.slice(zs, t.s);
      if (!rest && (/^[A-ZÄÖÜ][\wäöüß\- ]{1,30},\s*(den\s)?$/.test(vor) || /datum:?\s*$/i.test(vor) || (!vor.trim() && t.s < text.length / 2))) {
        if (t.d > plusTage(heute, 14) || t.d < plusTage(heute, -730)) { (f.plausibel = f.plausibel || []).push('Briefdatum ' + t.roh + ' unplausibel'); continue; }
        f.datum = { d: t.d, s: t.s, e: t.e, ocr: t.ocr }; break;
      }
    }
    const ab = f.datum ? f.datum.d : null;
    // Frist: Datum nach „bis (zum)“, „spätestens“, „fällig am“ … – kein Zeitraum, keine Gültigkeit. Alle Kandidaten sammeln.
    const kand = [];
    for (const t of daten) {
      if (ab && t.d < ab) continue;
      if (t.d > plusTage(ab || heute, 548)) { (f.plausibel = f.plausibel || []).push('Datum ' + t.roh + ' liegt unplausibel weit in der Zukunft'); continue; }
      const vor = text.slice(Math.max(0, t.s - 60), t.s);
      if (!/(?:bis(?:\s+spätestens)?(?:\s+zum)?|spätestens(?:\s+(?:bis|zum|am))?(?:\s+zum)?|bis einschließlich|fällig (?:am|zum)|zahlbar (?:bis|am)|zahlungsziel:?)\s*$/i.test(vor)) continue;
      if (/\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}\s+bis(?:\s+zum)?\s*$/i.test(vor)) continue;
      if (/(?<![a-zäöüß])(?:gültig|gilt|befristet|läuft|laufen|endet|enden|bewilligt|gewährt|zeitraum|befreiung)\b[^.]{0,40}\bbis(?:\s+zum)?\s*$/i.test(vor)) continue;
      if (/\b(?:ab|vom|von)\b[^.,]{0,25}\bbis(?:\s+zum)?\s*$/i.test(vor)) continue;
      const st = satzVon(t.s);
      if (st && /\d\s?Uhr/.test(st.t) && /kommen|erscheinen|termin am/i.test(st.t)) continue;
      kand.push({ d: t.d, s: st ? st.s : t.s, e: st ? st.e : t.e, ocr: t.ocr });
    }
    if (kand.length) f.frist = kand[0];
    const versch = kand.filter((k, i) => kand.findIndex(x => +x.d === +k.d) === i);
    if (versch.length > 1) f.fristKandidaten = versch;
    const ZAHL = { einer: 1, eines: 1, einem: 1, zwei: 2, drei: 3, vier: 4, sechs: 6, acht: 8, zehn: 10, vierzehn: 14 };
    const dauer = (m, start) => { const n = ZAHL[m[1].toLowerCase()] || +m[1]; let d = start; if (/woche/i.test(m[2])) d = plusTage(d, 7 * n); else if (/tag/i.test(m[2])) d = plusTage(d, n); else for (let i = 0; i < n; i++) d = plusMonat(d); return werktag(d); };
    const DAUER = /(?:innerhalb|binnen) (?:von )?(einer|eines|einem|zwei|drei|vier|sechs|acht|zehn|vierzehn|\d+) (Woche|Wochen|Tag|Tagen|Monat|Monats|Monaten)/i;
    if (!f.frist && ab) {
      const rbb = /rechtsbehelfsbelehrung/i.exec(text);
      for (const st of ss) {
        if (/widerspruch|einspruch|klage|rechtskraft|bekanntgabe/i.test(st.t)) continue;
        if (rbb && st.s > rbb.index) continue;
        if (!/send|schick|zahl|überweis|reich|zurück|äußer|melden|mitteil|vorleg|abgeb|einzu|nach (?:zugang|erhalt|eingang)/i.test(st.t)) continue;
        const m = DAUER.exec(st.t);
        if (!m) continue;
        f.frist = { d: dauer(m, plusTage(ab, 4)), s: st.s, e: st.e, calc: 'Zugang am 4. Tag nach dem Briefdatum angenommen' };
        break;
      }
    }
    // Widerspruchs-/Einspruchsfrist aus der Rechtsbehelfsbelehrung
    const rb = ss.find(s => /(widerspruch|einspruch|klage)/i.test(s.t) && DAUER.test(s.t));
    if (rb) {
      f.rechtsbehelf = /einspruch/i.test(rb.t) ? 'Einspruch' : 'Widerspruch';
      if (ab) f.wfrist = { d: dauer(DAUER.exec(rb.t), plusTage(ab, 4)), s: rb.s, e: rb.e, calc: 'Briefdatum + 4 Tage (gilt als angekommen) + Frist aus dem Brief, Wochenende → Montag; Feiertage nicht berücksichtigt' };
    }
    // Termin: Datum + Uhrzeit im selben Satz
    for (const t of daten) {
      const st = satzVon(t.s); if (!st) continue;
      const u = tk.find(x => x.art === 'uhr' && x.s >= st.s && x.e <= st.e);
      if (u && (!ab || t.d >= ab) && t.d <= plusTage(ab || heute, 365) && /kommen|erscheinen|termin|einladung|uhr/i.test(st.t)) {
        const d = new Date(t.d); d.setHours(u.h, u.min);
        f.termin = { d, s: st.s, e: st.e };
        const o = /in (?:das|die|den|der|dem) ([^\n]*?(?:Zimmer|Raum)\s*[\w\-.]+)/i.exec(st.t) || /((?:Zimmer|Raum)\s*[\w\-.]+)/.exec(st.t);
        if (o) f.ort = { text: o[1].trim().replace(/[.,]$/, ''), s: st.s + o.index, e: st.s + o.index + o[0].length };
        break;
      }
    }
    // Betrag: zuerst im Zahlungssatz, dann „Gesamt…“, dann je Briefart
    const betraege = tk.filter(t => t.art === 'betrag');
    const imSatz = (t, re) => re.test((satzVon(t.s) || {}).t || '');
    let b = null;
    const zahlJa = au.zahlSaetze ? au.zahlSaetze.filter(x => x.z === 'ja') : [];
    for (const zs of zahlJa) { b = betraege.find(t => t.s >= zs.s && t.e <= zs.e); if (b) break; }
    if (!b && ['mahnung', 'zahlung', 'unbekannt', 'rueck'].includes(typ)) b = betraege.find(t => imSatz(t, /gesamt/i));
    if (!b) {
      if (typ === 'mahnung' || typ === 'zahlung') b = betraege.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (typ === 'rueck' || typ === 'anhoerung') b = betraege.find(t => imSatz(t, /erstatten|zu unrecht|überzahl|aufgehoben|zurück/i)) || betraege[0];
      else if (['unbekannt', 'bewilligung', 'ablehnung', 'information'].includes(typ)) b = betraege.find(t => !imSatz(t, /zuzüglich|gebühr/i)) || betraege[0];
    }
    if (b) { const st = satzVon(b.s); f.betrag = { wert: b.wert, roh: b.roh, ocr: b.ocr, s: st ? st.s : b.s, e: st ? st.e : b.e }; }
    if (b && imSatz(b, /gesamt/i)) {
      const st = satzVon(b.s), i = ss.indexOf(st), posten = [];
      for (let k = i - 1; k >= 0 && ss[k].punkt; k--) { const x = betraege.find(t => t.s >= ss[k].s && t.e <= ss[k].e); if (x) posten.push(x.wert); }
      const summe = Math.round(posten.reduce((a, c) => a + c, 0) * 100);
      if (posten.length >= 2 && summe !== Math.round(b.wert * 100)) (f.plausibel = f.plausibel || []).push('Gesamtbetrag ' + b.roh + ' passt nicht zur Summe der Posten');
      else if (posten.length >= 2) f.betrag.rechenprobe = true;
    }
    // Unterlagen: Aufzählung direkt nach einem Satz über Unterlagen
    for (let i = 0; i < ss.length; i++) {
      if (ss[i].punkt || !/(unterlagen|nachweise|belege|mitbringen|bringen sie|vorzulegen|einzureichen|nachzureichen)/i.test(ss[i].t) || /beträge/i.test(ss[i].t)) continue;
      const liste = [];
      for (let j = i + 1; j < ss.length && ss[j].punkt; j++) liste.push({ text: ss[j].t.replace(/^\s*([-•–*]|\d+[.)])\s+/, ''), s: ss[j].s, e: ss[j].e });
      if (liste.length) { f.unterlagen = liste; break; }
    }
    // Nummer, Jahr
    const nr = tk.find(t => t.art === 'nummer');
    if (nr) f.nummer = { label: nr.label, wert: nr.roh, s: nr.s, e: nr.e };
    const j = /(?:steuererklärung|erklärung)(?: für das jahr| für)?\s+(20\d{2})/i.exec(text);
    if (j) f.jahr = j[1];
    // Abschnitt „Rechtsfolgen-/Rechtsbehelfsbelehrung“ bis zur nächsten Leerzeile
    const rf = /(rechtsfolgenbelehrung|rechtsbehelfsbelehrung)/i.exec(text);
    if (rf) { const zz = text.indexOf('\n\n', rf.index); f.folgen = { s: text.lastIndexOf('\n', rf.index) + 1, e: zz < 0 ? text.length : zz }; }
    else { const st = ss.find(s => /versag|vollstreck|verspätungszuschlag|gemindert|aktenlage|inkasso|mahnverfahren/i.test(s.t)); if (st) f.folgen = { s: st.s, e: st.e }; }
    if (au.zahlung) f.zahlung = au.zahlung;
    if (au.antrag) f.antrag = au.antrag;
    f.unsicher = tk.filter(t => t.ocr).map(t => ({ s: t.s, e: t.e, roh: t.roh }));
    if (f.frist) f.fristTage = tageBis(f.frist.d, heute);
    if (f.termin) f.terminTage = tageBis(f.termin.d, heute);
    if (f.wfrist) f.wfristTage = tageBis(f.wfrist.d, heute);
    return f;
  }

  // 7. Amtsdeutsch vereinfachen. ⟪…⟫ markiert, was geändert wurde.
  const GESETZ_WEG = [
    [/\s*\((?:\s*(?:⟦L\d+⟧|in Verbindung mit|i\.\s?V\.\s?m\.|und|,)\s*)+\)/g, ''],
    [/\s*(?:gemäß|nach|laut|auf Grundlage (?:des|der|von)|im Sinne (?:des|der))\s+⟦L\d+⟧(?:\s*(?:,|und|in Verbindung mit|i\.\s?V\.\s?m\.)\s*⟦L\d+⟧)*/g, '']
  ];
  const REGELN = [
    [/^Rechtsfolgenbelehrung:?$/i, '⟪Was passiert, wenn Sie nicht reagieren:⟫'],
    [/^Rechtsbehelfsbelehrung:?$/i, '⟪So können Sie sich wehren:⟫'],
    [/^Begründung:?$/i, '⟪Der Grund:⟫'],
    [/^Die Einladung erfolgt\s*\.?$/i, '⟪Das Gesetz erlaubt dem Jobcenter, Sie einzuladen.⟫'],
    [/(?:für die|in der) Zeit vom (⟦\d+⟧) bis (?:zum )?(⟦\d+⟧)/gi, '⟪für die Zeit von⟫ $1 ⟪bis⟫ $2'],
    [/Kommen Sie Ihrer Pflicht zur Mitwirkung (.*?)nicht nach, können die Geldleistungen ganz oder teilweise bis zur Nachholung der Mitwirkung versagt werden/i, '⟪Schicken Sie die Unterlagen⟫ $1⟪nicht, kann das Amt das Geld ganz oder teilweise nicht zahlen, bis die Unterlagen da sind⟫'],
    [/Wird die Mitwirkung nachgeholt und liegen die Leistungsvoraussetzungen vor, kann die Leistung nachträglich ganz oder teilweise erbracht werden/i, '⟪Schicken Sie die Unterlagen später und haben Sie Anspruch, kann das Amt das Geld nachzahlen⟫'],
    [/Sie werden (?:hiermit |daher |hierdurch )?(?:gebeten|aufgefordert),\s*/i, '⟪Bitte⟫ '],
    [/Ich bitte Sie(?: hiermit)?,\s*/i, '⟪Bitte⟫ '],
    [/(die|den|das) zur (?:abschließenden |weiteren )?(?:Bearbeitung|Prüfung) Ihres Antrag(?:e)?s (?:erforderlichen|notwendigen|benötigten|fehlenden) /i, '$1 ⟪noch fehlenden⟫ '],
    [/Zur abschließenden Bearbeitung Ihres Antrags werden die nachfolgend aufgeführten Unterlagen benötigt/i, '⟪Um Ihren Antrag fertig zu bearbeiten, braucht das Amt noch diese Unterlagen⟫'],
    [/Sie haben am (⟦\d+⟧) einen Antrag auf Weiterbewilligung von Leistungen zur Sicherung des Lebensunterhalts/i, 'Sie haben am $1 ⟪beantragt, dass Sie weiter Geld zum Leben bekommen⟫'],
    [/(⟪beantragt, dass Sie weiter Geld zum Leben bekommen⟫)(\s*\([^)]*\))?\s+gestellt/i, '$1$2'],
    [/(?:bis spätestens zum|bis spätestens|spätestens bis zum|bis zum)\s+(?=⟦\d+⟧)/gi, '⟪bis⟫ '],
    [/bis zum genannten Termin/gi, '⟪bis zur Frist⟫'],
    [/bis zu diesem Termin/gi, '⟪bis zu diesem Datum⟫'],
    [/Bei ausbleibender Mitwirkung/i, '⟪Wenn Sie das nicht tun,⟫'],
    [/kann (?:eine|die) Versagung der (?:beantragten )?Leistung(?:en)? erfolgen/i, '⟪kann das Amt Ihren Antrag ablehnen⟫'],
    [/Bitte reichen Sie die Unterlagen in Kopie ein/i, '⟪Bitte schicken Sie Kopien, nicht die Originale⟫'],
    [/und geben Sie auf jeder Seite Ihre BG-Nummer an/i, '⟪und schreiben Sie Ihre BG-Nummer auf jede Seite⟫'],
    [/Ich möchte mit Ihnen/i, '⟪Das Jobcenter möchte mit Ihnen⟫'],
    [/Können Sie den Termin aus wichtigem Grund nicht wahrnehmen, teilen Sie dies bitte (?:unverzüglich|umgehend|sofort) mit/i, '⟪Können Sie aus einem wichtigen Grund nicht kommen, sagen Sie bitte sofort Bescheid⟫'],
    [/Bei Arbeitsunfähigkeit legen Sie bitte eine ärztliche Bescheinigung vor/i, '⟪Sind Sie krank, schicken Sie bitte eine Krankmeldung vom Arzt⟫'],
    [/Fahrkosten können auf Antrag erstattet werden/i, '⟪Fahrkosten bekommen Sie zurück, wenn Sie das beantragen⟫'],
    [/Wenn Sie ohne wichtigen Grund nicht zu diesem Termin erscheinen, wird dies durch Bescheid festgestellt/i, '⟪Kommen Sie ohne wichtigen Grund nicht, hält das Amt das in einem Bescheid fest⟫'],
    [/Bei einem weiteren Meldeversäumnis wird Ihr (Grundsicherungsgeld|Bürgergeld) um (\d+) Prozent des maßgebenden Regelbedarfs für einen Monat gemindert/i, '⟪Verpassen Sie danach noch einen Termin, wird Ihr⟫ $1 ⟪einen Monat lang um⟫ $2 ⟪Prozent vom Grundbetrag gekürzt⟫'],
    [/nach den mir vorliegenden Unterlagen|nach meinen Unterlagen/i, '⟪Laut den Unterlagen des Amts⟫'],
    [/in Höhe von insgesamt/gi, '⟪von insgesamt⟫'],
    [/zu Unrecht erhalten/gi, '⟪zu viel bekommen⟫'],
    [/Einkommen aus einer Beschäftigung bei der/i, '⟪Lohn von der⟫'],
    [/\berzielt\b/g, '⟪bekommen⟫'],
    [/wurde bei der Berechnung Ihrer Leistungen nicht berücksichtigt/i, '⟪hat das Amt beim Berechnen Ihres Geldes nicht mitgezählt⟫'],
    [/weil Sie die Arbeitsaufnahme erst am (⟦\d+⟧) mitgeteilt haben/i, '⟪weil Sie erst am⟫ $1 ⟪gemeldet haben, dass Sie arbeiten⟫'],
    [/Es ist beabsichtigt,\s*/i, '⟪Das Amt plant,⟫ '],
    [/die Entscheidung über die Bewilligung von Leistungen für diesen Zeitraum teilweise aufzuheben und die überzahlten Leistungen zurückzufordern/i, '⟪für diese Zeit einen Teil des Geldes zurückzufordern⟫'],
    [/Bevor ich eine Entscheidung treffe, erhalten Sie Gelegenheit, sich zu den für die Entscheidung erheblichen Tatsachen zu äußern/i, '⟪Bevor das Amt entscheidet, dürfen Sie schreiben, wie Sie die Sache sehen⟫'],
    [/Bitte nutzen Sie hierzu den beigefügten Anhörungsbogen und senden Sie ihn (.*?) zurück/i, '⟪Bitte füllen Sie dafür den beigelegten Bogen aus und schicken Sie ihn⟫ $1 ⟪zurück⟫'],
    [/Äußern Sie sich (.*?) nicht, entscheide ich nach Aktenlage/i, '⟪Schreiben Sie⟫ $1 ⟪nichts, entscheidet das Amt nur mit den Unterlagen, die es schon hat⟫'],
    [/die Entscheidung vom (⟦\d+⟧) über die Bewilligung von Leistungen zur Sicherung des Lebensunterhalts wird (.*?) teilweise in Höhe von (⟦\d+⟧) aufgehoben/i, '⟪Das Amt nimmt seine Zusage vom⟫ $1 ⟪teilweise zurück:⟫ $2 ⟪bekommen Sie⟫ $3 ⟪weniger⟫'],
    [/Sie haben ab (⟦\d+⟧) Einkommen ⟪bekommen⟫, das zum Wegfall des Anspruchs in dieser Höhe geführt hat/i, '⟪Sie hatten ab⟫ $1 ⟪eigenes Einkommen. Deshalb stand Ihnen dieser Betrag nicht zu⟫'],
    [/Die überzahlten Leistungen in Höhe von (⟦\d+⟧) sind\s+zu erstatten/i, '⟪Sie müssen⟫ $1 ⟪zurückzahlen⟫'],
    [/Der Betrag ist (.*?) unter Angabe der BG-Nummer auf folgendes Konto zu überweisen/i, '⟪Überweisen Sie den Betrag⟫ $1 ⟪mit Ihrer BG-Nummer auf dieses Konto⟫'],
    [/Gegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erhoben werden/i, '⟪Sind Sie nicht einverstanden, können Sie Widerspruch einlegen. Dafür haben Sie einen Monat Zeit, nachdem der Brief angekommen ist⟫'],
    [/Der Widerspruch ist schriftlich oder zur Niederschrift beim (.*?) einzulegen/i, '⟪Schicken Sie den Widerspruch schriftlich an das⟫ $1 ⟪oder gehen Sie hin und lassen Sie ihn dort aufschreiben⟫'],
    [/bei Ihrem Steuerkonto sind folgende Beträge rückständig/i, '⟪Diese Beträge haben Sie noch nicht bezahlt⟫'],
    [/Bitte zahlen Sie den Gesamtbetrag innerhalb einer Woche nach Erhalt dieses Schreibens/i, '⟪Bitte zahlen Sie alles innerhalb einer Woche, nachdem Sie diesen Brief bekommen haben⟫'],
    [/Für jeden angefangenen Monat der Säumnis entstehen weitere Säumniszuschläge in Höhe von (\d+) Prozent des abgerundeten rückständigen Steuerbetrags/i, '⟪Für jeden Monat, den Sie zu spät zahlen, kommt eine Strafgebühr von⟫ $1 ⟪Prozent der offenen Steuer dazu⟫'],
    [/Sollte der Betrag nicht fristgerecht eingehen, muss ich Vollstreckungsmaßnahmen einleiten/i, '⟪Kommt das Geld nicht pünktlich an, holt sich das Amt das Geld mit Zwang⟫'],
    [/zum Beispiel eine Pfändung Ihres Bankkontos oder Ihres Arbeitslohns/i, '⟪zum Beispiel von Ihrem Konto oder von Ihrem Lohn⟫'],
    [/Hierdurch entstehen Ihnen weitere Kosten/i, '⟪Das kostet Sie zusätzlich Geld⟫'],
    [/(?:Haben Sie den Betrag bereits gezahlt|Sollten Sie den Betrag bereits gezahlt haben), betrachten Sie dieses Schreiben (?:bitte )?als gegenstandslos/i, '⟪Haben Sie schon bezahlt, ist dieser Brief erledigt⟫'],
    [/sind Sie verpflichtet, (.*?) abzugeben/i, '⟪müssen Sie⟫ $1 ⟪abgeben⟫'],
    [/Die gesetzliche Frist zur Abgabe ist abgelaufen/i, '⟪Die normale Frist zur Abgabe ist schon vorbei⟫'],
    [/Ihre Erklärung ist bisher nicht eingegangen/i, '⟪Ihre Erklärung ist noch nicht angekommen⟫'],
    [/Wird die Erklärung nicht fristgerecht abgegeben, muss ich einen Verspätungszuschlag festsetzen/i, '⟪Geben Sie die Erklärung nicht pünktlich ab, muss das Amt eine Strafgebühr verlangen (Verspätungszuschlag)⟫'],
    [/Außerdem kann ich die Abgabe durch die Festsetzung von Zwangsgeld erzwingen/i, '⟪Außerdem kann das Amt ein Strafgeld verlangen, bis Sie abgeben (Zwangsgeld)⟫'],
    [/oder die Besteuerungsgrundlagen schätzen/i, '⟪oder Ihre Steuer selbst schätzen⟫'],
    [/Sollten Sie die Erklärung zwischenzeitlich abgegeben haben, betrachten Sie dieses Schreiben bitte als gegenstandslos/i, '⟪Haben Sie die Erklärung schon abgegeben, ist dieser Brief erledigt⟫'],
    [/betrachten Sie dieses Schreiben (?:bitte )?als gegenstandslos/i, '⟪ist dieser Brief erledigt⟫'],
    [/elektronisch über ELSTER/i, '⟪online über ELSTER⟫'],
    [/Leistungen zur Sicherung des Lebensunterhalts/gi, '⟪Geld zum Leben⟫'],
    [/\b(?:unverzüglich|umgehend)\b/gi, '⟪sofort⟫'],
    [/\bnunmehr\b/gi, '⟪jetzt⟫'],
    [/\bzwischenzeitlich\b/gi, '⟪inzwischen⟫'],
    [/\bfristgerecht\b/gi, '⟪pünktlich⟫'],
    [/\bentrichten\b/gi, '⟪zahlen⟫'],
    [/\bhiermit\s+/gi, ''],
    [/\bhierzu\b/gi, '⟪dafür⟫'],
    [/\b(?:bezüglich|hinsichtlich)\b/gi, '⟪zu⟫'],
    [/\bbeigefügte(n?)\b/gi, '⟪beigelegte$1⟫'],
    [/\bSofern\b/g, '⟪Wenn⟫'], [/\bsofern\b/g, '⟪wenn⟫'],
    [/Bei Nichterscheinen/gi, '⟪Wenn Sie nicht kommen⟫'],
    [/\berforderlich(en|e)?\b/gi, '⟪nötig$1⟫'],
    [/den (?:ausstehenden|offenen) Betrag/gi, '⟪den offenen Betrag⟫'],
    [/\bzu begleichen\b/g, '⟪zu bezahlen⟫']
  ];

  function musterFinden(satz) {
    let x = satz;
    for (const [re, to] of GESETZ_WEG) x = x.replace(re, to);
    x = x.trim();
    const liste = typeof MUSTER !== 'undefined' ? MUSTER : [];
    for (const [id, re, vorlagen] of liste) {
      const m = re.exec(x);
      if (!m) continue;
      const caps = m.slice(1).map(c => c || '');
      if (caps.some(c => /\b(nicht|nichts|kein\w*)\b/i.test(c)) && !/\b(nicht|nichts|kein\w*)\b/i.test(vorlagen.de)) continue;
      return { id, caps, vorlagen };
    }
    return null;
  }

  function vereinfachen(satz) {
    let x = satz, n = 0;
    for (const [re, to] of GESETZ_WEG) x = x.replace(re, () => { n++; return to; }) ;
    for (const [re, to] of REGELN) {
      const v = x;
      x = x.replace(re, (...a) => {
        const gr = a.slice(1, a.findIndex(z => typeof z === 'number'));
        if (gr.some(g => g && /\b(nicht|kein\w*|nie)\b/i.test(g))) return a[0];
        return to.replace(/\$(\d)/g, (m, k) => gr[k - 1] || '');
      });
      if (x !== v) n++;
    }
    if (/^⟪Bitte⟫|⟪müssen Sie⟫/.test(x)) {
      x = x.replace(/\b(nach|ein|vor|mit|ab|zurück|an|aus)zu([a-zäöüß]+en)\b/g, (m, a, b) => { n++; return '⟪' + a + b + '⟫'; });
      x = x.replace(/\bzu (übersenden|senden|zahlen|überweisen|erscheinen|melden|äußern|kommen)\b/g, (m, a) => { n++; return '⟪' + a + '⟫'; });
      x = x.replace(/⟪zu bezahlen⟫/g, '⟪bezahlen⟫');
    }
    x = x.replace(/\s+([.,:;])/g, '$1').replace(/ {2,}/g, ' ').replace(/^\s+/, '');
    x = x.replace(/^(⟪?)([a-zäöü])/, (m, a, b) => a + b.toUpperCase());
    return { x, n };
  }

  // Satz mit Platzhaltern ⟦i⟧ / ⟦Li⟧ für Gesetze
  function mitPlatzhaltern(satz, tk) {
    let out = '', p = satz.s;
    for (const t of tk) {
      if (t.s < satz.s || t.e > satz.e) continue;
      out += satz.t.slice(p - satz.s, t.s - satz.s) + (t.art === 'gesetz' ? '⟦L' + t.i + '⟧' : '⟦' + t.i + '⟧');
      p = t.e;
    }
    return out + satz.t.slice(p - satz.s);
  }

  function analysieren(raw, heute, erzwungen) {
    heute = tagOnly(heute || new Date());
    const text = glaetten(raw);
    const ss = saetze(text);
    const tk = tokens(text);
    const au = aussagen(ss);
    const art = erkennen(text, au);
    if (erzwungen) { art.typ = erzwungen; art.treffer = art.alleTreffer[erzwungen] || []; art.gewaehlt = true; art.kandidaten = []; }
    const f = felder(text, ss, tk, art.typ, heute, au);
    // Brieftext zwischen Anrede und Gruß
    let von = ss.findIndex(s => /^sehr geehrte|^guten tag|^hallo/i.test(s.t.trim()));
    let bis = ss.findIndex(s => /^(mit freundlichen grüßen|freundliche grüße|hochachtungsvoll)/i.test(s.t.trim()));
    if (von < 0) von = -1; if (bis < 0) bis = ss.length;
    const einfach = [];
    let regeln = 0;
    for (let i = von + 1; i < bis; i++) {
      const s = ss[i];
      if (!s.punkt && s.t.split(/\s+/).length < 2 && !/belehrung|begründung|einladung/i.test(s.t)) continue;
      const roh = mitPlatzhaltern(s, tk);
      const v = s.punkt ? { x: roh, n: 0 } : vereinfachen(roh);
      const muster = s.punkt ? null : musterFinden(roh);
      regeln += v.n;
      let liste = null;
      if (s.punkt && typeof LISTE !== 'undefined') { const l = LISTE.find(([re]) => re.test(s.t)); if (l) liste = l[1]; }
      einfach.push({ i, s: s.s, e: s.e, x: v.x, punkt: !!s.punkt, geaendert: v.n > 0, muster, liste });
    }
    const woerter = [];
    for (const g of GLOSSAR_REF()) {
      const m = g[1].exec(text);
      if (m) woerter.push({ g, s: m.index, e: m.index + m[0].length });
    }
    woerter.sort((a, b) => a.s - b.s);
    return { text, ss, tk, art, typ: art.typ, f, einfach, regeln, woerter, heute };
  }

  // 8. Ergebnis im Vergleichsformat (gleiche Felder wie die Lösungen der Testbriefe)
  const ART_NAME = { rueck: 'rueckforderung', erinnerung: 'erinnerung_steuer', zahlung: 'zahlungsaufforderung', unbekannt: 'sonstiges' };
  const euro = w => { const [i, d] = w.toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' EUR'; };
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function zuTun(r) {
    const f = r.f, fr = f.frist ? dmy(f.frist.d) : null, be = f.betrag ? euro(f.betrag.wert) : 'den Betrag';
    if (f.zahlung && f.zahlung.z !== 'ja') return { nein: 'Nichts bezahlen – laut Brief ist keine Zahlung nötig.', nochnicht: 'Noch nichts bezahlen – laut Brief ist die Zahlung noch nicht fällig.', nichterneut: 'Nicht noch einmal bezahlen – die Zahlung ist schon eingegangen.', konflikt: 'Brief genau lesen: Er sagt zahlen und nicht zahlen.' }[f.zahlung.z];
    switch (r.typ) {
      case 'mitwirkung': return 'Die verlangten Unterlagen ' + (fr ? 'bis ' + fr + ' ' : '') + 'einreichen.';
      case 'einladung': return f.termin ? 'Am ' + dmy(f.termin.d) + ' um ' + hhmm(f.termin.d) + ' Uhr zum Termin gehen.' : 'Zum Termin gehen.';
      case 'anhoerung': return 'Sich ' + (fr ? 'bis ' + fr + ' ' : '') + 'zum Vorwurf oder Sachverhalt äußern (freiwillig).';
      case 'rueck': return 'Bescheid prüfen: ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch einlegen oder ' + be + (fr ? ' bis ' + fr : '') + ' zurückzahlen.';
      case 'mahnung': case 'zahlung': return be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.';
      case 'erinnerung': return 'Steuererklärung' + (fr ? ' bis ' + fr : '') + ' abgeben.';
      case 'bewilligung': return 'Nichts zu tun – der Antrag wurde genehmigt. Bescheid prüfen und aufheben.';
      case 'ablehnung': return 'Ablehnung prüfen und bei Bedarf ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + (f.rechtsbehelf || 'Widerspruch') + ' einlegen.';
      case 'information': return 'Nichts zu tun – das Schreiben dient nur zur Information.';
      default: return f.zahlung && f.zahlung.z === 'ja' ? be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' : fr ? 'Brief prüfen und bis ' + fr + ' reagieren.' : 'Brief prüfen.';
    }
  }
  function ergebnis(r) {
    const f = r.f;
    const fr = (f.fristKandidaten ? f.fristKandidaten.map(k => k.d) : f.frist ? [f.frist.d] : []).slice().sort((a, b) => a - b);
    const weitere = fr.slice(1).concat(f.wfrist ? [f.wfrist.d] : []);
    const hinweise = [];
    if (f.fristKandidaten) hinweise.push('mehrere mögliche Fristen');
    if (f.frist && f.frist.calc) hinweise.push('Frist berechnet: ' + f.frist.calc);
    if (f.unsicher && f.unsicher.length) hinweise.push('unsicher gelesen: ' + f.unsicher.map(u => u.roh).join(', '));
    if (r.art.kandidaten && r.art.kandidaten.length) hinweise.push('Briefart unsicher: ' + r.art.kandidaten.join(' / '));
    if (f.plausibel) hinweise.push(...f.plausibel);
    return {
      absender: f.absender ? f.absender.text : null,
      briefdatum: f.datum ? dmy(f.datum.d) : null,
      briefart: ART_NAME[r.typ] || r.typ,
      frist: fr.length ? dmy(fr[0]) : null,
      weitere_fristen: weitere.map(dmy),
      termin: f.termin ? dmy(f.termin.d) + ' ' + hhmm(f.termin.d) : null,
      betrag: f.betrag ? euro(f.betrag.wert) : null,
      zahlung: f.zahlung ? f.zahlung.z : null,
      antrag: f.antrag ? f.antrag.z : null,
      zu_tun: zuTun(r),
      hinweise
    };
  }

  let GLOSSAR_REF = () => (typeof GLOSSAR !== 'undefined' ? GLOSSAR : []);
  return { analysieren, ergebnis, glaetten, saetze, tokens, erkennen, vereinfachen, musterFinden, tageBis, dmy, plusTage, setGlossar: g => { GLOSSAR_REF = () => g; } };
})();



const BRIEF = { version: '0.9.0', analysieren: ENGINE.analysieren, ergebnis: ENGINE.ergebnis, vereinfachen: ENGINE.vereinfachen, musterFinden: ENGINE.musterFinden, tageBis: ENGINE.tageBis, dmy: ENGINE.dmy, plusTage: ENGINE.plusTage,
  LANGS, UI, TYPES, GLOSSAR, REPLIES, MUSTER, LISTE, beispielBriefe };
if (typeof window !== 'undefined') window.BRIEF = BRIEF;
if (typeof module !== 'undefined') module.exports = BRIEF;
})();
