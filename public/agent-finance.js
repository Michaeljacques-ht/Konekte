'use strict';
const el=id=>document.getElementById(id);
const labels={id:'Identifiant',anomalie:'Anomalie',reference:'Référence PlopPlop',statut:'Statut',verification:'Dernière vérification',motif:'Motif',le:'Date',par:'Responsable'};
function node(tag,value,parent){const n=document.createElement(tag);n.textContent=value;parent.appendChild(n);return n;}
function render(id,rows){const root=el(id);root.replaceChildren();if(!Array.isArray(rows))throw Error('Réponse inattendue');node('p',rows.length+' opération(s)',root).className='finance-count';if(!rows.length)node('p','Aucune opération.',root);for(const row of rows){const card=node('article','',root);card.className='finance-row';const dl=node('dl','',card);for(const [k,v] of Object.entries(row)){node('dt',labels[k]||k,dl);node('dd',v==null?'—':typeof v==='object'?JSON.stringify(v):String(v),dl);}}}
async function load(){el('refresh').disabled=true;el('msg').textContent='';for(const id of ['a','r','j'])el(id).replaceChildren();try{const r=await fetch('/api/admin/agents/finance',{cache:'no-store'});if(!r.ok)throw Error('Accès refusé ou service indisponible');const d=await r.json();for(const [id,key] of [['a','anomalies'],['r','retraits'],['j','journal']])render(id,d[key]);}catch(e){el('msg').textContent=e.message;}finally{el('refresh').disabled=false;}}
el('refresh').onclick=load;load();
