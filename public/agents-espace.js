'use strict';
/* Espace agent. Le script vivait en ligne dans agents.html : il ne pouvait
   ni être mis en cache, ni être relu. Les appels au serveur sont les mêmes ;
   ce qui a changé, c'est l'ordre de l'écran, les états vides et ce que la
   page dit quand quelque chose se passe mal. */

const el = (id) => document.getElementById(id);

async function api(chemin, methode = 'GET', corps) {
  const r = await fetch(chemin, {
    method: methode,
    headers: { 'Content-Type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps)
  });
  const d = await r.json();
  if (!r.ok) { const e = Error(d.erreur || 'Erreur'); e.code = r.status; throw e; }
  return d;
}

const fmt = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' HTG';

function node(tag, t, parent) {
  const x = document.createElement(tag);
  if (t) x.textContent = t;
  if (parent) parent.appendChild(x);
  return x;
}

function btn(t, parent, fn) {
  const x = node('button', t, parent);
  x.onclick = async () => {
    x.disabled = true;
    try { await fn(); el('msg').textContent = ''; }
    catch (e) { el('msg').textContent = e.message; }
    finally { x.disabled = false; }
  };
  return x;
}

/* Un état vide dit ce qui manque et comment le remplir. « Aucune donnée »
   laisse l'agent se demander s'il a mal fait quelque chose. */
function vide(texte, parent) {
  const p = node('p', texte, parent);
  p.className = 'esp-vide';
  return p;
}

/* Ce que chaque statut veut dire pour l'agent, et ce qui l'attend ensuite.
   « candidat » tout seul ne lui apprenait rien. */
const STATUTS = {
  candidat: {
    libelle: 'Candidature à l’étude',
    suite: 'Votre demande est enregistrée. L’équipe Konekte la vérifie, puis vous ouvre la formation. Vous recevrez une notification dès que c’est fait.'
  },
  formation: {
    libelle: 'En formation',
    suite: 'Suivez les leçons ci-dessous. Une fois toutes validées, l’administration peut vous certifier et activer votre matricule.'
  },
  certifie: {
    libelle: 'Agent certifié',
    suite: 'Votre matricule, votre carte professionnelle et vos commissions sont actifs.'
  },
  suspendu: {
    libelle: 'Compte suspendu',
    suite: 'Votre compte est suspendu : les affiliations et les retraits sont arrêtés. Écrivez à l’assistance pour en connaître la raison.'
  }
};

el('form').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const d = Object.fromEntries(new FormData(e.target));
    d.accepte = d.accepte === 'on';
    await api('/api/agents/inscription', 'POST', d);
    location.href = '/connexion.html?agent=1';
  } catch (e) { el('msg').textContent = e.message; }
};

