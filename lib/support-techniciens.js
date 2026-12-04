'use strict';
const specialites=['Connexion','Paiement','Boutique','Réservation','Abonnement','Autre'];
const vue=u=>({id:u.id,nom:u.nom,identifiant:u.identifiant,specialite:u.specialite,actif:u.actif,disponible:u.disponible});
module.exports=async({db,store,req,res,p,user,corps:c,json,mdpOutil})=>{
 const send=(n,d)=>json(res,n,d),err=(n,erreur)=>send(n,{erreur});
 const admin=user?.role==='admin',tech=user?.role==='technicien'&&user.actif===true;
 if(!admin&&!tech)return err(403,'Accès refusé');
 const rows=db.users.filter(u=>u.role==='technicien');
 if(req.method==='GET'&&p==='/api/support-techniciens')return send(200,{admin,techniciens:(admin?rows:[user]).map(vue)});
 if(req.method==='POST'&&admin&&p==='/api/support-techniciens'){
 const nom=typeof c?.nom==='string'?c.nom.trim():'',identifiant=typeof c?.identifiant==='string'?c.identifiant.trim().toLowerCase():'';
 if(!nom||nom.length>100||!/^tech\.[a-z0-9_.-]{3,35}$/.test(identifiant)||!specialites.includes(c.specialite)||typeof c.motdepasse!=='string'||c.motdepasse.length<12||c.motdepasse.length>128||!c.motdepasse.trim())return err(400,'Données invalides (identifiant tech.xxx, mot de passe 12 caractères minimum)');
 const hash=await mdpOutil.hacher(c.motdepasse);
 if(db.users.some(u=>[u.identifiant,u.email].some(v=>String(v||'').toLowerCase()===identifiant)))return err(409,'Identifiant indisponible');
 const u={id:store.uid(),nom,identifiant,role:'technicien',motdepasse:hash,specialite:c.specialite,actif:true,disponible:true,creeLe:new Date().toISOString()};db.users.push(u);try{store.saveStrict();}catch{db.users.pop();return err(503,'Enregistrement impossible');}return send(201,vue(u));
 }
 const m=p.match(/^\/api\/support-techniciens\/([^/]+)$/);if(!m||req.method!=='PUT')return err(405,'Action non autorisée');
 const u=rows.find(x=>x.id===m[1]&&(admin||x.id===user.id));if(!u)return err(404,'Technicien introuvable');
 if(!c||typeof c!=='object'||Object.keys(c).some(k=>!['disponible',...(admin?['actif','specialite']:[])].includes(k))||!Object.keys(c).length)return err(400,'Action invalide');
 if(('actif'in c&&typeof c.actif!=='boolean')||('disponible'in c&&typeof c.disponible!=='boolean')||('specialite'in c&&!specialites.includes(c.specialite)))return err(400,'Valeur invalide');
 const old={...u},sessions={...db.sessions};Object.assign(u,c);if(!u.actif){for(const [k,v] of Object.entries(db.sessions||{}))if(v===u.id||v?.userId===u.id)delete db.sessions[k];}try{store.saveStrict();}catch{Object.assign(u,old);db.sessions=sessions;return err(503,'Enregistrement impossible');}return send(200,vue(u));
};
