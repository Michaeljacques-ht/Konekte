'use strict';
const crypto=require('crypto');
const categories=['Connexion','Boutique','Paiement','Réservation','Abonnement','Autre'];
const initial=[['Connexion','Impossible de se connecter','Vérifiez le numéro WhatsApp et le mot de passe. Si le problème persiste, utilisez l’assistance sans connexion. Ne transmettez jamais vos codes de sécurité.'],['Boutique','Boutique inaccessible sur iPhone ou Android','Essayez un autre navigateur, vérifiez votre connexion et actualisez la page. Notez le message d’erreur et transmettez une capture au support.'],['Paiement','Paiement en attente','Vérifiez le statut de la transaction avant de renouveler le paiement. Communiquez sa référence au support, sans transmettre de code secret.']].map(([categorie,titre,contenu],i)=>({id:'guide-'+i,categorie,titre,contenu,publie:true,utile:0,inutile:0}));
module.exports=({db,store,req,res,p,user,corps,json})=>{
 const send=(c,d)=>json(res,c,d), admin=user?.role==='admin', rows=db.helpArticles||structuredClone(initial), base='/api/help-center';
 const persist=next=>{const old=db.helpArticles;db.helpArticles=next;try{store.saveStrict();return true;}catch{db.helpArticles=old;return false;}};
 if(req.method==='GET'&&p===base)return send(200,{articles:rows.filter(x=>x.publie).map(({id,categorie,titre,contenu,utile,inutile})=>({id,categorie,titre,contenu,utile,inutile}))});
 if(!admin)return send(403,{erreur:'Accès refusé'});
 if(req.method==='GET'&&p===base+'/admin')return send(200,{articles:rows});
 const id=p.slice(base.length+1), old=rows.find(x=>x.id===id);
 if(req.method==='POST'&&p===base||req.method==='PUT'&&old){
 const {titre,contenu,categorie,publie}=corps||{};
 if(typeof titre!=='string'||!titre.trim()||titre.length>160||typeof contenu!=='string'||!contenu.trim()||contenu.length>12000||!categories.includes(categorie)||typeof publie!=='boolean')return send(400,{erreur:'Article invalide'});
 if(!old&&rows.length>=500)return send(409,{erreur:'Limite atteinte'});
 const article={...old,id:old?.id||crypto.randomUUID(),titre:titre.trim(),contenu:contenu.trim(),categorie,publie,modifieLe:new Date().toISOString()};
 return persist(old?rows.map(x=>x.id===id?article:x):[...rows,article])?send(200,{article}):send(503,{erreur:'Enregistrement impossible'});
 }
 return send(404,{erreur:'Route inconnue'});
};

module.exports.initial=initial;
