'use strict';
module.exports=function(db,user,rows,now=Date.now()){
 const staff=['admin','technicien'].includes(user.role);
 return rows.filter(t=>!['resolu','ferme'].includes(t.statut)).flatMap(t=>{
 const alerts=[];const age=now-Date.parse(t.creeLe);const last=t.messages?.at(-1);
 if(staff&&t.priorite==='critique')alerts.push({id:t.id,type:'Incident critique'});
 if(staff&&t.statut==='ouvert'&&age>=86400000)alerts.push({id:t.id,type:'Demande ouverte depuis 24 h'});
 if(last&&last.auteur===(staff?'entreprise':'support'))alerts.push({id:t.id,type:staff?'Le commerçant attend une réponse':'Le support vous a répondu'});
 return alerts;
 });
};
