'use strict';
const qr=require('./qr');
module.exports=function(c){
 const {p,req,res,a,agents,store,corps:b,json,db}=c;
 const out=(s,d)=>{res.setHeader('Cache-Control','no-store');json(res,s,d);return true};
 if(p==='/api/agents/carte'&&req.method==='GET'){
 const code=new URL(req.url,'http://localhost').searchParams.get('code');
 const x=agents.find(v=>v.code===code&&v.statut==='certifie');
 if(!x)return out(404,{erreur:'Carte non valide'});
 const url='https://bizniskonekte.tech/agent-certificat.html?code='+encodeURIComponent(x.code);
 const n=db.entreprises.filter(e=>e.agentId===x.id).length;
 return out(200,{nom:x.nom,code:x.code,certifieLe:x.certifieLe,grade:n>=200?'Platinum':n>=100?'Gold':n>=50?'Silver':n>=25?'Bronze':'Junior',photo:x.photoCarte||null,qr:qr.svg(url)});
 }
 if(p==='/api/agents/carte/photo'&&req.method==='POST'){
 if(!a||a.statut!=='certifie')return out(403,{erreur:'Accès refusé'});
 const photo=b.photo; if(photo!==null&&(b.consentement!==true||typeof photo!=='string'||photo.length>180000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)))return out(400,{erreur:'Photo JPEG ou consentement invalide'});
 if(photo!==null){const buf=Buffer.from(photo.split(',')[1],'base64');if(buf.length<4||buf[0]!==255||buf[1]!==216||buf[buf.length-2]!==255||buf[buf.length-1]!==217)return out(400,{erreur:'JPEG invalide'});}
 const old=a.photoCarte; a.photoCarte=photo;try{store.saveStrict()}catch(e){a.photoCarte=old;return out(503,{erreur:'Enregistrement impossible'});}return out(200,{ok:true});
 }return false;
};
