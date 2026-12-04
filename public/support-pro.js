'use strict';
/* Portail d'aide : affiche les portes ouvertes à la personne qui regarde.
   L'autorisation reste l'affaire de chaque API ; ici on ne fait que cesser
   de proposer des portes fermées, qui font perdre du temps et donnent
   l'impression que rien ne marche. */
(async () => {
  const etat = document.getElementById('etat');
  const zone = document.getElementById('zonePersonnel');
  const montrer = (d) => {
    document.querySelectorAll('[data-role]').forEach((a) => {
      a.hidden = !d[a.dataset.role];
    });
    /* Le groupe « équipe Konekte » disparaît entièrement s'il ne contient
       rien : un intertitre suivi du vide ressemble à une panne. */
    if (zone) zone.hidden = !(d.tech || d.admin);
  };
  try {
    const r = await fetch('/api/support/portail', { cache: 'no-store' });
    if (!r.ok) throw Error();
    const d = await r.json();
    montrer(d);
    etat.textContent = d.admin ? 'Vous êtes connecté comme administrateur.'
      : d.tech ? 'Vous êtes connecté comme technicien.'
      : d.ticket ? 'Vous êtes connecté : vos demandes suivies sont accessibles.'
      : '';
    etat.removeAttribute('data-ton');
  } catch {
    montrer({});
    etat.textContent = 'Vous n’êtes pas connecté. Les trois premières portes fonctionnent sans compte.';
    etat.removeAttribute('data-ton');
  }
})();
