import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogEdit,catalogItems,catalogDelete} from '../shared/grocery-catalog-edit.js';
import {reduceCommand} from '../shared/grocery-core.js';

test('first aisle assignment creates a complete catalog override without touching shopping/history',()=>{
 const command=catalogEdit([],'c-cucumbers',{locations:{'trader-joes-emeryville':'area-produce'}}),results=reduceCommand([],command),row=results[0];assert.equal(results.length,1);assert.equal(row.type,'catalog');assert.equal(row.rev,1);assert.equal(row.value.quantity,1);assert(row.value.aliases.includes('cuke'));assert.equal(row.value.locations['trader-joes-emeryville'],'area-produce');
});
test('table edits preserve all other catalog metadata, stores and defaults',()=>{
 const first=reduceCommand([],catalogEdit([],'c-cucumbers',{locations:{'berkeley-bowl':'custom'}}));Object.assign(first[0].value,{notes:'Small ones',quantity:3,unit:'bag'});
 const changed=reduceCommand(first,catalogEdit(first,'c-cucumbers',{locations:{'trader-joes-emeryville':'area-frozen'}}));assert.equal(changed[0].value.locations['berkeley-bowl'],'custom');assert.equal(changed[0].value.notes,'Small ones');assert.equal(changed[0].value.quantity,3);
 const category=reduceCommand(changed,catalogEdit(changed,'c-cucumbers',{category:'Frozen'}));assert.equal(category[0].value.category,'Frozen');assert.deepEqual(category[0].value.locations,changed[0].value.locations);
 const cleared=reduceCommand(category,catalogEdit(category,'c-cucumbers',{locations:{'trader-joes-emeryville':''}}));assert.equal(cleared[0].value.locations['trader-joes-emeryville'],'');assert.equal(cleared[0].value.locations['berkeley-bowl'],'custom');
 assert.throws(()=>reduceCommand(category,catalogEdit(first,'c-cucumbers',{category:'Produce'})),/another phone/);
});
test('catalog edits reject unknown items, empty changes and malformed fields',()=>{
 for(const changes of [{},{category:''},{category:3},{locations:null},{locations:[]},{locations:{store:2}}])assert.throws(()=>catalogEdit([],'c-cucumbers',changes));assert.throws(()=>catalogEdit([],'not-an-item',{category:'Produce'}));
});
test('older custom shopping items stay editable without an automatic migration',()=>{
 const rows=[{type:'item',key:'custom-old',id:'item--custom-old',collection:'groceries',rev:1,value:{catalogId:'custom-old',name:'Old custom item',category:'Other',quantity:2,unit:'bag',notes:'Keep these notes',locations:{},active:true}}];assert.equal(catalogItems(rows).find(item=>item.id==='custom-old').quantity,2);assert.equal(rows.length,1);
 const changes=reduceCommand(rows,catalogEdit(rows,'custom-old',{locations:{store:'aisle'}}));assert.equal(changes[0].type,'catalog');assert.equal(changes[0].value.notes,'Keep these notes');assert.equal(changes[0].value.quantity,2);assert.equal(rows.length,1);
});
test('catalog deletion removes every occurrence from all lists, hides shopping, and keeps history',()=>{
 const item={catalogId:'c-cucumbers',name:'Cucumbers',category:'Produce',quantity:2,unit:'each',notes:'Keep history',locations:{}},row=(type,key,value)=>({collection:'groceries',type,key,id:type+'--'+key,rev:2,value});
 const rows=[row('item','c-cucumbers',{...item,active:true}),row('list','one',{name:'One',archived:false,entries:[{...item,defaultToAdd:false},{...item,unit:'lb'}]}),row('list','two',{name:'Two',archived:true,entries:[item,{...item,catalogId:'c-apples'}]}),{collection:'groceryPurchases',type:'purchase',id:'purchase',value:item}];
 const before=structuredClone(rows),command=catalogDelete(rows,item.catalogId),changes=reduceCommand(rows,command),merged=new Map(rows.map(row=>[row.id,row]));changes.forEach(row=>merged.set(row.id,row));
 assert.equal(changes.length,4);assert.equal(merged.get('catalog--c-cucumbers').value.archived,true);assert.equal(merged.get('item--c-cucumbers').value.active,false);assert.equal(merged.get('list--one').value.entries.length,0);assert.equal(merged.get('list--two').value.entries.length,1);assert.deepEqual(merged.get('purchase'),before[3]);assert.deepEqual(rows,before);assert.equal(catalogItems([...merged.values()]).find(item=>item.id==='c-cucumbers').archived,true);
 for(const id of ['item--c-cucumbers','list--one','list--two']){const stale=structuredClone(rows);stale.find(row=>row.id===id).rev++;assert.throws(()=>reduceCommand(stale,command),/another phone/);}
 assert.throws(()=>catalogDelete([...merged.values()],item.catalogId),/no longer/);
 const purchased=structuredClone(rows);purchased[0].value.active=false;const removed=reduceCommand(purchased,catalogDelete(purchased,item.catalogId));assert.equal(removed.find(row=>row.type==='item').rev,3,'Inactive item revision also advances to block old purchase Undo');
});
