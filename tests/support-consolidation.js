'use strict';
const assert=require('node:assert/strict'),support=require('../lib/support');
const db={entreprises:[{id:'a'}],users:[],supportTickets:[{id:'t',entrepriseId:'a',affectation:'tech',statut:'ouvert',messages:[],journal:[]}]};
const call=(user,p,method='GET',corps={})=>{let out;support({db,store:{saveStrict(){},uid:()=> 'new'},req:{method},res:{},p:'/api/support'+p,user,corps,json:(_,code,data)=>out={code,data}});return out;};
const admin={role:'admin'},tech={role:'technicien',id:'tech',actif:true},owner={role:'responsable',entrepriseId:'a'};
assert.deepEqual(call(null,'/portail').data,{ticket:false,admin:false,tech:false});
assert.deepEqual(call(admin,'/portail').data,{ticket:true,admin:true,tech:false});
assert.deepEqual(call(tech,'/portail').data,{ticket:true,admin:false,tech:true});
assert.deepEqual(call(owner,'/portail').data,{ticket:true,admin:false,tech:false});
assert.equal(call({...tech,actif:false},'/portail').data.ticket,false);
// Un technicien suspendu ne doit pas davantage voir l'espace technicien.
assert.equal(call({...tech,actif:false},'/portail').data.tech,false);
// Un commerçant n'est pas du personnel : le portail ne lui propose pas la porte technicien.
assert.equal(call(owner,'/portail').data.tech,false);
assert.equal(call(tech,'/analytics').code,403);
assert.equal(call({...tech,id:'other'},'/t').code,404);
assert.equal(call(admin,'/t','PUT',{message:'x'.repeat(4001),statut:'resolu'}).code,400);
assert.equal(db.supportTickets[0].statut,'ouvert');
console.log('11 assertions V143 OK');
