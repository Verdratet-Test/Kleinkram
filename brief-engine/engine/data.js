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

if (typeof module !== 'undefined') module.exports = { LANGS, UI, TYPES, GLOSSAR, REPLIES, beispielBriefe };
