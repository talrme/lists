import test from 'node:test';
import assert from 'node:assert/strict';
import {stapleCandidates} from '../shared/grocery-staples.js';
const item={catalogId:'c-apples',name:'Apples',category:'Produce',quantity:2,unit:'lb',notes:'Latest note',locations:{}},buy=(day,at,value={})=>({collection:'groceryPurchases',type:'purchase',id:'p-'+at,value:{...item,day,at,undone:false,...value}}),catalog=[{...item,id:item.catalogId,aliases:['Fruit'],archived:false}];
test('frequent staples count distinct shops, not duplicate purchases, and retain the latest full quantity without summing',()=>{
 const rows=[buy('2026-11-29',4),buy('2026-11-28',3,{quantity:5,unit:'each'}),buy('2026-11-28',2),buy('2026-11-27',1)];const [candidate]=stapleCandidates(rows,catalog);assert.equal(candidate.count,3);assert.equal(candidate.item.quantity,2);assert.equal(candidate.item.unit,'lb');assert.equal(candidate.item.notes,'Latest note');assert.equal(stapleCandidates(rows.slice(0,3),catalog).length,0);
});
test('deleted shops, undone purchases and archived items are excluded; legacy valid purchase snapshots remain usable',()=>{
 const rows=[buy('2026-11-29',4),buy('2026-11-28',3,{undone:true}),buy('2026-11-27',2),{type:'shop',key:'2026-11-27',value:{deletedThrough:2}}];assert.equal(stapleCandidates(rows,catalog,{source:'recent'}).length,1);assert.equal(stapleCandidates(rows,catalog,{source:'recent'})[0].count,1);assert.equal(stapleCandidates(rows,[{...catalog[0],archived:true}],{source:'recent'}).length,0);assert.equal(stapleCandidates(rows,[],{source:'recent'}).length,1);
});
test('sources allow a specific shop, catalog and aliases; frequent inference only uses the last ten loaded shops',()=>{
 const rows=Array.from({length:11},(_,index)=>buy('2026-11-'+String(29-index).padStart(2,'0'),100-index,{catalogId:index<8?'c-other':'c-apples'}));assert.equal(stapleCandidates(rows,catalog).find(candidate=>candidate.item.catalogId==='c-apples'),undefined);assert.equal(stapleCandidates(rows,catalog,{source:'day:2026-11-19'})[0].count,1);assert.equal(stapleCandidates(rows,catalog,{source:'catalog',query:'fruit'})[0].item.catalogId,'c-apples');assert.equal(stapleCandidates(rows,catalog,{source:'recent',query:'absent'}).length,0);assert.equal(stapleCandidates([],catalog,{source:'catalog'}).length,1);
});
