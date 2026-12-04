'use strict';
const crypto=require('crypto');
const limites=new Map();
module.exports=({db,store,req,res,p,user,corps,json})=>{
 const send=(c,d)=>json(res,c,d), admin=user?.role==='admin';
 const rows=db.supportPublic||(db.supportPublic=[]);
 if(p==='/api/support-public'&&req.method==='POST'){
  const ip=req.socket?.remoteAddress||'unknown', now=Date.now();
  for(const [k,v] of limites)if(now-v.debut>3600000)limites.delete(k);
  const l=limites.get(ip)||{debut:now,n:0};if(l.n>=5||limites.size>=10000&&!limites.has(ip))return send(429,{erreur:'Réessayez plus tard'});l.n++;limites.set(ip,l);
  const tel=typeof corps?.telephone==='string'?corps.telephone.replace(/[ +().-]/g,''):'';
  const telephone=/^\d{8}$/.test(tel)?'509'+tel:tel;
  const message=typeof corps?.message==='string'?corps.message.trim():'';
  if(!/^509\d{8}$/.test(telephone)||!message||message.length>2000)return send(400,{erreur:'Numéro WhatsApp haïtien et description requis'});
  if(rows.length>=5000||rows.filter(x=>x.telephone===telephone&&now-Date.parse(x.creeLe)<86400000).length>=3)return send(429,{erreur:'Limite de demandes atteinte'});
  const t={id:crypto.randomUUID(),telephone,message,creeLe:new Date().toISOString(),statut:'ouvert'};rows.push(t);
  try{store.saveStrict();}catch{rows.pop();return send(503,{erreur:'Enregistrement impossible'});}return send(201,{reference:t.id});
 }
 if(!admin)return send(403,{erreur:'Accès refusé'});
 if(req.method==='GET'&&p==='/api/support-public')return send(200,{demandes:rows.slice().reverse()});
 const t=rows.find(x=>p==='/api/support-public/'+x.id);
 if(req.method==='PUT'&&t&&['ouvert','en_cours','ferme'].includes(corps?.statut)){const old=t.statut;t.statut=corps.statut;try{store.saveStrict();}catch{t.statut=old;return send(503,{erreur:'Enregistrement impossible'});}return send(200,{ok:true});}
 return send(404,{erreur:'Route inconnue'});
};
