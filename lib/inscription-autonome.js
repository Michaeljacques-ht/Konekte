const identifiant = v => String(v || '').trim().toLowerCase();
function telephone(v) { const s=String(v||'').trim(); if(!/^[+\d ()-]+$/.test(s))return ''; let n=s.replace(/\D/g,''); if(n.length===8)n='509'+n; return /^509[234]\d{7}$/.test(n)?n:''; }
function trouver(users,v){const s=identifiant(v),t=telephone(v);if(!s)return undefined;return users.find(u=>identifiant(u.email)===s||identifiant(u.identifiant)===s||(t&&u.telephoneConnexion===t));}
function valider(c){const id=identifiant(c.identifiant),tel=telephone(c.telephoneConnexion),email=identifiant(c.email),mdp=c.motdepasse; if(!tel)return 'Indiquez votre numéro WhatsApp haïtien valide.';if(id&&!/^[a-z][a-z0-9_.-]{3,39}$/.test(id))return 'Identifiant : 4 à 40 caractères, commencez par une lettre.';if(c.telephoneConnexion&&!tel)return 'Numéro haïtien invalide.';if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return 'Courriel invalide.';if(typeof mdp!=='string'||mdp.length<12||mdp.length>128||!mdp.trim())return 'Mot de passe : 12 à 128 caractères.';if(mdp!==c.motdepasse2)return 'Les mots de passe ne correspondent pas.';if(c.politiqueAcceptee!==true||c.veracite!==true)return 'Acceptez le règlement et confirmez votre habilitation.';return '';}
/* Les rôles qui se connectent avec leur numéro WhatsApp. Les agents ont été
   oubliés de cette liste : leur compte se créait, puis la connexion répondait
   « Numéro WhatsApp ou mot de passe incorrect » même avec les bons éléments,
   parce que la recherche ne regardait que les responsables. */
const ROLES_WHATSAPP = ['responsable', 'agent'];
function trouverConnexion(users,v,ancien=false){const t=telephone(v);if(!ancien)return t?users.find(u=>ROLES_WHATSAPP.includes(u.role)&&telephone(u.telephoneConnexion)===t):undefined;return users.find(u=>!u.whatsappUniquement&&identifiant(v)&& (identifiant(u.email)===identifiant(v)||identifiant(u.identifiant)===identifiant(v)));}
module.exports={identifiant,telephone,trouver,valider,trouverConnexion,ROLES_WHATSAPP};
