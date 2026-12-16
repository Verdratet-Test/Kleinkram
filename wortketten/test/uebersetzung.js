/* Übersetzungs-Modul: erfundene Sätze, je Satz die erwarteten Ausgaben in Einfachem Deutsch, Englisch und Türkisch.
   „– grund“ heißt: bewusst nicht übersetzt (sonst lieber nichts als etwas Falsches). Aufruf: node test/uebersetzung.js */
const W = require('../src/engine.js');
const U = require('../src/uebersetzung.js');
const e = W.erstelle(), u = U.erstelle();
const kopf = 'Stadt Musterhausen\nBürgeramt\n\nDatum: 01.03.2027\n\nBetreff: Test\n\nSehr geehrte Damen und Herren,\n\n';
const fuss = '\n\nMit freundlichen Grüßen\nIm Auftrag\nMüller';
const faelle = [
  {"satz":"Bitte überweisen Sie den Betrag von 45,00 EUR bis zum 20.03.2027 auf das Konto der Stadtkasse.","soll":{"de":["Überweisen Sie 45,00 EUR. | Frist: 20.03.2027"],"en":["Transfer 45,00 EUR. | Deadline: 20.03.2027"],"tr":["45,00 EUR havale edin. | Son tarih: 20.03.2027"]}},
  {"satz":"Bitte bringen Sie zu Ihrem Termin am 12.04.2027 um 09:30 Uhr Ihren gültigen Reisepass mit.","soll":{"de":["Bringen Sie Ihren gültigen Reisepass mit. | Termin: 12.04.2027, um 09:30 Uhr"],"en":["Bring your valid passport (Reisepass) with you. | Appointment: 12.04.2027, at 09:30"],"tr":["Geçerli pasaportunuzu (Reisepass) yanınızda getirin. | Randevu: 12.04.2027, saat 09:30"]}},
  {"satz":"Bitte reichen Sie die fehlenden Unterlagen bis zum 31.03.2027 ein.","soll":{"de":["Reichen Sie die fehlenden Unterlagen ein. | Frist: 31.03.2027"],"en":["Submit the missing documents. | Deadline: 31.03.2027"],"tr":["Eksik belgeleri teslim edin. | Son tarih: 31.03.2027"]}},
  {"satz":"Sollten Sie den Betrag bereits bezahlt haben, senden Sie uns bitte eine Kopie des Zahlungsbelegs.","soll":{"de":["Wenn Sie schon bezahlt haben: Schicken Sie eine Kopie des Zahlungsbelegs."],"en":["If you have already paid: Send the following: „Kopie des Zahlungsbelegs“."],"tr":["Ödemeyi zaten yaptıysanız: Şunu gönderin: „Kopie des Zahlungsbelegs“."]}},
  {"satz":"Der Betrag von 30,00 EUR wird am 15.04.2027 von Ihrem Konto abgebucht. Bitte sorgen Sie für ausreichende Deckung.","soll":{"de":["Sie müssen nichts überweisen. 30,00 EUR wird am 15.04.2027 von Ihrem Konto abgebucht. | Sorgen Sie dafür, dass genug Geld auf dem Konto ist."],"en":["You do not need to transfer anything. 30,00 EUR will be debited from your account on 15.04.2027. | Make sure there is enough money in your account."],"tr":["Havale yapmanıza gerek yok. 30,00 EUR, 15.04.2027 tarihinde hesabınızdan çekilecek. | Hesabınızda yeterli para olmasını sağlayın."]}},
  {"satz":"Bitte erscheinen Sie am 12.04.2027 um 09:30 Uhr im Bürgeramt Musterhausen, Zimmer 12.","soll":{"de":["Kommen Sie persönlich zum Termin. | Termin: 12.04.2027, um 09:30 Uhr"],"en":["Come to the appointment in person. | Appointment: 12.04.2027, at 09:30"],"tr":["Randevuya bizzat gelin. | Randevu: 12.04.2027, saat 09:30"]}},
  {"satz":"Bitte geben Sie bei Zahlung stets das Kassenzeichen an.","soll":{"de":["Geben Sie das Kassenzeichen an."],"en":["State the payment reference (Kassenzeichen)."],"tr":["Ödeme referansını (Kassenzeichen) belirtin."]}},
  {"satz":"Falls Sie nicht einverstanden sind, wenden Sie sich bitte an das Bürgeramt.","soll":{"de":["Wenn Sie nicht einverstanden sind: Melden Sie sich beim Amt. | An: „Bürgeramt“"],"en":["If you do not agree: Contact the office. | To: „Bürgeramt“"],"tr":["Kabul etmiyorsanız: Kurumla iletişime geçin. | Kime: „Bürgeramt“"]}},
  {"satz":"Bitte unterschreiben Sie den beigefügten Antrag und senden Sie ihn bis zum 30.04.2027 an uns zurück.","soll":{"de":["Unterschreiben Sie den beigefügten Antrag.","Schicken Sie es zurück. | Frist: 30.04.2027"],"en":["Sign the enclosed application (Antrag).","Send it back. | Deadline: 30.04.2027"],"tr":["Ekteki başvuruyu (Antrag) imzalayın.","Geri gönderin. | Son tarih: 30.04.2027"]}},
  {"satz":"Bitte füllen Sie das Formular vollständig aus.","soll":{"de":["Füllen Sie das Formular aus."],"en":["Fill in the form (Formular)."],"tr":["Formu (Formular) doldurun."]}},
  {"satz":"Sie müssen die Gebühr nicht überweisen.","soll":{"de":[],"en":[],"tr":[]}},
  {"satz":"Bitte teilen Sie dies unverzüglich Ihrem Arbeitgeber mit.","soll":{"de":["– empfaenger_unklar"],"en":["– empfaenger_unklar"],"tr":["– empfaenger_unklar"]}},
  {"satz":"Bitte reichen Sie die Arbeitgeberbescheinigung, den Mietvertrag sowie die Kontoauszüge bis zum 31.03.2027 ein.","soll":{"de":["Reichen Sie die verlangten Unterlagen ein. | Frist: 31.03.2027"],"en":["Submit the requested documents. | Deadline: 31.03.2027"],"tr":["İstenen belgeleri teslim edin. | Son tarih: 31.03.2027"]}},
  {"satz":"Bitte pflanzen Sie bis zum 30.11.2027 zwei Laubbäume.","soll":{"de":["– handlung_unbekannt"],"en":["– handlung_unbekannt"],"tr":["– handlung_unbekannt"]}},
  {"satz":"Sollten Sie den Betrag bereits überwiesen haben, betrachten Sie dieses Schreiben bitte als gegenstandslos.","soll":{"de":["Wenn Sie schon bezahlt haben: Dann können Sie dieses Schreiben ignorieren."],"en":["If you have already paid: You can then ignore this letter."],"tr":["Ödemeyi zaten yaptıysanız: Bu durumda bu mektubu dikkate almanıza gerek yok."]}},
  {"satz":"Bitte bringen Sie den ausgeliehenen Schlüssel bis zum 14.01.2027 zurück.","soll":{"de":["Geben Sie den ausgeliehenen Schlüssel zurück. | Frist: 14.01.2027"],"en":["Return the borrowed key. | Deadline: 14.01.2027"],"tr":["Ödünç alınan anahtarı iade edin. | Son tarih: 14.01.2027"]}},
  {"satz":"Bitte finden Sie sich am 18.01.2027 um 08:15 Uhr persönlich ein.","soll":{"de":["Kommen Sie persönlich zum Termin. | Termin: 18.01.2027, um 08:15 Uhr"],"en":["Come to the appointment in person. | Appointment: 18.01.2027, at 08:15"],"tr":["Randevuya bizzat gelin. | Randevu: 18.01.2027, saat 08:15"]}},
  {"satz":"Sie müssen das Bundesgebiet bis zum 20.07.2027 verlassen.","soll":{"de":["Verlassen Sie Deutschland. | Frist: 20.07.2027"],"en":["Leave Germany. | Deadline: 20.07.2027"],"tr":["Almanya'yı terk edin. | Son tarih: 20.07.2027"]}},
  {"satz":"Bitte melden Sie Ihr Fahrzeug unverzüglich ab.","soll":{"de":["Melden Sie Ihr Fahrzeug ab."],"en":["Deregister your vehicle."],"tr":["Aracınızın kaydını sildirin."]}},
  {"satz":"Hinweise zum Widerspruch entnehmen Sie bitte der Anlage.","soll":{"de":["Lesen Sie Hinweise im Brief oder in der Anlage nach."],"en":["Read notes in the letter or its attachment."],"tr":["Bilgileri mektupta veya ekinde okuyun."]}},
  {"satz":"Sollten Sie eine Nebenbeschäftigung aufnehmen, teilen Sie uns dies bitte mit.","soll":{"de":["Wenn Sie eine Arbeit anfangen: Geben Sie dem Amt Bescheid."],"en":["If you start a job: Inform the office."],"tr":["Bir işe başlarsanız: Kuruma bilgi verin."]}},
  {"satz":"Sollten Sie verhindert sein, vereinbaren Sie bitte einen Ersatztermin.","soll":{"de":["Wenn Sie nicht kommen können: Vereinbaren Sie einen Ersatztermin."],"en":["If you cannot come: Arrange an appointment (Ersatztermin)."],"tr":["Gelemeyecekseniz: Randevu (Ersatztermin) alın."]}},
  {"satz":"Innerhalb dieser Frist müssen Sie die Weiterbildung antreten.","soll":{"de":["Beginnen Sie die Weiterbildung."],"en":["Start the further training (Weiterbildung)."],"tr":["Mesleki eğitime (Weiterbildung) başlayın."]}},
  {"satz":"Bitte bringen Sie eine Kopie mit.","soll":{"de":["Bringen Sie eine Kopie mit."],"en":["Bring a copy with you."],"tr":["Bir kopya yanınızda getirin."]}},
  {"satz":"Bitte verwenden Sie den beigefügten Vordruck.","soll":{"de":["Verwenden Sie den beigefügten Vordruck."],"en":["Use the enclosed form (Vordruck)."],"tr":["Ekteki formu (Vordruck) kullanın."]}},
  {"satz":"Sollten Sie umziehen, teilen Sie uns bitte Ihre neue Anschrift mit.","soll":{"de":["Wenn Sie umziehen: Teilen Sie dem Amt Ihre neue Anschrift mit."],"en":["If you move house: Tell the office about your new address."],"tr":["Taşınırsanız: Yeni adresinizi kuruma bildirin."]}},
];
let ok = 0, n = 0;
for (const f of faelle) {
  const b = e.brief(kopf + f.satz + fuss);
  for (const l of ['de', 'en', 'tr']) {
    n++;
    const ist = u.uebersetze(b, l).saetze.map(x => x.sicher ? [x.text, ...x.zeilen].join(' | ') : '– ' + x.grund);
    const gut = JSON.stringify(ist) === JSON.stringify(f.soll[l]); if (gut) ok++;
    else console.log(`✗ [${l}] ${f.satz}\n    ist:  ${JSON.stringify(ist)}\n    soll: ${JSON.stringify(f.soll[l])}`);
  }
}
/* Das Modul ändert die Engine nicht: brief() liefert dieselben Felder mit und ohne geladenes Modul */
const probe = kopf + faelle[0].satz + fuss;
const vorher = JSON.stringify(W.erstelle().brief(probe)); u.uebersetze(JSON.parse(vorher), 'tr');
n++; if (JSON.stringify(W.erstelle().brief(probe)) === vorher) ok++; else console.log('✗ brief() verändert');
console.log(`Übersetzungen richtig: ${ok}/${n}`);
process.exitCode = ok === n ? 0 : 1;
