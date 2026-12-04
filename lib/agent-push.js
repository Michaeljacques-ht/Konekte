'use strict';
const push=require('./push');
function valide(ab){try{const u=new URL(ab.endpoint);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&ab.endpoint.length<=500&&(/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)$/.test(u.hostname)||/^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname))&&push.deb64(ab.keys.p256dh).length===65&&push.deb64(ab.keys.auth).length===16;}catch{return false}}
function charge(){return {titre:'Konekte Agents',corps:'Une nouvelle information est disponible dans votre espace sécurisé.',url:'/agents.html',tag:'konekte-agent'};}
function surveiller(db,envoyer){const vus=new Map();function instant(a){return JSON.stringify([a.statut,(db.agentNotifications||[]).filter(n=>n.agentId===a.id).map(n=>n.id),(db.entreprises||[]).filter(e=>e.agentId===a.id).map(e=>e.id),(db.agentRessources||[]).map(r=>r.id||r.url)]);}return async function(){for(const a of db.agents||[]){const s=instant(a),avant=vus.get(a.id);vus.set(a.id,s);if(avant!==undefined&&avant!==s&&a.statut!=='suspendu')try{await envoyer(a.userId,charge());}catch{}}};}
module.exports={valide,charge,surveiller};
