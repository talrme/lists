import test from 'node:test';
import assert from 'node:assert/strict';
import {tableScopes,tableItems,sortedTableItems,tableEdit,tableAdd} from '../shared/grocery-table-core.js';
import {catalogItems} from '../shared/grocery-catalog-edit.js';
import {reduceCommand} from '../shared/grocery-core.js';
const item={name:'Cucumbers',catalogId:'c-cucumbers',category:'Produce',quantity:2,unit:'each',notes:'Small',locations:{}};
const shopping={collection:'groceries',type:'item',id:'item--c-cucumbers',key:'c-cucumbers',rev:2,value:{...item,active:true}};
const list={collection:'groceries',type:'list',id:'list--staples',key:'staples',rev:1,value:{name:'Staples',archived:false,entries:[item]}};
test('table scopes include saved lists and scope additions never add to unrelated lists',()=>{
 assert.deepEqual(tableScopes([list]).map(scope=>scope.id),['all','shopping','list--staples']);
 const catalog=reduceCommand([],tableAdd([],'all','Synthetic snack').command);assert.deepEqual(catalog.map(row=>row.type),['catalog']);
 const added=tableAdd([],'shopping','cuke');assert.equal(added.id,'c-cucumbers');assert.equal(added.command.rows[0].kind,'add');assert.equal(tableAdd([shopping],'shopping','Cucumbers').command,null);
 const template=reduceCommand([list],tableAdd([list],'list--staples','Synthetic snack').command);assert.deepEqual(template.map(row=>row.type),['list','catalog']);assert.equal(template[0].value.entries.length,2);assert.equal(tableAdd([list],'list--staples','cuke').command,null);
 assert.throws(()=>tableAdd([],'list--missing','Apples'),/deleted/);assert.throws(()=>tableAdd([],'all',''),/name/);
});
test('scoped quantity/unit edits and removals preserve other records and snapshots',()=>{
 const rows=[shopping,list],live=tableItems(rows,'shopping')[0],template=tableItems(rows,'list--staples')[0];
 const changed=reduceCommand(rows,tableEdit(rows,live,{quantity:'1.5'}));assert.equal(changed.length,1);assert.equal(changed[0].value.quantity,1.5);assert.equal(changed[0].value.notes,'Small');
 const saved=reduceCommand(rows,tableEdit(rows,template,{unit:'lb'}));assert.equal(saved.length,1);assert.equal(saved[0].value.entries[0].unit,'lb');assert.equal(shopping.value.unit,'each');
 const removed=reduceCommand(rows,tableEdit(rows,template,{remove:true}));assert.equal(removed[0].value.entries.length,0);assert.equal(reduceCommand(rows,tableEdit(rows,live,{remove:true}))[0].value.active,false);
 assert.throws(()=>tableEdit([{...list,rev:2}],template,{quantity:3}),/changed/);assert.throws(()=>reduceCommand([{...shopping,rev:3}],tableEdit(rows,live,{quantity:3})),/another phone/);
});
test('aisle/category edits stay catalog-only from every table scope',()=>{
 const rows=[shopping,list];for(const scope of ['all','shopping','list--staples']){const record=tableItems(rows,scope).find(row=>row.catalogId==='c-cucumbers');const result=reduceCommand(rows,tableEdit(rows,record,{category:'Frozen'}));assert.equal(result.length,1);assert.equal(result[0].type,'catalog');assert.equal(result[0].value.category,'Frozen');}assert.equal(list.value.entries[0].category,'Produce');
});
test('every displayed data column sorts naturally with deterministic ties and unmapped aisles last',()=>{
 const items=[{key:'a',catalogId:'a',name:'Item 10',category:'Z',quantity:10,unit:'lb'},{key:'b',catalogId:'b',name:'Item 2',category:'A',quantity:2,unit:'bag'},{key:'c',catalogId:'c',name:'Item 3',category:'B',quantity:3,unit:'each'}];
 for(const column of ['name','category','quantity','unit'])assert.equal(sortedTableItems(items,{column})[0].key,'b');assert.equal(sortedTableItems(items,{column:'quantity',direction:-1})[0].key,'a');
 const config={column:'aisle',storeId:'store',locations:[{id:'1',name:'Aisle 10'},{id:'2',name:'Aisle 2'}],catalog:[{id:'a',locations:{store:'1'}},{id:'b',locations:{store:'2'}}]};assert.deepEqual(sortedTableItems(items,config).map(item=>item.key),['b','a','c']);assert.deepEqual(sortedTableItems(items,{...config,direction:-1}).map(item=>item.key),['a','b','c']);
});
test('saved-only legacy items are available without a migration; duplicate entries have distinct keys',()=>{
 const legacy={...list,value:{...list.value,entries:[{...item,name:'Odd snack',catalogId:'legacy'}, {...item,name:'Odd snack',catalogId:'legacy',unit:'bag'}]}};assert(catalogItems([legacy]).some(item=>item.id==='legacy'));const records=tableItems([legacy],legacy.id);assert.equal(new Set(records.map(record=>record.key)).size,2);const result=reduceCommand([legacy],tableEdit([legacy],records[1],{quantity:5}));assert.equal(result[0].value.entries[0].quantity,2);assert.equal(result[0].value.entries[1].quantity,5);
});
