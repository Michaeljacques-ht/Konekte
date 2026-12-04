'use strict';
const crypto=require('crypto');
const TYPES=['identite-recto','identite-verso','domicile','professionnel'];
module.exports=function({db,store,req,res,p,a,admin,agents,user,corps:b,json}){
 const prefix='/api/agents/identite', ap='/api/admin/agents/identite';
 if(![prefix,ap].some(v=>p===v||p.startsWith(v+'/')))return false;
 res.setHeader('Cache-Control','no-store');
 const out=(s,d)=>{json(res,s,d);return true};
 const isAdmin=p.startsWith(ap); if(isAdmin?!admin:!a)return out(403,{erreur:'Accès refusé'});
 const x=isAdmin?agents.find(v=>v.id===(req.method==='GET'?new URL(req.url,'http://localhost').searchParams.get('id'):b.id)):a;
 if(!x)return out(404,{erreur:'Agent introuvable'});
 const docs=x.identiteDocs||[]; const meta=()=>docs.map(({contenu,...d})=>d);
 const key=()=>{const k=process.env.AGENT_DOC_KEY||'';return /^[a-fA-F0-9]{64}$/.test(k)?Buffer.from(k,'hex'):null};
 const save=next=>{const old=x.identiteDocs;x.identiteDocs=next;try{store.saveStrict();return out(200,{ok:true})}catch(e){x.identiteDocs=old;return out(503,{erreur:'Enregistrement impossible'})}};
 if(req.method==='GET'&&p===(isAdmin?ap:prefix))return out(200,{documents:meta(),actif:!!key()});
 if(req.method==='POST'&&!isAdmin&&p===prefix){
  if(x.statut==='suspendu')return out(403,{erreur:'Compte suspendu'});
  if(!key())return out(503,{erreur:'Stockage sécurisé non configuré'});
  if(!TYPES.includes(b.type)||b.consentement!==true||typeof b.fichier!=='string'||b.fichier.length>1400000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(b.fichier))return out(400,{erreur:'JPEG de 1 Mo maximum et consentement requis'});
  const raw=Buffer.from(b.fichier.split(',')[1],'base64');if(raw.length>1048576||raw.length<4||raw[0]!==255||raw[1]!==216||raw[raw.length-2]!==255||raw[raw.length-1]!==217)return out(400,{erreur:'JPEG invalide'});
  const id=crypto.randomUUID(),iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);cipher.setAAD(Buffer.from(x.id+':'+id));const enc=Buffer.concat([cipher.update(raw),cipher.final()]);
  return save([...docs.filter(d=>d.type!==b.type),{id,type:b.type,statut:'attente',le:new Date().toISOString(),contenu:{iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),data:enc.toString('base64')}}]);
 }
 if(isAdmin&&req.method==='GET'&&p===ap+'/fichier'){
  const d=docs.find(v=>v.id===new URL(req.url,'http://localhost').searchParams.get('doc'));if(!d)return out(404,{erreur:'Document introuvable'});if(!key())return out(503,{erreur:'Clé indisponible'});
  try{const c=d.contenu,dec=crypto.createDecipheriv('aes-256-gcm',key(),Buffer.from(c.iv,'hex'));dec.setAAD(Buffer.from(x.id+':'+d.id));dec.setAuthTag(Buffer.from(c.tag,'hex'));const raw=Buffer.concat([dec.update(Buffer.from(c.data,'base64')),dec.final()]);return out(200,{fichier:'data:image/jpeg;base64,'+raw.toString('base64')})}catch(e){return out(503,{erreur:'Déchiffrement impossible'})}
 }
 if(isAdmin&&req.method==='POST'&&p===ap){const d=docs.find(v=>v.id===b.doc);if(!d||!['valide','refuse'].includes(b.statut)||b.statut==='refuse'&&!String(b.motif||'').trim())return out(400,{erreur:'Décision invalide'});return save(docs.map(v=>v===d?{...v,statut:b.statut,motif:String(b.motif||'').slice(0,300),reviseLe:new Date().toISOString(),revisePar:user.id}:v));}
 if(!isAdmin&&req.method==='DELETE'&&p===prefix){if(!docs.some(d=>d.id===b.doc))return out(404,{erreur:'Document introuvable'});return save(docs.filter(d=>d.id!==b.doc));}
 return out(405,{erreur:'Méthode refusée'});
};