async function load() {
  const d = await api('/api/agents/moi');
  el('signup').hidden = true;
  el('modules').hidden = false;
  const c = el('content');
  c.replaceChildren();

  /* ---- Qui je suis, et où j'en suis ---- */
  const etat = STATUTS[d.statut] || { libelle: d.statut, suite: '' };
  const tete = node('section', '', c);
  node('h2', d.nom, tete);
  const meta = node('div', '', tete);
  meta.className = 'sup-meta';
  const pastille = node('span', etat.libelle, meta);
  pastille.className = 'pastille';
  pastille.dataset.statut = d.statut;
  node('span', d.commune, meta).className = 'pastille';
  if (etat.suite) node('p', etat.suite, tete);
  const pushLink = node('a', 'Configurer mes notifications', tete);
  pushLink.href = '/agent-push.html';
  const identLien = node('a', 'Mon dossier de vérification d’identité', tete);
  identLien.href = '/agent-identite.html';
  const contratLien = node('a', 'Mon contrat et mes engagements', tete);
  contratLien.href = '/agent-contrat.html';
  btn('Se déconnecter', tete, async () => {
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg && await reg.pushManager.getSubscription();
        if (sub) {
          await api('/api/push/desabonner', 'POST', { endpoint: sub.endpoint });
          await sub.unsubscribe();
        }
      } catch (e) { throw Error('Impossible de désactiver les notifications avant déconnexion. Réessayez.'); }
    }
    await api('/api/deconnexion', 'POST', {});
    location.reload();
  });

  /* ---- Les chiffres ---- */
  const chiffres = node('section', '', c);
  node('h2', 'Mes commissions', chiffres);
  const g = node('div', '', chiffres);
  g.className = 'grid';
  const lignes = [
    ['Entreprises affiliées', String(d.entreprises.length)],
    ['Commissions acquises', fmt(d.acquis)],
    ['Déjà versées', fmt(d.verse)],
    ['Retraits en cours', fmt(d.reserve)],
    ['Disponible', fmt(d.disponible)]
  ];
  for (const [t, v] of lignes) {
    const a = node('article', '', g);
    node('p', t, a);
    node('strong', v, a);
  }

  /* ---- Matricule et lien de parrainage ---- */
  if (d.statut === 'certifie') {
    const a = node('section', '', c);
    node('h2', 'Mon matricule et mon lien', a);
    node('p', 'Matricule ' + d.code + ' · ' + d.taux + ' % des revenus Konekte pour chaque nouvelle entreprise affiliée.', a);
    const l = node('input', '', a);
    l.readOnly = true;
    l.value = location.origin + '/inscription.html?agent=' + encodeURIComponent(d.code);
    node('p', 'Partagez ce lien avec le responsable : l’entreprise qui s’inscrit par ce lien vous est rattachée.', a);
  }

  /* ---- Formation ---- */
  const f = node('section', '', c);
  if (!d.cours.length) {
    node('h2', 'Formation', f);
    vide('La formation s’ouvre dès que votre candidature est validée. Six leçons courtes, avec une question à la fin de chacune.', f);
  } else {
    node('h2', 'Formation — ' + d.progression.length + ' leçon(s) sur ' + d.cours.length, f);
    for (const k of d.cours) {
      const a = node('article', '', f);
      node('h3', k.titre, a);
      node('p', k.texte, a);
      node('p', k.question, a);
      if (d.progression.includes(k.id)) {
        const ok = node('div', '', a);
        ok.className = 'sup-meta';
        node('span', 'Validée', ok).className = 'pastille';
        ok.lastChild.dataset.statut = 'certifie';
      } else {
        k.choix.forEach((t, i) => btn(t, a, async () => {
          await api('/api/agents/quiz', 'POST', { id: k.id, reponse: i });
          await load();
        }));
      }
    }
  }

  /* ---- Agent Pro : contrat, carte, retraits, notifications ---- */
  const pro = d.pro;
  const z = node('section', '', c);
  node('h2', 'Agent Pro — ' + pro.grade, z);
  node('p', pro.contrat, z);
  if (!pro.acceptation) btn('Accepter les conditions version 1', z, async () => {
    await api('/api/agents/pro/contrat', 'POST', { accepte: true });
    await load();
  });

  if (d.statut === 'certifie') {
    const certif = node('a', 'Mon certificat professionnel (imprimer ou PDF)', z);
    certif.href = '/agent-certificat.html?code=' + encodeURIComponent(d.code);
    const carte = node('a', 'Ma carte professionnelle et ma photo', z);
    carte.href = '/agent-carte.html?code=' + encodeURIComponent(d.code) + '&edition=1';
    const qr = await api('/api/agents/qr');
    const im = node('img', '', z);
    im.alt = 'Code QR de vérification de mon statut d’agent';
    im.width = 140;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qr.svg);

    const retrait = node('article', '', z);
    node('h3', 'Demander un retrait', retrait);
    node('p', 'Disponible : ' + fmt(d.disponible) + '.', retrait);
    const m = node('input', '', retrait);
    m.type = 'number';
    m.placeholder = 'Montant en HTG';
    const mode = node('select', '', retrait);
    for (const v of ['MonCash', 'NatCash']) node('option', v, mode);
    const dest = node('input', '', retrait);
    dest.placeholder = 'Numéro du compte destinataire';
    btn('Envoyer la demande', retrait, async () => {
      await api('/api/agents/pro/retrait', 'POST', { montant: Number(m.value), mode: mode.value, destination: dest.value });
      await load();
    });
  }

  const histoRetraits = node('article', '', z);
  node('h3', 'Mes demandes de retrait', histoRetraits);
  if (!pro.retraits.length) vide('Aucune demande de retrait pour le moment.', histoRetraits);
  for (const r of pro.retraits) node('p', fmt(r.montant) + ' · ' + r.mode + ' · ' + r.statut, histoRetraits);

  const notifs = node('article', '', z);
  const nonLues = pro.notifications.filter((n) => !n.lu).length;
  node('h3', 'Notifications' + (nonLues ? ' (' + nonLues + ' non lue(s))' : ''), notifs);
  if (!pro.notifications.length) vide('Aucune notification pour le moment.', notifs);
  for (const n of pro.notifications.slice().reverse()) node('p', n.message, notifs);
  if (nonLues) btn('Marquer comme lues', notifs, async () => {
    await api('/api/agents/pro/lu', 'POST', {});
    await load();
  });

  if (['formation', 'certifie'].includes(d.statut)) {
    const res = node('article', '', z);
    node('h3', 'Ressources de formation', res);
    if (!pro.ressources.length) vide('Aucune ressource publiée pour le moment.', res);
    for (const r of pro.ressources) {
      const l = node('a', r.titre, res);
      l.href = r.url;
      l.target = '_blank';
      l.rel = 'noopener noreferrer';
    }
  }

  /* ---- Entreprises affiliées et versements ---- */
  const b = node('section', '', c);
  node('h2', 'Mes entreprises affiliées', b);
  if (!d.entreprises.length) {
    vide(d.statut === 'certifie'
      ? 'Aucune entreprise affiliée pour l’instant. Partagez votre lien de parrainage ci-dessus pour en rattacher une.'
      : 'Les entreprises que vous inscrirez apparaîtront ici, avec la commission qu’elles vous rapportent.', b);
  }
  for (const x of d.entreprises) {
    const a = node('article', '', b);
    node('h3', x.nom, a);
    node('p', 'Revenus Konekte : ' + fmt(x.revenu) + ' · votre commission : ' + fmt(x.commission), a);
  }

  const v = node('section', '', c);
  node('h2', 'Historique des versements', v);
  if (!d.versements.length) vide('Aucun versement à ce jour.', v);
  for (const x of d.versements) node('p', x.le.slice(0, 10) + ' · ' + fmt(x.montant) + ' · réf. ' + x.reference, v);
}

/* L'échec était avalé en silence. L'agent qui venait de créer son compte
   retombait sur le formulaire d'inscription, sans un mot : rien ne lui
   disait s'il était connecté, ni ce qu'il devait faire. */
function expliquer(e) {
  const m = el('msg');
  m.replaceChildren();
  /* Visiteur non connecté : le formulaire d'inscription est déjà la bonne
     réponse, et la ligne « Vous avez déjà un compte agent ? » est juste en
     dessous. Un message d'erreur en plus ne dirait rien de neuf. */
  if (e && e.code === 401) return;
  if (e && e.code === 403) {
    m.append('Vous êtes connecté, mais ce compte n’est pas rattaché au programme agent. ');
    const l = document.createElement('a');
    l.href = '/support-pro.html';
    l.textContent = 'Écrivez à l’assistance';
    m.append(l, ' en indiquant votre numéro WhatsApp.');
    return;
  }
  m.textContent = (e && e.message) || 'Espace indisponible pour le moment. Réessayez dans un instant.';
}

load().catch(expliquer);
