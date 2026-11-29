import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,catalogView,suggestions,initialStores,defaultStore,suggestedLocation} from '../shared/grocery-catalog.js';
import {activeId,cleanItem,inputQuantity,reduceCommand,projected,groceryDay,groupedPurchases,frequentItems,refsFor} from '../shared/grocery-core.js';
const item=cleanItem({id:'c-apples',catalogId:'c-apples',name:'Apples',category:'Produce',quantity:1,unit:'each'});
const add=(increase=false,quantity=1)=>({action:'write',rows:[{id:activeId(item),key:item.catalogId,kind:'add',increase,value:{...item,quantity}}]});
const purchase={action:'purchase',itemId:activeId(item),purchaseId:'purchase-1',at:Date.parse('2026-11-21T22:00:00Z'),storeId:'berkeley-bowl'};
function merge(values,changes){const map=new Map(values.map(row=>[row.collection+'/'+row.id,row]));for(const row of changes)map.set(row.collection+'/'+row.id,row);return [...map.values()];}
test('curated catalog has unique IDs, safe defaults, source labels and no old counts',()=>{
 assert.equal(catalog.length,412);assert.equal(new Set(catalog.map(item=>item.id)).size,catalog.length);
 assert(catalog.every(item=>item.quantity===1&&item.name&&!Object.keys(item.locations).length));assert.equal(catalog.filter(item=>item.source==='Added staple').length,13);
 assert.equal(suggestions(catalog,'cuke')[0].name,'Cucumbers');assert.equal(suggestions(catalog,'peppeorncini')[0].name,'Pepperoncini');
 assert(catalog.some(item=>item.name==='Frozen blueberries'));assert(catalog.some(item=>item.name==='Blueberries'));assert.equal(initialStores.length,2);assert(initialStores.find(store=>store.id===defaultStore).locations.length>0);assert.equal(initialStores.find(store=>store.id==='berkeley-bowl').locations.length,0);
});
test('catalog overrides do not rewrite shopping or purchase snapshots',()=>{
 const changed=catalogView([{type:'catalog',key:'c-apples',value:{name:'Our apples',quantity:3,locations:{'berkeley-bowl':'aisle-1'}}}]);
 assert.equal(changed.find(item=>item.id==='c-apples').quantity,3);assert.equal(item.quantity,1);
});
test('duplicate addition requires explicit increase, quantities and units are protected',()=>{
 const first=reduceCommand([],add());assert.equal(first[0].value.quantity,1);
 assert.throws(()=>reduceCommand(first,add()),/already/);const increased=reduceCommand(first,add(true,2));assert.equal(increased[0].value.quantity,3);
 const wrong=add(true);wrong.rows[0].value.unit='lb';assert.throws(()=>reduceCommand(first,wrong),/Units differ/);
 for(const quantity of [0,-1,NaN,10000])assert.throws(()=>cleanItem({...item,quantity}));
});
test('purchase checks all quantity, one immutable history snapshot, safe undo and no resurrection',()=>{
 const first=reduceCommand([],add(false,4)),bought=reduceCommand(first,purchase);assert.equal(bought.find(row=>row.type==='purchase').value.quantity,4);assert.equal(bought.find(row=>row.type==='item').value.active,false);
 assert.throws(()=>reduceCommand(bought,purchase),/already/);
 const undo={action:'undo',itemId:activeId(item),purchaseId:purchase.purchaseId};const restored=reduceCommand(bought,undo);assert.equal(restored.find(row=>row.type==='item').value.quantity,4);assert.equal(restored.find(row=>row.type==='purchase').value.undone,true);
 const readded=merge(bought,reduceCommand(bought,add()));assert.throws(()=>reduceCommand(readded,undo),/changed/);
});
test('offline commands preserve order and strict edits surface conflicts',()=>{
 const operations=[{command:add()},{command:{action:'write',rows:[{kind:'delta',id:activeId(item),delta:1}]}},{command:purchase}];
 const values=projected([],operations);assert.equal(values.find(row=>row.type==='purchase').value.quantity,2);
 assert.throws(()=>reduceCommand(values,{action:'write',rows:[{kind:'patch',id:activeId(item),key:item.catalogId,type:'item',expectedRev:1,value:{notes:'old'}}]}),/another phone/);
 assert.equal(reduceCommand([],{action:'write',rows:[{kind:'patch',id:'list--new',type:'list',key:'new',expectedRev:0,value:{name:'Staples',entries:[item],archived:false}}]})[0].rev,1);
});
test('shared-phone races consume duplicate commands without blocking or resurrecting purchases',()=>{
 const first=reduceCommand([],add()),bought=reduceCommand(first,purchase);
 assert.deepEqual(reduceCommand(first,add(),{reconcile:true}),[]);
 assert.deepEqual(reduceCommand(bought,purchase,{reconcile:true}),[]);
 assert.deepEqual(reduceCommand(bought,{action:'write',rows:[{kind:'delta',id:activeId(item),delta:1}]},{reconcile:true}),[]);
 const after=reduceCommand(bought,add(),{reconcile:true});assert.equal(after[0].value.active,true,'An explicit fresh add, unlike a stale delta, can request an item again');
});
test('all stores share a Pacific-day shop; undone purchases leave history and frequency',()=>{
 assert.equal(groceryDay(Date.parse('2026-11-22T07:59:00Z')),'2026-11-21');assert.equal(groceryDay(Date.parse('2026-11-22T08:00:00Z')),'2026-11-22');
 const rows=Array.from({length:4},(_,index)=>({collection:'groceryPurchases',id:String(index),value:{...item,day:'2026-11-'+(20+Math.floor(index/2)),storeId:index%2?'a':'b',undone:false}}));assert.equal(groupedPurchases(rows).length,2);assert.equal(frequentItems(rows).length,0);
 rows.push({value:{...item,day:'2026-11-22',undone:false}});assert.equal(frequentItems(rows).length,1);rows.at(-1).value.undone=true;assert.equal(frequentItems(rows).length,0);
});
test('remembered shopping adds and steppers save final defaults atomically',()=>{
 const first=reduceCommand([],{...add(false,4),rememberDefaults:true});assert.equal(first.length,2);assert.equal(first.find(row=>row.type==='catalog').value.quantity,4);assert.equal(first.find(row=>row.type==='catalog').rev,1);
 const delta={action:'write',rememberDefaults:true,rows:[{kind:'delta',id:activeId(item),delta:1}]};assert.deepEqual(refsFor(delta),[['groceries',activeId(item)],['groceries','catalog--c-apples']]);
 const increased=reduceCommand(first,delta);assert.equal(increased.find(row=>row.type==='catalog').value.quantity,5);assert.equal(increased.find(row=>row.type==='item').value.quantity,5);
 const duplicate=reduceCommand(increased,{...add(true,5),rememberDefaults:true});assert.equal(duplicate.find(row=>row.type==='catalog').value.quantity,10);
 assert.deepEqual(reduceCommand(increased,{...add(),rememberDefaults:true},{reconcile:true}),[]);
});
test('edited details preserve catalog metadata and can deliberately clear notes',()=>{
 const base=reduceCommand([],{...add(),rememberDefaults:true}),catalog=base.find(row=>row.type==='catalog');Object.assign(catalog.value,{aliases:['favorite apples'],locations:{'berkeley-bowl':'produce'},archived:true,source:'Household'});
 const patch={action:'write',rememberDefaults:true,rows:[{id:activeId(item),key:item.catalogId,type:'item',kind:'patch',expectedRev:1,value:{name:'Our apples',category:'Frozen',quantity:2,unit:'bag',notes:'For pie',locations:{},active:true}}]};
 const changed=reduceCommand(base,patch),defaults=changed.find(row=>row.type==='catalog').value;assert.deepEqual(defaults,{...catalog.value,name:'Our apples',category:'Frozen',quantity:2,unit:'bag',notes:'For pie'});
 const cleared=reduceCommand(changed,{...patch,rows:[{...patch.rows[0],expectedRev:2,value:{notes:''}}]});assert.equal(cleared.find(row=>row.type==='catalog').value.notes,'');
 assert.throws(()=>reduceCommand(changed,patch),/another phone/);assert.equal(base.find(row=>row.type==='catalog').value.quantity,1);
});
test('initial aliases survive first use and old queued commands do not change defaults',()=>{
 const cucumber=cleanItem({id:'c-cucumbers',name:'Cucumbers',category:'Produce',quantity:2,unit:'each'}),command={action:'write',rememberDefaults:true,rows:[{id:activeId(cucumber),key:cucumber.catalogId,kind:'add',value:cucumber}]};
 const first=reduceCommand([],command);assert(first.find(row=>row.type==='catalog').value.aliases.includes('cuke'));
 const legacy={action:'write',rows:[{kind:'delta',id:activeId(cucumber),delta:1}]},queued=projected(first,[{command:legacy}]);assert.equal(queued.find(row=>row.type==='catalog').value.quantity,2);assert.equal(queued.find(row=>row.type==='item').value.quantity,3);
});
test('legacy purchase, undo, removal and skipped stale steppers never rewrite defaults',()=>{
 const first=reduceCommand([],{...add(),rememberDefaults:true}),bought=reduceCommand(first,purchase);assert(bought.every(row=>row.type!=='catalog'));
 assert(reduceCommand(bought,{action:'undo',itemId:purchase.itemId,purchaseId:purchase.purchaseId}).every(row=>row.type!=='catalog'));
 const delta={action:'write',rememberDefaults:true,rows:[{kind:'delta',id:activeId(item),delta:1}]};assert.deepEqual(reduceCommand(bought,delta,{reconcile:true}),[]);
 const removed=reduceCommand(first,{action:'write',rememberDefaults:true,rows:[{kind:'patch',type:'item',key:item.catalogId,id:activeId(item),value:{active:false}}]});assert(removed.every(row=>row.type!=='catalog'));
});
test('buying an existing item remembers its last-used details without rewriting history',()=>{
 const first=reduceCommand([],add(false,3)),command={...purchase,rememberDefaults:true},bought=reduceCommand(first,command),defaults=bought.find(row=>row.type==='catalog');assert.equal(defaults.value.quantity,3);assert.equal(defaults.rev,1);assert.equal(bought.find(row=>row.type==='purchase').value.quantity,3);
 assert(refsFor(command).some(([collection,id])=>collection==='groceries'&&id==='catalog--c-apples'));assert.deepEqual(reduceCommand(bought,command,{reconcile:true}),[]);
 assert(reduceCommand(bought,{action:'undo',itemId:purchase.itemId,purchaseId:purchase.purchaseId}).every(row=>row.type!=='catalog'));
});
test('blank and zero editor quantities mean one; persisted commands remain positive-only',()=>{
 for(const value of ['',0,'0','  ',null,undefined])assert.equal(inputQuantity(value),1);
 assert.equal(inputQuantity('2.5'),2.5);for(const value of [-1,NaN,'bad',10000])assert.throws(()=>inputQuantity(value));assert.throws(()=>cleanItem({...item,quantity:0}));
});
test('store suggestions use known section names, never invented aisle numbers',()=>{
 const store=initialStores.find(store=>store.id===defaultStore);assert.equal(suggestedLocation(store,'Produce'),'area-produce');assert.equal(suggestedLocation(store,'Frozen'),'area-frozen');assert.equal(suggestedLocation(store,'Unknown'),'');assert.equal(suggestedLocation(initialStores[1],'Produce'),'');assert.equal(suggestedLocation({locations:[{id:'custom',name:'Produce'}]},'Produce'),'custom');
});
test('editing one store location preserves other stores and later quantity changes',()=>{
 const first=reduceCommand([],{...add(),rememberDefaults:true});first.find(row=>row.type==='catalog').value.locations={'berkeley-bowl':'aisle-old','trader-joes-emeryville':'area-produce'};
 const command={action:'write',rememberDefaults:true,rows:[{id:activeId(item),key:item.catalogId,type:'item',kind:'patch',expectedRev:1,value:{...item,active:true},catalogLocations:{'trader-joes-emeryville':'area-frozen'}}]},changed=reduceCommand(first,command);assert.deepEqual(changed.find(row=>row.type==='catalog').value.locations,{'berkeley-bowl':'aisle-old','trader-joes-emeryville':'area-frozen'});
 const stepped=reduceCommand(changed,{action:'write',rememberDefaults:true,rows:[{id:activeId(item),kind:'delta',delta:1}]});assert.deepEqual(stepped.find(row=>row.type==='catalog').value.locations,changed.find(row=>row.type==='catalog').value.locations);
});
