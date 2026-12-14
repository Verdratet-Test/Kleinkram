/* Kleinkram – Brief verstehen: Engine (regelbasiert, ohne KI, alles im Gerät)
   Gebaut aus data.js, muster.js, engine.js am 14.12.2026. Nicht von Hand ändern – Quellen ändern und neu bauen (node bauen.js).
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

  ['E-KOMMEN', /^[Bb]itte kommen Sie am (?:\w+, (?:den )?)?(⟦\d+⟧),? um (⟦\d+⟧) in (?:das|die|den) (.+?)[.]?$/, { de: 'Bitte kommen Sie am {1} um {2} hierhin: {3}.', tr: 'Lütfen {1} günü saat {2} şu adrese gelin: {3}.', ar: 'يرجى الحضور في {1} الساعة {2} إلى: {3}.', uk: 'Будь ласка, прийдіть {1} о {2} за адресою: {3}.', en: 'Please come on {1} at {2} to: {3}.' }],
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
Object.assign(UI.de, { achtung: 'Achtung', neg: { nein: 'Laut Brief müssen Sie diesen Betrag nicht bezahlen.', nochnicht: 'Laut Brief müssen Sie diesen Betrag noch nicht bezahlen.', nichterneut: 'Laut Brief müssen Sie diesen Betrag nicht noch einmal bezahlen.', konflikt: 'Der Brief sagt an einer Stelle „zahlen“ und an einer anderen „nicht zahlen“. Bitte selbst lesen – Kleinkram schlägt keine Zahlung vor.' }, negTodo: ['Den markierten Satz im Brief lesen', 'Nichts überweisen, solange das nicht klar ist', 'Brief aufheben', 'Unklar? Beim Absender nachfragen'], antrag: { ja: 'Ihr Antrag wurde genehmigt.', nein: 'Ihr Antrag wurde abgelehnt.' , teilweise: 'Ihr Antrag wurde nur teilweise genehmigt.' }, welche: 'Welche Art Brief ist das?', keins: 'Keins davon', unsicher: 'Kleinkram ist nicht sicher', mehrFristen: 'Im Brief stehen mehrere mögliche Fristen. Bitte prüfen:', ungeprueft: 'noch keine geprüfte Übersetzung' });
Object.assign(UI.tr, { achtung: 'Dikkat', neg: { nein: 'Mektuba göre bu tutarı ödemeniz gerekmiyor.', nochnicht: 'Mektuba göre bu tutarı henüz ödemeniz gerekmiyor.', nichterneut: 'Mektuba göre bu tutarı tekrar ödemeniz gerekmiyor.', konflikt: 'Mektup bir yerde „ödeyin“, başka bir yerde „ödemeyin“ diyor. Lütfen kendiniz okuyun – Kleinkram ödeme önermiyor.' }, negTodo: ['Mektuptaki işaretli cümleyi okuyun', 'Durum netleşene kadar para göndermeyin', 'Mektubu saklayın', 'Emin değil misiniz? Gönderene sorun'], antrag: { ja: 'Başvurunuz onaylandı.', nein: 'Başvurunuz reddedildi.' , teilweise: 'Başvurunuz yalnızca kısmen onaylandı.' }, welche: 'Bu ne tür bir mektup?', keins: 'Hiçbiri', unsicher: 'Kleinkram emin değil', mehrFristen: 'Mektupta birden fazla olası son tarih var. Lütfen kontrol edin:', ungeprueft: 'henüz kontrol edilmiş çeviri yok' });
Object.assign(UI.ar, { achtung: 'تنبيه', neg: { nein: 'وفق الرسالة لا يلزمك دفع هذا المبلغ.', nochnicht: 'وفق الرسالة لا يلزمك دفع هذا المبلغ بعد.', nichterneut: 'وفق الرسالة لا يلزمك دفع هذا المبلغ مرة أخرى.', konflikt: 'تقول الرسالة في مكان „ادفع“ وفي مكان آخر „لا تدفع“. يرجى القراءة بنفسك – لا يقترح Kleinkram أي دفع.' }, negTodo: ['اقرأ الجملة المحدّدة في الرسالة', 'لا تحوّل أي مال حتى يتضح الأمر', 'احتفظ بالرسالة', 'غير واضح؟ اسأل المُرسِل'], antrag: { ja: 'تمت الموافقة على طلبك.', nein: 'تم رفض طلبك.' , teilweise: 'تمت الموافقة على طلبك جزئيًا فقط.' }, welche: 'ما نوع هذه الرسالة؟', keins: 'لا شيء مما سبق', unsicher: 'Kleinkram غير متأكد', mehrFristen: 'في الرسالة أكثر من موعد محتمل. يرجى التحقق:', ungeprueft: 'لا توجد ترجمة مُراجَعة بعد' });
Object.assign(UI.uk, { achtung: 'Увага', neg: { nein: 'Згідно з листом вам не потрібно сплачувати цю суму.', nochnicht: 'Згідно з листом вам поки що не потрібно сплачувати цю суму.', nichterneut: 'Згідно з листом вам не потрібно сплачувати цю суму повторно.', konflikt: 'В одному місці лист каже „платіть“, а в іншому „не платіть“. Прочитайте самі – Kleinkram не пропонує оплату.' }, negTodo: ['Прочитайте позначене речення в листі', 'Нічого не переказуйте, доки це не з’ясується', 'Збережіть лист', 'Незрозуміло? Запитайте відправника'], antrag: { ja: 'Вашу заяву схвалено.', nein: 'Вашу заяву відхилено.' , teilweise: 'Вашу заяву схвалено лише частково.' }, welche: 'Що це за лист?', keins: 'Жоден із цих', unsicher: 'Kleinkram не впевнений', mehrFristen: 'У листі кілька можливих строків. Перевірте:', ungeprueft: 'ще немає перевіреного перекладу' });
Object.assign(UI.en, { achtung: 'Note', neg: { nein: 'According to the letter you do not have to pay this amount.', nochnicht: 'According to the letter you don\'t have to pay this amount yet.', nichterneut: 'According to the letter you don\'t have to pay this amount again.', konflikt: 'The letter says “pay” in one place and “don\'t pay” in another. Please read it yourself – Kleinkram suggests no payment.' }, negTodo: ['Read the highlighted sentence in the letter', 'Don\'t transfer anything until this is clear', 'Keep the letter', 'Unclear? Ask the sender'], antrag: { ja: 'Your application has been approved.', nein: 'Your application has been refused.' , teilweise: 'Your application was only partly approved.' }, welche: 'What kind of letter is this?', keins: 'None of these', unsicher: 'Kleinkram isn\'t sure', mehrFristen: 'The letter contains more than one possible deadline. Please check:', ungeprueft: 'no checked translation yet' });

// Glossar: „unverzüglich“ genauer, neue Wörter
for (const g of GLOSSAR) if (g[0] === 'unverzüglich') g.splice(2, 5, 'So schnell es geht, ohne vermeidbares Warten.', 'Mümkün olan en kısa sürede, gereksiz beklemeden.', 'في أسرع وقت ممكن، دون تأخير يمكن تجنّبه.', 'Якнайшвидше, без зайвих зволікань.', 'As soon as possible, without avoidable delay.');
GLOSSAR.push(
  ['stattgeben', /stattgegeben|stattzugeben/i, 'Das Amt sagt Ja zu Ihrem Antrag. Achtung: „nicht stattgegeben“ heißt Nein.', 'Kurum başvurunuza evet diyor. Dikkat: „nicht stattgegeben“ hayır demektir.', 'الجهة توافق على طلبك. انتبه: „nicht stattgegeben“ تعني الرفض.', 'Установа каже «так» вашій заяві. Увага: „nicht stattgegeben“ означає «ні».', 'The office says yes to your application. Careful: „nicht stattgegeben“ means no.'],
  ['fruchtloser Fristablauf', /fruchtlos/i, 'Die Frist ist vorbei, ohne dass Sie reagiert haben.', 'Siz tepki vermeden süre doldu.', 'انتهت المهلة دون أن تتصرّف.', 'Строк минув, а ви не відреагували.', 'The deadline passed without you responding.'],
  ['zur Kenntnisnahme', /zur kenntnis/i, 'Nur zur Information – Sie müssen nichts tun.', 'Sadece bilgi için – bir şey yapmanız gerekmez.', 'للعلم فقط – لا يلزمك فعل شيء.', 'Лише для інформації – нічого робити не треба.', 'For information only – you don\'t need to do anything.'],
  ['Mahngebühr', /mahngebühr/i, 'Gebühr, die der Absender für die Mahnung verlangt.', 'Gönderenin ihtar için istediği ücret.', 'رسوم يطلبها المُرسِل مقابل الإنذار.', 'Збір, який відправник бере за нагадування.', 'A fee the sender charges for the reminder.'],
  ['Inkasso', /inkasso/i, 'Firma, die offene Rechnungen für andere eintreibt.', 'Başkaları adına açık faturaları tahsil eden şirket.', 'شركة تحصّل الفواتير غير المدفوعة نيابة عن غيرها.', 'Фірма, яка стягує борги за інших.', 'A company that collects unpaid bills for others.']
);


// ---- Kombi-Paket 14.12.: Briefarten der Wortketten-Engine, für die es noch keine passenden Erklärtexte gab ----
TYPES.bescheid = {
  label: 'Bescheid', replies: ['widerspruch', 'raten'],
  de: { name: 'Bescheid: Das Amt hat entschieden', why: 'Ein Bescheid ist eine verbindliche Entscheidung des Amts über Ihren Fall – zum Beispiel über Geld, eine Gebühr oder eine Erlaubnis. Was genau entschieden wurde, steht oben im Brief (oft unter „Tenor“ oder fett gedruckt).', todo: ['Lesen: Was hat das Amt entschieden, und geht es um Geld?', 'Prüfen: Stimmen Ihre Daten, Zeiträume und Beträge?', 'Verlangt der Bescheid eine Zahlung oder etwas anderes? Bis {frist} erledigen', 'Nicht einverstanden? Bis {wfrist} Widerspruch oder Einspruch einlegen', 'Bescheid aufheben'], ifNot: 'Legen Sie bis zur Frist keinen Widerspruch oder Einspruch ein, wird der Bescheid endgültig. Verlangt er eine Zahlung, können Mahngebühren dazukommen.', pay: 'Nur wenn der Bescheid eine Zahlung verlangt. Betrag laut Brief: {betrag}.', payOhne: 'Kleinkram findet in diesem Bescheid keinen Betrag zum Zahlen.' },
  tr: { name: 'Karar (Bescheid): Kurum karar verdi', why: 'Bescheid, kurumun sizin durumunuz hakkında verdiği bağlayıcı bir karardır – örneğin para, bir ücret veya bir izin hakkında. Tam olarak neye karar verildiği mektubun üst kısmında yazar (çoğu zaman „Tenor“ başlığı altında veya kalın harflerle).', todo: ['Okuyun: Kurum neye karar verdi, konu para mı?', 'Kontrol edin: Bilgileriniz, dönemler ve tutarlar doğru mu?', 'Karar bir ödeme veya başka bir şey istiyor mu? {frist} tarihine kadar yapın', 'Katılmıyor musunuz? {wfrist} tarihine kadar itiraz edin (Widerspruch veya Einspruch)', 'Kararı saklayın'], ifNot: 'Süre içinde itiraz etmezseniz karar kesinleşir. Bir ödeme istiyorsa ihtar masrafları eklenebilir.', pay: 'Yalnızca karar bir ödeme istiyorsa. Mektuptaki tutar: {betrag}.', payOhne: 'Kleinkram bu kararda ödenecek bir tutar bulamadı.' },
  ar: { name: 'قرار (Bescheid): الجهة اتخذت قرارًا', why: 'القرار (Bescheid) هو قرار ملزم من الجهة بشأن حالتك – مثلًا بشأن مال أو رسوم أو تصريح. ما تقرر بالضبط مكتوب في أعلى الرسالة (غالبًا تحت „Tenor“ أو بخط عريض).', todo: ['اقرأ: ماذا قررت الجهة، وهل يتعلق الأمر بالمال؟', 'تحقّق: هل بياناتك والفترات والمبالغ صحيحة؟', 'هل يطلب القرار دفعة أو شيئًا آخر؟ أنجزه قبل {frist}', 'غير موافق؟ قدّم اعتراضًا قبل {wfrist} (Widerspruch أو Einspruch)', 'احتفظ بالقرار'], ifNot: 'إذا لم تعترض خلال المهلة يصبح القرار نهائيًا. وإذا طلب دفعة، قد تُضاف رسوم إنذار.', pay: 'فقط إذا طلب القرار دفعة. المبلغ في الرسالة: {betrag}.', payOhne: 'لم يجد Kleinkram في هذا القرار مبلغًا للدفع.' },
  uk: { name: 'Рішення (Bescheid): установа ухвалила рішення', why: 'Bescheid – це обов\'язкове рішення установи щодо вашої справи, наприклад щодо грошей, збору чи дозволу. Що саме вирішили, написано вгорі листа (часто під „Tenor“ або жирним шрифтом).', todo: ['Прочитайте: що вирішила установа і чи йдеться про гроші?', 'Перевірте: чи правильні ваші дані, періоди та суми?', 'Рішення вимагає платежу чи чогось іншого? Зробіть до {frist}', 'Не згодні? Подайте заперечення до {wfrist} (Widerspruch або Einspruch)', 'Збережіть рішення'], ifNot: 'Якщо до кінця строку не подати заперечення, рішення стане остаточним. Якщо воно вимагає платежу, можуть додатися збори за нагадування.', pay: 'Лише якщо рішення вимагає платежу. Сума в листі: {betrag}.', payOhne: 'Kleinkram не знайшов у цьому рішенні суми до сплати.' },
  en: { name: 'Decision (Bescheid): the office has decided', why: 'A Bescheid is a binding decision by the office about your case – e.g. about money, a fee or a permit. What exactly was decided is near the top of the letter (often under „Tenor“ or in bold).', todo: ['Read: what did the office decide, and is it about money?', 'Check: are your details, periods and amounts correct?', 'Does the decision ask for a payment or something else? Do it by {frist}', 'Disagree? Object by {wfrist} (Widerspruch or Einspruch)', 'Keep the decision'], ifNot: "If you don't object by the deadline, the decision becomes final. If it asks for a payment, reminder fees may be added.", pay: 'Only if the decision asks for a payment. Amount in the letter: {betrag}.', payOhne: 'Kleinkram finds no amount to pay in this decision.' }
};
TYPES.bestaetigung = {
  label: 'Bestätigung', replies: [],
  de: { name: 'Bestätigung: Das Amt bestätigt etwas', why: 'Das Schreiben bestätigt etwas – zum Beispiel, dass Ihr Antrag, eine Zahlung, eine Anmeldung oder eine Kündigung angekommen ist. Meist müssen Sie nichts tun.', todo: ['Prüfen: Stimmen Ihre Daten, das Datum und die Nummern?', 'Die Bestätigung gut aufheben – sie ist Ihr Nachweis', 'Steht im Brief eine Frist oder ein Termin? Dann eintragen'], ifNot: 'Meist passiert nichts. Ist in der Bestätigung etwas falsch, melden Sie sich beim Absender – sonst gilt sie so.', pay: 'Nur wenn der Brief eine Zahlung verlangt – gefundener Betrag: {betrag}.', payOhne: 'Laut Brief nicht – darin steht kein Betrag.' },
  tr: { name: 'Onay: Kurum bir şeyi onaylıyor', why: 'Bu yazı bir şeyi onaylıyor – örneğin başvurunuzun, bir ödemenin, bir kaydın veya bir feshin ulaştığını. Genellikle bir şey yapmanız gerekmiyor.', todo: ['Kontrol edin: Bilgileriniz, tarih ve numaralar doğru mu?', 'Onayı iyi saklayın – bu sizin kanıtınız', 'Mektupta bir son tarih veya randevu var mı? O zaman not edin'], ifNot: 'Genellikle bir şey olmaz. Onayda bir hata varsa gönderene bildirin – yoksa olduğu gibi geçerli olur.', pay: 'Yalnızca mektup bir ödeme istiyorsa – bulunan tutar: {betrag}.', payOhne: 'Mektuba göre hayır – içinde bir tutar yazmıyor.' },
  ar: { name: 'تأكيد: الجهة تؤكد أمرًا', why: 'تؤكد هذه الرسالة أمرًا ما – مثلًا أن طلبك أو دفعة أو تسجيلًا أو إلغاءً قد وصل. في الغالب لا يلزمك فعل شيء.', todo: ['تحقّق: هل بياناتك والتاريخ والأرقام صحيحة؟', 'احتفظ بالتأكيد جيدًا – فهو إثباتك', 'هل في الرسالة مهلة أو موعد؟ سجّله إذن'], ifNot: 'في الغالب لا يحدث شيء. إذا كان في التأكيد خطأ، أبلغ المُرسِل – وإلا يبقى كما هو.', pay: 'فقط إذا طلبت الرسالة دفعة – المبلغ الذي وُجد: {betrag}.', payOhne: 'وفق الرسالة لا – لا يوجد فيها مبلغ.' },
  uk: { name: 'Підтвердження: установа щось підтверджує', why: 'Цей лист щось підтверджує – наприклад, що ваша заява, платіж, реєстрація чи розірвання надійшли. Зазвичай робити нічого не потрібно.', todo: ['Перевірте: чи правильні ваші дані, дата і номери?', 'Добре збережіть підтвердження – це ваш доказ', 'У листі є строк або зустріч? Тоді запишіть'], ifNot: 'Зазвичай нічого не стається. Якщо в підтвердженні помилка, повідомте відправника – інакше все залишиться так.', pay: 'Лише якщо лист вимагає платежу – знайдена сума: {betrag}.', payOhne: 'Згідно з листом ні – суми в ньому не вказано.' },
  en: { name: 'Confirmation: the office confirms something', why: "This letter confirms something – e.g. that your application, a payment, a registration or a cancellation has arrived. Usually you don't need to do anything.", todo: ['Check: are your details, the date and the numbers correct?', 'Keep the confirmation safe – it is your proof', 'Is there a deadline or appointment in the letter? Then note it'], ifNot: 'Usually nothing happens. If something in the confirmation is wrong, tell the sender – otherwise it stands as it is.', pay: 'Only if the letter asks for a payment – amount found: {betrag}.', payOhne: 'According to the letter, no – it states no amount.' }
};
TYPES.benachrichtigung = {
  label: 'Mitteilung', replies: ['verlaengern'],
  de: { name: 'Mitteilung: Das Amt teilt Ihnen etwas mit', why: 'Das Amt informiert Sie über etwas, das Sie betrifft – zum Beispiel eine Änderung, einen Stand oder einen nächsten Schritt. Oft steht darin auch, was Sie tun sollen.', todo: ['Lesen: Was teilt das Amt mit, und ändert sich etwas für Sie?', 'Steht eine Aufgabe oder Frist darin? Bis {frist} erledigen', 'Brief aufheben'], ifNot: 'Verlangt der Brief nichts, passiert nichts. Steht eine Aufgabe darin, kann es Nachteile geben, wenn Sie sie nicht erledigen.', pay: 'Nur wenn der Brief eine Zahlung verlangt – gefundener Betrag: {betrag}.', payOhne: 'Laut Brief nicht – darin steht kein Betrag.' },
  tr: { name: 'Bildirim: Kurum size bir şey bildiriyor', why: 'Kurum sizi ilgilendiren bir konuda bilgi veriyor – örneğin bir değişiklik, bir durum veya bir sonraki adım. Çoğu zaman ne yapmanız gerektiği de yazar.', todo: ['Okuyun: Kurum ne bildiriyor, sizin için bir şey değişiyor mu?', 'Bir görev veya son tarih var mı? {frist} tarihine kadar yapın', 'Mektubu saklayın'], ifNot: 'Mektup bir şey istemiyorsa bir şey olmaz. Bir görev varsa ve yapmazsanız dezavantajı olabilir.', pay: 'Yalnızca mektup bir ödeme istiyorsa – bulunan tutar: {betrag}.', payOhne: 'Mektuba göre hayır – içinde bir tutar yazmıyor.' },
  ar: { name: 'إشعار: الجهة تُبلغك بأمر', why: 'تُبلغك الجهة بأمر يخصّك – مثلًا تغيير أو وضع حالي أو خطوة قادمة. غالبًا يُذكر فيه أيضًا ما عليك فعله.', todo: ['اقرأ: بماذا تُبلغك الجهة، وهل يتغير شيء بالنسبة لك؟', 'هل فيه مهمة أو مهلة؟ أنجزها قبل {frist}', 'احتفظ بالرسالة'], ifNot: 'إذا لم تطلب الرسالة شيئًا فلا يحدث شيء. إذا كانت فيها مهمة ولم تنجزها، فقد يضرّك ذلك.', pay: 'فقط إذا طلبت الرسالة دفعة – المبلغ الذي وُجد: {betrag}.', payOhne: 'وفق الرسالة لا – لا يوجد فيها مبلغ.' },
  uk: { name: 'Повідомлення: установа вам щось повідомляє', why: 'Установа інформує вас про щось, що вас стосується, – наприклад зміну, поточний стан чи наступний крок. Часто там також написано, що вам робити.', todo: ['Прочитайте: що повідомляє установа і чи щось для вас змінюється?', 'Є завдання чи строк? Зробіть до {frist}', 'Збережіть лист'], ifNot: 'Якщо лист нічого не вимагає, нічого не станеться. Якщо в ньому є завдання і ви його не виконаєте, це може мати наслідки.', pay: 'Лише якщо лист вимагає платежу – знайдена сума: {betrag}.', payOhne: 'Згідно з листом ні – суми в ньому не вказано.' },
  en: { name: 'Notice: the office is telling you something', why: 'The office is informing you about something that affects you – e.g. a change, the current status or a next step. Often it also says what you should do.', todo: ['Read: what is the office telling you, and does anything change for you?', 'Is there a task or deadline? Do it by {frist}', 'Keep the letter'], ifNot: "If the letter asks nothing of you, nothing happens. If it contains a task and you don't do it, it can have consequences.", pay: 'Only if the letter asks for a payment – amount found: {betrag}.', payOhne: 'According to the letter, no – it states no amount.' }
};
TYPES.bussgeldbescheid = {
  label: 'Bußgeldbescheid', replies: ['widerspruch', 'raten'],
  de: { name: 'Bußgeldbescheid: Sie sollen ein Bußgeld zahlen', why: 'Das Amt hat entschieden: Sie haben gegen eine Regel verstoßen (Ordnungswidrigkeit), zum Beispiel im Straßenverkehr. Sie sollen ein Bußgeld und Gebühren zahlen – insgesamt {betrag}. Manchmal kommen Punkte in Flensburg oder ein Fahrverbot dazu.', todo: ['Prüfen: Stimmen Datum, Ort, Fahrzeug und Vorwurf?', 'Einverstanden? {betrag} bis {frist} überweisen – mit dem Aktenzeichen aus dem Brief', 'Nicht einverstanden? Bis {wfrist} schriftlich Einspruch einlegen – die Frist ist kurz (meist zwei Wochen)', 'Steht ein Fahrverbot im Brief? Lesen, ab wann es gilt und wohin der Führerschein muss'], ifNot: 'Ohne Einspruch wird der Bescheid zwei Wochen nach der Zustellung rechtskräftig. Zahlen Sie dann nicht, kann das Amt das Geld eintreiben – bis hin zur Erzwingungshaft.', pay: 'Ja, wenn Sie den Bescheid annehmen: {betrag}, bis {frist}.', payOhne: 'Ja, wenn Sie den Bescheid annehmen – den Betrag finden Sie im Bescheid, meist unter „Zahlbetrag“ oder „Gesamtbetrag“.' },
  tr: { name: 'Para cezası kararı (Bußgeldbescheid): Para cezası ödemeniz isteniyor', why: 'Kurum karar verdi: Bir kuralı ihlal ettiniz (Ordnungswidrigkeit), örneğin trafikte. Para cezası ve masrafları ödemeniz isteniyor – toplam {betrag}. Bazen Flensburg’da puan veya sürüş yasağı da eklenir.', todo: ['Kontrol edin: Tarih, yer, araç ve suçlama doğru mu?', 'Kabul ediyor musunuz? {betrag} tutarını {frist} tarihine kadar, mektuptaki dosya numarasıyla (Aktenzeichen) havale edin', 'Katılmıyor musunuz? {wfrist} tarihine kadar yazılı itiraz (Einspruch) edin – süre kısadır (genellikle iki hafta)', 'Mektupta sürüş yasağı var mı? Ne zaman başladığını ve ehliyetin nereye verileceğini okuyun'], ifNot: 'İtiraz etmezseniz karar, tebliğden iki hafta sonra kesinleşir. Sonra ödemezseniz kurum parayı zorla tahsil edebilir – zorlama hapsine (Erzwingungshaft) kadar varabilir.', pay: 'Evet, kararı kabul ediyorsanız: {betrag}, son tarih {frist}.', payOhne: 'Evet, kararı kabul ediyorsanız – tutarı kararda, genellikle „Zahlbetrag“ veya „Gesamtbetrag“ altında bulursunuz.' },
  ar: { name: 'قرار غرامة (Bußgeldbescheid): مطلوب منك دفع غرامة', why: 'قررت الجهة أنك خالفت قاعدة (Ordnungswidrigkeit)، مثلًا في المرور. مطلوب منك دفع غرامة ورسوم – المجموع {betrag}. أحيانًا تُضاف نقاط في فلنسبورغ (Flensburg) أو منع من القيادة.', todo: ['تحقّق: هل التاريخ والمكان والسيارة والتهمة صحيحة؟', 'موافق؟ حوّل {betrag} قبل {frist} – مع رقم الملف (Aktenzeichen) المذكور في الرسالة', 'غير موافق؟ قدّم اعتراضًا (Einspruch) كتابيًا قبل {wfrist} – المهلة قصيرة (غالبًا أسبوعان)', 'هل في الرسالة منع من القيادة؟ اقرأ متى يبدأ وأين يجب تسليم رخصة القيادة'], ifNot: 'بدون اعتراض يصبح القرار نهائيًا بعد أسبوعين من التسليم. إذا لم تدفع بعدها، يمكن للجهة تحصيل المال بالإكراه – وقد يصل الأمر إلى الحبس الإجباري (Erzwingungshaft).', pay: 'نعم، إذا قبلت القرار: {betrag}، قبل {frist}.', payOhne: 'نعم، إذا قبلت القرار – تجد المبلغ في القرار، غالبًا تحت „Zahlbetrag“ أو „Gesamtbetrag“.' },
  uk: { name: 'Постанова про штраф (Bußgeldbescheid): від вас вимагають сплатити штраф', why: 'Установа вирішила: ви порушили правило (Ordnungswidrigkeit), наприклад на дорозі. Ви маєте сплатити штраф і збори – разом {betrag}. Іноді додаються бали у Фленсбурзі (Flensburg) або заборона керування.', todo: ['Перевірте: чи правильні дата, місце, авто й звинувачення?', 'Згодні? Перекажіть {betrag} до {frist} – з номером справи (Aktenzeichen) з листа', 'Не згодні? Подайте письмове заперечення (Einspruch) до {wfrist} – строк короткий (зазвичай два тижні)', 'У листі є заборона керування? Прочитайте, з якого часу вона діє і куди здати посвідчення водія'], ifNot: 'Без заперечення постанова набуде чинності через два тижні після вручення. Якщо потім не заплатити, установа може стягнути гроші примусово – аж до примусового арешту (Erzwingungshaft).', pay: 'Так, якщо ви приймаєте постанову: {betrag}, до {frist}.', payOhne: 'Так, якщо ви приймаєте постанову – суму знайдете в ній, зазвичай під „Zahlbetrag“ або „Gesamtbetrag“.' },
  en: { name: 'Fine notice (Bußgeldbescheid): you are asked to pay a fine', why: 'The office has decided that you broke a rule (Ordnungswidrigkeit), e.g. in traffic. You are to pay a fine plus fees – {betrag} in total. Sometimes points in Flensburg or a driving ban come with it.', todo: ['Check: are the date, place, vehicle and accusation correct?', 'Agree? Transfer {betrag} by {frist} – with the file number (Aktenzeichen) from the letter', 'Disagree? Lodge a written objection (Einspruch) by {wfrist} – the deadline is short (usually two weeks)', 'Is there a driving ban in the letter? Read when it starts and where your licence has to go'], ifNot: "Without an objection, the notice becomes final two weeks after delivery. If you then don't pay, the office can collect the money by force – up to coercive detention (Erzwingungshaft).", pay: 'Yes, if you accept the notice: {betrag}, by {frist}.', payOhne: 'Yes, if you accept the notice – you will find the amount in it, usually under „Zahlbetrag“ or „Gesamtbetrag“.' }
};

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

// ---- Ergänzung 13.12. spät: Steuerbescheid und Satzfamilien aus vielen Bescheiden ----
TYPES.steuerbescheid = {
  label: 'Steuerbescheid', replies: ['widerspruch', 'raten'],
  de: { name: 'Steuerbescheid: Ihre Steuer wurde festgesetzt', why: 'Ein Amt hat festgelegt, wie viel Steuer Sie zahlen müssen oder zurückbekommen – zum Beispiel das Finanzamt nach Ihrer Steuererklärung, die Stadt bei der Grundsteuer oder das Hauptzollamt bei der Kfz-Steuer. Betrag laut Bescheid: {betrag}.', todo: ['Prüfen: Stimmen die Angaben und Zahlen? Wurde etwas nicht anerkannt (siehe Erläuterungen)?', 'Zahlung? Bis {frist} überweisen – steht im Brief eine Lastschrift, wird automatisch abgebucht: dann nur das Konto gedeckt halten', 'Nicht einverstanden? Bis {wfrist} Einspruch oder Widerspruch einlegen – eine Zahlung bleibt trotzdem fällig', 'Bescheid aufheben'], ifNot: 'Zahlen Sie nicht rechtzeitig, kommen Säumniszuschläge dazu. Ohne Einspruch oder Widerspruch bis zur Frist wird der Bescheid endgültig.', pay: 'Wenn der Bescheid eine Zahlung nennt: {betrag}. Bei einer Erstattung bekommen Sie Geld zurück.' },
  tr: { name: 'Vergi kararı: Verginiz belirlendi', why: 'Bir kurum ne kadar vergi ödemeniz veya geri almanız gerektiğini belirledi – örneğin beyannamenizden sonra vergi dairesi, emlak vergisinde belediye veya araç vergisinde gümrük idaresi (Hauptzollamt). Karardaki tutar: {betrag}.', todo: ['Kontrol edin: Bilgiler ve rakamlar doğru mu? Kabul edilmeyen bir şey var mı (açıklamalara bakın)?', 'Ödeme mi var? {frist} tarihine kadar havale edin – mektupta otomatik ödeme talimatı (Lastschrift) yazıyorsa para otomatik çekilir: o zaman sadece hesabınızda yeterli para olsun', 'Katılmıyor musunuz? {wfrist} tarihine kadar itiraz (Einspruch veya Widerspruch) edin – ödeme yine de vadesinde yapılmalı', 'Kararı saklayın'], ifNot: 'Zamanında ödemezseniz gecikme zammı eklenir. Süre içinde itiraz etmezseniz karar kesinleşir.', pay: 'Kararda bir ödeme yazıyorsa: {betrag}. İade ise size para geri ödenir.' },
  ar: { name: 'قرار ضريبي: تم تحديد ضريبتك', why: 'حدّدت جهة حكومية مقدار الضريبة التي يجب أن تدفعها أو تستردها – مثل مصلحة الضرائب بعد إقرارك الضريبي، أو البلدية في ضريبة العقار، أو مكتب الجمارك الرئيسي (Hauptzollamt) في ضريبة السيارة. المبلغ في القرار: {betrag}.', todo: ['تحقّق: هل البيانات والأرقام صحيحة؟ هل لم يُقبل شيء (انظر الشروحات)؟', 'هل هناك دفعة؟ حوّلها قبل {frist} – إذا ذكرت الرسالة خصمًا مباشرًا (Lastschrift) فسيُسحب المبلغ تلقائيًا: يكفي أن يكون في حسابك رصيد كافٍ', 'غير موافق؟ قدّم اعتراضًا (Einspruch أو Widerspruch) قبل {wfrist} – ومع ذلك تبقى الدفعة مستحقة', 'احتفظ بالقرار'], ifNot: 'إذا لم تدفع في الوقت المحدد تُضاف غرامات تأخير. وبدون اعتراض خلال المهلة يصبح القرار نهائيًا.', pay: 'إذا ذكر القرار دفعة: {betrag}. في حالة الاسترداد تحصل أنت على المال.' },
  uk: { name: 'Податкове рішення: ваш податок визначено', why: 'Установа визначила, скільки податку ви маєте сплатити або отримаєте назад, – наприклад, податкова після вашої декларації, місто щодо податку на нерухомість або головне митне управління (Hauptzollamt) щодо податку на авто. Сума в рішенні: {betrag}.', todo: ['Перевірте: чи правильні дані й цифри? Чи щось не визнали (див. пояснення)?', 'Є платіж? Перекажіть до {frist} – якщо в листі вказано пряме списання (Lastschrift), гроші знімуть автоматично: тоді лише стежте, щоб на рахунку було досить коштів', 'Не згодні? Подайте заперечення (Einspruch або Widerspruch) до {wfrist} – платіж усе одно треба внести вчасно', 'Збережіть рішення'], ifNot: 'Якщо не заплатити вчасно, додадуться пені. Без заперечення до кінця строку рішення стане остаточним.', pay: 'Якщо в рішенні вказано платіж: {betrag}. У разі повернення гроші отримуєте ви.' },
  en: { name: 'Tax assessment: your tax has been set', why: 'An office has set how much tax you must pay or get back – e.g. the tax office after your tax return, the city for property tax, or the main customs office (Hauptzollamt) for vehicle tax. Amount in the assessment: {betrag}.', todo: ['Check: are the details and figures correct? Was anything not accepted (see the explanations)?', 'A payment? Transfer it by {frist} – if the letter mentions a direct debit (Lastschrift), the money is taken automatically: just keep enough money in your account', 'Disagree? Object (Einspruch or Widerspruch) by {wfrist} – a payment is still due on time', 'Keep the assessment'], ifNot: "If you don't pay on time, late-payment surcharges are added. Without an objection by the deadline the assessment becomes final.", pay: 'If the assessment states a payment: {betrag}. For a refund, you get money back.' }
};
// Aufforderung mit Androhung (Anordnung, Verfügung): Das Amt verlangt etwas bis zu einer Frist
TYPES.aufforderung = {
  label: 'Aufforderung mit Frist', replies: ['verlaengern'],
  de: { name: 'Aufforderung: Das Amt verlangt etwas bis zu einer Frist', why: 'Das Amt verlangt, dass Sie etwas tun oder nachweisen. Tun Sie es nicht rechtzeitig, droht es Zwangsmittel an – zum Beispiel Zwangsgeld, Gebühren oder das Abmelden eines Fahrzeugs.', todo: ['Lesen: Was genau verlangt das Amt?', 'Bis {frist} erledigen – oder das Amt anrufen, wenn das nicht klappt', 'Beleg aufheben, dass Sie es getan haben', 'Nicht einverstanden? Bis {wfrist} Widerspruch einlegen – Achtung: Oft gilt die Anordnung trotzdem sofort'], ifNot: 'Dann setzt das Amt durch, was es im Brief angedroht hat, und es kommen Kosten dazu.', pay: 'Nur wenn der Brief eine Gebühr nennt – meist kommt dafür ein eigener Bescheid.' },
  tr: { name: 'Talep: Kurum belirli bir tarihe kadar bir şey istiyor', why: 'Kurum bir şey yapmanızı veya belgelemenizi istiyor. Zamanında yapmazsanız zorlama tedbirleri uygulanabilir – örneğin zorlama para cezası, ücretler veya aracın trafikten çekilmesi.', todo: ['Okuyun: Kurum tam olarak ne istiyor?', '{frist} tarihine kadar yapın – olmuyorsa kurumu arayın', 'Yaptığınızı gösteren belgeyi saklayın', 'Katılmıyor musunuz? {wfrist} tarihine kadar itiraz (Widerspruch) edin – dikkat: talep çoğu zaman yine de hemen geçerlidir'], ifNot: 'O zaman kurum mektupta bildirdiği tedbiri uygular ve ek masraflar çıkar.', pay: 'Yalnızca mektupta bir ücret yazıyorsa – bunun için genellikle ayrı bir karar gelir.' },
  ar: { name: 'طلب: الجهة تطلب منك أمرًا قبل مهلة محددة', why: 'تطلب الجهة أن تفعل شيئًا أو تثبته. إذا لم تفعل ذلك في الوقت المحدد، تهدد باتخاذ إجراءات قسرية – مثل غرامة قسرية أو رسوم أو إيقاف تسجيل السيارة.', todo: ['اقرأ: ماذا تطلب الجهة بالضبط؟', 'أنجزه قبل {frist} – أو اتصل بالجهة إذا لم تستطع', 'احتفظ بإثبات أنك فعلت ذلك', 'غير موافق؟ قدّم اعتراضًا (Widerspruch) قبل {wfrist} – انتبه: غالبًا يبقى الأمر ساريًا فورًا رغم ذلك'], ifNot: 'عندها تنفّذ الجهة ما هدّدت به في الرسالة، وتُضاف تكاليف.', pay: 'فقط إذا ذكرت الرسالة رسومًا – وغالبًا يصدر لها قرار منفصل.' },
  uk: { name: 'Вимога: установа чогось вимагає до певного строку', why: 'Установа вимагає, щоб ви щось зробили або підтвердили. Якщо не зробити вчасно, вона погрожує примусовими заходами – наприклад, примусовим штрафом, зборами або зняттям авто з реєстрації.', todo: ['Прочитайте: що саме вимагає установа?', 'Зробіть до {frist} – або зателефонуйте в установу, якщо не виходить', 'Збережіть підтвердження, що ви це зробили', 'Не згодні? Подайте заперечення (Widerspruch) до {wfrist} – увага: часто вимога все одно діє одразу'], ifNot: 'Тоді установа виконає те, чим погрожувала в листі, і додадуться витрати.', pay: 'Лише якщо в листі вказано збір – зазвичай для нього надходить окреме рішення.' },
  en: { name: 'Demand: the office requires something by a deadline', why: 'The office requires you to do or prove something. If you don\'t do it in time, it threatens enforcement – e.g. a coercive fine, fees or deregistering a vehicle.', todo: ['Read: what exactly does the office require?', 'Do it by {frist} – or call the office if that does not work', 'Keep proof that you did it', 'Disagree? Object (Widerspruch) by {wfrist} – note: the order often still applies immediately'], ifNot: 'Then the office enforces what it threatened in the letter, and costs are added.', pay: 'Only if the letter states a fee – usually a separate notice follows for it.' }
};
MUSTER.push(
  ['R-RECHTSBEHELF', /^Gegen (?:diesen Bescheid|diese[ns]? [^.,]{1,40}?|die [A-ZÄÖÜ][^.,]{1,40}?|den [A-ZÄÖÜ][^.,]{1,40}?) (?:kann|können Sie)(?: jeder Betroffene)? innerhalb eines Monats nach (?:seiner |dessen |ihrer )?Bekanntgabe(?: [^.]{0,200}?)? (Einspruch|Widerspruch)(?: [^.]{0,140}?)? (?:eingelegt werden|einlegen|erheben|erhoben werden)[.]?$/i, { de: 'Sind Sie nicht einverstanden, können Sie {1} einlegen – innerhalb eines Monats, nachdem der Brief angekommen ist.', tr: 'Katılmıyorsanız, mektup size ulaştıktan sonra bir ay içinde itiraz ({1}) edebilirsiniz.', ar: 'إذا لم تكن موافقًا، يمكنك تقديم اعتراض ({1}) خلال شهر من وصول الرسالة.', uk: 'Якщо ви не згодні, можете подати заперечення ({1}) протягом місяця після отримання листа.', en: 'If you disagree, you can object ({1}) within one month after the letter arrived.' }],
  ['R-ZULAESSIG', /^Gegen (?:diesen Bescheid|die[sn]?e? [^.]{1,60}?) ist (?:der )?(Widerspruch|Einspruch) zulässig[.]?$/i, { de: 'Sie können dagegen {1} einlegen.', tr: 'Buna itiraz ({1}) edebilirsiniz.', ar: 'يمكنك الاعتراض على ذلك ({1}).', uk: 'Ви можете подати на це заперечення ({1}).', en: 'You can object to this ({1}).' }],
  ['R-FORMFRIST', /^(?:Der (?:Widerspruch|Einspruch)|Er) ist (?:[^.]{0,160}? )?innerhalb eines Monats nach Bekanntgabe(?: [^.]{0,120}?)? einzulegen[.]?$/i, { de: 'Dafür haben Sie einen Monat Zeit, nachdem der Brief angekommen ist.', tr: 'Bunun için mektup size ulaştıktan sonra bir ay süreniz var.', ar: 'لديك لذلك مهلة شهر من وصول الرسالة.', uk: 'На це у вас є місяць після отримання листа.', en: 'You have one month after the letter arrived to do this.' }],
  ['M-EINREICHEN', /^Bitte reichen Sie (?:diese|die(?: genannten| angeforderten| fehlenden)?) Unterlagen(?: [^.]{0,80}?)? bis (?:spätestens )?(?:zum )?(⟦\d+⟧) ein[.]?$/i, { de: 'Bitte schicken Sie diese Unterlagen bis {1}.', tr: 'Lütfen bu belgeleri {1} tarihine kadar gönderin.', ar: 'يرجى إرسال هذه المستندات قبل {1}.', uk: 'Будь ласка, надішліть ці документи до {1}.', en: 'Please send these documents by {1}.' }],
  ['Z-UEBERWEISEN-ANGABE', /^Bitte überweisen Sie den (?:fälligen |offenen )?(?:Gesamt)?[Bb]etrag(?: von (⟦\d+⟧))? bis (?:spätestens )?(?:zum )?(⟦\d+⟧) unter Angabe ([^.]+?) auf (?:das|unser)[^.]*Konto[^.]*?[.]?$/i, { de: 'Bitte zahlen Sie den Betrag[ von {1}] bis {2}. Bei der Überweisung angeben: {3}.', tr: 'Lütfen tutarı[ ({1})] {2} tarihine kadar ödeyin. Havalede belirtin: {3}.', ar: 'يرجى دفع المبلغ[ ({1})] قبل {2}. اذكر في التحويل: {3}.', uk: 'Будь ласка, сплатіть суму[ ({1})] до {2}. Вкажіть у переказі: {3}.', en: 'Please pay the amount[ of {1}] by {2}. State in the transfer: {3}.' }],
  ['I-AENDERUNG2', /^(?:Sie sind verpflichtet, jede Änderung|Sie sind verpflichtet, (?:der|dem|uns) ?\S* unverzüglich mitzuteilen|Bitte (?:informieren|benachrichtigen) Sie (?:uns|die \S+) unverzüglich, (?:falls|wenn)|Bitte teilen Sie uns (?:jede|alle) Änderung)/i, { de: 'Melden Sie Änderungen in Ihrer Lage sofort – welche genau, steht im Originalsatz.', tr: 'Durumunuzdaki değişiklikleri hemen bildirin – hangileri olduğu orijinal cümlede yazıyor.', ar: 'أبلغ فورًا عن أي تغيير في وضعك – التفاصيل في الجملة الأصلية.', uk: 'Негайно повідомляйте про зміни у вашій ситуації – які саме, написано в оригінальному реченні.', en: 'Report changes in your situation immediately – which ones is in the original sentence.' }]
);
// Abholung: Dokument liegt bereit (Ausweis, Pass, Aufenthaltstitel …)
TYPES.abholung = {
  label: 'Abholung', replies: [],
  de: { name: 'Ihr Dokument liegt zum Abholen bereit', why: 'Das Amt hat Ihr Dokument fertig – zum Beispiel einen Ausweis, Pass oder Aufenthaltstitel. Sie müssen es persönlich abholen.', todo: ['Termin oder Frist zum Abholen notieren (steht oben)', 'Mitbringen, was im Brief steht – oft den alten Ausweis', 'Können Sie nicht selbst kommen? Eine andere Person braucht Ihre schriftliche Vollmacht und ihren eigenen Ausweis', 'PIN-Brief bereithalten, falls einer verschickt wurde'], ifNot: 'Holen Sie das Dokument nicht rechtzeitig ab, kann das Amt es vernichten – dann müssen Sie es eventuell neu beantragen.', pay: 'Meist schon beim Antrag bezahlt. Steht im Brief eine Gebühr, zahlen Sie sie beim Abholen.' },
  tr: { name: 'Belgeniz teslim almaya hazır', why: 'Kurum belgenizi hazırladı – örneğin kimlik kartı, pasaport veya oturum izni. Belgeyi şahsen teslim almanız gerekiyor.', todo: ['Teslim alma randevusunu veya son tarihi not edin (yukarıda yazıyor)', 'Mektupta yazanları yanınıza alın – çoğu zaman eski kimliğinizi', 'Kendiniz gelemiyor musunuz? Başka biri sizin yazılı vekaletnamenizle ve kendi kimliğiyle teslim alabilir', 'PIN mektubu gönderildiyse hazır bulundurun'], ifNot: 'Zamanında teslim almazsanız kurum belgeyi imha edebilir – o zaman yeniden başvurmanız gerekebilir.', pay: 'Genellikle başvuruda ödenmiştir. Mektupta bir ücret yazıyorsa, teslim alırken ödersiniz.' },
  ar: { name: 'مستندك جاهز للاستلام', why: 'جهّزت الجهة مستندك – مثل بطاقة الهوية أو جواز السفر أو تصريح الإقامة. يجب أن تستلمه بنفسك.', todo: ['سجّل موعد الاستلام أو آخر مهلة (مذكور في الأعلى)', 'أحضر ما هو مذكور في الرسالة – غالبًا بطاقة هويتك القديمة', 'لا تستطيع الحضور بنفسك؟ يمكن لشخص آخر الاستلام بتفويض خطي منك وببطاقة هويته', 'جهّز رسالة الرقم السري (PIN) إذا أُرسلت إليك'], ifNot: 'إذا لم تستلمه في الوقت المحدد، قد تُتلف الجهة المستند – وعندها قد تحتاج إلى تقديم طلب جديد.', pay: 'غالبًا دُفعت الرسوم عند تقديم الطلب. إذا ذُكرت في الرسالة رسوم، تدفعها عند الاستلام.' },
  uk: { name: 'Ваш документ готовий до отримання', why: 'Установа підготувала ваш документ – наприклад, посвідчення особи, паспорт чи дозвіл на проживання. Його потрібно отримати особисто.', todo: ['Запишіть дату зустрічі або строк для отримання (вказано вище)', 'Візьміть те, що вказано в листі, – часто старе посвідчення', 'Не можете прийти самі? Інша особа може отримати документ з вашою письмовою довіреністю і своїм посвідченням', 'Майте під рукою лист із PIN-кодом, якщо його надіслали'], ifNot: 'Якщо не забрати документ вчасно, установа може його знищити – тоді, можливо, доведеться подавати заяву знову.', pay: 'Зазвичай оплачено вже під час подання заяви. Якщо в листі вказано збір, його сплачують при отриманні.' },
  en: { name: 'Your document is ready for collection', why: 'The office has your document ready – e.g. an ID card, passport or residence permit. You have to collect it in person.', todo: ['Note the appointment or deadline for collection (shown above)', 'Bring what the letter lists – often your old ID', "Can't come yourself? Someone else can collect it with your written authorisation and their own ID", 'Have the PIN letter ready if one was sent'], ifNot: "If you don't collect it in time, the office may destroy the document – then you may have to apply again.", pay: 'Usually already paid when you applied. If the letter states a fee, you pay it on collection.' }
};
// Runde 2: Bußgeld, Ausländerbehörde, Bürgerbüro – allgemein formuliert
const MB = { de: 'Bitte bringen Sie mit: {1}.', tr: 'Lütfen yanınıza alın: {1}.', ar: 'يرجى إحضار: {1}.', uk: 'Будь ласка, візьміть із собою: {1}.', en: 'Please bring: {1}.' };
const TEMPO = (wo) => ({ de: 'Vorwurf: Sie sind ' + wo.de + ' {1} km/h zu schnell gefahren.', tr: 'Suçlama: ' + wo.tr + ' hız sınırını {1} km/s aştınız.', ar: 'التهمة: تجاوزت السرعة المسموح بها ' + wo.ar + ' بمقدار {1} كم/س.', uk: 'Звинувачення: ви перевищили швидкість ' + wo.uk + ' на {1} км/год.', en: 'Accusation: you drove {1} km/h too fast ' + wo.en + '.' });
MUSTER.push(
  ['A-VORWURF', /^Ihnen wird (?:vorgeworfen|zur Last gelegt),\s*(?:am (⟦\d+⟧)(?: um (⟦\d+⟧))?)?.*?(?:[Oo]rdnungswidrigkeit|Verstoß)(?:en)? begangen zu haben[.:]?$/, { de: 'Das Amt wirft Ihnen einen Verstoß vor (Ordnungswidrigkeit)[ – am {1}][ um {2}]:', tr: 'Kurum sizi bir kural ihlaliyle (Ordnungswidrigkeit) suçluyor[ – {1}][ saat {2}]:', ar: 'تتهمك الجهة بمخالفة (Ordnungswidrigkeit)[ – بتاريخ {1}][ الساعة {2}]:', uk: 'Установа звинувачує вас у порушенні (Ordnungswidrigkeit)[ – {1}][ о {2}]:', en: 'The office accuses you of an offence (Ordnungswidrigkeit)[ – on {1}][ at {2}]:' }],
  ['A-TEMPO-IO', /^Sie (?:überschritten|haben) die zulässige Höchstgeschwindigkeit innerhalb geschlossener Ortschaften um (\d+) km\/h(?: überschritten)?[.]?$/, TEMPO({ de: 'innerorts', tr: 'Yerleşim yeri içinde', ar: 'داخل المدينة', uk: 'у населеному пункті', en: 'in a built-up area' })],
  ['A-TEMPO-AO', /^Sie (?:überschritten|haben) die zulässige Höchstgeschwindigkeit außerhalb geschlossener Ortschaften um (\d+) km\/h(?: überschritten)?[.]?$/, TEMPO({ de: 'außerorts', tr: 'Yerleşim yeri dışında', ar: 'خارج المدينة', uk: 'за межами населеного пункту', en: 'outside a built-up area' })],
  ['A-ERLAUBT', /^Zulässige (?:Höchst)?[Gg]eschwindigkeit:\s*(\d+) km\/h[.]?$/, { de: 'Erlaubt waren {1} km/h.', tr: 'İzin verilen hız: {1} km/s.', ar: 'السرعة المسموح بها: {1} كم/س.', uk: 'Дозволено було {1} км/год.', en: 'The limit was {1} km/h.' }],
  ['A-GEMESSEN', /^(?:Festgestellte|Gemessene|Vorwerfbare) Geschwindigkeit(?: \(nach (?:Toleranzabzug|Abzug der (?:Mess)?[Tt]oleranz) von (\d+) km\/h\))?:\s*(\d+) km\/h[.]?$/, { de: 'Gemessen wurden {2} km/h[ – {1} km/h Messtoleranz sind schon abgezogen].', tr: 'Ölçülen hız: {2} km/s[ – {1} km/s ölçüm toleransı zaten düşüldü].', ar: 'السرعة المقيسة: {2} كم/س[ – بعد خصم هامش القياس {1} كم/س].', uk: 'Виміряно {2} км/год[ – допуск вимірювання {1} км/год уже віднято].', en: 'Measured: {2} km/h[ – the measuring tolerance of {1} km/h is already deducted].' }],
  ['A-VORSCHRIFTEN', /^Verletzte (?:Vorschriften|Rechtsvorschriften|Bestimmungen):/, { de: 'Hier stehen die Gesetze, gegen die Sie verstoßen haben sollen.', tr: 'Burada ihlal ettiğiniz iddia edilen yasa maddeleri yazıyor.', ar: 'هنا تُذكر القوانين التي يُقال إنك خالفتها.', uk: 'Тут вказано закони, які ви нібито порушили.', en: 'This lists the rules you are said to have broken.' }],
  ['A-BEWEIS', /^Beweismittel:\s*(.+?)[.]?$/, { de: 'Beweise des Amtes: {1}.', tr: 'Kurumun delilleri: {1}.', ar: 'أدلة الجهة: {1}.', uk: 'Докази установи: {1}.', en: "The office's evidence: {1}." }],
  ['A-GELEGENHEIT', /^(?:Nach ⟦L\d+⟧,? )?(?:Sie erhalten|erhalten Sie|Sie haben|haben Sie)(?: hiermit)? (?:die )?Gelegenheit,? sich (?:zu (?:dem|diesem) (?:Vorwurf|Sachverhalt)|zur Sache|hierzu|dazu)?\s*(?:bis (?:spätestens )?(?:zum )?(⟦\d+⟧)|(innerhalb [^.]*?nach (?:Zugang|Erhalt) (?:dieses Schreibens|dieser Anhörung|des Schreibens)))?\s*zu äußern[.]?$/, { de: 'Sie dürfen Ihre Sicht dazu schreiben[ – bis {1}]. Das ist freiwillig.[{2?} Die Frist steht oben.]', tr: 'Bu konuda görüşünüzü yazabilirsiniz[ – {1} tarihine kadar]. Bu isteğe bağlıdır.[{2?} Son tarih yukarıda yazıyor.]', ar: 'يمكنك كتابة وجهة نظرك في ذلك[ – قبل {1}]. هذا اختياري.[{2?} المهلة مذكورة في الأعلى.]', uk: 'Ви можете письмово висловити свою позицію[ – до {1}]. Це добровільно.[{2?} Строк вказано вище.]', en: 'You may give your side in writing[ – by {1}]. This is voluntary.[{2?} The deadline is shown above.]' }],
  ['A-SCHWEIGEN', /^Es steht Ihnen frei, sich (?:zur Sache|zu dem Vorwurf|zum Vorwurf|zur Beschuldigung) zu äußern(?: oder (?:nicht auszusagen|zu schweigen|sich nicht zu äußern|keine Angaben zu machen))?[.]?$/, { de: 'Sie müssen zum Vorwurf nichts sagen – Sie dürfen schweigen.', tr: 'Suçlama hakkında bir şey söylemek zorunda değilsiniz – susma hakkınız var.', ar: 'لست مُلزمًا بقول أي شيء عن التهمة – يحق لك التزام الصمت.', uk: "Ви не зобов'язані нічого казати щодо звинувачення – ви маєте право мовчати.", en: "You don't have to say anything about the accusation – you may remain silent." }],
  ['A-PERSONALIEN', /^(?:Zu )?Angaben (?:über|zu) Ihre[rn]? (?:Personalien|Person) (?:sind Sie|müssen Sie) (?:jedoch |aber )?(?:verpflichtet|machen)[.]?$/, { de: 'Angaben zu Ihrer Person (Name, Geburtsdatum, Adresse) müssen Sie aber machen.', tr: 'Ancak kimlik bilgilerinizi (ad, doğum tarihi, adres) vermek zorundasınız.', ar: 'لكن يجب عليك تقديم بياناتك الشخصية (الاسم، تاريخ الميلاد، العنوان).', uk: "Але дані про свою особу (ім'я, дата народження, адреса) ви зобов'язані надати.", en: 'But you must give your personal details (name, date of birth, address).' }],
  ['A-FAHRER', /^Sollten Sie das Fahrzeug (?:zur Tatzeit )?nicht selbst geführt haben,/, { de: 'Sind Sie nicht selbst gefahren? Dann nennen Sie bitte den Fahrer oder die Fahrerin – wie, steht im Originalsatz.', tr: 'Aracı kendiniz kullanmadınız mı? O zaman lütfen sürücüyü bildirin – nasıl yapılacağı orijinal cümlede yazıyor.', ar: 'لم تكن أنت من يقود؟ عندها يرجى ذكر اسم السائق – الطريقة مذكورة في الجملة الأصلية.', uk: 'Ви не були за кермом? Тоді, будь ласка, вкажіть водія – як саме, написано в оригінальному реченні.', en: "Weren't you driving yourself? Then please name the driver – how is in the original sentence." }],
  ['Z-NOCHKEIN', /^(?:Zahlen|Überweisen) Sie (?:bitte )?(?:aufgrund dieses (?:Anhörungs)?[Ss]chreibens )?noch (?:keinen (?:Geld)?[Bb]etrag|kein Geld|nichts)[.]?$/, { de: 'Zahlen Sie jetzt noch nichts.', tr: 'Şimdilik hiçbir şey ödemeyin.', ar: 'لا تدفع أي شيء الآن.', uk: 'Поки що нічого не платіть.', en: "Don't pay anything yet." }],
  ['Z-BESCHEID-SPAETER', /^Sollte (?:ein|der) Bußgeldbescheid erlassen werden, (?:wird (?:dieser|er) (?:Ihnen )?gesondert|erhalten Sie (?:diesen|ihn) gesondert)[^.]*[.]?$/, { de: 'Kommt später ein Bußgeldbescheid, bekommen Sie ihn extra – erst dann steht drin, was Sie zahlen müssen.', tr: 'Daha sonra bir para cezası kararı (Bußgeldbescheid) gelirse, size ayrıca gönderilir – ne ödemeniz gerektiği ancak o zaman yazar.', ar: 'إذا صدر لاحقًا قرار غرامة (Bußgeldbescheid)، سيُرسل إليك بشكل منفصل – وفيه فقط يُذكر ما يجب دفعه.', uk: 'Якщо пізніше буде винесено постанову про штраф (Bußgeldbescheid), ви отримаєте її окремо – лише там буде вказано, скільки платити.', en: 'If a fine notice (Bußgeldbescheid) follows later, you will get it separately – only then does it say what you must pay.' }],
  ['B-GELDBUSSE', /^Gegen Sie wird wegen einer am (⟦\d+⟧)(?: um (⟦\d+⟧))? .*?Ordnungswidrigkeit.*? eine Geldbuße festgesetzt[.]?$/, { de: 'Gegen Sie wurde ein Bußgeld festgesetzt – wegen eines Verstoßes am {1}[ um {2}].', tr: 'Size bir ihlal nedeniyle para cezası verildi (tarih: {1}[, saat {2}]).', ar: 'فُرضت عليك غرامة بسبب مخالفة بتاريخ {1}[ الساعة {2}].', uk: 'Вам призначено штраф за порушення {1}[ о {2}].', en: 'A fine has been set against you for an offence on {1}[ at {2}].' }],
  ['B-VERWARNUNG', /^Da (?:auf )?(?:das|Ihr) Verwarnungsgeld(?:angebot)?(?: vom (⟦\d+⟧))? .*?kein(?:e)? Zahlung.*?Bußgeldbescheid.*$/, { de: 'Das Verwarnungsgeld[ vom {1}] wurde nicht rechtzeitig bezahlt. Deshalb kommt jetzt dieser Bußgeldbescheid – mit zusätzlichen Gebühren.', tr: 'Uyarı cezasını (Verwarnungsgeld)[ – {1} tarihli –] zamanında ödemediniz. Bu yüzden şimdi bu para cezası kararı geldi – ek ücretlerle birlikte.', ar: 'لم تُدفع غرامة الإنذار (Verwarnungsgeld)[ بتاريخ {1}] في الوقت المحدد. لذلك صدر الآن قرار الغرامة هذا – مع رسوم إضافية.', uk: 'Попереджувальний штраф (Verwarnungsgeld)[ від {1}] не було сплачено вчасно. Тому тепер надійшла ця постанова про штраф – з додатковими зборами.', en: 'The warning fine (Verwarnungsgeld)[ of {1}] was not paid in time. That is why this fine notice now follows – with extra fees.' }],
  ['Z-UEBERWEISEN-KZ', /^(?:Bitte )?[Üü]berweisen Sie (?:bitte )?den (?:Gesamt)?[Bb]etrag(?: von (⟦\d+⟧))? unter (?:zwingender |genauer |vollständiger )?Angabe (?:des|der|Ihres|Ihrer) (?:Kassenzeichens|Aktenzeichens|Steuernummer|Kundennummer)(?: ([\w\/-]+))? auf\b.*$/, { de: 'Überweisen Sie den Betrag[ von {1}] auf das Konto im Brief und geben Sie unbedingt die Nummer an[: {2}].', tr: 'Tutarı[ ({1})] mektuptaki hesaba havale edin ve mutlaka numarayı belirtin[: {2}].', ar: 'حوّل المبلغ[ ({1})] إلى الحساب المذكور في الرسالة واذكر الرقم بالتأكيد[: {2}].', uk: "Перекажіть суму[ ({1})] на рахунок, вказаний у листі, і обов'язково вкажіть номер[: {2}].", en: 'Transfer the amount[ of {1}] to the account in the letter and be sure to state the reference number[: {2}].' }],
  ['R-OWI-EINSPRUCH', /^Dieser Bußgeldbescheid wird rechtskräftig(?: und vollstreckbar)?, wenn Sie nicht innerhalb von (?:zwei|2) Wochen nach (?:seiner )?Zustellung .*?Einspruch einlegen.*$/, { de: 'Sind Sie nicht einverstanden, können Sie Einspruch einlegen – innerhalb von zwei Wochen, nachdem der Bescheid angekommen ist. Sonst wird er endgültig und muss bezahlt werden.', tr: 'Katılmıyorsanız, karar size ulaştıktan sonra iki hafta içinde itiraz (Einspruch) edebilirsiniz. Aksi halde karar kesinleşir ve ödenmesi gerekir.', ar: 'إذا لم تكن موافقًا، يمكنك تقديم اعتراض (Einspruch) خلال أسبوعين من وصول القرار. وإلا يصبح نهائيًا ويجب دفعه.', uk: 'Якщо ви не згодні, можете подати заперечення (Einspruch) протягом двох тижнів після отримання рішення. Інакше воно стане остаточним і його треба буде сплатити.', en: 'If you disagree, you can object (Einspruch) within two weeks after the decision arrived. Otherwise it becomes final and must be paid.' }],
  ['R-NACHTEILIG', /^Bei (?:einem )?Einspruch kann (?:auch )?eine (?:für Sie )?(?:nachteiligere|ungünstigere) Entscheidung (?:ergehen|getroffen werden)[.]?$/, { de: 'Achtung: Nach einem Einspruch kann die Entscheidung auch schlechter für Sie ausfallen.', tr: 'Dikkat: İtirazdan sonra karar sizin için daha kötü de olabilir.', ar: 'تنبيه: بعد الاعتراض قد يكون القرار أسوأ بالنسبة لك.', uk: 'Увага: після заперечення рішення може бути й гіршим для вас.', en: 'Note: after an objection the decision may also turn out worse for you.' }],
  ['R-KLAGE', /^Gegen diese[ns]? (?:Bescheid|Entscheidung|Verfügung)\b[^.]*? (?:kann|können Sie) innerhalb eines Monats nach (?:seiner |ihrer |dessen )?(?:Bekanntgabe|Zustellung) Klage\b.*?(?:erhoben werden|erheben)[.]?$/, { de: 'Sind Sie nicht einverstanden, können Sie vor Gericht klagen – innerhalb eines Monats, nachdem der Brief angekommen ist. Welches Gericht, steht im Originalsatz.', tr: 'Katılmıyorsanız, mektup size ulaştıktan sonra bir ay içinde mahkemede dava açabilirsiniz. Hangi mahkeme olduğu orijinal cümlede yazıyor.', ar: 'إذا لم تكن موافقًا، يمكنك رفع دعوى أمام المحكمة خلال شهر من وصول الرسالة. اسم المحكمة مذكور في الجملة الأصلية.', uk: 'Якщо ви не згодні, можете подати позов до суду протягом місяця після отримання листа. Який суд – написано в оригінальному реченні.', en: 'If you disagree, you can take legal action in court within one month after the letter arrived. Which court is in the original sentence.' }],
  ['B-VERLAENGERT', /^Auf Ihren Antrag vom (⟦\d+⟧) (?:hin )?wird Ihre (\S+)[^.]*? bis (?:zum )?(⟦\d+⟧) verlängert[.]?$/, { de: 'Ihr Antrag vom {1} ist genehmigt: Ihre {2} gilt jetzt bis {3}.', tr: '{1} tarihli başvurunuz kabul edildi: {2} belgeniz artık {3} tarihine kadar geçerli.', ar: 'تمت الموافقة على طلبك المقدم في {1}: أصبح {2} الخاص بك ساريًا حتى {3}.', uk: 'Вашу заяву від {1} схвалено: ваш документ {2} тепер дійсний до {3}.', en: 'Your application of {1} has been approved: your {2} is now valid until {3}.' }],
  ['B-ARBEIT', /^Die (?:Ausübung einer )?Erwerbstätigkeit ist (?:uneingeschränkt|ohne Einschränkungen?) (?:gestattet|erlaubt)[.]?$/, { de: 'Sie dürfen ohne Einschränkung arbeiten.', tr: 'Kısıtlama olmadan çalışabilirsiniz.', ar: 'يحق لك العمل دون قيود.', uk: 'Ви можете працювати без обмежень.', en: 'You may work without restrictions.' }],
  ['AB-BEREIT', /^Ihr\b.*?\bliegt (?:ab (?:dem )?(⟦\d+⟧) |ab sofort )?.*?zur (?:persönlichen )?(?:Abholung|Aushändigung) bereit[.]?$/, { de: 'Ihr Dokument ist fertig und liegt zum Abholen bereit[ – ab {1}].', tr: 'Belgeniz hazır ve teslim alınabilir[ – {1} tarihinden itibaren].', ar: 'مستندك جاهز ويمكن استلامه[ – اعتبارًا من {1}].', uk: 'Ваш документ готовий, його можна забрати[ – з {1}].', en: 'Your document is ready for collection[ – from {1}].' }],
  ['AB-PIN', /^Der PIN-Brief wurde Ihnen (?:bereits )?.*?(?:zugesandt|zugeschickt|verschickt)[.]?$/, { de: 'Den Brief mit Ihrer PIN hat man Ihnen schon separat geschickt.', tr: 'PIN mektubunuz size ayrıca gönderildi.', ar: 'أُرسلت إليك رسالة الرقم السري (PIN) بشكل منفصل.', uk: 'Лист із PIN-кодом вам уже надіслали окремо.', en: 'The letter with your PIN has already been sent to you separately.' }],
  ['AB-PIN-VORHER', /^Vor der Abholung sollten Sie den PIN-Brief .*?erhalten haben\b.*$/, { de: 'Bevor Sie das Dokument abholen, sollten Sie den Brief mit Ihrer PIN bekommen haben.', tr: 'Belgeyi almadan önce PIN mektubunuzu almış olmalısınız.', ar: 'قبل استلام المستند، يجب أن تكون قد استلمت رسالة الرقم السري (PIN).', uk: 'Перш ніж забрати документ, ви маєте отримати лист із PIN-кодом.', en: 'Before collecting the document, you should have received the letter with your PIN.' }],
  ['E-RESERVIERT', /^Für (?:die Abholung|Sie|Ihre Vorsprache|Ihren Besuch) wurde (?:für Sie )?(?:folgender |ein )?(?:verbindlicher )?Termin reserviert:\s*(?:\w+, (?:den )?)?(⟦\d+⟧),? um (⟦\d+⟧),?\s*(.+?)[.]?$/, { de: 'Ihr Termin: {1} um {2}. Ort: {3}.', tr: 'Randevunuz: {1}, saat {2}. Yer: {3}.', ar: 'موعدك: {1} الساعة {2}. المكان: {3}.', uk: 'Ваша зустріч: {1} о {2}. Місце: {3}.', en: 'Your appointment: {1} at {2}. Place: {3}.' }],
  ['E-MITBRINGEN2', /^Bitte bringen Sie (?:zu (?:diesem|dem|Ihrem) \S+ |zur \S+ |zum \S+ )?(?:unbedingt |bitte |auch )?(?!folgende|Folgendes)(.+?) mit(?:, (?:damit|da|weil)\b[^.]*)?[.]?$/, MB],
  ['E-MITZUBRINGEN', /^Mitzubringen (?:sind|ist):?\s*(.+?)[.]?$/, MB],
  ['E-ERSCHEINEN', /^Bitte erscheinen Sie (?:zur [^.]*? )?am (?:\w+, (?:den )?)?(⟦\d+⟧),? um (⟦\d+⟧)(?: (?:in|im) (.+?))?[.]?$/, { de: 'Bitte kommen Sie am {1} um {2}[ hierhin: {3}].', tr: 'Lütfen {1} günü saat {2} gelin[ – yer: {3}].', ar: 'يرجى الحضور في {1} الساعة {2}[ إلى: {3}].', uk: 'Будь ласка, приходьте {1} о {2}[ сюди: {3}].', en: 'Please come on {1} at {2}[ to: {3}].' }],
  ['E-ABSAGEN', /^(?:Sollten|Können) Sie den Termin nicht wahrnehmen(?: können)?, (?:sagen Sie (?:diesen|ihn) bitte|bitten wir Sie, (?:diesen|ihn))[^.]*?ab(?:zusagen)?[.]?$/, { de: 'Können Sie nicht kommen? Sagen Sie den Termin vorher ab – Frist und Weg stehen im Originalsatz.', tr: 'Gelemiyor musunuz? Randevuyu önceden iptal edin – süre ve yol orijinal cümlede yazıyor.', ar: 'لا تستطيع الحضور؟ ألغِ الموعد مسبقًا – المهلة والطريقة مذكورتان في الجملة الأصلية.', uk: 'Не можете прийти? Скасуйте зустріч заздалегідь – строк і спосіб вказано в оригінальному реченні.', en: "Can't come? Cancel the appointment in advance – the deadline and how are in the original sentence." }],
  ['AB-VOLLMACHT1', /^(?:Eine )?(?:Aushändigung|Abholung|Übergabe) (?:an|durch) (?:bevollmächtigte (?:Dritte|Personen)|eine bevollmächtigte Person|Dritte) ist nur mit (?:einer )?schriftlicher? Vollmacht.*möglich[.]?$/, { de: 'Eine andere Person darf es nur mit Ihrer schriftlichen Vollmacht abholen – weitere Bedingungen im Originalsatz.', tr: 'Başka biri ancak sizin yazılı vekaletnamenizle teslim alabilir – diğer şartlar orijinal cümlede.', ar: 'يمكن لشخص آخر استلامه فقط بتفويض خطي منك – الشروط الأخرى في الجملة الأصلية.', uk: 'Інша особа може отримати документ лише з вашою письмовою довіреністю – інші умови в оригінальному реченні.', en: 'Someone else may only collect it with your written authorisation – further conditions are in the original sentence.' }],
  ['AB-VOLLMACHT2', /^Sollten Sie (?:den|das|die) \S+ nicht persönlich abholen können, kann eine (?:von Ihnen )?(?:schriftlich )?bevollmächtigte Person (?:das|den|die) \S+ (?:entgegennehmen|abholen)[.]?$/, { de: 'Können Sie nicht selbst kommen, darf eine Person mit Ihrer schriftlichen Vollmacht es abholen.', tr: 'Kendiniz gelemiyorsanız, yazılı vekaletnamenizi taşıyan biri teslim alabilir.', ar: 'إذا لم تستطع الحضور بنفسك، يمكن لشخص يحمل تفويضًا خطيًا منك استلامه.', uk: 'Якщо ви не можете прийти самі, документ може забрати особа з вашою письмовою довіреністю.', en: "If you can't come yourself, a person with your written authorisation may collect it." }],
  ['AB-VOLLMACHT3', /^Die bevollmächtigte Person muss sich .*?(?:Ausweis\w*|ausweisen).*?[Vv]ollmacht vorlegen[.]?$/, { de: 'Diese Person muss ihren eigenen Ausweis und Ihre ausgefüllte Vollmacht zeigen.', tr: 'Bu kişi kendi kimliğini ve sizin doldurduğunuz vekaletnameyi göstermelidir.', ar: 'يجب على هذا الشخص إظهار بطاقة هويته وتفويضك المملوء.', uk: 'Ця особа має показати своє посвідчення і заповнену вами довіреність.', en: 'That person must show their own ID and your completed authorisation form.' }],
  ['AB-FRIST', /^Bitte holen Sie (?:Ihr|Ihren|Ihre|das|den|die) \S+ innerhalb (?:von )?[^.]*? ab[.]?$/, { de: 'Bitte holen Sie das Dokument rechtzeitig ab – die Frist steht oben.', tr: 'Lütfen belgeyi zamanında teslim alın – son tarih yukarıda yazıyor.', ar: 'يرجى استلام المستند في الوقت المحدد – المهلة مذكورة في الأعلى.', uk: 'Будь ласка, заберіть документ вчасно – строк вказано вище.', en: 'Please collect the document in time – the deadline is shown above.' }],
  ['AB-EID', /^(?:Hinweis zur Online-Ausweisfunktion \(eID\):\s*)?Die Online-Ausweisfunktion ist bei allen Personalausweisen (?:gesetzlich )?eingeschaltet[.]?$/, { de: 'Die Online-Funktion (eID) ist bei jedem Personalausweis eingeschaltet.', tr: 'Çevrimiçi kimlik işlevi (eID) her kimlik kartında açıktır.', ar: 'وظيفة الهوية الإلكترونية (eID) مفعّلة في كل بطاقة هوية.', uk: 'Онлайн-функція (eID) увімкнена в кожному посвідченні особи.', en: 'The online ID function (eID) is switched on for every ID card.' }],
  ['G-UNTERSTUETZEN', /^Bei Fragen [^.]*?(?:unterstützen wir Sie|helfen wir Ihnen) gerne?( vor Ort)?[.]?$/, { de: 'Bei Fragen hilft Ihnen das Amt gern[{1?} vor Ort].', tr: 'Sorularınız olursa kurum size[{1?} yerinde] yardımcı olur.', ar: 'إذا كانت لديك أسئلة، تساعدك الجهة بكل سرور[{1?} في المكتب].', uk: 'Якщо є питання, установа охоче допоможе[{1?} на місці].', en: 'If you have questions, the office will gladly help you[{1?} in person].' }],
  ['T-BUCHUNG', /^Eine vorherige Terminbuchung ist (?:zwingend |unbedingt )?erforderlich[.]?$/, { de: 'Sie müssen vorher einen Termin buchen.', tr: 'Önceden randevu almanız gerekiyor.', ar: 'يجب عليك حجز موعد مسبقًا.', uk: 'Потрібно заздалегідь записатися.', en: 'You must book an appointment in advance.' }],
  ['T-BUCHUNG2', /^Eine vorherige Terminbuchung ist \S[^.]*? erforderlich[.]?$/, { de: 'Zu bestimmten Zeiten müssen Sie vorher einen Termin buchen – welche, steht im Originalsatz.', tr: 'Belirli saatlerde önceden randevu almanız gerekiyor – hangileri olduğu orijinal cümlede.', ar: 'في أوقات معينة يجب حجز موعد مسبقًا – الأوقات مذكورة في الجملة الأصلية.', uk: 'У певний час потрібно заздалегідь записатися – коли саме, написано в оригінальному реченні.', en: 'At certain times you must book an appointment in advance – which ones is in the original sentence.' }],
  ['I-EINGANG', /^Wir bestätigen (?:Ihnen )?(?:hiermit )?den (rechtzeitigen )?Eingang Ihres Antrags\b.*?(?: am (⟦\d+⟧))?[.]?$/, { de: 'Das Amt bestätigt: Ihr Antrag ist[{1?} rechtzeitig] angekommen[ – am {2}].', tr: 'Kurum onaylıyor: Başvurunuz[{1?} zamanında] ulaştı[ – {2} tarihinde].', ar: 'تؤكد الجهة: وصل طلبك[{1?} في الوقت المحدد][ – بتاريخ {2}].', uk: 'Установа підтверджує: вашу заяву отримано[{1?} вчасно][ – {2}].', en: 'The office confirms: your application arrived[{1?} in time][ – on {2}].' }],
  ['I-FIKTION', /^Da Ihr (?:bisheriger )?Aufenthaltstitel am (⟦\d+⟧) abläuft\b.*?(?:als fortbestehend|fort)\b.*$/, { de: 'Ihr bisheriger Aufenthaltstitel läuft am {1} ab, gilt aber weiter, bis das Amt über Ihren Antrag entschieden hat.', tr: 'Mevcut oturum izniniz {1} tarihinde sona eriyor, ancak kurum başvurunuz hakkında karar verene kadar geçerli olmaya devam ediyor.', ar: 'تنتهي صلاحية تصريح إقامتك الحالي في {1}، لكنه يبقى ساريًا حتى تبتّ الجهة في طلبك.', uk: 'Ваш нинішній дозвіл на проживання спливає {1}, але залишається чинним, доки установа не ухвалить рішення щодо вашої заяви.', en: 'Your current residence title expires on {1}, but stays valid until the office decides on your application.' }],
  ['I-NEBENBEST', /^(?:Sämtliche|Alle) bisherigen Nebenbestimmungen\b.*?gelten (?:unverändert )?(?:fort|weiter)[.]?$/, { de: 'Alle bisherigen Regeln und Erlaubnisse, zum Beispiel zum Arbeiten, gelten weiter wie bisher.', tr: 'Önceki tüm kurallar ve izinler, örneğin çalışma izni, aynen geçerli olmaya devam ediyor.', ar: 'تبقى جميع الشروط والأذونات السابقة، مثل إذن العمل، سارية كما كانت.', uk: 'Усі попередні умови й дозволи, наприклад на роботу, діють і далі без змін.', en: 'All previous conditions and permissions, e.g. to work, continue to apply as before.' }],
  ['I-FIKTIONSBESCH', /^.*?stellen wir Ihnen eine Fiktionsbescheinigung\b.*?aus[.]?$/, { de: 'Das Amt stellt Ihnen eine Fiktionsbescheinigung aus – ein Papier, das zeigt, dass Ihr Aufenthalt weiter erlaubt ist. Sie können es zum Beispiel beim Arbeitgeber oder bei Behörden zeigen.', tr: 'Kurum size bir Fiktionsbescheinigung düzenliyor – oturumunuzun hâlâ geçerli olduğunu gösteren bir belge. Bunu örneğin işverene veya resmi kurumlara gösterebilirsiniz.', ar: 'تصدر لك الجهة شهادة استمرار (Fiktionsbescheinigung) – وثيقة تثبت أن إقامتك ما زالت مسموحة. يمكنك إظهارها مثلًا لصاحب العمل أو للجهات الرسمية.', uk: 'Установа видає вам Fiktionsbescheinigung – документ, який підтверджує, що ваше перебування й далі дозволене. Його можна показувати, наприклад, роботодавцю чи в установах.', en: 'The office issues you a Fiktionsbescheinigung – a paper showing that your stay is still allowed. You can show it e.g. to your employer or to authorities.' }],
  ['G-GEBUEHR', /^Die Gebühr (?:hierfür |dafür )?beträgt (⟦\d+⟧)[.]?$/, { de: 'Das kostet {1}.', tr: 'Ücreti {1}.', ar: 'الرسوم: {1}.', uk: 'Це коштує {1}.', en: 'The fee is {1}.' }],
  ['I-NICHTERSATZ', /^Dieses Schreiben ersetzt nicht die (?:amtliche )?Fiktionsbescheinigung\b.*Wiedereinreise.*$/, { de: 'Wichtig: Dieser Brief ist nicht die Fiktionsbescheinigung selbst. Mit diesem Brief allein dürfen Sie nach einer Auslandsreise nicht wieder einreisen.', tr: 'Önemli: Bu mektup Fiktionsbescheinigung’un kendisi değildir. Yalnızca bu mektupla yurt dışı seyahatinden sonra Almanya’ya yeniden giremezsiniz.', ar: 'مهم: هذه الرسالة ليست شهادة الاستمرار (Fiktionsbescheinigung) نفسها. لا يحق لك بهذه الرسالة وحدها العودة إلى ألمانيا بعد السفر إلى الخارج.', uk: 'Важливо: цей лист – не сама Fiktionsbescheinigung. Лише з цим листом ви не зможете повернутися до Німеччини після поїздки за кордон.', en: 'Important: this letter is not the Fiktionsbescheinigung itself. With this letter alone you may not re-enter Germany after a trip abroad.' }],
  ['I-ANMELDUNG', /^Hiermit wird (?:amtlich )?bestätigt, dass Sie (?:Ihre Anmeldung|sich)\b.*?(?:vorgenommen haben|angemeldet haben)[.]?$/, { de: 'Das Amt bestätigt: Sie sind richtig angemeldet.', tr: 'Kurum onaylıyor: İkamet kaydınız usulüne uygun yapıldı.', ar: 'تؤكد الجهة: تم تسجيل سكنك بشكل صحيح.', uk: 'Установа підтверджує: вашу реєстрацію місця проживання оформлено правильно.', en: 'The office confirms: your registration of address is done correctly.' }],
  ['I-DATEN', /^Die (?:nachstehend|nachfolgend|unten|folgend) aufgeführten Daten wurden\b.*?gespeichert[.]?$/, { de: 'Diese Daten hat das Amt gespeichert:', tr: 'Kurumun kaydettiği bilgiler şunlar:', ar: 'هذه هي البيانات التي حفظتها الجهة:', uk: 'Ці дані установа зберегла:', en: 'The office has stored these details:' }],
  ['I-GEBUEHRENFREI', /^Die (?:Ausstellung|Bearbeitung|Erteilung)\b[^.]*? ist (?:gebührenfrei|kostenfrei|kostenlos)[.]?$/, { de: 'Das kostet nichts.', tr: 'Bunun için ücret alınmıyor.', ar: 'هذا مجاني.', uk: 'Це безкоштовно.', en: 'This is free of charge.' }],
  ['I-AUFBEWAHREN', /^Bitte bewahren Sie (?:diese[ns]?|das|den|die) \S+ (?:sorgfältig |gut )?auf( und prüfen Sie (?:die Richtigkeit (?:sämtlicher|aller|der) Angaben|alle Angaben))?[.]?$/, { de: 'Bitte heben Sie das Schreiben gut auf[{1?} und prüfen Sie, ob alle Angaben stimmen].', tr: 'Lütfen bu yazıyı iyi saklayın[{1?} ve tüm bilgilerin doğru olup olmadığını kontrol edin].', ar: 'يرجى الاحتفاظ بهذه الرسالة جيدًا[{1?} والتحقق من صحة جميع البيانات].', uk: 'Будь ласка, збережіть цей лист[{1?} і перевірте, чи всі дані правильні].', en: 'Please keep this letter safe[{1?} and check that all details are correct].' }],
  ['I-UNSTIMMIG', /^(?:Unstimmigkeiten|Fehler|Abweichungen) (?:melden|teilen) Sie (?:uns )?bitte (?:unverzüglich|umgehend|sofort)\b.*?(?:mit)?[.]?$/, { de: 'Ist etwas falsch? Melden Sie es sofort beim Amt.', tr: 'Bir yanlışlık mı var? Hemen kuruma bildirin.', ar: 'هل هناك خطأ؟ أبلغ الجهة فورًا.', uk: 'Щось неправильно? Негайно повідомте установу.', en: 'Is something wrong? Tell the office right away.' }],
  ['I-DATENWIDERSPRUCH', /^Sie haben das Recht, (?:bestimmten )?(?:Daten)?[Üü]bermittlungen\b.*?( kostenfrei| kostenlos| gebührenfrei)? zu widersprechen[.]?$/, { de: 'Sie können[{1?} kostenlos] verbieten, dass das Amt bestimmte Daten weitergibt – an wen, steht im Originalsatz.', tr: 'Kurumun bazı bilgilerinizi başkalarına iletmesini[{1?} ücretsiz olarak] yasaklayabilirsiniz – kime olduğu orijinal cümlede yazıyor.', ar: 'يمكنك[{1?} مجانًا] منع الجهة من نقل بعض بياناتك – الجهات المعنية مذكورة في الجملة الأصلية.', uk: 'Ви можете[{1?} безкоштовно] заборонити установі передавати певні дані – кому саме, написано в оригінальному реченні.', en: 'You can[{1?} free of charge] forbid the office from passing on certain data – to whom is in the original sentence.' }]
);
// Runde 3: Standesamt, Bauamt, Grundbesitzabgaben, Kfz-Zulassung, Kfz-Steuer, Kindergeld – allgemein formuliert
const OHNE_UEBERWEISEN = { de: 'Sie müssen nichts überweisen.', tr: 'Bir şey havale etmeniz gerekmiyor.', ar: 'لا يلزمك تحويل أي شيء.', uk: 'Вам нічого не потрібно переказувати.', en: "You don't need to transfer anything." };
MUSTER.push(
  ['S-GEPRUEFT', /^Die von Ihnen am (⟦\d+⟧) angemeldete Eheschließung wurde .*?geprüft[.]?$/, { de: 'Das Standesamt hat Ihre Anmeldung zur Heirat vom {1} geprüft.', tr: 'Nüfus dairesi (Standesamt) {1} tarihli evlilik başvurunuzu inceledi.', ar: 'راجع مكتب الأحوال المدنية (Standesamt) تسجيل زواجكما بتاريخ {1}.', uk: 'РАЦС (Standesamt) перевірив вашу заяву про шлюб від {1}.', en: 'The registry office (Standesamt) has checked your marriage registration of {1}.' }],
  ['S-KEINHINDERNIS', /^Ehehindernisse\b.*?wurden nicht festgestellt[.]?$/, { de: 'Es spricht nichts gegen Ihre Heirat.', tr: 'Evlenmenize engel bir durum yok.', ar: 'لا يوجد ما يمنع زواجكما.', uk: 'Перешкод для вашого шлюбу немає.', en: 'Nothing stands in the way of your marriage.' }],
  ['S-VERBINDLICH', /^Die Anmeldung (?:der Eheschließung )?ist .*?für die Dauer von sechs Monaten verbindlich[.]?$/, { de: 'Die Anmeldung gilt sechs Monate lang.', tr: 'Başvuru altı ay boyunca geçerlidir.', ar: 'التسجيل ساري لمدة ستة أشهر.', uk: 'Заява дійсна шість місяців.', en: 'The registration is valid for six months.' }],
  ['E-BESTAETIGT', /^Hiermit bestätigen wir Ihren (?:vereinbarten )?\S*[Tt]ermin am (?:\w+, (?:den )?)?(⟦\d+⟧) um (⟦\d+⟧)(?: ((?:im|in der|in) .+?))?[.]?$/, { de: 'Ihr Termin ist bestätigt: {1} um {2}[ – {3}].', tr: 'Randevunuz onaylandı: {1}, saat {2}[ – yer: {3}].', ar: 'تم تأكيد موعدك: {1} الساعة {2}[ – المكان: {3}].', uk: 'Вашу зустріч підтверджено: {1} о {2}[ – місце: {3}].', en: 'Your appointment is confirmed: {1} at {2}[ – place: {3}].' }],
  ['E-EINFINDEN', /^Bitte finden Sie sich (?:[^.]*? )?spätestens (\d+) Minuten vor (?:Beginn|Terminbeginn|dem Termin)\b[^.]*?(?: unter Vorlage (?:gültiger |aktueller |Ihrer |Ihres )?(.+?))? ein[.]?$/, { de: 'Bitte seien Sie spätestens {1} Minuten vorher da[ und bringen Sie mit: {2}].', tr: 'Lütfen en geç {1} dakika önce orada olun[ ve yanınıza alın: {2}].', ar: 'يرجى الحضور قبل الموعد بـ {1} دقيقة على الأقل[ وإحضار: {2}].', uk: 'Будь ласка, будьте на місці щонайменше за {1} хвилин[ і візьміть із собою: {2}].', en: 'Please be there at least {1} minutes early[ and bring: {2}].' }],
  ['S-NAME', /^(?:Ihre )?Absichtserklärung zur Bestimmung eines gemeinsamen Ehenamens\b.*$/, { de: 'Ihr gemeinsamer Familienname wird bei der Trauung offiziell eingetragen.', tr: 'Ortak soyadınız nikâhta resmî olarak kaydedilecek.', ar: 'سيُسجَّل اسم العائلة المشترك رسميًا عند عقد الزواج.', uk: 'Ваше спільне прізвище офіційно запишуть під час реєстрації шлюбу.', en: 'Your shared family name will be officially recorded at the wedding.' }],
  ['E-AENDERUNGEN-VOR', /^Bitte teilen Sie uns (?:etwaige |eventuelle )?Änderungen\b.*?bis spätestens .*? vor dem Termin\b.*?mit[.]?$/, { de: 'Ändert sich etwas, teilen Sie es bitte rechtzeitig vor dem Termin schriftlich mit – die genaue Frist steht im Originalsatz.', tr: 'Bir şey değişirse, lütfen randevudan yeterince önce yazılı olarak bildirin – kesin süre orijinal cümlede yazıyor.', ar: 'إذا تغيّر شيء، يرجى الإبلاغ كتابيًا قبل الموعد بوقت كافٍ – المهلة الدقيقة في الجملة الأصلية.', uk: 'Якщо щось зміниться, повідомте письмово заздалегідь до зустрічі – точний строк в оригінальному реченні.', en: 'If anything changes, tell them in writing well before the appointment – the exact deadline is in the original sentence.' }],
  ['B-BAUGENEHMIGUNG', /^Auf Ihren Bauantrag vom (⟦\d+⟧) wird Ihnen .*?die Baugenehmigung\b.*?erteilt[.]?$/, { de: 'Ihr Bauantrag vom {1} ist genehmigt: Sie dürfen bauen – so wie in den genehmigten Plänen.', tr: '{1} tarihli yapı ruhsatı başvurunuz kabul edildi: Onaylanan planlara uygun olarak inşa edebilirsiniz.', ar: 'تمت الموافقة على طلب البناء المقدم في {1}: يمكنك البناء وفق المخططات المعتمدة.', uk: 'Вашу заяву на будівництво від {1} схвалено: можна будувати згідно з погодженими планами.', en: 'Your building application of {1} is approved: you may build as shown in the approved plans.' }],
  ['H-AUFLAGEN', /^(?:Nebenbestimmungen(?: und Auflagen)?|Auflagen(?: und Bedingungen)?):?$/, { de: 'Bedingungen, die Sie einhalten müssen:', tr: 'Uymanız gereken şartlar:', ar: 'شروط يجب عليك الالتزام بها:', uk: 'Умови, яких треба дотримуватися:', en: 'Conditions you must follow:' }],
  ['B-ERLISCHT', /^(?:Diese|Die) Baugenehmigung erlischt, wenn innerhalb von .*$/, { de: 'Wichtig: Die Genehmigung gilt nicht unbegrenzt. Beginnen Sie rechtzeitig mit dem Bau und unterbrechen Sie ihn nicht zu lange – die Zeiten stehen im Originalsatz.', tr: 'Önemli: Ruhsat süresiz değildir. İnşaata zamanında başlayın ve uzun süre ara vermeyin – süreler orijinal cümlede yazıyor.', ar: 'مهم: الترخيص ليس بلا حدود. ابدأ البناء في الوقت المناسب ولا توقفه مدة طويلة – المدد مذكورة في الجملة الأصلية.', uk: 'Важливо: дозвіл діє не безстроково. Починайте будівництво вчасно і не переривайте його надовго – строки в оригінальному реченні.', en: 'Important: the permit does not last forever. Start building in time and do not pause too long – the periods are in the original sentence.' }],
  ['G-GESONDERT', /^Über die (?:fällige )?(?:Verwaltungs)?[Gg]ebühr(?:en)? in Höhe von (⟦\d+⟧) ergeht ein gesonderter (?:Kosten|Gebühren)bescheid[.]?$/, { de: 'Für die Gebühr von {1} bekommen Sie einen eigenen Bescheid – erst dann bezahlen.', tr: '{1} tutarındaki ücret için ayrı bir karar gelecek – ancak o zaman ödeyin.', ar: 'ستصلك عن الرسوم البالغة {1} رسالة قرار منفصلة – ادفع عندها فقط.', uk: 'Щодо збору {1} ви отримаєте окреме рішення – платіть лише тоді.', en: 'You will get a separate notice for the fee of {1} – pay only then.' }],
  ['F-FESTGESETZT', /^.*?werden\b.*?(?:die )?(?:Grundbesitzabgaben|Grundsteuer\w*|Abgaben|Gebühren) für das (?:Jahr|Kalenderjahr) (\d{4}) (?:wie folgt )?festgesetzt[.:]?$/, { de: 'Hier legt das Amt fest, was Sie für das Jahr {1} zahlen müssen – siehe Tabelle.', tr: 'Kurum burada {1} yılı için ne ödemeniz gerektiğini belirliyor – tabloya bakın.', ar: 'تحدد الجهة هنا ما يجب عليك دفعه لعام {1} – انظر الجدول.', uk: 'Тут установа визначає, скільки ви маєте заплатити за {1} рік, – див. таблицю.', en: 'Here the office sets what you must pay for the year {1} – see the table.' }],
  ['F-DAUERBESCHEID', /^Dieser Bescheid gilt (?:zugleich |auch )?als Dauerbescheid\b.*$/, { de: 'Der Bescheid gilt auch für die nächsten Jahre, bis ein neuer kommt.', tr: 'Bu karar, yenisi gelene kadar sonraki yıllar için de geçerlidir.', ar: 'يسري هذا القرار أيضًا على السنوات القادمة حتى يصدر قرار جديد.', uk: 'Рішення діє й на наступні роки, доки не надійде нове.', en: 'The notice also applies to the following years until a new one comes.' }],
  ['Z-LASTSCHRIFT', /^Da\b.*?Lastschrift\w*\b.*?, werden die fälligen \S*[Bb]eträge(?: von (?:jeweils )?(⟦\d+⟧))? automatisch\b.*?(?:eingezogen|abgebucht)[.]?$/, { de: 'Das Geld[ – jeweils {1} –] wird automatisch von Ihrem Konto abgebucht. Sie müssen nichts überweisen.', tr: 'Para[ – her seferinde {1} –] otomatik olarak hesabınızdan çekilir. Bir şey havale etmeniz gerekmiyor.', ar: 'يُسحب المال[ – {1} في كل مرة –] تلقائيًا من حسابك. لا يلزمك تحويل أي شيء.', uk: 'Гроші[ – щоразу {1} –] автоматично списуються з вашого рахунку. Переказувати нічого не потрібно.', en: 'The money[ – {1} each time –] is taken from your account automatically. You don\'t need to transfer anything.' }],
  ['Z-VORABINFO', /^Der fällige (?:Jahres)?[Bb]etrag von (⟦\d+⟧) wird .*?Lastschrift\w*\b.*?(?:zum|am) (⟦\d+⟧) von Ihrem (?:Bank)?[Kk]onto abgebucht[.]?$/, { de: '{1} werden am {2} automatisch von Ihrem Konto abgebucht. Sie müssen nichts überweisen.', tr: '{1} tutarı {2} tarihinde otomatik olarak hesabınızdan çekilecek. Bir şey havale etmeniz gerekmiyor.', ar: 'سيُسحب مبلغ {1} تلقائيًا من حسابك في {2}. لا يلزمك تحويل أي شيء.', uk: '{1} буде автоматично списано з вашого рахунку {2}. Переказувати нічого не потрібно.', en: '{1} will be taken from your account automatically on {2}. You don\'t need to transfer anything.' }],
  ['Z-DECKUNG', /^Bitte sorgen Sie für (?:eine )?(?:ausreichende )?(?:Konto)?[Dd]eckung(?: (?:Ihres|auf Ihrem) Kontos?)?[.]?$/, { de: 'Achten Sie darauf, dass genug Geld auf dem Konto ist.', tr: 'Hesabınızda yeterli para olduğundan emin olun.', ar: 'تأكد من وجود رصيد كافٍ في حسابك.', uk: 'Подбайте, щоб на рахунку було достатньо грошей.', en: 'Make sure there is enough money in your account.' }],
  ['R-MESSBETRAG', /^Einwendungen gegen den (?:Grundsteuer)?[Mm]essbetrag\b.*?Finanzamt\b.*$/, { de: 'Ist der Messbetrag selbst falsch, wenden Sie sich an das Finanzamt – nicht an die Stadt.', tr: 'Vergi esas tutarı (Messbetrag) yanlışsa belediyeye değil, vergi dairesine başvurun.', ar: 'إذا كان مبلغ التقدير (Messbetrag) نفسه خاطئًا، فتوجّه إلى مصلحة الضرائب – لا إلى البلدية.', uk: 'Якщо неправильна сама базова сума (Messbetrag), звертайтеся до податкової, а не до міста.', en: 'If the base amount (Messbetrag) itself is wrong, contact the tax office – not the city.' }],
  ['K-KEINEVERSICHERUNG', /^Die bisherige \S*[Vv]ersicherung hat .*?angezeigt, dass für Ihr .*?Fahrzeug seit dem (⟦\d+⟧) kein\b.*?Versicherungsschutz mehr besteht[.]?$/, { de: 'Ihre Versicherung hat gemeldet: Ihr Fahrzeug ist seit {1} nicht mehr versichert.', tr: 'Sigortanız bildirdi: Aracınız {1} tarihinden beri sigortasız.', ar: 'أبلغت شركة التأمين: سيارتك غير مؤمّنة منذ {1}.', uk: 'Ваша страхова повідомила: ваше авто не застраховане з {1}.', en: 'Your insurer has reported: your vehicle has not been insured since {1}.' }],
  ['K-NICHTFAHREN', /^Ein nicht versichertes Fahrzeug darf .*?nicht in Betrieb genommen oder abgestellt werden[.]?$/, { de: 'Ohne Versicherung dürfen Sie das Fahrzeug nicht fahren und nicht auf öffentlichen Straßen abstellen.', tr: 'Sigorta olmadan aracı kullanamaz ve kamuya açık yollara park edemezsiniz.', ar: 'بدون تأمين لا يحق لك قيادة السيارة ولا ركنها في الطرق العامة.', uk: 'Без страховки не можна їздити на авто і залишати його на дорогах загального користування.', en: 'Without insurance you may not drive the vehicle or park it on public roads.' }],
  ['K-STRAFTAT', /^Ein Verstoß (?:dagegen )?(?:stellt eine Straftat dar|ist (?:eine )?Straftat|ist strafbar)[.]?$/, { de: 'Wer es trotzdem tut, macht sich strafbar.', tr: 'Buna rağmen yapan kişi suç işlemiş olur.', ar: 'من يفعل ذلك رغم ذلك يرتكب جريمة.', uk: 'Хто все одно це робить, чинить злочин.', en: 'Doing it anyway is a criminal offence.' }],
  ['K-EVB', /^Sie werden (?:hiermit )?aufgefordert, .*?spätestens bis (?:zum )?(⟦\d+⟧) .*?Versicherungsbestätigung\b.*?(?:übermitteln zu lassen|vorzulegen) oder das Fahrzeug (?:unverzüglich )?außer Betrieb zu setzen[.]?$/, { de: 'Bis {1}: Lassen Sie Ihre Versicherung eine neue Versicherungsbestätigung an die Zulassungsstelle schicken – oder melden Sie das Fahrzeug sofort ab.', tr: '{1} tarihine kadar: Sigortanızın tescil dairesine yeni bir sigorta onayı göndermesini sağlayın – ya da aracı hemen trafikten çekin.', ar: 'قبل {1}: اطلب من شركة التأمين إرسال تأكيد تأمين جديد إلى مكتب التسجيل – أو أوقف تسجيل السيارة فورًا.', uk: 'До {1}: попросіть страхову надіслати нове підтвердження страхування до реєстраційного органу – або негайно зніміть авто з реєстрації.', en: 'By {1}: have your insurer send a new insurance confirmation to the registration office – or deregister the vehicle immediately.' }],
  ['A-ZWANG', /^Kommen Sie dieser (?:Aufforderung|Anordnung) nicht (?:fristgerecht|rechtzeitig) nach,.*$/, { de: 'Tun Sie das nicht rechtzeitig, setzt das Amt Zwangsmaßnahmen durch – welche, steht im Originalsatz.', tr: 'Bunu zamanında yapmazsanız kurum zorlama tedbirleri uygular – hangileri olduğu orijinal cümlede yazıyor.', ar: 'إذا لم تفعل ذلك في الوقت المحدد، تتخذ الجهة إجراءات قسرية – التفاصيل في الجملة الأصلية.', uk: 'Якщо не зробити цього вчасно, установа застосує примусові заходи – які саме, написано в оригінальному реченні.', en: "If you don't do this in time, the office will enforce it – how is in the original sentence." }],
  ['G-SEPARAT', /^Für diese Amtshandlung wird .*?[Gg]ebühr\b.*?in Höhe von (⟦\d+⟧) erhoben \((?:Gebühren|Kosten)bescheid (?:separat|folgt)\)[.]?$/, { de: 'Dafür fällt eine Gebühr von {1} an. Dafür bekommen Sie einen eigenen Bescheid – erst dann bezahlen.', tr: 'Bunun için {1} ücret alınır. Bunun için ayrı bir karar gelecek – ancak o zaman ödeyin.', ar: 'يترتب على ذلك رسم قدره {1}. ستصلك له رسالة قرار منفصلة – ادفع عندها فقط.', uk: 'За це стягується збір {1}. На нього надійде окреме рішення – платіть лише тоді.', en: 'A fee of {1} is charged for this. You will get a separate notice for it – pay only then.' }],
  ['R-SOFORT', /^(?:Gemäß ⟦L\d+⟧ )?wird die sofortige Vollziehung\b.*?angeordnet; ein Widerspruch hat keine aufschiebende Wirkung[.]?$/i, { de: 'Wichtig: Die Anordnung gilt sofort. Auch wenn Sie Widerspruch einlegen, müssen Sie sie befolgen.', tr: 'Önemli: Talep hemen geçerlidir. İtiraz etseniz bile uymanız gerekir.', ar: 'مهم: الأمر نافذ فورًا. حتى إذا قدمت اعتراضًا يجب عليك الالتزام به.', uk: 'Важливо: вимога діє негайно. Навіть якщо ви подасте заперечення, її треба виконати.', en: 'Important: the order applies immediately. Even if you object, you must comply.' }],
  ['F-KFZSTEUER', /^Für das auf Sie zugelassene \S+ mit dem amtlichen Kennzeichen ([A-ZÄÖÜ]{1,3}-[A-Z]{1,2} ?\d{1,4}[EH]?) wird die (?:jährliche )?Kraftfahrzeugsteuer ab dem (⟦\d+⟧) .*?festgesetzt[.:]?$/, { de: 'Für Ihr Fahrzeug {1} wird ab {2} diese Kfz-Steuer festgelegt:', tr: '{1} plakalı aracınız için {2} tarihinden itibaren şu araç vergisi belirlendi:', ar: 'تُحدد لسيارتك {1} اعتبارًا من {2} ضريبة السيارة التالية:', uk: 'Для вашого авто {1} з {2} встановлено такий податок:', en: 'From {2} this vehicle tax is set for your vehicle {1}:' }],
  ['B-KINDERGELD', /^Auf Ihren Antrag vom (⟦\d+⟧) wird für Ihr Kind (.+?)(?: \((?:geboren am|geb\.) ⟦\d+⟧\))? Kindergeld\b.*?festgesetzt[.]?$/, { de: 'Ihr Antrag vom {1} ist genehmigt: Sie bekommen Kindergeld für {2}.', tr: '{1} tarihli başvurunuz kabul edildi: {2} için çocuk parası (Kindergeld) alacaksınız.', ar: 'تمت الموافقة على طلبك المقدم في {1}: ستحصل على إعانة الطفل (Kindergeld) لـ {2}.', uk: 'Вашу заяву від {1} схвалено: ви отримуватимете допомогу на дитину (Kindergeld) для {2}.', en: 'Your application of {1} is approved: you will get child benefit (Kindergeld) for {2}.' }],
  ['B-KG-BETRAG', /^Das Kindergeld beträgt (?:derzeit )?(?:einheitlich )?(⟦\d+⟧) (?:monatlich|im Monat|pro Monat) (?:je|pro) Kind[.]?$/, { de: 'Das Kindergeld ist {1} im Monat pro Kind.', tr: 'Çocuk parası çocuk başına aylık {1}.', ar: 'إعانة الطفل {1} شهريًا لكل طفل.', uk: 'Допомога на дитину становить {1} на місяць за кожну дитину.', en: 'Child benefit is {1} a month per child.' }],
  ['B-NACHZAHLUNG', /^Für (?:die )?(?:bereits )?(?:abgelaufenen|vergangenen) Monate\b.*?wird (?:ein|eine) Nachzahlung(?:sbetrag)? (?:in Höhe )?von (⟦\d+⟧) .*?überwiesen[.]?$/, { de: 'Für die vergangenen Monate bekommen Sie {1} nachgezahlt – das Geld kommt auf Ihr Konto.', tr: 'Geçmiş aylar için size {1} geriye dönük ödenecek – para hesabınıza yatırılacak.', ar: 'عن الأشهر الماضية ستحصل على {1} بأثر رجعي – يصل المال إلى حسابك.', uk: 'За минулі місяці вам доплатять {1} – гроші надійдуть на ваш рахунок.', en: 'For the past months you will receive {1} in back payment – the money goes to your account.' }],
  ['B-LAUFEND', /^Ab (\w+ \d{4}) erfolgt die laufende (?:monatliche )?Auszahlung\b.*$/, { de: 'Ab {1} kommt das Geld jeden Monat – an welchem Tag, steht im Originalsatz.', tr: '{1} itibarıyla para her ay gelir – hangi gün olduğu orijinal cümlede yazıyor.', ar: 'اعتبارًا من {1} يصل المال كل شهر – اليوم المحدد مذكور في الجملة الأصلية.', uk: 'З {1} гроші надходитимуть щомісяця – у який день, написано в оригінальному реченні.', en: 'From {1} the money comes every month – which day is in the original sentence.' }]
);
// Beitragsbescheid (Krankenkasse, Pflegeversicherung …): Ihr Beitrag wurde festgelegt
TYPES.beitragsbescheid = {
  label: 'Beitragsbescheid', replies: ['widerspruch'],
  de: { name: 'Beitragsbescheid: Ihr Beitrag wurde festgelegt', why: 'Eine Stelle hat festgelegt, wie viel Beitrag Sie ab jetzt zahlen – zum Beispiel die Krankenkasse oder das Jugendamt für die Kita. Meist ist er aus Ihrem Einkommen berechnet. Betrag laut Bescheid: {betrag}.', todo: ['Prüfen: Stimmt das Einkommen, mit dem gerechnet wurde?', 'Den neuen Beitrag pünktlich zahlen – oder prüfen, ob er abgebucht wird', 'Nicht einverstanden? Bis {wfrist} Widerspruch einlegen', 'Sinkt Ihr Einkommen deutlich, eine Anpassung beantragen (Nachweis mitschicken)'], ifNot: 'Zahlen Sie nicht, entstehen Beitragsschulden mit Säumniszuschlägen. Ohne Widerspruch bis zur Frist wird der Bescheid endgültig.', pay: 'Ja: {betrag}, so oft wie im Bescheid steht (meist monatlich).' },
  tr: { name: 'Prim kararı: Priminiz belirlendi', why: 'Bir kurum bundan sonra ne kadar katkı payı ödeyeceğinizi belirledi – örneğin sağlık sigortası veya kreş için gençlik dairesi. Genellikle gelirinize göre hesaplanır. Karardaki tutar: {betrag}.', todo: ['Kontrol edin: Hesaplamada kullanılan gelir doğru mu?', 'Yeni primi zamanında ödeyin – ya da otomatik çekilip çekilmediğini kontrol edin', 'Katılmıyor musunuz? {wfrist} tarihine kadar itiraz (Widerspruch) edin', 'Geliriniz belirgin şekilde düşerse, belge ekleyerek düzeltme talep edin'], ifNot: 'Ödemezseniz gecikme zammıyla birlikte prim borcu oluşur. Süre içinde itiraz etmezseniz karar kesinleşir.', pay: 'Evet: {betrag}, kararda yazdığı sıklıkta (genellikle aylık).' },
  ar: { name: 'قرار الاشتراك: تم تحديد اشتراكك', why: 'حدّدت جهة ما مقدار الاشتراك الذي تدفعه من الآن – مثل صندوق التأمين الصحي أو مكتب الشباب لرسوم الحضانة. وغالبًا يُحسب بحسب دخلك. المبلغ في القرار: {betrag}.', todo: ['تحقّق: هل الدخل الذي حُسب على أساسه صحيح؟', 'ادفع الاشتراك الجديد في موعده – أو تحقّق مما إذا كان يُسحب تلقائيًا', 'غير موافق؟ قدّم اعتراضًا (Widerspruch) قبل {wfrist}', 'إذا انخفض دخلك بشكل واضح، اطلب تعديل الاشتراك مع إرفاق إثبات'], ifNot: 'إذا لم تدفع تتراكم ديون اشتراكات مع غرامات تأخير. وبدون اعتراض خلال المهلة يصبح القرار نهائيًا.', pay: 'نعم: {betrag}، بالوتيرة المذكورة في القرار (غالبًا شهريًا).' },
  uk: { name: 'Рішення про внески: ваш внесок визначено', why: 'Установа визначила, скільки внеску ви тепер сплачуватимете, – наприклад, лікарняна каса або служба у справах молоді за дитсадок. Зазвичай його розраховують за доходом. Сума в рішенні: {betrag}.', todo: ['Перевірте: чи правильний дохід, з якого рахували?', 'Сплачуйте новий внесок вчасно – або перевірте, чи його списують автоматично', 'Не згодні? Подайте заперечення (Widerspruch) до {wfrist}', 'Якщо дохід помітно знизився, попросіть перерахунок (додайте підтвердження)'], ifNot: 'Якщо не платити, виникне борг із пенею. Без заперечення до кінця строку рішення стане остаточним.', pay: 'Так: {betrag}, так часто, як вказано в рішенні (зазвичай щомісяця).' },
  en: { name: 'Contribution notice: your contribution has been set', why: 'An office has set how much you pay from now on – e.g. the health insurance fund, or the youth office for childcare. It is usually based on your income. Amount in the notice: {betrag}.', todo: ['Check: is the income used for the calculation correct?', 'Pay the new contribution on time – or check whether it is debited automatically', 'Disagree? Object (Widerspruch) by {wfrist}', 'If your income drops clearly, ask for an adjustment (send proof)'], ifNot: "If you don't pay, contribution debts with late fees build up. Without an objection by the deadline the notice becomes final.", pay: 'Yes: {betrag}, as often as the notice says (usually monthly).' }
};
// Gerichtlicher Mahnbescheid (Amtsgericht, Mahngericht)
TYPES.mahnbescheid = {
  label: 'Mahnbescheid vom Gericht', replies: [],
  de: { name: 'Mahnbescheid: Jemand verlangt über das Gericht Geld von Ihnen', why: 'Eine Firma oder Person behauptet, dass Sie ihr Geld schulden, und hat beim Gericht einen Mahnbescheid beantragt. Das Gericht hat NICHT geprüft, ob die Forderung stimmt. Betrag: {betrag}.', todo: ['Sofort prüfen: Kennen Sie die Forderung? Stimmt der Betrag?', 'Stimmt sie: bis {frist} an die Antragstellerin zahlen – nicht an das Gericht', 'Stimmt sie nicht oder nur teilweise: bis {frist} beim Gericht Widerspruch einlegen (Vordruck liegt meist bei)', 'Den gelben Umschlag aufheben – darauf steht, wann zugestellt wurde', 'Bei Unsicherheit schnell Rat holen (Verbraucherzentrale, Schuldnerberatung, Anwalt)'], ifNot: 'Tun Sie nichts, kann die Antragstellerin einen Vollstreckungsbescheid beantragen. Danach kann sie Ihr Konto oder Ihren Lohn pfänden lassen.', pay: 'Nur wenn die Forderung stimmt: {betrag} an die Antragstellerin, nicht an das Gericht.' },
  tr: { name: 'Mahkeme ödeme emri (Mahnbescheid): Biri mahkeme aracılığıyla sizden para istiyor', why: 'Bir firma veya kişi ona borçlu olduğunuzu iddia ediyor ve mahkemeden ödeme emri istedi. Mahkeme alacağın doğru olup olmadığını KONTROL ETMEDİ. Tutar: {betrag}.', todo: ['Hemen kontrol edin: Bu alacağı biliyor musunuz? Tutar doğru mu?', 'Doğruysa: {frist} tarihine kadar talep edene ödeyin – mahkemeye değil', 'Doğru değilse veya kısmen doğruysa: {frist} tarihine kadar mahkemeye itiraz (Widerspruch) edin (form genellikle ektedir)', 'Sarı zarfı saklayın – üzerinde tebliğ tarihi yazar', 'Emin değilseniz hemen danışın (tüketici merkezi, borç danışmanlığı, avukat)'], ifNot: 'Hiçbir şey yapmazsanız talep eden bir icra kararı (Vollstreckungsbescheid) isteyebilir. Ardından hesabınıza veya maaşınıza haciz konulabilir.', pay: 'Yalnızca alacak doğruysa: {betrag} talep edene, mahkemeye değil.' },
  ar: { name: 'أمر أداء من المحكمة (Mahnbescheid): شخص يطالبك بمال عبر المحكمة', why: 'تدّعي شركة أو شخص أنك مدين له بالمال، وطلب من المحكمة أمر أداء. المحكمة لم تتحقق من صحة المطالبة. المبلغ: {betrag}.', todo: ['تحقّق فورًا: هل تعرف هذه المطالبة؟ هل المبلغ صحيح؟', 'إذا كانت صحيحة: ادفع قبل {frist} إلى صاحب الطلب – لا إلى المحكمة', 'إذا لم تكن صحيحة أو صحيحة جزئيًا: قدّم اعتراضًا (Widerspruch) لدى المحكمة قبل {frist} (الاستمارة مرفقة غالبًا)', 'احتفظ بالمغلف الأصفر – عليه تاريخ التسليم', 'إذا لم تكن متأكدًا اطلب المشورة بسرعة (مركز حماية المستهلك، استشارة الديون، محامٍ)'], ifNot: 'إذا لم تفعل شيئًا، يمكن لصاحب الطلب أن يطلب قرار تنفيذ (Vollstreckungsbescheid). بعدها يمكنه الحجز على حسابك أو راتبك.', pay: 'فقط إذا كانت المطالبة صحيحة: {betrag} إلى صاحب الطلب، لا إلى المحكمة.' },
  uk: { name: 'Судовий наказ про сплату (Mahnbescheid): хтось вимагає від вас гроші через суд', why: 'Фірма або особа стверджує, що ви їй винні гроші, і подала до суду заяву про наказ. Суд НЕ перевіряв, чи вимога правильна. Сума: {betrag}.', todo: ['Негайно перевірте: чи знаєте ви цю вимогу? Чи правильна сума?', 'Якщо правильна: до {frist} заплатіть заявнику – не суду', 'Якщо неправильна або частково: до {frist} подайте до суду заперечення (Widerspruch) (бланк зазвичай додано)', 'Збережіть жовтий конверт – на ньому дата вручення', 'Якщо не впевнені, швидко зверніться по пораду (центр захисту споживачів, боргова консультація, адвокат)'], ifNot: 'Якщо нічого не робити, заявник може отримати виконавчий наказ (Vollstreckungsbescheid). Після цього можуть арештувати ваш рахунок або зарплату.', pay: 'Лише якщо вимога правильна: {betrag} заявнику, не суду.' },
  en: { name: 'Court payment order (Mahnbescheid): someone claims money from you through the court', why: 'A company or person claims you owe them money and has applied to the court for a payment order. The court has NOT checked whether the claim is correct. Amount: {betrag}.', todo: ['Check right away: do you know this claim? Is the amount correct?', 'If it is correct: pay the applicant by {frist} – not the court', 'If it is wrong or only partly correct: object (Widerspruch) at the court by {frist} (a form is usually enclosed)', 'Keep the yellow envelope – it shows the date of service', 'If unsure, get advice quickly (consumer advice centre, debt counselling, lawyer)'], ifNot: 'If you do nothing, the applicant can apply for an enforcement order (Vollstreckungsbescheid). Then your account or wages can be seized.', pay: 'Only if the claim is correct: {betrag} to the applicant, not the court.' }
};
// Runde 4: Elterngeld, Wohngeld, Renteninformation, Krankenkassenbeitrag, Rundfunkbeitrag, Mahnbescheid – allgemein formuliert
MUSTER.push(
  ['B-LEISTUNG-KIND', /^Auf Ihren \w*[Aa]ntrag vom (⟦\d+⟧) wird Ihnen für Ihr Kind (.+?)(?: \((?:geboren am|geb\.) ⟦\d+⟧\))? (\w+geld)\b.*?(?:bewilligt|festgesetzt)[.]?$/, { de: 'Ihr Antrag vom {1} ist genehmigt: Sie bekommen {3} für {2}.', tr: '{1} tarihli başvurunuz kabul edildi: {2} için {3} alacaksınız.', ar: 'تمت الموافقة على طلبك المقدم في {1}: ستحصل على {3} لـ {2}.', uk: 'Вашу заяву від {1} схвалено: ви отримаєте {3} для {2}.', en: 'Your application of {1} is approved: you will get {3} for {2}.' }],
  ['B-EINKOMMEN', /^Das für die Berechnung maßgebliche .*?Einkommen\b.*?auf (⟦\d+⟧) (?:netto )?ermittelt[.]?$/, { de: 'Gerechnet wurde mit Ihrem Einkommen von durchschnittlich {1} netto im Monat.', tr: 'Hesaplama, aylık ortalama {1} net gelirinize göre yapıldı.', ar: 'تم الحساب على أساس متوسط دخلك الصافي البالغ {1} شهريًا.', uk: 'Розрахунок зроблено з вашого середнього доходу {1} нетто на місяць.', en: 'The calculation uses your average net income of {1} a month.' }],
  ['B-ERSATZRATE', /^Daraus ergibt sich bei einer Ersatzrate von (\d+) % ein monatliche[rs]? \S*?anspruch in Höhe von (⟦\d+⟧)[.]?$/, { de: 'Davon bekommen Sie {1} %: {2} im Monat.', tr: 'Bunun %{1} kadarını alırsınız: aylık {2}.', ar: 'تحصل على {1}% من ذلك: {2} شهريًا.', uk: 'Ви отримуєте {1} % від цього: {2} на місяць.', en: 'You get {1} % of that: {2} a month.' }],
  ['B-PROGRESSION', /^Das (\w+geld) ist steuerfrei, unterliegt (?:jedoch|aber) dem Progressionsvorbehalt\b.*$/, { de: 'Das {1} ist steuerfrei, kann aber den Steuersatz für Ihr übriges Einkommen erhöhen – geben Sie es in der Steuererklärung an.', tr: '{1} vergiden muaftır, ancak diğer gelirinizin vergi oranını artırabilir – vergi beyannamesinde belirtin.', ar: '{1} معفى من الضريبة، لكنه قد يرفع نسبة الضريبة على دخلك الآخر – اذكره في إقرارك الضريبي.', uk: '{1} не оподатковується, але може підвищити ставку податку на інший дохід – вкажіть його в податковій декларації.', en: '{1} is tax-free but can raise the tax rate on your other income – include it in your tax return.' }],
  ['B-BESCHEINIGUNG', /^Die gezahlten Beträge werden elektronisch an (?:Ihr|das) (?:zuständiges? )?Finanzamt übermittelt\b.*$/, { de: 'Das Amt meldet die Beträge an das Finanzamt. Anfang nächsten Jahres bekommen Sie eine Bescheinigung darüber.', tr: 'Kurum tutarları vergi dairesine bildirir. Gelecek yılın başında bununla ilgili bir belge alırsınız.', ar: 'تُبلغ الجهة مصلحة الضرائب بالمبالغ. ستحصل في بداية العام القادم على شهادة بذلك.', uk: 'Установа повідомляє суми податковій. На початку наступного року ви отримаєте довідку про це.', en: 'The office reports the amounts to the tax office. Early next year you will receive a certificate about it.' }],
  ['B-MIETZUSCHUSS', /^Auf Ihren \w*[Aa]ntrag vom (⟦\d+⟧) wird Ihnen .*?ein (?:monatlicher )?(?:Miet|Lasten)zuschuss\b.*?in Höhe von (⟦\d+⟧) bewilligt[.]?$/, { de: 'Ihr Antrag vom {1} ist genehmigt: Sie bekommen {2} Wohngeld im Monat.', tr: '{1} tarihli başvurunuz kabul edildi: Aylık {2} konut yardımı (Wohngeld) alacaksınız.', ar: 'تمت الموافقة على طلبك المقدم في {1}: ستحصل على {2} شهريًا كإعانة سكن (Wohngeld).', uk: 'Вашу заяву від {1} схвалено: ви отримуватимете {2} житлової допомоги (Wohngeld) на місяць.', en: 'Your application of {1} is approved: you will get {2} housing benefit (Wohngeld) a month.' }],
  ['B-ZEITRAUM', /^Der Bewilligungszeitraum beginnt am (⟦\d+⟧) und endet am (⟦\d+⟧).*$/, { de: 'Sie bekommen das Geld von {1} bis {2}.', tr: 'Parayı {1} ile {2} arasında alırsınız.', ar: 'تحصل على المال من {1} حتى {2}.', uk: 'Ви отримуєте гроші з {1} до {2}.', en: 'You get the money from {1} to {2}.' }],
  ['B-BERECHNUNG', /^Bei der Berechnung wurden .*?zugrunde gelegt[.]?$/, { de: 'So hat das Amt gerechnet – prüfen Sie, ob Haushalt, Miete und Einkommen stimmen.', tr: 'Kurum böyle hesapladı – hane, kira ve gelir bilgilerinin doğru olup olmadığını kontrol edin.', ar: 'هكذا حسبت الجهة – تحقّق من صحة بيانات الأسرة والإيجار والدخل.', uk: 'Так рахувала установа – перевірте, чи правильні дані про домогосподарство, оренду й дохід.', en: 'This is how the office calculated – check that household, rent and income are correct.' }],
  ['B-WEITERLEISTUNG', /^Um einen nahtlosen Weiterbezug sicherzustellen, stellen Sie bitte .*?(?:Weiterleistungsantrag|Weiterbewilligungsantrag|Folgeantrag)[.]?$/, { de: 'Damit das Geld ohne Pause weiterkommt, stellen Sie rechtzeitig vor Ende des Zeitraums einen neuen Antrag – wann genau, steht im Originalsatz.', tr: 'Paranın kesintisiz devam etmesi için süre bitmeden önce zamanında yeni başvuru yapın – tam ne zaman olduğu orijinal cümlede yazıyor.', ar: 'لكي يستمر المال دون انقطاع، قدّم طلبًا جديدًا في الوقت المناسب قبل انتهاء الفترة – الموعد الدقيق في الجملة الأصلية.', uk: 'Щоб гроші надходили без перерви, вчасно до кінця періоду подайте нову заяву – коли саме, написано в оригінальному реченні.', en: 'So the money continues without a gap, apply again in time before the period ends – exactly when is in the original sentence.' }],
  ['I-RENTENINFO', /^Mit dieser Renteninformation erhalten Sie einen\b.*$/, { de: 'Dieses Schreiben zeigt, wie viel Rente Sie bisher erreicht haben und was Sie später etwa bekommen könnten.', tr: 'Bu yazı şimdiye kadar ne kadar emeklilik hakkı kazandığınızı ve ileride yaklaşık ne alabileceğinizi gösteriyor.', ar: 'تُظهر هذه الرسالة مقدار التقاعد الذي حققته حتى الآن وما قد تحصل عليه لاحقًا تقريبًا.', uk: 'Цей лист показує, яку пенсію ви вже заробили і скільки приблизно можете отримувати пізніше.', en: 'This letter shows how much pension you have earned so far and roughly what you might get later.' }],
  ['I-RENTENBASIS', /^Die Berechnungen basieren auf den .*?bis zum (⟦\d+⟧) gespeicherten Daten\b.*$/, { de: 'Gerechnet wurde mit Ihren gespeicherten Daten bis {1}.', tr: 'Hesaplama {1} tarihine kadar kayıtlı bilgilerinizle yapıldı.', ar: 'تم الحساب ببياناتك المحفوظة حتى {1}.', uk: 'Розрахунок зроблено за вашими даними станом на {1}.', en: 'The calculation uses your stored data up to {1}.' }],
  ['I-EM-RENTE', /^Wären Sie heute .*?voll erwerbsgemindert, bekämen Sie .*?Rente von (⟦\d+⟧)[.]?$/, { de: 'Könnten Sie heute wegen Krankheit gar nicht mehr arbeiten, bekämen Sie {1} Rente im Monat.', tr: 'Bugün sağlık nedeniyle hiç çalışamaz hale gelseydiniz, aylık {1} emekli maaşı alırdınız.', ar: 'لو أصبحت اليوم عاجزًا تمامًا عن العمل بسبب المرض، لحصلت على معاش قدره {1} شهريًا.', uk: 'Якби ви сьогодні через хворобу повністю втратили працездатність, отримували б {1} пенсії на місяць.', en: 'If illness left you completely unable to work today, you would get {1} pension a month.' }],
  ['I-ABZUEGE', /^Bitte beachten Sie, dass von der künftigen Rente noch Beiträge\b.*$/, { de: 'Von der späteren Rente gehen noch Kranken- und Pflegeversicherung und eventuell Steuern ab.', tr: 'İleride alacağınız emekli maaşından sağlık ve bakım sigortası primleri ve gerekirse vergi düşülecek.', ar: 'سيُخصم من التقاعد لاحقًا اشتراكات التأمين الصحي والرعاية وربما الضرائب.', uk: 'З майбутньої пенсії ще віднімуть внески на медичне й доглядове страхування і, можливо, податки.', en: 'Health and care insurance contributions and possibly taxes will still be deducted from the later pension.' }],
  ['I-INFLATION', /^Zudem unterliegt die Kaufkraft der (?:langfristigen )?Inflation[.]?$/, { de: 'Außerdem ist das Geld später durch Preissteigerungen weniger wert.', tr: 'Ayrıca fiyat artışları nedeniyle para ileride daha az değerli olacak.', ar: 'كما أن المال سيفقد جزءًا من قيمته لاحقًا بسبب ارتفاع الأسعار.', uk: 'Крім того, через зростання цін гроші пізніше будуть вартувати менше.', en: 'Also, money will be worth less later because prices rise.' }],
  ['I-VORSORGE', /^Zusätzliche (?:private (?:oder|und) betriebliche )?Altersvorsorge wird\b.*?empfohlen[.]?$/, { de: 'Die Rentenversicherung empfiehlt, zusätzlich privat oder über den Arbeitgeber vorzusorgen.', tr: 'Emeklilik sigortası, ayrıca özel olarak veya işveren aracılığıyla birikim yapmanızı öneriyor.', ar: 'ينصح التأمين التقاعدي بادخار إضافي خاص أو عبر صاحب العمل.', uk: 'Пенсійне страхування радить додатково відкладати приватно або через роботодавця.', en: 'The pension insurance recommends extra private or employer-based saving.' }],
  ['I-UNVERBINDLICH', /^Diese \w+ ist rechtlich unverbindlich und ersetzt keinen\b.*$/, { de: 'Das ist nur eine Auskunft, kein Bescheid.', tr: 'Bu sadece bir bilgilendirmedir, resmî karar değildir.', ar: 'هذه مجرد معلومات، وليست قرارًا رسميًا.', uk: 'Це лише довідка, а не рішення.', en: 'This is only information, not a formal decision.' }],
  ['I-KONTENKLAERUNG', /^Sollten (?:Daten|Zeiten) in Ihrem Versicherungsverlauf (?:unvollständig|lückenhaft|fehlerhaft) sein, beantragen Sie bitte eine Kontenklärung[.]?$/, { de: 'Fehlen Zeiten in Ihrem Versicherungsverlauf, beantragen Sie eine Kontenklärung.', tr: 'Sigorta geçmişinizde eksik dönemler varsa, hesap düzeltmesi (Kontenklärung) isteyin.', ar: 'إذا كانت هناك فترات ناقصة في سجل تأمينك، فاطلب تصحيح الحساب (Kontenklärung).', uk: 'Якщо в історії страхування бракує періодів, подайте заяву на уточнення рахунку (Kontenklärung).', en: 'If periods are missing from your insurance record, apply for an account clarification (Kontenklärung).' }],
  ['K-BEITRAG-FEST', /^Auf Grundlage .*?werden Ihre (?:monatlichen )?Beiträge\b.*?ab dem (⟦\d+⟧) .*?(vorläufig )?(?:neu )?festgesetzt[.]?$/, { de: 'Ab {1} gelten neue Beiträge – berechnet aus Ihrem Einkommen.[{2?} Die Festlegung ist vorläufig.]', tr: '{1} tarihinden itibaren gelirinize göre hesaplanan yeni primler geçerlidir.[{2?} Bu belirleme geçicidir.]', ar: 'اعتبارًا من {1} تسري اشتراكات جديدة – محسوبة من دخلك.[{2?} هذا التحديد مؤقت.]', uk: 'З {1} діють нові внески, розраховані з вашого доходу.[{2?} Це попереднє визначення.]', en: 'From {1} new contributions apply – calculated from your income.[{2?} This setting is provisional.]' }],
  ['K-ENDGUELTIG', /^Eine endgültige Festsetzung erfolgt nach Vorlage des\b.*$/, { de: 'Endgültig festgelegt wird der Beitrag, wenn Sie den passenden Steuerbescheid vorlegen.', tr: 'Prim, ilgili vergi kararını sunduğunuzda kesin olarak belirlenir.', ar: 'يُحدَّد الاشتراك نهائيًا عندما تقدّم قرار الضريبة المناسب.', uk: 'Остаточно внесок визначать, коли ви подасте відповідне податкове рішення.', en: 'The contribution will be set finally once you submit the matching tax assessment.' }],
  ['K-EINNAHMEN', /^Zugrunde gelegt werden beitragspflichtige Einnahmen\b.*?(⟦\d+⟧)[.]?$/, { de: 'Gerechnet wurde mit Einnahmen von {1} im Monat.', tr: 'Hesaplamada aylık {1} gelir esas alındı.', ar: 'تم الحساب على أساس دخل قدره {1} شهريًا.', uk: 'Розрахунок зроблено з доходу {1} на місяць.', en: 'The calculation uses income of {1} a month.' }],
  ['K-RUECKGANG', /^Sollten sich Ihre (?:tatsächlichen )?\w*einkünfte um mehr als (\d+) %.*?Anpassung\b.*?beantragen[.]?$/, { de: 'Sinkt Ihr Einkommen um mehr als {1} %, können Sie mit einem neuen Nachweis vom Finanzamt niedrigere Beiträge beantragen.', tr: 'Geliriniz %{1} fazla düşerse, vergi dairesinden yeni bir belgeyle daha düşük prim talep edebilirsiniz.', ar: 'إذا انخفض دخلك بأكثر من {1}%، يمكنك طلب اشتراكات أقل مع إثبات جديد من مصلحة الضرائب.', uk: 'Якщо ваш дохід знизиться більш ніж на {1} %, можна з новим підтвердженням від податкової попросити менші внески.', en: 'If your income falls by more than {1} %, you can apply for lower contributions with new proof from the tax office.' }],
  ['Z-KEIN-EINGANG', /^Trotz unserer Zahlungserinnerung vom (⟦\d+⟧) konnten wir\b.*?keinen Zahlungseingang\b.*$/, { de: 'Trotz der Erinnerung vom {1} ist kein Geld angekommen.', tr: '{1} tarihli hatırlatmaya rağmen ödeme gelmedi.', ar: 'رغم التذكير بتاريخ {1} لم يصل أي مبلغ.', uk: 'Попри нагадування від {1} гроші не надійшли.', en: 'Despite the reminder of {1}, no payment has arrived.' }],
  ['Z-FESTGESETZT-RUECK', /^(?:Gemäß ⟦L\d+⟧ .*?)?werden die rückständigen \S+ .*?(Säumniszuschlag\w*)?\b.*?(?:hiermit )?(?:förmlich )?festgesetzt[.]?$/i, { de: 'Deshalb werden die offenen Beträge jetzt amtlich festgesetzt[{1?} – mit Säumniszuschlag].', tr: 'Bu yüzden ödenmemiş tutarlar şimdi resmî olarak belirleniyor[{1?} – gecikme zammıyla birlikte].', ar: 'لذلك تُحدَّد المبالغ المستحقة الآن رسميًا[{1?} – مع غرامة تأخير].', uk: 'Тому заборговані суми тепер офіційно визначено[{1?} – з пенею].', en: 'That is why the unpaid amounts are now formally set[{1?} – with a late-payment surcharge].' }],
  ['Z-INNERHALB-ANGABE', /^Bitte überweisen Sie den (?:fälligen |offenen )?Betrag von (⟦\d+⟧) innerhalb von \w+ (?:Wochen|Tagen) unter (?:zwingender |genauer )?Angabe Ihrer (\S+)(?: (⟦\d+⟧|[\d ]+\d))?[.]?$/, { de: 'Bitte überweisen Sie {1} – die Frist steht oben. Geben Sie dabei Ihre {2} an[: {3}].', tr: 'Lütfen {1} tutarını havale edin – son tarih yukarıda. Açıklamaya {2} numaranızı yazın[: {3}].', ar: 'يرجى تحويل {1} – المهلة مذكورة في الأعلى. اذكر في التحويل {2}[: {3}].', uk: 'Будь ласка, перекажіть {1} – строк вказано вище. Вкажіть у переказі {2}[: {3}].', en: 'Please transfer {1} – the deadline is shown above. State your {2} in the transfer[: {3}].' }],
  ['Z-VOLLSTRECKUNG', /^Sollte innerhalb der Frist keine Zahlung eingehen,.*?(?:Zwangsvollstreckung|Vollstreckung)\b.*$/, { de: 'Zahlen Sie nicht rechtzeitig, wird das Geld zwangsweise eingetrieben – das kostet zusätzlich.', tr: 'Zamanında ödemezseniz para zorla tahsil edilir – bu ek masraf demektir.', ar: 'إذا لم تدفع في الوقت المحدد، يُحصَّل المال قسرًا – وهذا يكلّف أكثر.', uk: 'Якщо не заплатити вчасно, гроші стягнуть примусово – це коштує додатково.', en: "If you don't pay in time, the money will be collected by force – which costs extra." }],
  ['R-KEINE-AUFSCHIEB', /^(?:Der|Ein) Widerspruch hat .*?keine aufschiebende Wirkung[.]?$/, { de: 'Ein Widerspruch hält die Entscheidung nicht auf – sie gilt trotzdem erst einmal.', tr: 'İtiraz kararı durdurmaz – karar şimdilik yine de geçerlidir.', ar: 'الاعتراض لا يوقف القرار – يبقى ساريًا مبدئيًا رغم ذلك.', uk: 'Заперечення не зупиняє рішення – воно все одно поки діє.', en: 'An objection does not pause the decision – it still applies for now.' }],
  ['M-ANSPRUCH', /^Die Antragstellerin \((.+?)(?:, [^)]*)?\) macht gegen Sie .*?Anspruch\b.*?geltend[.]?$/, { de: '{1} verlangt über das Gericht Geld von Ihnen – den Grund nennt der Originalsatz.', tr: '{1} mahkeme aracılığıyla sizden para talep ediyor – gerekçe orijinal cümlede.', ar: '{1} تطالبك بالمال عبر المحكمة – السبب مذكور في الجملة الأصلية.', uk: '{1} вимагає від вас гроші через суд – причину вказано в оригінальному реченні.', en: '{1} is claiming money from you through the court – the reason is in the original sentence.' }],
  ['M-NICHTGEPRUEFT', /^Das Gericht hat nicht geprüft, ob .*?Anspruch zusteht[.]?$/, { de: 'Wichtig: Das Gericht hat nicht geprüft, ob die Forderung stimmt.', tr: 'Önemli: Mahkeme alacağın doğru olup olmadığını kontrol etmedi.', ar: 'مهم: المحكمة لم تتحقق من صحة المطالبة.', uk: 'Важливо: суд не перевіряв, чи вимога правильна.', en: 'Important: the court has not checked whether the claim is correct.' }],
  ['M-AUFFORDERUNG', /^Sie werden aufgefordert, innerhalb von zwei Wochen ab Zustellung .*?zu begleichen oder .*?Widerspruch zu erheben[.]?$/, { de: 'Innerhalb von zwei Wochen nach Zustellung müssen Sie entweder zahlen oder – wenn die Forderung nicht stimmt – Widerspruch einlegen.', tr: 'Tebliğden itibaren iki hafta içinde ya ödeme yapmalısınız ya da – alacak doğru değilse – itiraz etmelisiniz.', ar: 'خلال أسبوعين من التسليم يجب عليك إما الدفع أو – إذا كانت المطالبة غير صحيحة – تقديم اعتراض.', uk: 'Протягом двох тижнів після вручення ви маєте або заплатити, або – якщо вимога неправильна – подати заперечення.', en: 'Within two weeks of service you must either pay or – if the claim is wrong – object.' }],
  ['M-VOLLSTRECKUNG', /^Wenn Sie weder zahlen noch rechtzeitig Widerspruch erheben,.*?Vollstreckungsbescheid\b.*$/, { de: 'Tun Sie nichts, kann die Gegenseite einen Vollstreckungsbescheid beantragen – dann kann sie Konto oder Lohn pfänden lassen.', tr: 'Hiçbir şey yapmazsanız karşı taraf icra kararı isteyebilir – ardından hesabınıza veya maaşınıza haciz koydurabilir.', ar: 'إذا لم تفعل شيئًا، يمكن للطرف الآخر طلب قرار تنفيذ – وعندها يمكنه الحجز على حسابك أو راتبك.', uk: 'Якщо нічого не робити, інша сторона може отримати виконавчий наказ – і тоді арештувати рахунок або зарплату.', en: 'If you do nothing, the other side can apply for an enforcement order – then your account or wages can be seized.' }],
  ['R-MAHNBESCHEID', /^Gegen diesen Mahnbescheid können Sie innerhalb von zwei Wochen seit Zustellung .*?Widerspruch\b.*$/, { de: 'Widerspruch beim Gericht ist innerhalb von zwei Wochen nach Zustellung möglich.', tr: 'Mahkemeye itiraz tebliğden itibaren iki hafta içinde mümkündür.', ar: 'يمكن تقديم اعتراض لدى المحكمة خلال أسبوعين من التسليم.', uk: 'Подати заперечення до суду можна протягом двох тижнів після вручення.', en: 'You can object at the court within two weeks of service.' }],
  ['M-VORDRUCK', /^Benutzen Sie hierfür (?:möglichst )?den beigefügten Widerspruchsvordruck[.]?$/, { de: 'Nutzen Sie dafür am besten das beigelegte Formular.', tr: 'Bunun için en iyisi ekteki formu kullanın.', ar: 'استخدم لذلك الاستمارة المرفقة إن أمكن.', uk: 'Для цього найкраще використайте доданий бланк.', en: 'Preferably use the enclosed form for this.' }],
  ['M-NICHT-ANS-GERICHT', /Zahlungen leisten Sie bitte NICHT an das Gericht, sondern\b.*$/, { de: 'Zahlen Sie NICHT an das Gericht, sondern direkt an die Gegenseite oder ihren Anwalt.', tr: 'Mahkemeye DEĞİL, doğrudan karşı tarafa veya avukatına ödeyin.', ar: 'لا تدفع إلى المحكمة، بل مباشرة إلى الطرف الآخر أو محاميه.', uk: 'Платіть НЕ суду, а напряму іншій стороні або її адвокату.', en: 'Do NOT pay the court – pay the other side or their lawyer directly.' }]
);
// Nachlass: Testament eröffnet, Erbschaft annehmen oder ausschlagen
TYPES.nachlass = {
  label: 'Nachlass / Erbschaft', replies: [],
  de: { name: 'Nachlass: Es geht um eine Erbschaft', why: 'Das Nachlassgericht schreibt Ihnen, weil jemand gestorben ist und Sie erben könnten – zum Beispiel, weil ein Testament eröffnet wurde. Wer erbt, übernimmt auch die Schulden.', todo: ['Lesen: Wer ist gestorben, was steht im Testament über Sie?', 'Erbe annehmen? Dann müssen Sie nichts tun', 'Gibt es Schulden oder sind Sie unsicher? Ausschlagen ist nur bis {frist} möglich – beim Nachlassgericht oder bei einem Notar', 'Für Bank oder Grundbuch: einen Erbschein beantragen, falls nötig'], ifNot: 'Tun Sie nichts, gilt das Erbe nach der Frist als angenommen – mit allen Schulden.', pay: 'Für die Testamentseröffnung kommt meist eine eigene Kostenrechnung.' },
  tr: { name: 'Miras: Bir miras söz konusu', why: 'Biri vefat ettiği ve mirasçı olabileceğiniz için miras mahkemesi size yazıyor – örneğin bir vasiyetname açıldı. Mirası kabul eden borçları da devralır.', todo: ['Okuyun: Kim vefat etti, vasiyetnamede sizinle ilgili ne yazıyor?', 'Mirası kabul mü ediyorsunuz? O zaman bir şey yapmanız gerekmez', 'Borç var mı veya emin değil misiniz? Reddetmek yalnızca {frist} tarihine kadar mümkün – miras mahkemesinde veya noterde', 'Banka veya tapu işleri için gerekirse veraset belgesi (Erbschein) isteyin'], ifNot: 'Bir şey yapmazsanız miras süre sonunda kabul edilmiş sayılır – tüm borçlarıyla birlikte.', pay: 'Vasiyetnamenin açılması için genellikle ayrı bir masraf faturası gelir.' },
  ar: { name: 'تركة: الأمر يتعلق بميراث', why: 'تكتب إليك محكمة التركات لأن شخصًا توفي وقد تكون وارثًا – مثلًا لأن وصية قد فُتحت. من يقبل الميراث يتحمل الديون أيضًا.', todo: ['اقرأ: من توفي، وماذا تقول الوصية عنك؟', 'تقبل الميراث؟ إذن لا يلزمك فعل شيء', 'هل هناك ديون أو لست متأكدًا؟ رفض الميراث ممكن فقط حتى {frist} – لدى محكمة التركات أو لدى كاتب عدل', 'للبنك أو السجل العقاري: اطلب شهادة وراثة (Erbschein) عند الحاجة'], ifNot: 'إذا لم تفعل شيئًا، يُعتبر الميراث مقبولًا بعد انتهاء المهلة – مع كل الديون.', pay: 'غالبًا تصل فاتورة رسوم منفصلة لفتح الوصية.' },
  uk: { name: 'Спадщина: йдеться про спадок', why: 'Спадковий суд пише вам, бо хтось помер і ви можете бути спадкоємцем – наприклад, відкрито заповіт. Хто приймає спадок, бере на себе й борги.', todo: ['Прочитайте: хто помер, що в заповіті сказано про вас?', 'Приймаєте спадок? Тоді нічого робити не треба', 'Є борги або ви не впевнені? Відмовитися можна лише до {frist} – у спадковому суді або в нотаріуса', 'Для банку чи земельної книги за потреби замовте свідоцтво про спадщину (Erbschein)'], ifNot: 'Якщо нічого не робити, після строку спадок вважається прийнятим – з усіма боргами.', pay: 'За відкриття заповіту зазвичай надходить окремий рахунок.' },
  en: { name: 'Estate: this is about an inheritance', why: 'The probate court is writing because someone has died and you may inherit – for example, a will has been opened. Whoever inherits also takes on the debts.', todo: ['Read: who died, and what does the will say about you?', 'Accept the inheritance? Then you need to do nothing', 'Are there debts or are you unsure? You can only refuse until {frist} – at the probate court or a notary', 'For bank or land register matters: apply for a certificate of inheritance (Erbschein) if needed'], ifNot: 'If you do nothing, the inheritance counts as accepted after the deadline – with all debts.', pay: 'A separate cost invoice usually follows for opening the will.' }
};


// ===== engine.js =====
// Kleinkram – Brief verstehen: Regelwerk (ohne KI, läuft komplett im Gerät)
const ENGINE = (() => {
  const MONATE = { januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
  const ABK = new Set(['abs', 'nr', 'str', 'ggf', 'bzw', 'ca', 'vgl', 'gem', 'inkl', 'evtl', 'usw', 'dr', 'hr', 'fr', 'st', 'tel', 'az', 'anl', 'bspw', 'ff', 'geb', 'dt', 'lfd', 'zzgl', 'max', 'min', 'flst', 'ing', 'dipl', 'z', 'b', 'u', 'a', 'i', 'v', 'm', 's', 'd', 'h', 'o', 'e', 'g', 'n']);

  const tagOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const plusMonat = d => { const x = new Date(d.getFullYear(), d.getMonth() + 1, 1); const letzter = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), letzter)); return x; };
  const werktag = d => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const tageBis = (d, heute) => Math.round((tagOnly(d) - tagOnly(heute)) / 864e5);
  const dmy = d => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();

  const ANREDE = /^\s*(sehr geehrte|guten tag|hallo|zustellung an (?:herrn|frau)\b)/i;
  // 1. Text glätten: harte Zeilenumbrüche mitten im Satz zusammenfügen
  function glaetten(raw) {
    const zeilen = raw.replace(/\r/g, '').replace(/\t/g, ' ').split('\n').map(z => z.replace(/ {2,}/g, ' ').trimEnd());
    const PUNKT = /^\s*([-•–*]|\d+[.)])\s+/;
    const TABELLE = z => /\s\|\s|\|$|^\s*\|/.test(z) || /^\s*[-=_]{5,}\s*$/.test(z) || /\S {4,}\S/.test(z)
      || (/\d,\d{2}\s?(?:€|EUR|Euro)?\s*$/.test(z) && z.trim().split(/\s+/).length <= 6 && !/^\s*(?:bitte|sie|wir|ich|der|die|das)\b/i.test(z));
    // Leerzeile zwischen zwei Teilen desselben Satzes entfernen (z. B. Texterkennung mit Leerzeilen zwischen allen Zeilen)
    let anrede = false;
    for (let i = 1; i < zeilen.length - 1; i++) {
      if (ANREDE.test(zeilen[i - 1])) anrede = true;
      if (/^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(zeilen[i + 1])) anrede = false;
      const v = zeilen[i - 1].trim(), n = zeilen[i + 1].trim();
      if (anrede && !zeilen[i].trim() && v && n && !TABELLE(v) && !TABELLE(n) && !/[.!?:;]$/.test(v) && v.split(' ').length >= 4 && !PUNKT.test(zeilen[i + 1]) && !PUNKT.test(zeilen[i - 1]) && !/^\s*(mit freundlichen|freundliche grüße)/i.test(n)) { zeilen.splice(i, 1); i--; }
    }
    const out = [];
    let imText = false;
    for (const z of zeilen) {
      const prev = out.length ? out[out.length - 1] : '';
      const p = prev.trim(), istPunkt = PUNKT.test(z) || TABELLE(z) || TABELLE(prev);
      if (ANREDE.test(z)) imText = true;
      const gruss = /^\s*(mit freundlichen|freundliche grüße|hochachtungsvoll)/i.test(z);
      if (gruss) imText = false;
      // Im Brieftext: Zeile ohne Satzende gehört zur nächsten (auch nach „:“ mitten im Satz, aber nicht vor Aufzählungen)
      const imSatz = imText && p && z.trim() && !istPunkt && !PUNKT.test(prev) && !gruss && !ANREDE.test(z)
        && !ANREDE.test(p) && !/[.!?;]$/.test(p) && (!/:$/.test(p) || p.split(' ').length > 3);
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
      if (/\s\|\s|\|\s*$/.test(zeile)) { res.push({ s: start, e: start + zeile.length, tabelle: true }); continue; }
      let a = 0;
      const re = /[.!?](?=\s+["„(]?[A-ZÄÖÜ0-9])/g;
      let m;
      while ((m = re.exec(zeile))) {
        const wort = zeile.slice(a, m.index).split(/\s+/).pop();
        const vor = wort.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
        // Zahl vor dem Punkt ist meist eine Ordnungszahl („3. Mahnung“) – außer danach beginnt erkennbar ein neuer Satz („Zimmer 112. Bitte …“)
        const naechstes = (zeile.slice(m.index + 1).trim().split(/\s+/)[0] || '').replace(/^["„(]/, '');
        const satzAnfang = /^(Bitte|Mitzubringen|Mitbringen|Bringen|Sie|Wir|Ich|Ihr|Ihre|Ihren|Die|Der|Das|Dies|Diese|Dieser|Dieses|Bei|Für|Falls|Wenn|Sollten|Sollte|Hinweis|Hinweise|Eine|Ein|Zur|Zum|Nach|Mit|Gegen|Es|Er|Rechtsbehelfsbelehrung|Rechtsfolgenbelehrung|Achtung|Wichtig)$/.test(naechstes);
        if (!/[)"“]$/.test(wort) && (ABK.has(vor) || (/^\d{1,3}$/.test(vor) && !satzAnfang))) continue;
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
    // Beträge in Tabellen ohne „EUR“, wenn der Tabellenkopf eine Euro-Spalte hat („Betrag (EUR)“)
    { let pos = 0, euroTab = false;
      for (const zl of text.split('\n')) {
        if (!zl.includes('|')) { if (!/^\s*[-=_]{5,}\s*$/.test(zl)) euroTab = false; }
        else if (/\((?:EUR|€)\)|in (?:EUR|€)|\b(?:EUR|Euro)\b|€/.test(zl) && !/\d,\d{2}/.test(zl)) euroTab = true;
        else if (euroTab) {
          let off = 0;
          for (const zelle of zl.split('|')) {
            const c = zelle.trim();
            if (/^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(c)) { const st = pos + off + zelle.indexOf(c); add('betrag', st, st + c.length, { wert: +c.replace(/\./g, '').replace(',', '.'), ocr: false, tabelle: true }); }
            off += zelle.length + 1;
          }
        }
        pos += zl.length + 1;
      }
    }
    const GES = 'SGB\\s?[IVX]+|AO|BGB|SGG|EStG|VwGO|BetrKV|OWiG|AufenthG|AufenthV|AsylG|StVO|StVG|BKat|BMG|PAuswG|PassG|VwVfG|ZPO|StPO|GG|WoGG|BEEG|BKGG|BAföG|RBStV|UStG|GewO|FeV|StAG|KraftStG|PStG|LBO|FZV|PflVG|GebOSt|StVZO|BauGB|GrStG|KAG';
    const reP = new RegExp('§§?\\s?\\d+[a-z]?(?:\\s?(?:ff\\.|f\\.))?(?:\\s?(?:Abs\\.|Absatz|Satz|S\\.|Nr\\.)\\s?\\d+[a-z]?|\\s?,\\s?\\d+[a-z]?(?!\\s?(?:EUR|Euro|€|%|Tage|Wochen|Monate))|\\s(?:und|bis)\\s\\d+[a-z]?(?=\\s(?:' + GES + ')\\b))*(?:\\s(?:Erstes|Zweites|Drittes|Zehntes|Zwölftes)\\s(?:Buch\\s)?Sozialgesetzbuch)?(?:\\s?\\((?:' + GES + ')\\)|\\s(?:' + GES + ')\\b|\\s(?:des|der) (?:Gesetzes über [A-ZÄÖÜ][a-zäöüß]+|[A-ZÄÖÜ][a-zäöüß]*(?:gesetz(?:es|buchs)?|verordnung))(?:\\s\\((?:' + GES + ')\\))?)?', 'g');
    while ((m = reP.exec(text))) add('gesetz', m.index, m.index + m[0].replace(/\s+$/, '').length);
    const reI = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g;
    while ((m = reI.exec(text))) add('iban', m.index, m.index + m[0].length);
    const reN = /(BG-Nummer|Nummer der Bedarfsgemeinschaft|Steuernummer|St\.-?Nr\.|Aktenzeichen|Az\.|Kundennummer|Kassenzeichen|Vorgangsnummer|Kindergeldnummer|Versichertennummer|Versicherungsnummer|Beitragsnummer|Unser Zeichen|Mein Zeichen)\s*:?\s*([A-Z0-9](?=[A-Z0-9/\-.]*\d)[A-Z0-9/\-.]{2,30}(?: (?=[A-Z0-9]*\d)[A-Z0-9]{1,8}){0,3})/gi;
    while ((m = reN.exec(text))) { const s = m.index + m[0].lastIndexOf(m[2]); add('nummer', s, s + m[2].length, { label: m[1] }); }
    list.sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
    const out = [];
    for (const t of list) if (!out.length || t.s >= out[out.length - 1].e) out.push(t);
    out.forEach((t, i) => { t.i = i; });
    return out;
  }

  // 4. Aussagen prüfen: ganzer Satz, Bedingungen und Verneinungen
  const ZAHLWORT = /\b(?:be)?zahlen\b|\bbezahlen\b|(?<![a-zäöüß])überweisen\b|\bbegleichen\b|\bentrichten\b|zu erstatten|zurückzuzahlen|zurückzahlen|zahlung (?:ist|wird) (?:nicht )?(?:erforderlich|fällig|notwendig)/i;
  const ANTRAG_NEIN = /(?:voraussetzungen)(?: für [^.]{0,120})? liegen[^.]{0,80}\bnicht vor|nicht (?:stattgegeben|bewilligt|genehmigt|gewährt)|\babgelehnt\b|lehnen wir[^.]{0,60}\bab\b|antrag[^.]{0,60}ablehnen|nicht entsprochen/i;
  const ANTRAG_JA = /auf ihren [a-zäöüß]*antrag(?:[^.]|(?<=\d)\.(?=\d)|\.(?=\s?\d)){0,400}\b(?:verlängert|erteilt|ausgestellt|festgesetzt|festgestellt|bewilligt|genehmigt)\b|nach prüfung ihres [a-zäöüß]*antrags[^.]{0,200}\b(?:zugewiesen|aufgenommen|zugelassen)\b|stattgegeben|\bbewilligt\b|bewilligen wir|\bgenehmigt\b|genehmigen wir|\bgewährt\b|(?:kindergeld|leistungen|grundsicherungsgeld|wohngeld|elterngeld|bafög|rente)(?:[^.]|(?<=\d)\.){0,200}festgesetzt/i;
  function aussagen(ss) {
    const zahl = [], antr = [];
    for (const st of ss) {
      const t = st.t;
      const bedingt = /^\s*(wenn|falls|sofern|sollte|sollten|haben sie|hast du|ist der|sind die)\b/i.test(t) || /gegenstandslos|betrachten sie/i.test(t) || /^\s*(?:wird|werden|zahlen sie|überweisen sie|geht|gehen|erfolgt)\b[^.]*\bnicht\b[^.]*,/i.test(t);
      if (!bedingt && ZAHLWORT.test(t) && !/für jeden|säumniszuschläge in höhe|entstehen/i.test(t)) {
        let z = 'ja';
        if (/\b(?:ist|sind|wurde|wurden) (?:bisher |bis heute |leider )?noch nicht (?:beglichen|bezahlt|gezahlt|ausgeglichen|eingegangen)\b/i.test(t) && !/\b(?:müssen|brauchen) sie\b[^.]{0,40}noch nicht/i.test(t)) z = 'ja';
        else if (/\bnicht (?:erneut|nochmals|noch einmal|ein zweites mal)\b/i.test(t)) z = 'nichterneut';
        else if (/\bnoch (?:nicht|nichts|kein(?:e|en|er|em)?)\b|\bvorerst nicht\b|\bderzeit nicht\b|\berst (?:dann|wenn|nach)\b/i.test(t)) z = 'nochnicht';
        else if (/\bnicht\b|\bnichts\b|\bkein(?:e|en|er|em)?\b|\bentfällt\b|\berlassen\b/i.test(t)) z = 'nein';
        zahl.push({ z, s: st.s, e: st.e });
      }
      // Lastschrift: Das Amt bucht selbst ab – gezahlt wird, aber nicht überwiesen
      if (!bedingt && /lastschrift/i.test(t) && /\b(?:abgebucht|eingezogen|abbuchen|einziehen)\b/i.test(t) && !/\bkein(?:e|en)?\b[^.]{0,40}lastschrift|\bnicht\b[^.]{0,40}(?:abgebucht|eingezogen)/i.test(t)) {
        const da = zahl.find(x => x.s === st.s);
        if (da) da.lastschrift = true; else zahl.push({ z: 'ja', s: st.s, e: st.e, lastschrift: true });
      }
      const bedingtA = /\b(andernfalls|anderenfalls|ansonsten|sonst|falls|wenn|sofern|sollte|sollten)\b/i.test(t) || (/\b(kann|können|könnte|könnten|würde|würden)\b/i.test(t) && !/nicht entsprochen/i.test(t));
      if (!bedingtA && (ANTRAG_NEIN.test(t) || ANTRAG_JA.test(t))) antr.push({ z: ANTRAG_NEIN.test(t) ? 'nein' : 'ja', s: st.s, e: st.e });
    }
    const a = {};
    // „Sie müssen nichts überweisen“ neben einer Lastschrift ist kein Widerspruch: Es wird abgebucht
    if (zahl.some(x => x.z === 'ja' && x.lastschrift)) for (let i = zahl.length - 1; i >= 0; i--) if (zahl[i].z === 'nein' && /überweis|selbst (?:zahlen|bezahlen)/i.test(ss.find(x => x.s === zahl[i].s).t)) zahl.splice(i, 1);
    if (zahl.length) { const neg = zahl.find(x => x.z !== 'ja'), pos = zahl.find(x => x.z === 'ja'); a.zahlung = neg && pos ? { z: 'konflikt', s: neg.s, e: neg.e } : (neg || pos); a.zahlSaetze = zahl; }
    if (zahl.some(x => x.z === 'ja' && x.lastschrift)) a.lastschrift = zahl.find(x => x.z === 'ja' && x.lastschrift);
    if (antr.length) { const ja = antr.find(x => x.z === 'ja'), nein = antr.find(x => x.z === 'nein'); a.antrag = ja && nein ? { z: 'teilweise', s: nein.s, e: nein.e } : (nein || ja); }
    return a;
  }

  // 5. Briefart erkennen – Punkte je Stichwort, dazu Punkte aus den Aussagen
  const ARTEN = {
    mitwirkung: [[/mitwirkung/i, 3], [/§§?\s?60/, 2], [/§§?\s?(?:60,\s?)?66/, 2], [/nachzureichen|einzureichen|vorzulegen|nachreichen|reichen sie(?:[^.\n]|(?<=\d)\.|\.(?=\s?\d)){0,100}\bein\b/i, 2], [/unterlagen|nachweise|angaben/i, 1], [/versag|entzieh|entzogen/i, 3], [/aufgefordert|gebeten/i, 1], [/fehlen (?:noch )?(?:folgende |die )?(?:unterlagen|nachweise|angaben)|benötigen (?:wir|ich)/i, 3], [/bitte (?:senden|schicken|reichen|legen) sie|senden sie uns|fragebogen|vordruck|rücksendung/i, 2], [/rückfrage/i, 2]],
    einladung: [[/einladung|laden sie .* ein/i, 3], [/meldetermin|persönlich(?:es|en)? erscheinen|vorsprache|bitte kommen sie/i, 3], [/\bihr termin\b|termin zur|terminbestätigung|termin am|zum termin\b/i, 3], [/§\s?59 SGB II|§\s?309 SGB III/, 2], [/\d{1,2}(?:[:.]\d{2})?\s?Uhr/, 1], [/zimmer|raum \w|etage/i, 1], [/meldeversäumnis/i, 2], [/mitbringen|mitzubringen|bringen sie|unter vorlage/i, 1], [/bitte erscheinen sie|erscheinen sie bitte|finden sie sich[^.]{0,160}\bein\b|seien sie (?:bitte )?(?:pünktlich|rechtzeitig)/i, 2]],
    anhoerung: [[/anhörung/i, 4], [/§\s?24 (?:Zehntes|SGB X)/, 3], [/äußern|stellung (?:zu )?nehmen|stellungnahme/i, 2], [/überzahl|zu unrecht/i, 2], [/beabsichtig/i, 2], [/aktenlage/i, 1], [/anhörungsbogen|vorgeworfen|ordnungswidrigkeit/i, 2], [/§\s?55 OWiG|anhörungsschreiben|anhörungsportal|antwortbogen|gelegenheit,? sich/i, 2]],
    rueck: [[/aufhebungs- und erstattungsbescheid|erstattungsbescheid|aufhebungsbescheid/i, 4], [/§§?\s?(?:45|48|50) SGB X/, 2], [/zu erstatten|zurückzuzahlen|rückforderung/i, 2], [/rechtsbehelfsbelehrung/i, 2], [/aufgehoben|hebe .* auf/i, 2], [/widerspruch/i, 1]],
    zahlung: [[/zahlungsaufforderung|zahlungserinnerung/i, 4], [/ausstehend|offene[nr]? (?:betrag|rechnung|forderung)|begleichen/i, 2], [/mahngebühr|inkasso|mahnverfahren/i, 2], [/rechnung/i, 1], [/stadtwerke|vermieter|versicherung|energie|telekom|bank/i, 1], [/nachzahlung|forderung|überweisen sie|zahlen sie (?:bitte )?(?:den|die)/i, 2], [/geldbuße|bußgeld|rückständige (?:rundfunk)?beiträge|gesamtbetrag|gesamtforderung/i, 2], [/beitragsservice|rundfunkbeitr|hausverwaltung/i, 1]],
    mahnung: [[/\bmahnung\b/i, 3], [/^\s*(?:\d\.\s*|erste |zweite |dritte |letzte )?mahnung\s*$/im, 5], [/mahngebühr|gesamtforderung|noch nicht (?:beglichen|bezahlt|ausgeglichen)|zahlungsrückstand/i, 2], [/finanzamt|steuernummer/i, 1], [/säumniszuschl/i, 3], [/rückständig|rückstand/i, 2], [/vollstreck|pfändung/i, 2], [/§\s?2(?:40|59) AO/, 2], [/finanzkasse|steuerkonto/i, 1]],
    erinnerung: [[/steuererklärung/i, 3], [/erinnerung|erinnern/i, 2], [/verspätungszuschlag/i, 3], [/zwangsgeld/i, 2], [/§\s?(?:149|152|328) AO/, 2], [/schätz/i, 1], [/abzugeben|abgabe/i, 1]],
    steuerbescheid: [[/bescheid für (?:das jahr )?\d{4} über [^\n]{0,40}steuer|(?:einkommen|umsatz|gewerbe|grund|kraftfahrzeug)steuerbescheid(?!e?s\b)|\bsteuerbescheid(?!e?s\b)/i, 4], [/festgesetzt/i, 1], [/abschlusszahlung|nachzahlung|erstattungsbetrag|ergibt sich eine erstattung|einbehaltene[n]? lohnsteuer|anrechnung der lohnsteuer|zu versteuernde[sn]? einkommen/i, 2], [/abgabenordnung|finanzamt|finanzkasse/i, 1], [/einspruch/i, 1], [/bescheid über (?:die )?(?:[a-zäöü]*steuer\b|grundbesitzabgaben|kommunale abgaben)|abgabenbescheid|grundbesitzabgaben/i, 4], [/hebesatz|messbetrag|steuermessbescheid|kraftfahrzeugsteuer|kfz-steuer|hauptzollamt/i, 2]],
    bewilligung: [[/bewilligungsbescheid/i, 4], [/baugenehmigung|genehmigungsbescheid|feststellungsbescheid|zuweisungsbescheid|aufnahmebescheid|zulassungsbescheid/i, 2], [/bescheid über die (?:verlängerung|erteilung|bewilligung|gewährung)/i, 3], [/kindergeld|elterngeld|wohngeld|befreiung/i, 1], [/festgesetzt|gewährt/i, 1]],
    ablehnung: [[/ablehnungsbescheid/i, 4], [/nicht entsprochen werden/i, 3]],
    information: [[/sie müssen nichts (?:weiter |mehr )?(?:tun|unternehmen|veranlassen|zahlen|überweisen)/i, 4], [/nur zu ihrer information|zur kenntnis(?:nahme)?|zu ihrer information|dient (?:nur )?(?:zu ihrer |der )?information/i, 3], [/wir informieren sie|informieren wir sie|teilen (?:wir )?ihnen mit|renteninformation/i, 2], [/änderung/i, 1], [/rechtlich unverbindlich|ersetzt keinen (?:rechtsverbindlichen )?\w*bescheid|unverbindliche (?:auskunft|information|prognose)/i, 3], [/renteninformation|rentenauskunft|leistungsprognose/i, 2], [/bescheinigung über|erstbelehrung|belehrung gemäß|benachrichtigung über/i, 2], [/hiermit (?:wird |werden )?(?:[^.\n]|\.(?=\s?\d)|(?<=\d)\.){0,120}\b(?:bestätigt|bescheinigt)|bestätigen (?:wir )?(?:ihnen )?hiermit|wir bestätigen (?:ihnen )?(?:den|die|das)\b/i, 3], [/bewahren sie (?:[^.\n]){0,60}\bauf\b/i, 2], [/bestätigung|bescheinigung/i, 1]],
    aufforderung: [[/androhung|angedroht|zwangsmittel|zwangsgeld|zwangsweise|ersatzvornahme|außerbetriebsetzung/i, 3], [/(?:sie werden|werden sie) (?:hiermit )?aufgefordert|wir fordern sie (?:hiermit )?auf|\banordnung\b|\bverfügung\b|wird (?:hiermit )?angeordnet/i, 3], [/sofortige vollziehung|keine aufschiebende wirkung/i, 2], [/§\s?80 Abs\.\s?2|VwGO/, 1]],
    beitragsbescheid: [[/beitragsbescheid|festsetzung der beiträge|beiträge (?:werden|wird)\b[^.]{0,120}festgesetzt|monatsbeitrag|gesamtbeitrag|elternbeitrag|kostenbeitrag|festsetzung des (?:monatlichen )?\w*beitrags/i, 4], [/§\s?90 SGB VIII|kindertages|\bkita\b|einkommensstufe|beitragssatzung/i, 2], [/krankenversicherung|pflegeversicherung|krankenkasse|beitragssatz|zusatzbeitrag/i, 2], [/§\s?240 SGB V|beitragspflichtige einnahmen|beitragskonto|versichertennummer/i, 2]],
    mahnbescheid: [[/^\s*(?:betreff:?[^\n]*)?mahnbescheid\b/im, 8], [/mahnbescheid/i, 2], [/mahngericht|antragsteller(?:in)?\b|antragsgegner/i, 3], [/vollstreckungsbescheid|§§?\s?688|\bZPO\b/i, 2]],
    nachlass: [[/nachlassgericht|nachlasssache|testament\b[^.]{0,80}eröffnet|eröffnung einer verfügung von todes wegen|erbschein|erbschaft/i, 4], [/ausschlag/i, 3], [/erblasser|verstorben/i, 2]],
    abholung: [[/liegt(?:[^.\n]|(?<=\d)\.(?=\d)){0,80}zur (?:\w+ )?(?:abholung|aushändigung) bereit|zur abholung bereit|kann (?:ab \S+ )?abgeholt werden/i, 4], [/hergestellt|fertiggestellt|fertigstellung|eingetroffen|ist fertig/i, 2], [/abholung|aushändigung|abholen/i, 1], [/personalausweis|reisepass|aufenthaltstitel|führerschein|ausweisdokument|\beat\b/i, 1]]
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
      if (au.antrag && au.antrag.z === 'teilweise') { punkte.bewilligung += 4; punkte.ablehnung += 2; }
      if (au.antrag && au.antrag.z === 'nein') { punkte.ablehnung += 6; treffer.ablehnung.push({ s: au.antrag.s, e: au.antrag.e, wort: 'Antrag abgelehnt' }); }
      if (au.zahlung && au.zahlung.z === 'ja' && !au.lastschrift) { punkte.zahlung += 2; punkte.information -= 3; }
      // Brief sagt „nicht / noch nicht zahlen“: keine Zahlungsaufforderung
      if (au.zahlung && ['nein', 'nochnicht', 'nichterneut'].includes(au.zahlung.z)) { punkte.zahlung -= 4; punkte.mahnung -= 2; }
      // Ein Bescheid mit Abholtermin bleibt ein Bescheid – die Abholung steht dann bei „Was tun?“
      if (au.antrag && au.antrag.z === 'ja') punkte.abholung -= 3;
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
      if (!rest && (/^[A-ZÄÖÜ][\wäöüß\- ]{1,30},\s*(den\s)?$/.test(vor) || /(?<![a-zäöüß])datum:?\s*$/i.test(vor) || (!vor.trim() && t.s < text.length / 2))) {
        if (t.d > plusTage(heute, 14) || t.d < plusTage(heute, -730)) { (f.plausibel = f.plausibel || []).push('Briefdatum ' + t.roh + ' unplausibel'); continue; }
        f.datum = { d: t.d, s: t.s, e: t.e, ocr: t.ocr }; break;
      }
    }
    const ab = f.datum ? f.datum.d : null;
    // Frist: Datum nach „bis (zum)“, „spätestens“, „fällig am“ … – kein Zeitraum, keine Gültigkeit. Alle Kandidaten sammeln.
    const kand = [];
    for (const t of daten) {
      if (ab && t.d < ab) continue;
      const vor = text.slice(Math.max(0, t.s - 60), t.s);
      if (!/(?:bis(?:\s+spätestens)?(?:\s+zum)?|spätestens(?:\s+(?:bis|zum|am))?(?:\s+zum)?|bis einschließlich|fällig (?:am|zum)|zahlbar (?:bis|am)|zahlungsziel:?)\s*$/i.test(vor)) continue;
      if (/^\s*(?:verlängert|befristet|gültig|erteilt|bewilligt|gewährt|genehmigt|erlaubt|gestattet)\b/i.test(text.slice(t.e, t.e + 30))) continue;
      if (t.d > plusTage(ab || heute, 548)) { (f.plausibel = f.plausibel || []).push('Datum ' + t.roh + ' liegt unplausibel weit in der Zukunft'); continue; }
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
        if (/widerspruch|einspruch|klage|rechtskraft|bekanntgabe/i.test(st.t) && !/(?:aufgefordert|bitte)\b[^.]*\b(?:zu begleichen|zu zahlen|zu bezahlen|zu überweisen)\b/i.test(st.t)) continue;
        if (rbb && st.s > rbb.index) continue;
        if (!/send|schick|zahl|überweis|begleich|reich|zurück|äußer|melden|mitteil|vorleg|abgeb|einzu|abhol|holen sie|nach (?:zugang|erhalt|eingang)|(?:ab|nach|seit) (?:der )?zustellung/i.test(st.t)) continue;
        const m = DAUER.exec(st.t);
        if (!m) continue;
        f.frist = { d: dauer(m, plusTage(ab, 4)), s: st.s, e: st.e, calc: 'Zugang am 4. Tag nach dem Briefdatum angenommen' };
        break;
      }
    }
    // Ausschlagung einer Erbschaft: sechs Wochen ab Bekanntgabe (Zugang am 4. Tag angenommen)
    { const st = ss.find(x => /ausschlag/i.test(x.t) && DAUER.test(x.t)); if (st && ab) f.ausschlagung = { d: dauer(DAUER.exec(st.t), plusTage(ab, 4)), s: st.s, e: st.e }; }
    if (typ === 'nachlass' && f.ausschlagung && !f.frist) f.frist = Object.assign({ calc: 'Zugang am 4. Tag nach dem Briefdatum angenommen – gilt nur, wenn Sie das Erbe ausschlagen wollen' }, f.ausschlagung);
    // Widerspruchs-/Einspruchsfrist aus der Rechtsbehelfsbelehrung
    const RB = /(widerspruch|einspruch|klage)/i;
    let rb = ss.find(s => RB.test(s.t) && DAUER.test(s.t));
    if (!rb) {
      const i = ss.findIndex((s, k) => RB.test(s.t) && ss[k + 1] && DAUER.test(ss[k + 1].t) && !/\n\s*\n/.test(text.slice(s.e, ss[k + 1].s)) && !/zahl|überweis/i.test(ss[k + 1].t));
      if (i >= 0) rb = { s: ss[i].s, e: ss[i + 1].e, t: ss[i].t + ' ' + ss[i + 1].t };
    }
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
    // Frist „spätestens bis zum Einschulungstag / Termin“ = Tag des Termins
    if (!f.frist && f.termin) { const st = ss.find(x => /bis (?:spätestens )?zum (?:einschulungstag|termin|tag (?:des termins|der einschulung)|ersten schultag)\b/i.test(x.t)); if (st) { const d = new Date(f.termin.d); d.setHours(0, 0, 0, 0); const was = /(?:den|die|das) ([^.]{5,160}?) vorzulegen/i.exec(st.t); f.frist = { d, s: st.s, e: st.e, calc: 'Tag des Termins', was: was ? was[0].replace(/ vorzulegen$/, '') : null }; } }
    // Betrag: zuerst im Zahlungssatz, dann „Gesamt…“, dann je Briefart
    const schonBezahlt = t => /bereits (?:entrichtet|bezahlt|gezahlt|überwiesen|beglichen)\w*[^.\d]{0,50}$/i.test(text.slice(Math.max(0, t.s - 80), t.s)) || /^\s*(?:EUR|Euro|€)?\s*(?:wurden? |haben sie )?(?:bereits |schon )(?:gezahlt|bezahlt|entrichtet|überwiesen|beglichen|eingegangen)/i.test(text.slice(t.e, t.e + 40))
      || (/^[^.]{0,40}\([^)]{0,40}\b(?:bereits |schon |vor ort |bar )?(?:beglichen|bezahlt|gezahlt|entrichtet)\)/i.test(text.slice(t.e, t.e + 90)) && !/nicht/i.test(text.slice(t.e, t.e + 90).split(')')[0]));
    const zeilenVon = t => { const a = text.lastIndexOf('\n', t.s - 1) + 1, e = text.indexOf('\n', t.e); return text.slice(a, e < 0 ? text.length : e); };
    // Tabelle, deren Gesamtzeile „bereits beglichen“ sagt: alle Posten sind bezahlt
    const tabelleBezahlt = t => {
      if (!zeilenVon(t).includes('|')) return false;
      const zl = text.split('\n'); let p = 0, i = 0;
      for (; i < zl.length; i++) { if (t.s < p + zl[i].length + 1) break; p += zl[i].length + 1; }
      let a = i, e = i;
      while (a > 0 && (zl[a - 1].includes('|') || /^\s*[-=_]{5,}\s*$/.test(zl[a - 1]))) a--;
      while (e < zl.length - 1 && (zl[e + 1].includes('|') || /^\s*[-=_]{5,}\s*$/.test(zl[e + 1]))) e++;
      return /bereits (?:beglichen|bezahlt|gezahlt|entrichtet)|schon bezahlt/i.test(zl.slice(a, e + 1).join('\n'));
    };
    // Einzelpreis oder Rechengrundlage („Messbetrag 112,50 EUR“, „× 0,85 EUR“) ist nie der Betrag
    const einzelpreis = t => /(?:×|\bx\b|\bje\b|\bpro\b|messbetrag|grundlage|hebesatz)\s*$/i.test(text.slice(Math.max(0, t.s - 25), t.s)) || /^\s*(?:EUR|Euro|€)?\s*(?:×|\/\s?\w|je\b|pro\b)/i.test(text.slice(t.e, t.e + 12));
    const steuerAnteil = t => /(?:mwst|ust|umsatzsteuer|mehrwertsteuer|netto(?:betrag)?|zzgl)\.?[^\n\d]{0,20}(?:\d{1,2}\s?%[^\n\d]{0,12})?\s*$/i.test(text.slice(Math.max(0, t.s - 40), t.s).replace(/\n/g, ' '));
    const hypothetisch = t => /\b(?:wären sie|bekämen sie|würden sie|hätten sie|erhielten sie)\b/i.test((satzVon(t.s) || {}).t || '');
    const betraege = tk.filter(t => t.art === 'betrag' && !schonBezahlt(t) && !tabelleBezahlt(t) && !einzelpreis(t) && !steuerAnteil(t) && !hypothetisch(t));
    // Summe mit Kennwort direkt davor (gleiche Zeile oder Zeile davor): „Gesamtforderung 35,50 €“, „Rechnungsbetrag⏎487,90 €“
    const SUMME = /(?:gesamtforderung|gesamtbetrag|gesamtbeitrag|gesamtsumme|rechnungsbetrag|endbetrag|zahlbetrag|zu zahlen(?:der betrag)?|offener betrag|noch offen|bruttobetrag|summe)[^\n\d(]{0,40}(?:\([^)\n]{0,60}\))?[^\n\d]{0,10}(?:\n\s*)?(?:[^\n\d]{0,6})?$/i;
    const mitSumme = betraege.filter(t => SUMME.test(text.slice(Math.max(0, t.s - 70), t.s)));
    const imSatz = (t, re) => re.test((satzVon(t.s) || {}).t || '');
    let b = null;
    const zahlJa = au.zahlSaetze ? au.zahlSaetze.filter(x => x.z === 'ja') : [];
    for (const zs of zahlJa) { const drin = betraege.filter(t => t.s >= zs.s && t.e <= zs.e); b = drin.find(t => mitSumme.includes(t)) || (drin.length === 1 ? drin[0] : null) || drin[0] || null; if (b) break; }
    // Zahlungssatz ohne Betrag („Bitte überweisen Sie den Rechnungsbetrag …“): die genannte Summe nehmen
    if (!b && zahlJa.length && mitSumme.length && ['zahlung', 'mahnung', 'unbekannt', 'steuerbescheid', 'rueck'].includes(typ)) b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0];
    // Rate („jeweils 216,80 EUR vierteljährlich“): Betrag ist der Gesamtbetrag, die Rate wird gemerkt
    if (b && imSatz(b, /jeweils|je rate|\braten\b|vierteljahres|vierteljährlich|quartal|monatlich/i)) {
      const g = betraege.find(t => t !== b && t.wert > b.wert && imSatz(t, /gesamt|jahresbetrag|jahressteuer/i));
      if (g) { f.rate = { wert: b.wert, roh: b.roh }; b = g; }
    }
    if (!b && ['mahnung', 'zahlung', 'unbekannt', 'rueck'].includes(typ)) b = betraege.find(t => imSatz(t, /gesamt/i));
    if (!b) {
      if (typ === 'mahnung' || typ === 'zahlung') b = betraege.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (typ === 'rueck' || typ === 'anhoerung') b = betraege.find(t => imSatz(t, /erstatten|zu unrecht|überzahl|aufgehoben|zurück/i)) || betraege[0];
      else if (typ === 'steuerbescheid') b = betraege.find(t => imSatz(t, /abschlusszahlung|nachzahlung|erstattung|zu zahlen|guthaben/i) && !imSatz(t, /zu versteuernde/i)) || betraege.find(t => imSatz(t, /gesamtbetrag|jahresbetrag|jährliche|festgesetzte steuer/i));
      else if (typ === 'unbekannt' && mitSumme.length) b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (typ === 'information') b = betraege.find(t => imSatz(t, /auszahl|erstatt|überwiesen|gutgeschrieben|zurückgezahlt/i)) || null;
      else if (typ === 'beitragsbescheid') b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0] || betraege.find(t => imSatz(t, /gesamt|monatsbeitrag|beitrag beträgt/i));
      else if (typ === 'mahnbescheid') b = mitSumme.slice().sort((x, y) => y.wert - x.wert)[0] || betraege.slice().sort((x, y) => y.wert - x.wert)[0];
      else if (['unbekannt', 'bewilligung', 'ablehnung'].includes(typ)) {
        const nutzbar = betraege.filter(t => !imSatz(t, /zuzüglich|mahngebühr|hinzu kommen|bemessung|entgelt|brutto|zu versteuernde/i));
        b = nutzbar.find(t => imSatz(t, /auszahl|gesamtleistung|gesamtbetrag|insgesamt|gesamt/i)) || nutzbar.find(t => imSatz(t, /monatlich/i)) || nutzbar[0];
      }
      else if (['einladung', 'abholung', 'mitwirkung', 'aufforderung', 'nachlass'].includes(typ)) b = betraege.find(t => imSatz(t, /gebühr|kosten|zu zahlen|zahlen sie|bezahlen|beträgt/i));
    }
    if (b) { const st = satzVon(b.s); f.betrag = { wert: b.wert, roh: b.roh, ocr: b.ocr, s: st ? st.s : b.s, e: st ? st.e : b.e }; }
    // Gebühr, für die ein eigener Bescheid kommt: zeigen, aber jetzt nicht zahlen
    if (b && imSatz(b, /gesondert(?:e[nr]?)? (?:kosten|gebühren)?(?:bescheid|rechnung)|(?:kosten|gebühren)(?:bescheid|rechnung) (?:separat|folgt|gesondert)|ergeht (?:ein |eine )?gesonderte/i)) f.betrag.separat = true;
    { const g = /^\s*antragsteller(?:in)?:\s*(.+)$/im.exec(text) || /\bdie antragstellerin \(([^,)]+)/i.exec(text); if (g) f.glaeubiger = g[1].trim(); }
    { const z = ss.find(x => /bewilligungszeitraum/i.test(x.t) && /endet am|bis (?:zum )?\d/i.test(x.t)); if (z) { const d = daten.filter(t => t.s >= z.s && t.e <= z.e).pop(); if (d) f.bewilligtBis = d.d; } }
    if (typ === 'beitragsbescheid' && b) {
      if (!au.zahlung) f.zahlung = { z: 'ja', s: f.betrag.s, e: f.betrag.e };
      const st = ss.find(x => /festgesetzt/i.test(x.t)); if (st) { const d = daten.find(t => t.s >= st.s && t.e <= st.e && /ab (?:dem )?$/i.test(text.slice(Math.max(0, t.s - 9), t.s))); if (d) f.gueltigAb = d.d; }
      const fa = /fällig (?:am|zum|bis) ([^|)\n]{3,40})/i.exec(zeilenVon(b)) || /fällig (?:am|zum|bis) ([^.\n]{3,40})/i.exec((satzVon(b.s) || {}).t || ''); if (fa) f.faellig = fa[1].trim();
    }
    if (au.lastschrift) { f.lastschrift = true; const d = tk.find(t => t.art === 'datum' && t.s >= au.lastschrift.s && t.e <= au.lastschrift.e); if (d) f.abbuchung = d.d; }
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
      if (liste.length) { f.unterlagen = liste; if (/mitbringen|mitzubringen|bringen sie/i.test(ss[i].t)) f.mitbringen = true; break; }
    }
    if (!f.unterlagen) for (const st of ss) {
      if (st.punkt) continue;
      const m = /\bbringen sie (?:bitte )?(.+?) mit\b(?=\s*(?:[.,;:]|$))/i.exec(st.t) || /\bmitzubringen (?:sind|ist)\s*:?\s*(.+?)\.?$/i.exec(st.t) || (/erscheinen|einfinden|finden sie sich|vorsprache|termin|abhol|kommen sie/i.test(st.t) ? /\bunter vorlage (?:Ihre[rs]?\s+)?(.+?)(?:\s+(?:ein|mit|vor|bei))?(?=[.,;]|$)/i.exec(st.t) : null);
      if (!m || /\bfolgende|\bfolgendes|nachstehend|nachfolgend/i.test(m[1])) continue;
      let x = m[1].replace(/\s*\([^()]*(?:§|\b(?:AufenthV|AufenthG|OWiG|SGB|AO|BMG)\b)[^()]*\)/g, '');
      const VORSPANN = /^(?:zu (?:diesem|dem|Ihrem|ihrem|unserem) \S+|zur \S+|zum \S+|unbedingt|bitte|auch|außerdem|zusätzlich|ebenfalls|dazu|dafür)\s+/i;
      while (VORSPANN.test(x)) x = x.replace(VORSPANN, '');
      x = x.replace(/\s*\(\s*((?:sowie|und|oder|ggf\.|bzw\.)[^()]*)\)/gi, ', $1').replace(/^(gültig|aktuell|amtlich)er\b/i, '$1e');
      const teile = x.split(/\s*,\s+|\s+sowie\s+|\s+und\s+(?=(?:Ihr|Ihre|Ihren|Ihrem|den|die|das|eine?n?|gültige[nr]?)\b)/i).map(t => t.replace(/^(?:sowie|und)\s+/i, '').trim()).filter(t => t.length > 2);
      if (teile.length) { f.unterlagen = teile.map(t => ({ text: t, s: st.s, e: st.e })); f.mitbringen = true; break; }
    }
    if (!f.unterlagen) for (const st of ss) {
      const m = !st.punkt && /\breichen sie (?:bitte )?(.+?) ein\b(?=\s*(?:[.,;:]|$))/i.exec(st.t);
      if (!m || /\bfolgende|nachstehend|nachfolgend|\bunterlagen\b/i.test(m[1])) continue;
      f.unterlagen = [{ text: m[1].replace(/^(?:ein|eine|einen)\s+/i, '').replace(/\s*\([^)]*\)/g, '').trim(), s: st.s, e: st.e }]; break;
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
    // Varianten: so wie im Brief, ohne Vorspann („Hinweis:“, „Rechtsbehelfsbelehrung:“ …), erster Buchstabe groß (Satz direkt nach der Anrede)
    const ohne = x.replace(/^(?:Rechtsbehelfsbelehrung|Rechtsfolgenbelehrung|Hinweis|Hinweise|Wichtig|Achtung|Zahlungshinweis|Datenschutzhinweis|Bitte beachten)\s*:\s*/i, '');
    const ohne2 = x.replace(/^[A-ZÄÖÜ][^:.]{2,60}:\s+(?=[A-ZÄÖÜ])/, '');
    const varianten = [...new Set([x, ohne, ohne2].flatMap(v => [v, v.charAt(0).toUpperCase() + v.slice(1)]))];
    for (const v of varianten) for (const [id, re, vorlagen] of liste) {
      const m = re.exec(v);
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
    let von = ss.findIndex(s => ANREDE.test(s.t.trim()));
    if (von < 0) von = ss.findIndex(s => /^betreff\b/i.test(s.t.trim()));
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
  const ART_NAME = { steuerbescheid: 'steuerbescheid', rueck: 'rueckforderung', erinnerung: 'erinnerung_steuer', zahlung: 'zahlungsaufforderung', unbekannt: 'sonstiges' };
  const euro = w => { const [i, d] = w.toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' EUR'; };
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function zuTun(r) {
    const f = r.f, T = r.text || '', fr = f.frist ? dmy(f.frist.d) : null, be = f.betrag ? euro(f.betrag.wert) : 'den Betrag';
    const termin = f.termin ? 'am ' + dmy(f.termin.d) + ' um ' + hhmm(f.termin.d) + ' Uhr' : null;
    const mit = f.mitbringen && f.unterlagen ? ' Mitbringen: ' + f.unterlagen.map(u => u.text).join(', ') + '.' : '';
    const wehr = f.wfrist ? ' Nicht einverstanden? Bis ' + dmy(f.wfrist.d) + ' ' + (f.rechtsbehelf || 'Widerspruch') + ' einlegen.' : '';
    const gebuehr = f.betrag && /gebühr|kosten/i.test(T.slice(f.betrag.s, f.betrag.e)) ? ' Gebühr laut Brief: ' + euro(f.betrag.wert) + '.' : '';
    let angabe = '';
    const ang = /(?:unter|mit) (?:zwingender |genauer |vollständiger )?angabe (?:des|der|ihres|ihrer|unseres) (kassenzeichens|aktenzeichens|steuernummer|kundennummer|bg-nummer|beitragsnummer|vorgangsnummer|versichertennummer)/i.exec(T);
    if (ang) { const lab = ang[1].toLowerCase().replace(/s$/, ''), n = (r.tk || []).find(t => t.art === 'nummer' && t.label.toLowerCase() === lab); if (n) angabe = ' Bei der Überweisung ' + n.label + ' ' + n.roh + ' angeben.'; }
    const ZN = { nein: 'Nichts bezahlen – laut Brief ist keine Zahlung nötig.', nochnicht: 'Noch nichts bezahlen – laut Brief ist die Zahlung noch nicht fällig.', nichterneut: 'Nicht noch einmal bezahlen – die Zahlung ist schon eingegangen.', konflikt: 'Brief genau lesen: Er sagt zahlen und nicht zahlen.' };
    const zn = f.zahlung && f.zahlung.z !== 'ja' ? ZN[f.zahlung.z] : null;
    const frueh = /spätestens (\d+) minuten vor(?:her|\s+(?:beginn|dem termin|terminbeginn))?/i.exec(T);
    const vorher = frueh ? ' Spätestens ' + frueh[1] + ' Minuten vorher da sein.' : '';
    const separat = f.betrag && f.betrag.separat ? ' Für die Gebühr von ' + euro(f.betrag.wert) + ' kommt eine eigene Zahlungsaufforderung (Bescheid oder Rechnung) – erst dann bezahlen.' : '';
    const abbuch = f.lastschrift ? be + (f.rate ? ' (in Raten zu je ' + euro(f.rate.wert) + ')' : '') + ' werden ' + (f.abbuchung ? 'am ' + dmy(f.abbuchung) + ' ' : '') + 'per Lastschrift abgebucht – nichts überweisen, nur das Konto gedeckt halten.' : null;
    const melden = /mitteilungspflicht|teilen sie (?:uns )?(?:jede|alle) änderung|(?:jede|alle) änderung(?:en)?[^.]{0,120}(?:mitzuteilen|zu melden|mitteilen|anzuzeigen)|(?:benachrichtigen|informieren) sie(?: uns)?[^.]{0,60}(?:unverzüglich|sofort)|änderungen[^.]{0,60}(?:sofort|unverzüglich) mit/i.test(T) ? ' Änderungen sofort melden (welche, steht im Brief).' : '';
    if (zn && ['mahnung', 'zahlung', 'unbekannt', 'information', 'bestaetigung', 'benachrichtigung'].includes(r.typ)) return zn;
    const zahlen = f.zahlung && f.zahlung.z === 'ja' ? (abbuch || be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' + angabe) : '';
    let base;
    switch (r.typ) {
      case 'mitwirkung': base = 'Die verlangten Unterlagen ' + (fr ? 'bis ' + fr + ' ' : '') + 'einreichen.'; break;
      case 'einladung': base = (termin ? 'Am ' + termin.slice(3) + ' zum Termin gehen.' : 'Zum Termin gehen.') + vorher + mit + (separat || gebuehr); break;
      case 'aufforderung':
        if (/versicherungsbestätigung|\bevb\b|versicherungsschutz/i.test(T)) base = (fr ? 'Bis ' + fr + ' ' : 'Sofort ') + 'die Versicherung eine neue Versicherungsbestätigung (eVB) an die Zulassungsstelle schicken lassen – oder das Auto abmelden. Bis dahin nicht fahren und nicht auf öffentlichen Straßen abstellen.';
        else base = (fr ? 'Bis ' + fr + ' ' : '') + 'erledigen, was das Amt verlangt – sonst setzt es die angedrohten Zwangsmittel durch.';
        if (f.wfrist && /keine aufschiebende wirkung|sofortige vollziehung/i.test(T)) base += ' Ein Widerspruch (bis ' + dmy(f.wfrist.d) + ') hält die Anordnung nicht auf.';
        base += separat;
        break;
      case 'abholung': base = (termin ? 'Dokument ' + termin + ' abholen.' : fr ? 'Dokument bis ' + fr + ' abholen.' : 'Dokument abholen.') + mit + gebuehr; break;
      case 'anhoerung':
        if (/personalien|angaben (?:zu|über) ihre(?:r)? person/i.test(T) && /owig|ordnungswidrigkeit|bußgeld/i.test(T)) base = (fr ? 'Bis ' + fr + ' antworten' : 'Antworten') + ': Angaben zur Person sind Pflicht, zum Vorwurf dürfen Sie schweigen.' + (/nicht selbst geführt|fahrzeugführer/i.test(T) ? ' Ist jemand anderes gefahren: Fahrer nennen.' : '');
        else base = 'Sich ' + (fr ? 'bis ' + fr + ' ' : '') + 'zum Vorwurf oder Sachverhalt äußern (freiwillig).';
        break;
      case 'rueck': base = 'Bescheid prüfen: ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch einlegen oder ' + be + (fr ? ' bis ' + fr : '') + ' zurückzahlen.'; break;
      case 'mahnung': case 'zahlung': base = abbuch ? abbuch + wehr : be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' + angabe + wehr + (f.wfrist && /keine aufschiebende wirkung/i.test(T) ? ' Ein Widerspruch stoppt die Zahlungspflicht nicht.' : ''); break;
      case 'mahnbescheid': {
        const bis = fr || (f.wfrist ? dmy(f.wfrist.d) : null);
        base = (bis ? 'Bis ' + bis + ' handeln: ' : 'Schnell handeln: ') + 'Stimmt die Forderung, ' + be + ' an ' + (f.glaeubiger || 'die Antragstellerin') + ' zahlen – nicht an das Gericht. Stimmt sie nicht oder nur teilweise, beim Gericht Widerspruch einlegen (Vordruck liegt meist bei). Nichts tun ist am schlechtesten: Dann droht ein Vollstreckungsbescheid und eine Pfändung.';
        if (/nicht geprüft/i.test(T)) base += ' Das Gericht hat die Forderung nicht geprüft.';
        break;
      }
      case 'beitragsbescheid':
        base = (f.betrag ? be + ' monatlich' : 'Den neuen Beitrag') + (f.gueltigAb ? ' ab ' + dmy(f.gueltigAb) : '') + ' zahlen' + (f.faellig ? ' (fällig ' + f.faellig.replace(/^am /, '') + ')' : '') + '. Stimmt etwas nicht? ' + (f.wfrist ? 'Bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch einlegen.' + (/einkommensrückgang|einkommensverschlechterung|einkünfte[^.]{0,60}verringern|anpassung[^.]{0,40}beantragen|antrag auf [^.]{0,40}erlass/i.test(T) ? ' Sinkt Ihr Einkommen deutlich, können Sie eine Anpassung oder Ermäßigung beantragen.' : '');
        break;
      case 'erinnerung': base = 'Steuererklärung' + (fr ? ' bis ' + fr : '') + ' abgeben.'; break;
      case 'steuerbescheid': {
        const rb = f.rechtsbehelf || 'Einspruch', bis = f.wfrist ? 'Bis ' + dmy(f.wfrist.d) + ' ' : '';
        if (abbuch) base = abbuch + ' Nicht einverstanden? ' + bis + rb + ' einlegen – die Zahlung bleibt trotzdem fällig.';
        else if (f.zahlung && f.zahlung.z === 'ja') base = (/nachzahlung|abschlusszahlung/i.test(T) ? 'Nachzahlung ' : '') + be + (fr ? ' bis ' + fr : '') + ' überweisen' + angabe.replace(/^ Bei der Überweisung (.*) angeben\.$/, ' – mit $1') + '. Nicht einverstanden? ' + bis + rb + ' einlegen – die Zahlung bleibt trotzdem fällig.';
        else base = 'Bescheid prüfen. Bei Fehlern ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + rb + ' einlegen.';
        break;
      }
      case 'bewilligung': {
        const auflagen = /nebenbestimmungen|\bauflagen\b/i.test(T);
        const teil = f.antrag && f.antrag.z === 'teilweise';
        base = teil ? 'Der Antrag wurde nur teilweise genehmigt. Prüfen, was abgelehnt wurde – dagegen ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + 'Widerspruch möglich.' : termin ? (f.antrag ? 'Der Antrag wurde genehmigt. ' : '') + 'Termin ' + termin + ' wahrnehmen.' + mit : auflagen ? 'Der Antrag wurde genehmigt – mit Auflagen. Auflagen lesen und einhalten.' : 'Nichts zu tun – der Antrag wurde genehmigt. Bescheid prüfen und aufheben.';
        if (f.frist && f.frist.was) base += ' Bis ' + dmy(f.frist.d) + ' vorlegen: ' + f.frist.was + '.';
        if (f.unterlagen && !f.mitbringen) base += ' Einreichen: ' + f.unterlagen.map(u => u.text).join(', ') + '.';
        const bb = /baubeginn[^.]*?(mindestens (?:eine|einen|zwei|drei|\d+) (?:woche|wochen|tag|tage|werktag|werktage)n?) vor/i.exec(T);
        if (bb) base += ' Baubeginn ' + bb[1] + ' vorher schriftlich anzeigen.';
        if (f.bewilligtBis && /weiterleistungsantrag|weiterbewilligungsantrag|folgeantrag|weiterbewilligung/i.test(T)) base += ' Rechtzeitig vor dem ' + dmy(f.bewilligtBis) + ' einen Weiterleistungsantrag stellen.';
        base += melden + separat;
        break;
      }
      case 'bescheid':
        base = zahlen ? zahlen.replace('wenn die Forderung stimmt', 'wenn der Bescheid stimmt') + wehr : 'Bescheid prüfen' + (fr ? ' und bis ' + fr + ' erledigen, was er verlangt' : '') + '.' + wehr;
        break;
      case 'bestaetigung': base = 'Nichts zu tun – Bestätigung prüfen und aufheben.' + (termin ? ' Termin ' + termin + ' wahrnehmen.' + mit : fr ? ' Frist im Brief: bis ' + fr + '.' : '') + (zahlen ? ' ' + zahlen : ''); break;
      case 'benachrichtigung': base = (termin ? 'Termin ' + termin + ' wahrnehmen.' + mit : fr ? 'Bis ' + fr + ' erledigen, was im Brief verlangt wird.' : 'Brief lesen und aufheben.') + (zahlen ? ' ' + zahlen : '') + melden; break;
      case 'bussgeldbescheid':
        base = (abbuch || be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn der Vorwurf stimmt.' + angabe) + ' Nicht einverstanden? ' + (f.wfrist ? 'Bis ' + dmy(f.wfrist.d) + ' ' : 'Innerhalb von zwei Wochen nach der Zustellung ') + 'schriftlich Einspruch einlegen.' + (/fahrverbot/i.test(T) ? ' Fahrverbot beachten – im Brief steht, ab wann es gilt und wohin der Führerschein muss.' : '');
        break;
      case 'ablehnung': base = 'Ablehnung prüfen und bei Bedarf ' + (f.wfrist ? 'bis ' + dmy(f.wfrist.d) + ' ' : '') + (f.rechtsbehelf || 'Widerspruch') + ' einlegen.'; break;
      case 'nachlass': {
        base = 'Erbe annehmen: nichts tun.' + (f.ausschlagung ? ' Erbe ausschlagen (z. B. wenn es Schulden gibt): bis ' + dmy(f.ausschlagung.d) + ' beim Nachlassgericht oder bei einem Notar erklären – danach gilt das Erbe als angenommen.' : ' Wer ausschlagen will, muss die Frist im Brief beachten.');
        if (/erbschein/i.test(T)) base += ' Für Bank oder Grundbuch braucht man meist einen Erbschein – den extra beantragen.';
        base += separat;
        break;
      }
      case 'information': {
        const vorl = /(?:ist|sind) (?:dem|der|beim|bei der) (\w+) im Original vorzulegen/i.exec(T);
        base = vorl ? 'Die Bescheinigung im Original dem ' + vorl[1] + ' geben und eine Kopie behalten.' : (/bewahren sie|aufbewahren/i.test(T) ? 'Nichts zu tun – Angaben prüfen und das Schreiben gut aufbewahren.' : 'Nichts zu tun – das Schreiben dient nur zur Information.');
        if (/kontenklärung/i.test(T)) base += ' Fehlt etwas im Versicherungsverlauf, eine Kontenklärung beantragen.';
        break;
      }
      default: base = abbuch ? abbuch + wehr : f.zahlung && f.zahlung.z === 'ja' ? be + (fr ? ' bis ' + fr : '') + ' bezahlen, wenn die Forderung stimmt.' : termin ? 'Termin ' + termin + ' wahrnehmen.' + mit : fr ? 'Brief prüfen und bis ' + fr + ' reagieren.' : 'Brief prüfen.';
    }
    return zn ? base + ' ' + zn : base;
  }
  function ergebnis(r) {
    const f = r.f;
    const fr = (f.fristKandidaten ? f.fristKandidaten.map(k => k.d) : f.frist ? [f.frist.d] : []).slice().sort((a, b) => a - b);
    const weitere = fr.slice(1).concat(f.wfrist ? [f.wfrist.d] : []).concat(f.ausschlagung && !(f.frist && +f.frist.d === +f.ausschlagung.d) ? [f.ausschlagung.d] : []);
    const hinweise = [];
    if (f.fristKandidaten) hinweise.push('mehrere mögliche Fristen');
    if (f.frist && f.frist.calc) hinweise.push('Frist berechnet: ' + f.frist.calc);
    if (f.unsicher && f.unsicher.length) hinweise.push('unsicher gelesen: ' + f.unsicher.map(u => u.roh).join(', '));
    if (r.art.kandidaten && r.art.kandidaten.length) hinweise.push('Briefart unsicher: ' + r.art.kandidaten.join(' / '));
    if (f.plausibel) hinweise.push(...f.plausibel);
    if ((f.frist && f.frist.calc || f.wfrist) && /(?:ab|nach|seit) (?:der |seiner |ihrer )?zustellung/i.test(r.text)) hinweise.push('Frist läuft ab Zustellung – das genaue Datum steht auf dem gelben Umschlag; berechnet ist Briefdatum + 4 Tage');
    if (f.lastschrift) hinweise.push('wird per Lastschrift abgebucht – nicht zusätzlich überweisen');
    if (f.betrag && f.betrag.separat) hinweise.push('für den Betrag kommt ein eigener Kosten- oder Gebührenbescheid');
    const aus = {
      absender: f.absender ? f.absender.text : null,
      briefdatum: f.datum ? dmy(f.datum.d) : null,
      briefart: ART_NAME[r.typ] || r.typ,
      frist: fr.length ? dmy(fr[0]) : null,
      weitere_fristen: weitere.map(dmy),
      termin: f.termin ? dmy(f.termin.d) + ' ' + hhmm(f.termin.d) : null,
      betrag: f.betrag ? euro(f.betrag.wert) : null,
      zahlung: f.zahlung ? f.zahlung.z : null,
      antrag: f.antrag ? f.antrag.z : null,
      lastschrift: !!f.lastschrift,
      zu_tun: zuTun(r),
      hinweise
    };
    if (!r.kombi) return aus;
    // Kombi: die acht Felder genau so, wie die Wortketten-Engine sie liest; dazu „Was tun?“, Hinweise und Prüfstellen
    // Wortlaut mit „passt nicht“: Kleinkrams Brief-Bildschirm zeigt solche Hinweise schon heute als Warnung an
    const NAME = { frist: 'Frist', termin: 'Termin', betrag: 'Betrag', zahlung: 'Zahlen ja/nein' };
    r.pruefen.forEach(p => hinweise.push(NAME[p.feld] + ' passt nicht zusammen: ' + (p.wortketten && p.claude ? 'Die zwei Leser lesen „' + p.wortketten + '“ und „' + p.claude + '“' : 'Nur einer der zwei Leser findet „' + (p.wortketten || p.claude) + '“') + ' – bitte am Brief prüfen.'));
    // anzeige: was Kleinkram zeigt (Wortketten-Felder, Lücken ergänzt); felder: die acht Felder der Wortketten-Engine
    const anzeige = { briefdatum: aus.briefdatum, frist: aus.frist, weitere_fristen: aus.weitere_fristen, termin: aus.termin, betrag: aus.betrag, zahlung: aus.zahlung, antrag: aus.antrag };
    return Object.assign(aus, r.felder, { anzeige, ergaenzt: r.ergaenzt.slice(), erklaerung: r.typ, lastschrift: !!f.lastschrift, pruefen: r.pruefen, keinUeberweisen: r.sperren.keinUeberweisen });
  }

  // ---------- Kombi: Felder von der Wortketten-Engine, Erklärungen von dieser Engine, Gegenprobe ----------
  // Die Wortketten-Engine hat im fairen Blindtest (Briefe 91–150) die Felder besser gelesen. Diese Engine liefert dazu
  // Erklärung, Übersetzung, Wörter und Antwortbriefe und liest die Kernfelder als zweite Meinung mit.
  const WK_ART = { // Briefart der Wortketten-Engine → passende Erklärtexte dieser Engine (die erste ist die Vorgabe)
    mahnung: ['mahnung', 'mahnbescheid', 'zahlung'], bussgeldbescheid: ['bussgeldbescheid'], anhoerung: ['anhoerung'], einladung: ['einladung', 'abholung'],
    aufforderung: ['aufforderung', 'mitwirkung', 'erinnerung'], bestaetigung: ['bestaetigung'], benachrichtigung: ['benachrichtigung', 'abholung', 'nachlass'],
    bewilligung: ['bewilligung'], ablehnung: ['ablehnung'], zahlungsaufforderung: ['zahlung', 'mahnung', 'steuerbescheid', 'beitragsbescheid', 'rueck', 'mahnbescheid', 'bescheid'],
    bescheid: ['bescheid', 'steuerbescheid', 'beitragsbescheid', 'rueck', 'mahnbescheid'], information: ['information', 'nachlass']
  };
  // Amtsbrief oder nicht? Die Wortketten-Engine nennt für jeden Text eine Briefart (auch für eine Speisekarte). Ob Kleinkram
  // beim Fotografieren „Das ist ein Brief“ anbietet, entscheidet darum dieses Zeichen: Rechtsbehelf, Bescheid, Akten- oder
  // Kassenzeichen, Paragraf – oder eine Behörde im Briefkopf. (Briefe 1–150 und die 30 Testbriefe: 237 von 240; Kleinkrams
  // Rechnungs-Proben: nur Finanzamt, Zoll, Stadtkasse und Inkasso.)
  const AMT_ZEICHEN = /rechtsbehelfsbelehrung|\bwiderspruch\b|\beinspruch\b|bescheid\b|\b(?:akten|geschäfts|kassen)zeichen\b|§\s?\d/i;
  const AMT_KOPF = /\b(?:jobcenter|finanzamt|familienkasse|agentur für arbeit|(?:kranken|pflege)kasse|landratsamt|landesamt|bundesamt|stadtverwaltung|gemeindeverwaltung|bürgerbüro|bürgeramt|ordnungsamt|standesamt|sozialamt|jugendamt|bauamt|bauaufsicht|ausländerbehörde|zulassungsstelle|hauptzollamt|zollamt|beitragsservice|rentenversicherung|amtsgericht|landgericht|sozialgericht|verwaltungsgericht|staatsanwaltschaft|polizei|bußgeldstelle|kreisverwaltung|bezirksamt|regierungspräsidium|ministerium|handwerkskammer|stadtkasse|gemeindekasse|kreiskasse|versorgungsamt|gesundheitsamt|schulamt|elterngeldstelle|wohngeldstelle|wohngeldbehörde|wahlamt|wahlbüro|amt für)\b/i;
  const amtlich = t => AMT_ZEICHEN.test(t) || AMT_KOPF.test(t.split('\n').slice(0, 14).join('\n'));
  const WK_ANTRAG = { bewilligt: 'ja', abgelehnt: 'nein', teilweise_bewilligt: 'teilweise' };
  // Datum der Wortketten-Engine lesen: 'TT.MM.JJJJ' oder 'TT.MM.JJJJ HH:MM'. Alles andere (z. B. eine Zeitspanne, die als
  // „[object Object]“ ankommt) gilt als Datum ohne Uhrzeit; ein unlesbares Datum als fehlend – nie ein ungültiges Datum.
  const ausDMY = x => {
    const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(x || '')); if (!m) return null;
    const v = new Date(+m[3], +m[2] - 1, +m[1]); if (v.getDate() !== +m[1] || v.getMonth() !== +m[2] - 1) return null;
    if (m[4] != null && +m[4] < 24 && +m[5] < 60) v.setHours(+m[4], +m[5]); return v;
  };
  const ausEuro = x => x ? +String(x).replace(/[^\d,]/g, '').replace(',', '.') : null;
  function kombi(text, heute, erzwungen, opt) {
    opt = opt || {};
    const r = analysieren(text, heute, erzwungen), f = r.f, eigen = ergebnis(r);
    const g = Object.assign({}, opt.wk.brief(text)); delete g.analyse;
    const satzBei = p => r.ss.find(x => p >= x.s && p < x.e);
    const stelleDatum = d => { const t = r.tk.find(x => x.art === 'datum' && dmy(x.d) === dmy(d)); if (!t) return null; const st = satzBei(t.s); return st ? { s: st.s, e: st.e } : { s: t.s, e: t.e }; };
    const stelleBetrag = w => { const t = r.tk.find(x => x.art === 'betrag' && Math.abs(x.wert - w) < 0.005); if (!t) return null; const st = satzBei(t.s); return st ? { s: st.s, e: st.e } : { s: t.s, e: t.e }; };
    const leer = { s: null, e: null };
    const f2 = Object.assign({}, f, { fristKandidaten: null });
    // Briefdatum
    const bd = ausDMY(g.briefdatum);
    if (!bd) f2.datum = null;
    else if (!f.datum || dmy(f.datum.d) !== dmy(bd)) f2.datum = Object.assign({ d: bd }, stelleDatum(bd) || leer);
    // Frist zum Handeln
    const hf = ausDMY(g.handlungsfrist) ? g.handlungsfrist : null;
    if (!hf) f2.frist = null;
    else if (f.frist && dmy(f.frist.d) === hf) f2.frist = f.frist;
    else { const d = ausDMY(hf), st = stelleDatum(d); f2.frist = Object.assign({ d, calc: st ? null : 'von der Wortketten-Engine aus dem Brief berechnet' }, st || leer); }
    // Widerspruchsfrist: eigene behalten, wenn die Wortketten-Engine dasselbe Datum kennt.
    // Ohne Handlungsfrist ist ihre „frist“ die nächste wichtige Frist – meist Widerspruch/Einspruch: Die wird fast immer
    // berechnet („innerhalb eines Monats“) und steht nicht wörtlich im Brief. Steht das Datum wörtlich da und der Satz
    // spricht nicht von Widerspruch, Einspruch oder Klage, ist es eine gewöhnliche Frist.
    const wkDaten = [g.frist, g.handlungsfrist].concat(g.weitere_fristen || []).filter(Boolean);
    if (f.wfrist && !wkDaten.includes(dmy(f.wfrist.d))) f2.wfrist = null;
    if (ausDMY(g.frist) && !hf && !(f2.wfrist && dmy(f2.wfrist.d) === g.frist)) {
      const d = ausDMY(g.frist), st = stelleDatum(d);
      if (st && !/widerspruch|einspruch|klage|rechtsbehelf/i.test(r.text.slice(st.s, st.e))) f2.frist = Object.assign({ d, calc: null }, st);
      else f2.wfrist = Object.assign({ d, calc: st ? null : 'von der Wortketten-Engine berechnet' }, st || (f.wfrist ? { s: f.wfrist.s, e: f.wfrist.e } : leer));
    }
    // Termin
    const td = ausDMY(g.termin);
    if (!td) f2.termin = null;
    else if (f.termin && dmy(f.termin.d) === dmy(td) && !/\s\d{1,2}:\d{2}$/.test(g.termin)) f2.termin = f.termin; // Wortketten ohne lesbare Uhrzeit: eigene behalten
    else if (!f.termin || +f.termin.d !== +td) f2.termin = Object.assign({ d: td }, stelleDatum(td) || leer);
    // Betrag
    if (!g.betrag || !(ausEuro(g.betrag) > 0)) f2.betrag = null;
    else { const w = ausEuro(g.betrag); if (!f.betrag || Math.abs(f.betrag.wert - w) >= 0.005) f2.betrag = Object.assign({ wert: w, roh: g.betrag.replace(/ EUR$/, ' €') }, stelleBetrag(w) || leer); }
    // Zahlung: „nein“ der Wortketten-Engine verträgt sich mit „noch nicht“ / „nicht erneut“ dieser Engine (genauer)
    const zEigen = f.zahlung ? f.zahlung.z : null, zWk = g.zahlung === 'lastschrift' ? 'ja' : g.zahlung;
    if (zWk === 'ja') f2.zahlung = f.zahlung && zEigen === 'ja' ? f.zahlung : Object.assign({ z: 'ja' }, f2.betrag ? { s: f2.betrag.s, e: f2.betrag.e } : leer);
    else f2.zahlung = zEigen && zEigen !== 'ja' ? f.zahlung : null;
    f2.lastschrift = g.zahlung === 'lastschrift' || !!f.lastschrift;
    // Antrag
    const a = WK_ANTRAG[g.antrag] || null;
    f2.antrag = !a ? null : f.antrag && f.antrag.z === a ? f.antrag : Object.assign({ z: a }, leer);
    // Mehrere mögliche Fristen (z. B. zwei Unterlagen mit zwei Daten): Kleinkram nimmt nie still eine davon, sondern lässt
    // wählen. Die Wortketten-Engine nennt nur eine – steht ihre nicht unter den Kandidaten, kommt sie dazu.
    if (f.fristKandidaten && f.fristKandidaten.length > 1) {
      const k = f.fristKandidaten.slice();
      if (f2.frist && !k.some(x => dmy(x.d) === dmy(f2.frist.d))) k.push(f2.frist);
      f2.fristKandidaten = k.sort((x, y) => x.d - y.d);
    }
    // Briefart: Erklärtexte dieser Engine, die zur Briefart der Wortketten-Engine passen
    const passend = WK_ART[g.briefart] || ['unbekannt'];
    // Zahlungsaufforderung mit Bescheid oder Rechtsbehelfsbelehrung (z. B. Gebührenbescheid): als Bescheid erklären
    const vorgabe = g.briefart === 'zahlungsaufforderung' && /bescheid\b|rechtsbehelfsbelehrung/i.test(r.text) ? 'bescheid' : passend[0];
    const typ = r.art.gewaehlt ? r.typ : passend.includes(r.typ) ? r.typ : vorgabe;
    // Gegenprobe der Kernfelder (im Zielschema verglichen)
    const tag = x => { const [t, m, j] = x.split('.'); return +new Date(+j, m - 1, +t); };
    const eigeneDaten = [...new Set((eigen.weitere_fristen || []).concat(f.bewilligtBis ? [dmy(f.bewilligtBis)] : []))].sort((x, y) => tag(x) - tag(y));
    const eigeneFrist = eigen.frist || eigeneDaten[0] || null;
    const grob = z => z === 'ja' || z === 'lastschrift' ? 'ja' : 'nein';
    const pruefen = [];
    if (opt.gegenprobe !== false) {
      const p = (feld, wk, cl, st) => pruefen.push({ feld, wortketten: wk, claude: cl, s: st ? st.s : null, e: st ? st.e : null });
      if ((g.frist || null) !== eigeneFrist) p('frist', g.frist || null, eigeneFrist, f.frist || f.wfrist);
      // Termin: verschieden, wenn der Tag verschieden ist oder beide eine Uhrzeit nennen und die verschieden ist
      const tn = x => { const m = /^(\d{1,2}\.\d{1,2}\.\d{4})(?:\s+(\d{1,2}:\d{2}))?/.exec(String(x || '')); return m ? { tag: m[1], zeit: m[2] && m[2] !== '00:00' ? m[2] : null } : null; };
      const tw = tn(g.termin), te = tn(eigen.termin), zeigT = t => t ? t.tag + (t.zeit ? ' ' + t.zeit : '') : null;
      if (!tw !== !te || tw && (tw.tag !== te.tag || tw.zeit && te.zeit && tw.zeit !== te.zeit)) p('termin', zeigT(tw), zeigT(te), f.termin || f2.termin);
      if ((g.betrag || null) !== eigen.betrag) p('betrag', g.betrag || null, eigen.betrag, f.betrag);
      if (grob(g.zahlung) !== grob(eigen.zahlung)) p('zahlung', grob(g.zahlung), grob(eigen.zahlung), f.zahlung);
    }
    // Lücken füllen (nur mit zweitem Leser): Findet die Wortketten-Engine gar keine Frist, keinen Termin oder – wenn beide
    // „zahlen: ja“ lesen – keinen Betrag, diese Engine aber schon, wird deren Wert gezeigt, immer mit Prüf-Hinweis (steht oben
    // schon in pruefen). Die acht Felder (felder) bleiben die der Wortketten-Engine.
    // Blindtest 91–150, wo Wortketten leer war und diese Engine etwas fand: Frist 7 von 7 richtig, Termin 5 von 7;
    // Beträge nur ohne „zahlen: ja“ falsch (Miete, abgelehnte Leistung) – darum Betrag nur bei Zahlbriefen.
    const ergaenzt = [];
    if (opt.gegenprobe !== false) {
      if (!g.frist && !g.handlungsfrist) {
        if (f.frist && !f2.frist) { f2.frist = f.frist; ergaenzt.push('frist'); }
        if (f.wfrist && !f2.wfrist) { f2.wfrist = f.wfrist; ergaenzt.push('widerspruch'); }
      }
      if (!g.termin && f.termin && !f2.termin) { f2.termin = f.termin; ergaenzt.push('termin'); }
      if (!g.betrag && f.betrag && !f2.betrag && grob(g.zahlung) === 'ja' && zEigen === 'ja') {
        f2.betrag = f.betrag; ergaenzt.push('betrag');
        if (f2.zahlung && f2.zahlung.s == null) f2.zahlung = Object.assign({}, f2.zahlung, { s: f.betrag.s, e: f.betrag.e });
      }
    }
    // Sperren: nie Überweisen anbieten bei Lastschrift, gerichtlichem Mahnbescheid (Zahlung an die Gegenseite) oder Gebühr mit eigenem Bescheid
    const keinUeberweisen = f2.lastschrift || r.typ === 'mahnbescheid' || typ === 'mahnbescheid' || !!(f.betrag && f.betrag.separat && f2.betrag && Math.abs(f.betrag.wert - f2.betrag.wert) < 0.005);
    const felder = {}; ['briefdatum', 'briefart', 'frist', 'weitere_fristen', 'termin', 'betrag', 'zahlung', 'antrag'].forEach(k => felder[k] = g[k] === undefined ? null : g[k]);
    return Object.assign({}, r, { f: f2, typ, eigenTyp: r.typ, amtlich: amtlich(r.text), kombi: true, wk: g, felder, eigen, pruefen, ergaenzt, sperren: { keinUeberweisen } });
  }

  let GLOSSAR_REF = () => (typeof GLOSSAR !== 'undefined' ? GLOSSAR : []);
  return { analysieren, kombi, ergebnis, glaetten, saetze, tokens, erkennen, vereinfachen, musterFinden, mitPlatzhaltern, tageBis, dmy, plusTage, setGlossar: g => { GLOSSAR_REF = () => g; } };
})();



const BRIEF = { version: '0.10.0', analysieren: ENGINE.analysieren, kombi: ENGINE.kombi, ergebnis: ENGINE.ergebnis, vereinfachen: ENGINE.vereinfachen, musterFinden: ENGINE.musterFinden, tageBis: ENGINE.tageBis, dmy: ENGINE.dmy, plusTage: ENGINE.plusTage,
  LANGS, UI, TYPES, GLOSSAR, REPLIES, MUSTER, LISTE, beispielBriefe };
if (typeof window !== 'undefined') window.BRIEF = BRIEF;
if (typeof module !== 'undefined') module.exports = BRIEF;
})();
