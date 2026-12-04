'use strict';
// Consent-based coordination only: no remote control or media transport.
module.exports=({db,store,req,res,p,user,corps,json})=>{
 const send=(c,d)=>json(res,c,d), fail=(c,erreur)=>send(c,{erreur});
 const m=p.match(/^\/api\/support\/([^/]+)\/remote$/);if(!m)return fail(404,'Route inconnue');
 const admin=user?.role==='admin', tech=user?.role==='technicien'&&user.actif===true;
 const t=(db.supportTickets||[]).find(x=>x.id===m[1]);
 const owner=user?.role==='responsable'&&t&&user.entrepriseId===t.entrepriseId;
 if(!t||!(admin||owner||(tech&&t.affectation===user.id)))return fail(404,'Demande introuvable');
 const rows=t.remoteSessions||[], last=rows.at(-1), now=Date.now();
 const state=s=>['proposee','acceptee'].includes(s.statut)&&(Date.parse(s.expireLe)<=now||['resolu','ferme'].includes(t.statut)||s.affectation!==(t.affectation||null))?'expiree':s.statut;
 const view=()=>({sessions:rows.map(s=>({...s,statut:state(s)})),entreprise:!!owner});
 if(req.method==='GET')return send(200,view());
 if(req.method!=='POST')return fail(405,'Méthode non autorisée');
 const action=corps?.action, old=JSON.stringify(rows), had=!!t.remoteSessions;
 if(action==='proposer'){
  if(!admin&&!tech)return fail(403,'Réservé au support');
  if(['resolu','ferme'].includes(t.statut)||rows.length>=30||(last&&['proposee','acceptee'].includes(state(last))))return fail(409,'Session indisponible');
  rows.push({id:store.uid(),statut:'proposee',par:user.id,affectation:t.affectation||null,creeLe:new Date(now).toISOString(),expireLe:new Date(now+30*60000).toISOString()});
 }else{
  if(!last||corps?.id!==last.id||!['proposee','acceptee'].includes(state(last)))return fail(409,'Session inactive');
  if(action==='accepter'&&owner&&state(last)==='proposee'&&corps.consentement===true){last.statut='acceptee';last.accepteLe=new Date(now).toISOString();last.acceptePar=user.id;last.expireLe=new Date(now+30*60000).toISOString();}
  else if(action==='terminer'){last.statut='terminee';last.termineLe=new Date(now).toISOString();last.terminePar=user.id;}
  else return fail(403,'Action non autorisée');
 }
 t.remoteSessions=rows;try{store.saveStrict();}catch{if(had)t.remoteSessions=JSON.parse(old);else delete t.remoteSessions;return fail(503,'Enregistrement impossible');}
 return send(200,view());
};
