import test from 'node:test';
import assert from 'node:assert/strict';
import {readAislePlan,prepareAislePlan,exportAisleSetup} from '../shared/grocery-aisle-plan.js';
import {initialStores,defaultStore} from '../shared/grocery-catalog.js';
import {reduceCommand} from '../shared/grocery-core.js';
const store=initialStores[0],plan=extra=>JSON.stringify({format:'lists-store-layout',version:1,storeId:defaultStore,...extra});
const prepare=(extra,rows=[],stores=initialStores)=>prepareAislePlan(plan(extra),rows,stores);
test('aisle plans merge in supplied order and assign exact names or aliases without touching shopping',()=>{
 const result=prepare({aisles:['Front wall','Produce'],items:[{item:'cuke',aisle:'Front wall'}]});assert.deepEqual(result.errors,[]);assert.equal(result.locations[0].name,'Front wall');assert.equal(result.locations[1].id,'area-produce');assert(result.locations.some(aisle=>aisle.name==='Frozen'));const rows=reduceCommand([],result.command);assert.equal(rows.length,2);assert.equal(rows[0].type,'store');assert.equal(rows[1].value.locations[defaultStore],'aisle-front-wall');assert(rows[1].value.aliases.includes('cuke'));assert(!result.command.rememberDefaults);
 assert.equal(prepareAislePlan(plan({aisles:['Front wall','Produce'],items:[{item:'cuke',aisle:'Front wall'}]}),rows,[{id:defaultStore,...rows[0].value},initialStores[1]]).command,null);
});
test('stable-ID rename retains assignments; explicit replacement warns for affected archived items',()=>{
 const rows=[{collection:'groceries',type:'catalog',id:'catalog--c-cucumbers',key:'c-cucumbers',rev:2,value:{name:'Cucumbers',category:'Produce',quantity:4,unit:'bag',notes:'Keep',aliases:['cuke'],archived:true,source:'Household',locations:{[defaultStore]:'area-produce','berkeley-bowl':'other'}}}];
 const renamed=prepare({aisles:[{id:'area-produce',name:'Fresh produce'}]},rows);assert.equal(renamed.locations[0].id,'area-produce');assert.equal(renamed.command.rows.length,1);
 const replacement=prepare({aisleMode:'replace',aisles:['Front wall']},rows);assert(replacement.removed.some(aisle=>aisle.id==='area-produce'));assert.equal(replacement.affected[0].name,'Cucumbers');
 const moved=prepare({aisleMode:'replace',aisles:['Front wall'],items:[{catalogId:'c-cucumbers',aisle:'Front wall'}]},rows);assert.equal(moved.affected.length,0);const updated=reduceCommand(rows,moved.command).find(row=>row.type==='catalog').value;assert.equal(updated.quantity,4);assert.equal(updated.notes,'Keep');assert.equal(updated.archived,true);assert.equal(updated.locations['berkeley-bowl'],'other');assert.deepEqual(updated.aliases,['cuke']);
});
test('catalog and store revision conflicts abort the full plan without overwriting remote edits',()=>{
 const result=prepare({aisles:['Front'],items:[{item:'Cucumbers',aisle:'Front'}]});const remote=reduceCommand([],result.command);assert.throws(()=>reduceCommand(remote,result.command),/another phone/);const copy=structuredClone(remote);assert.deepEqual(remote,copy);
 const existing=prepare({items:[{item:'Cucumbers',aisle:'Produce'}]},remote,[{id:defaultStore,...remote[0].value},initialStores[1]]);remote.find(row=>row.type==='catalog').rev++;assert.throws(()=>reduceCommand(remote,existing.command),/another phone/);
});
test('plans reject malformed, unsupported, oversize and ambiguous input; never fuzzy-match',()=>{
 for(const source of ['nope','{}',plan({action:'delete'}),plan({version:2}),plan({storeId:'unknown'}),plan({aisles:Array(61).fill('x')}),plan({items:Array(151).fill({item:'Cucumbers',aisle:'Produce'})}),plan({aisleMode:'replace',aisles:[]}),plan({items:[{item:'x'}]}),plan({items:[{item:'x',aisle:'Produce',notes:'bad'}]})])assert.throws(()=>prepareAislePlan(source,[],initialStores));
 for(const extra of [{aisles:['Produce','produce']},{aisles:[{id:'bad',name:'Front'}]},{items:[{item:'cucumbars',aisle:'Produce'}]},{items:[{item:'Cucumbers',aisle:'Moon'}]},{items:[{item:'Cucumbers',aisle:'Produce'},{item:'cuke',aisle:'Frozen'}]},{items:[{catalogId:'c-cucumbers',item:'Eggs',aisle:'Produce'}]}])assert(prepare(extra).errors.length);
 const rows=[{type:'catalog',key:'different',value:{name:'Other cucumbers',aliases:['cuke'],locations:{}}}];assert.match(prepare({items:[{item:'cuke',aisle:'Produce'}]},rows).errors[0],/more than one/);
});
test('copy exports only current shopping catalog IDs and preserves existing layout IDs',()=>{
 const rows=[{collection:'groceries',type:'item',key:'c-cucumbers',id:'item--c-cucumbers',rev:1,value:{catalogId:'c-cucumbers',name:'Cucumbers',category:'Produce',unit:'each',quantity:1,notes:'Not exported',active:true}},{type:'item',value:{catalogId:'c-eggs',active:false}}];
 const source=exportAisleSetup(rows,store),parsed=readAislePlan(source);assert.equal(parsed.items.length,1);assert.equal(parsed.items[0].catalogId,'c-cucumbers');assert.equal(parsed.aisles[0].id,store.locations[0].id);assert(!source.includes('Not exported'));assert.equal(prepareAislePlan(source,rows,initialStores).command,null);
});
test('legacy active items get complete catalog overrides; explicit unmapping is location-only',()=>{
 const rows=[{collection:'groceries',id:'item--legacy',type:'item',key:'legacy',rev:1,value:{catalogId:'legacy',name:'Custom bread',category:'Bakery',quantity:2,unit:'bag',notes:'Keep',locations:{[defaultStore]:'area-produce'},active:true}}];
 const result=prepare({items:[{item:'Custom bread',aisle:null}]},rows),changes=reduceCommand(rows,result.command);assert.equal(changes.find(row=>row.type==='catalog').value.notes,'Keep');assert.equal(changes.find(row=>row.type==='catalog').value.locations[defaultStore],'');assert(!changes.some(row=>row.type==='item'));
});
