'use strict';
const {calcul}=require('./agent-objectifs');
const criteres=['affiliations','revenu','commission'];
function classement(db,agents,periode,critere){
 const mois=periode.length===4?Array.from({length:12},(_,i)=>periode+'-'+String(i+1).padStart(2,'0')):[periode];
 const lignes=agents.filter(a=>a.statut==='certifie').map(a=>{const reel={affiliations:0,revenu:0,commission:0};for(const m of mois){const r=calcul(db,a,m).reel;for(const k of criteres)reel[k]+=r[k];}for(const k of criteres)reel[k]=Math.round(reel[k]*100)/100;return {id:a.id,nom:a.nom,reel};}).sort((a,b)=>b.reel[critere]-a.reel[critere]);
 let rang=0,precedent;return lignes.map((l,i)=>{const v=l.reel[critere];if(v!==precedent)rang=i+1;precedent=v;return {...l,rang:v>0?rang:null,distinction:v>0&&rang<=3?['Or','Argent','Bronze'][rang-1]:null};});
}
module.exports=function({db,req,res,p,a,admin,agents,json}){const gestion=p==='/api/admin/agents/classement';if(!gestion&&p!=='/api/agents/classement')return false;const out=(c,d)=>{json(res,c,d);return true};if(gestion?!admin:!a||a.statut!=='certifie')return out(403,{erreur:'Accès refusé'});if(req.method!=='GET')return out(405,{erreur:'Méthode refusée'});const q=new URL(req.url,'http://localhost').searchParams,periode=q.get('periode')||new Date().toISOString().slice(0,7),critere=q.get('critere')||'affiliations';if(!/^20\d{2}(-(0[1-9]|1[0-2]))?$/.test(periode)||!criteres.includes(critere))return out(400,{erreur:'Filtre invalide'});const lignes=classement(db,agents,periode,critere);return out(200,{periode,critere,total:lignes.length,...(gestion?{lignes}:{moi:lignes.find(l=>l.id===a.id)||null})});};
module.exports.classement=classement;
