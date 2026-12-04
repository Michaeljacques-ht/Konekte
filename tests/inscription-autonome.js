const assert=require('node:assert/strict');
const a=require('../lib/inscription-autonome');
assert.equal(a.telephone('+509 3712-3456'),'50937123456');assert.equal(a.telephone('37123456'),'50937123456');assert.equal(a.telephone('abc37123456'),'');
const users=[{email:'ancien@example.com'},{identifiant:'oasis',telephoneConnexion:'50937123456',email:''}];assert.equal(a.trouver(users,'OASIS'),users[1]);assert.equal(a.trouver(users,'37123456'),users[1]);assert.equal(a.trouver(users,'ANCIEN@example.com'),users[0]);assert.equal(a.trouver(users,''),undefined);
const c={telephoneConnexion:'37123456',motdepasse:'phrase longue unique',motdepasse2:'phrase longue unique',politiqueAcceptee:true,veracite:true};assert.equal(a.valider(c),'');assert.ok(a.valider({...c,motdepasse:'court'}));assert.ok(a.valider({...c,veracite:false}));console.log('10 assertions OK');

const w={role:'responsable',telephoneConnexion:'50937123456',whatsappUniquement:true,email:'x@y.ht'};assert.equal(a.trouverConnexion([w],'37123456'),w);assert.equal(a.trouverConnexion([w],'x@y.ht',true),undefined);assert.equal(a.trouverConnexion(users,'ancien@example.com',true),users[0]);assert.ok(a.valider({...c,telephoneConnexion:'',identifiant:'oasis'}));console.log('4 assertions WhatsApp OK');

/* Régression v145 : l'agent se connecte avec son numéro WhatsApp, comme le
   responsable. La recherche ne regardait que les responsables, et le compte
   agent se voyait refuser l'entrée avec les bons éléments. */
const ag = { role: 'agent', telephoneConnexion: '50939001122', email: 'ag@y.ht' };
assert.ok(a.ROLES_WHATSAPP.includes('agent'), 'le rôle agent doit se connecter par numéro');
assert.equal(a.trouverConnexion([ag], '39001122'), ag);
assert.equal(a.trouverConnexion([ag], '+509 3900 1122'), ag);
assert.equal(a.trouverConnexion([ag], '39001123'), undefined);
/* Un compte agent sans numéro de connexion — ceux d'avant la v145 — ne doit
   pas être retrouvé par le numéro porté par sa seule fiche agent : c'est la
   migration de lib/db.js qui recopie le numéro, pas la connexion. */
assert.equal(a.trouverConnexion([{ role: 'agent', email: 'vieux@y.ht' }], '39001122'), undefined);
console.log('5 assertions connexion agent OK');
