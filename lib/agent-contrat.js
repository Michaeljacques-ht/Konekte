'use strict';
const crypto=require('crypto');
const version='2.0';
const texte=`PROJET DE CONTRAT DE COLLABORATION — KONEKTE AGENTS
1. Mission : présenter les offres réelles, accompagner les entreprises et respecter leur liberté de choix. Aucun pouvoir de représentation juridique ni de collecte de fonds sans mandat écrit.
2. Rémunération : commissions sur les revenus admissibles confirmés de Konekte, selon le taux applicable à chaque affiliation. Aucun revenu minimum garanti. Les corrections justifiées sont traçables.
3. Versements : demandes via le portefeuille, sous réserve du solde disponible, des contrôles et de la confirmation PlopPlop. Les frais applicables doivent être communiqués avant validation.
4. Confidentialité : protéger les données, ne jamais demander les mots de passe des clients, signaler les incidents et limiter la collecte aux besoins autorisés.
5. Conduite : aucune publicité trompeuse, discrimination, fraude ou affiliation sans consentement.
6. Suspension et fin : une violation peut entraîner une suspension motivée. La clôture du compte ne supprime pas les droits financiers acquis ni les obligations légales. Les contestations sont examinées par Konekte.
7. Données : les preuves d’acceptation sont conservées pour la gestion de la relation et des litiges, selon une politique de conservation à valider.
8. Statut : la qualification juridique de la relation, les coordonnées légales des parties, la fiscalité, la durée, le préavis et la juridiction doivent être validés avant mise en production. Ce projet ne constitue pas un contrat définitif.`;
const hash=crypto.createHash('sha256').update(texte).digest('hex');
module.exports=function({db,store,req,res,p,a,admin,agents,user,corps:b,json}){
const path='/api/agents/contrat', ap='/api/admin/agents/contrat';if(p!==path&&p!==ap)return false;
res.setHeader('Cache-Control','no-store');const out=(s,d)=>{json(res,s,d);return true};const isAdmin=p===ap;if(isAdmin?!admin:!a)return out(403,{erreur:'Accès refusé'});
const x=isAdmin?agents.find(v=>v.id===new URL(req.url,'http://localhost').searchParams.get('id')):a;if(!x)return out(404,{erreur:'Agent introuvable'});
const historique=x.contratsHistorique||[];const actif=process.env.AGENT_CONTRAT_ACTIF==='true';
if(req.method==='GET')return out(200,{version,texte,hash,actif,historique,ancien:x.contratAgent||null});
if(isAdmin||req.method!=='POST')return out(405,{erreur:'Méthode refusée'});
if(!actif)return out(409,{erreur:'Projet non ouvert à acceptation'});
if(x.statut==='suspendu'||b.accepte!==true||b.version!==version||b.hash!==hash)return out(400,{erreur:'Acceptation invalide'});
if(historique.some(v=>v.hash===hash))return out(200,{ok:true});
const old=x.contratsHistorique;x.contratsHistorique=[...historique,{version,hash,texte,nom:x.nom,userId:user.id,le:new Date().toISOString()}];try{store.saveStrict()}catch(e){x.contratsHistorique=old;return out(503,{erreur:'Enregistrement impossible'})}return out(200,{ok:true});
};
