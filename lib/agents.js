const cours = [
['Découvrir Konekte','Présentez les fonctionnalités réelles et les conditions du forfait. Ne promettez jamais un résultat garanti.','Que faut-il présenter ?',['Les conditions réelles','Un revenu garanti'],0],
['Prospection','Demandez le consentement du commerçant avant de collecter ses coordonnées.','Avant la collecte ?',['Collecter sans prévenir','Obtenir le consentement'],1],
['Inscription','Le responsable crée son propre compte avec votre code de parrainage. Ne conservez jamais son mot de passe.','Qui conserve le mot de passe ?',['Le responsable','L’agent'],0],
['Catalogue','Vérifiez la devise, les prix, les stocks et les informations publiques avec le commerçant.','Que vérifier ?',['Seulement le logo','Prix, devise et stocks'],1],
['Paiements','Une commission agent porte sur les revenus confirmés de Konekte, pas sur le chiffre d’affaires total du commerçant.','Quelle assiette ?',['Revenus Konekte confirmés','Toutes les ventes'],0],
['Fidélisation et éthique','Accompagnez le commerçant et signalez les problèmes sans demander ses identifiants.','En cas de problème ?',['Demander son mot de passe','Signaler et accompagner'],1]
];
const publicCours=()=>cours.map((c,i)=>({id:i,titre:c[0],texte:c[1],question:c[2],choix:c[3]}));
module.exports=async function(ctx){
const {db,store,req,res,p,user,corps,json,mdpOutil,crypto,cleFreinage,attenteRestante,noterEchec}=ctx;
const out=(code,data)=>json(res,code,data), fail=(code,erreur)=>out(code,{erreur});
const agents=db.agents||(db.agents=[]), versements=db.agentVersements||(db.agentVersements=[]);
const a=agents.find(x=>user&&x.userId===user.id), admin=user&&user.role==='admin';
const texte=(x,n=150)=>String(x||'').trim().slice(0,n);
const vue=x=>({id:x.id,nom:x.nom,email:x.email,telephone:x.telephone,commune:x.commune,statut:x.statut,code:x.code,taux:x.taux,progression:x.progression,certifieLe:x.certifieLe});
function bilan(x){const entreprises=db.entreprises.filter(e=>e.agentId===x.id);const lignes=[];for(const e of entreprises){let revenu=0;const vus=new Set();for(const h of (e.abonnement||{}).paiements||[]){if(!h.reference||vus.has(h.reference)||!h.le||h.le<e.agentAffilieLe)continue;vus.add(h.reference);revenu+=Math.max(0,Number(h.montant)||0);}for(const h of db.paiements||[]){if(h.entrepriseId!==e.id||h.statut!=='confirme'||h.surCompteEntreprise||!h.dateConfirmation||h.dateConfirmation<e.agentAffilieLe||!h.id||vus.has(h.id))continue;vus.add(h.id);revenu+=Math.max(0,Number(h.commission)||0);}lignes.push({id:e.id,nom:e.nom,revenu,commission:Math.round(revenu*e.agentTaux)/100});}const ajustements=(db.agentAjustements||[]).filter(v=>v.agentId===x.id);const acquis=lignes.reduce((s,l)=>s+l.commission,0)+ajustements.reduce((s,v)=>s+v.montant,0), payes=versements.filter(v=>v.agentId===x.id);const verse=payes.reduce((s,v)=>s+v.montant,0);const reserve=(db.agentRetraits||[]).filter(r=>r.agentId===x.id&&['attente','traitement'].includes(r.statut)).reduce((s,r)=>s+r.montant,0);return {entreprises:lignes,acquis,verse,reserve,disponible:Math.round((acquis-verse-reserve)*100)/100,solde:Math.round((acquis-verse)*100)/100,versements:payes,ajustements};}
if(require('./agent-finance').route({db,req,res,p,admin,json}))return;
if(require('./agent-territoires')({db,store,req,res,p,a,admin,agents,user,corps,json}))return;
if(require('./agent-classement')({db,req,res,p,a,admin,agents,json}))return;
if(require('./agent-objectifs')({db,store,req,res,p,a,admin,agents,user,corps,json}))return;
if(require('./agent-contrat')({db,store,req,res,p,a,admin,agents,user,corps,json}))return;
if(require('./agent-identite')({db,store,req,res,p,a,admin,agents,user,corps,json}))return;
if(require('./agent-card')({db,store,req,res,p,a,agents,corps,json}))return;
const extension=await require('./agents-pro')({db,store,req,res,p,user,corps,json,a,admin,agents,versements,bilan,vue,texte,crypto});if(extension)return;
if(p==='/api/agents/inscription'&&req.method==='POST'){
const cle=cleFreinage(req,'agent-inscription','');if(attenteRestante(cle,5))return fail(429,'Réessayez plus tard');noterEchec(cle);
const inscription=require('./inscription-autonome');
const nom=texte(corps.nom),email=texte(corps.email).toLowerCase(),commune=texte(corps.commune),mdp=String(corps.motdepasse||'');
/* Le numéro sert à se connecter : il est mis sous la même forme que celle
   des responsables (509XXXXXXXX), sans quoi la connexion ne le retrouve pas. */
const telephone=inscription.telephone(corps.telephone);
/* Un seul message pour tout refuser laissait le candidat deviner ce qui
   n'allait pas. On lui dit ce qu'il doit corriger. */
if(!nom)return fail(400,'Indiquez votre nom complet.');
if(!telephone)return fail(400,'Indiquez un numéro WhatsApp haïtien valide, par exemple 3X XX XX XX.');
if(!commune)return fail(400,'Indiquez votre commune.');
if(!/^\S+@\S+\.\S+$/.test(email))return fail(400,'Indiquez une adresse courriel valide.');
if(mdp.length<12||mdp.length>128)return fail(400,'Mot de passe : 12 à 128 caractères.');
if(corps.accepte!==true)return fail(400,'Acceptez les conditions du programme pour continuer.');
if(db.users.some(u=>String(u.email).toLowerCase()===email))return fail(409,'Cette adresse courriel est déjà utilisée.');
/* Deux comptes sur le même numéro rendraient la connexion imprévisible :
   la recherche renvoie le premier trouvé, pas forcément celui attendu. */
if(db.users.some(u=>inscription.telephone(u.telephoneConnexion)===telephone))return fail(409,'Ce numéro WhatsApp est déjà rattaché à un compte.');
const hash=await mdpOutil.hacher(mdp);
const id=store.uid(),userId=store.uid();
db.users.push({id:userId,nom,email,telephoneConnexion:telephone,motdepasse:hash,role:'agent',creeLe:new Date().toISOString()});
agents.push({id,userId,nom,email,telephone,commune,statut:'candidat',code:crypto.randomBytes(8).toString('hex'),taux:10,progression:[]});
store.save();return out(201,{ok:true});}
if(p.startsWith('/api/admin/agents')){if(!admin)return fail(403,'Accès refusé');if(req.method==='GET')return out(200,agents.map(x=>({...vue(x),...bilan(x),pro:require('./agents-pro').profil(db,x)})));const x=agents.find(x=>x.id===corps.id);if(!x)return fail(404,'Agent introuvable');if(p.endsWith('/versement')&&req.method==='POST'){const montant=Number(corps.montant),reference=texte(corps.reference);if(!Number.isFinite(montant)||montant<=0||Math.round(montant*100)/100!==montant||montant>bilan(x).solde-(db.agentRetraits||[]).filter(r=>r.agentId===x.id&&['attente','traitement'].includes(r.statut)).reduce((s,r)=>s+r.montant,0)||!reference||versements.some(v=>v.reference===reference))return fail(400,'Montant ou référence invalide');versements.push({id:store.uid(),agentId:x.id,montant,reference,le:new Date().toISOString(),adminId:user.id});store.save();return out(200,{ok:true});}if(req.method==='PUT'){const taux=Number(corps.taux),statut=corps.statut;if(!Number.isFinite(taux)||taux<0||taux>100||!['candidat','formation','certifie','suspendu'].includes(statut)||statut==='certifie'&&x.progression.length!==cours.length)return fail(400,'Certification ou taux invalide');x.taux=taux;x.statut=statut;if(statut==='certifie'&&!x.certifieLe)x.certifieLe=new Date().toISOString();store.save();return out(200,{ok:true});}return fail(405,'Méthode refusée');}
/* Deux situations très différentes répondaient la même chose : le visiteur
   qui n'est pas connecté, et le compte connecté qui n'est pas agent. La page
   ne pouvait donc rien lui dire d'utile. On les sépare. */
if(!a)return user?fail(403,'Ce compte n’est pas rattaché au programme agent.'):fail(401,'Connectez-vous pour ouvrir votre espace agent.');
if(p==='/api/agents/moi'&&req.method==='GET')return out(200,{...vue(a),...bilan(a),pro:require('./agents-pro').profil(db,a),cours:['formation','certifie'].includes(a.statut)?publicCours():[]});if(p==='/api/agents/quiz'&&req.method==='POST'){if(!['formation','certifie'].includes(a.statut))return fail(403,'Formation non autorisée');const i=corps.id;if(!Number.isInteger(i)||!cours[i]||corps.reponse!==cours[i][4])return fail(400,'Réponse incorrecte');if(!a.progression.includes(i))a.progression.push(i);store.save();return out(200,{ok:true});}return fail(404,'Route inconnue');
};
