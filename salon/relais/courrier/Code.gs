/* Lost but Free · envoi des mails du compte depuis l'adresse Gmail dédiée.
   Seul le relais (salon/relais/worker.js) peut s'en servir, avec la clé rangée dans les propriétés du script.
   Installation : LISEZ-MOI.md du relais, « Mails du compte ». */

// À lancer une fois : donne l'autorisation d'envoyer et affiche la clé à coller dans le secret COURRIEL_CLE du relais.
function installer() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CLE')) p.setProperty('CLE', Utilities.getUuid() + Utilities.getUuid());
  console.log('Mails encore possibles aujourd’hui : ' + MailApp.getRemainingDailyQuota());
  console.log('Clé à coller dans Cloudflare (COURRIEL_CLE) :\n' + p.getProperty('CLE'));
}

function doPost(e) {
  const rep = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const c = JSON.parse(e.postData.contents), cle = PropertiesService.getScriptProperties().getProperty('CLE');
    if (!cle || c.cle !== cle) return rep({ erreur: 'refusé' });
    MailApp.sendEmail({ to: String(c.a), subject: String(c.sujet), body: String(c.texte), htmlBody: String(c.html), name: 'Lost but Free' });
    return rep({ ok: true });
  } catch (x) { return rep({ erreur: String(x.message || x).slice(0, 200) }); }
}
