'use strict';
const categories=['Connexion','Paiement','Boutique','Réservation','Abonnement','Autre'];
const statuts=['ouvert','en_cours','attente','resolu','ferme'];
const texte=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
module.exports=({db,store,req,res,p,user,corps,json})=>{
 const send=(c,d)=>json(res,c,d), err=(c,erreur)=>send(c,{erreur});
 const admin=user?.role==='admin', tech=user?.role==='technicien'&&user.actif===true, staff=admin||tech, ent=user?.role==='responsable'&&db.entreprises.find(e=>e.id===user.entrepriseId);
 /* `tech` s'ajoute à la réponse pour que le portail n'affiche l'espace
    technicien qu'au personnel. Un commerçant à qui l'on proposait cette
    porte perdait du temps à l'essayer, et le reste du portail paraissait
    moins fiable. L'autorisation, elle, reste du ressort de chaque API. */
 if(p==='/api/support/portail'&&req.method==='GET')return send(200,{ticket:!!(staff||ent),admin:!!admin,tech:!!tech});
 if(!staff&&!ent)return err(403,'Accès refusé');
 const tickets=db.supportTickets||(db.supportTickets=[]), visible=t=>admin||(tech?t.affectation===user.id:t.entrepriseId===ent.id);
 const vue=t=>({...t,pieces:(t.pieces||[]).map(({contenu,...meta})=>meta),...(staff?{entreprise:db.entreprises.find(e=>e.id===t.entrepriseId)?.nom||'',whatsapp:admin?db.users.find(u=>u.role==='responsable'&&u.entrepriseId===t.entrepriseId)?.telephoneConnexion||'':''}:{})});
 const now=()=>new Date().toISOString();
 function save(undo){try{store.saveStrict();return true;}catch(e){undo();err(503,'Enregistrement impossible, réessayez.');return false;}}
 if(p==='/api/support/analytics'){if(!admin)return err(403,'Accès réservé à l’administration');if(req.method!=='GET')return err(405,'Méthode non autorisée');const jours=Number(new URL(req.url,'http://localhost').searchParams.get('jours')||30);if(![1,7,30,90].includes(jours))return err(400,'Période invalide');return send(200,require('./support-analytics').report(db,jours));}
 if(p==='/api/support'&&req.method==='GET'){
  const rows=tickets.filter(visible), notes=rows.filter(t=>t.note).map(t=>t.note);
  const delais=rows.filter(t=>t.resoluLe).map(t=>(Date.parse(t.resoluLe)-Date.parse(t.creeLe))/60000).filter(n=>Number.isFinite(n)&&n>=0);
  return send(200,{admin,tech,alertes:require('./support-alertes')(db,user,rows),tickets:rows.map(vue).reverse(),indicateurs:{total:rows.length,actifs:rows.filter(t=>!['resolu','ferme'].includes(t.statut)).length,notes:notes.length,satisfaction:notes.length?notes.reduce((a,b)=>a+b,0)/notes.length:null,resolutionMinutes:delais.length?delais.reduce((a,b)=>a+b,0)/delais.length:null},intervenants:admin?db.users.filter(u=>(u.role==='admin'||(u.role==='technicien'&&u.actif))).map(u=>({id:u.id,nom:u.nom||'Administrateur',specialite:u.specialite||'',disponible:u.disponible!==false})):[]});
 }
 if(p==='/api/support'&&req.method==='POST'&&!staff){
  const sujet=texte(corps?.sujet,120), message=texte(corps?.message,4000), categorie=corps?.categorie;
  if(!sujet||!message||!categories.includes(categorie))return err(400,'Sujet, catégorie et description valides requis');
  if(tickets.filter(t=>visible(t)&&!['resolu','ferme'].includes(t.statut)).length>=20)return err(429,'Limite de 20 demandes actives');
  if(tickets.filter(t=>visible(t)&&Date.now()-Date.parse(t.creeLe)<3600000).length>=10)return err(429,'Limite horaire atteinte');
  const t={id:store.uid(),entrepriseId:ent.id,sujet,categorie,statut:'ouvert',priorite:'normale',creeLe:now(),maj:now(),messages:[{auteur:'entreprise',texte:message,le:now()}],journal:[]};
  tickets.push(t);if(save(()=>tickets.pop()))return send(201,vue(t));return;
 }
 if(/^\/api\/support\/[^/]+\/remote$/.test(p))return require('./support-remote')({db,store,req,res,p,user,corps,json});
 const fichier=p.match(/^\/api\/support\/([^/]+)\/pieces(?:\/([^/]+))?$/);
 if(fichier){
  const t=tickets.find(x=>x.id===fichier[1]&&visible(x));if(!t)return err(404,'Demande introuvable');
  const pieces=t.pieces||[];
  if(req.method==='GET'&&fichier[2]){
   const f=pieces.find(x=>x.id===fichier[2]);if(!f)return err(404,'Fichier introuvable');
   return send(200,f);
  }
  if(req.method!=='POST'||fichier[2])return err(405,'Méthode non autorisée');
  if(['resolu','ferme'].includes(t.statut))return err(409,'Demande clôturée');
  if(pieces.length>=5)return err(429,'Maximum 5 fichiers par demande');
  const nom=texte(corps?.nom,120), contenu=corps?.contenu, type=corps?.type;
  if(!nom||!['image/png','image/jpeg','application/pdf'].includes(type)||typeof contenu!=='string'||contenu.length>1398104||!/^[A-Za-z0-9+/]+={0,2}$/.test(contenu))return err(400,'Fichier invalide ou trop volumineux');
  const b=Buffer.from(contenu,'base64');
  if(!b.length||b.length>1048576||b.toString('base64')!==contenu)return err(400,'Encodage invalide');
  const valide=type==='image/png'?b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):type==='image/jpeg'?b.subarray(0,3).equals(Buffer.from('ffd8ff','hex')):b.subarray(0,5).toString()==='%PDF-';
  if(!valide)return err(400,'Format non conforme');
  const total=tickets.reduce((n,x)=>n+(x.pieces||[]).reduce((a,f)=>a+f.taille,0),0);
  if(total+b.length>20*1048576)return err(507,'Stockage support plein');
  const f={id:store.uid(),nom:nom.replace(/[^\p{L}\p{N} ._-]/gu,'_'),type,taille:b.length,contenu,le:now(),auteur:staff?'support':'entreprise'};
  const old=t.pieces,maj=t.maj;t.pieces=[...pieces,f];t.maj=now();
  if(save(()=>{if(old)t.pieces=old;else delete t.pieces;t.maj=maj;}))return send(201,vue(t));return;
 }
 const m=p.match(/^\/api\/support\/([^/]+)$/);if(!m)return err(404,'Route inconnue');
 const t=tickets.find(x=>x.id===m[1]&&visible(x));if(!t)return err(404,'Demande introuvable');
 if(req.method==='GET')return send(200,vue(t));
 if(req.method!=='PUT')return err(405,'Méthode non autorisée');
 const message=texte(corps?.message,4000), statut=corps?.statut, priorite=corps?.priorite, affectation=corps?.affectation, note=corps?.note;
 if(corps?.message!==undefined&&(typeof corps.message!=='string'||corps.message.trim().length>4000))return err(400,'Message invalide');
 if(note!==undefined){
  if(staff||!['resolu','ferme'].includes(t.statut))return err(403,'Évaluation réservée à l’entreprise après résolution');
  if(!Number.isInteger(note)||note<1||note>5||t.note||message||statut!==undefined||priorite!==undefined||affectation!==undefined)return err(400,'Évaluation invalide ou déjà enregistrée');
  t.note=note;if(save(()=>delete t.note))return send(200,vue(t));return;
 }
 if(affectation!==undefined&&(!admin||(affectation!==null&&!db.users.some(u=>u.id===affectation&&(u.role==='admin'||(u.role==='technicien'&&u.actif))))))return err(403,'Affectation non autorisée');
 if(!staff&&(statut!==undefined||priorite!==undefined))return err(403,'Action réservée au support');
 if((statut!==undefined&&!statuts.includes(statut))||(priorite!==undefined&&!['normale','haute','critique'].includes(priorite))||(!message&&statut===undefined&&priorite===undefined&&affectation===undefined))return err(400,'Action invalide');
 if(!staff&&['resolu','ferme'].includes(t.statut))return err(409,'Demande clôturée');
 if(message&&t.messages.length>=200)return err(409,'Limite de messages atteinte');
 const old=JSON.parse(JSON.stringify(t));
 if(message)t.messages.push({auteur:staff?'support':'entreprise',...(staff?{intervenantId:user.id}:{}),texte:message,le:now()});
 if(affectation!==undefined)t.affectation=affectation;
 if(statut!==undefined){t.statut=statut;if(['resolu','ferme'].includes(statut)&&!t.resoluLe)t.resoluLe=now();}
 if(priorite!==undefined)t.priorite=priorite;
 if(staff&&(statut!==undefined||priorite!==undefined||affectation!==undefined))t.journal.push({par:user.id,le:now(),statut:t.statut,priorite:t.priorite,affectation:t.affectation||null});
 t.maj=now();if(save(()=>{for(const k of Object.keys(t))delete t[k];Object.assign(t,old);}))return send(200,vue(t));
};
