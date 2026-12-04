'use strict';
/* Extrait du corps de agent-certificat.html, où il vivait en ligne.
   Même comportement ; seuls les libellés et la mise en page ont changé. */
const e = (id) => document.getElementById(id);
const code = new URLSearchParams(location.search).get('code') || '';

fetch('/api/agents/certificat?code=' + encodeURIComponent(code))
  .then(async (r) => { if (!r.ok) throw Error('Cette certification n’est pas valable, ou le code est incomplet.'); return r.json(); })
  .then((d) => {
    e('status').textContent = 'Certification vérifiée auprès de Konekte.';
    e('status').dataset.ton = 'succes';
    e('nom').textContent = d.nom;
    e('code').textContent = 'Matricule ' + d.code + ' — ' + d.grade;
    /* La date arrive en ISO : on l'écrit comme on l'écrirait à la main. */
    const le = new Date(d.certifieLe);
    e('date').textContent = isNaN(le) ? '' :
      'Certifié le ' + le.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    /* Le certificat ne s'affiche qu'une fois vérifié : un cadre vide
       sous un message d'erreur ressemble à un certificat raté. */
    e('certificat').hidden = false;
    e('print').hidden = false;
    e('print').onclick = () => window.print();
  })
  .catch((x) => { e('status').textContent = x.message; e('status').dataset.ton = 'erreur'; });
