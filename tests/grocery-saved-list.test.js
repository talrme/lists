import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanListEntry,listChoices} from '../shared/grocery-saved-list.js';
import {cleanItem,reduceCommand} from '../shared/grocery-core.js';
import {tableItems,tableEdit,tableAdd,sortedTableItems} from '../shared/grocery-table-core.js';
const butter={catalogId:'c-butter',name:'Butter',category:'Dairy & eggs',unit:'each',quantity:1,notes:'Unsalted',locations:{}};
const list=entries=>({collection:'groceries',type:'list',key:'recipe',id:'list--recipe',rev:1,value:{name:'Recipe',entries,archived:false}});
test('saved defaults are optional, per entry, boolean and stripped from actual grocery values',()=>{
 assert.equal(listChoices([butter])[0].defaultToAdd,true);assert.equal(listChoices([{...butter,defaultToAdd:false}])[0].defaultToAdd,false);assert.equal(cleanListEntry({...butter,defaultToAdd:false}).defaultToAdd,false);assert(!Object.hasOwn(cleanListEntry(butter),'defaultToAdd'));assert(!Object.hasOwn(cleanItem({...butter,defaultToAdd:false}),'defaultToAdd'));assert.throws(()=>cleanListEntry({...butter,defaultToAdd:'false'}),/checked/);
 const first=list([{...butter,defaultToAdd:false}]),second={...list([butter]),id:'list--other',key:'other'};assert.equal(listChoices(first.value.entries)[0].defaultToAdd,false);assert.equal(listChoices(second.value.entries)[0].defaultToAdd,true);
});
test('saved-list table quantity/unit edits preserve default flags, and checkbox writes only the selected list',()=>{
 const rows=[list([{...butter,defaultToAdd:false}])],source=tableItems(rows,'list--recipe')[0];
 for(const patch of [{quantity:3},{unit:'lb'}]){const result=reduceCommand(rows,tableEdit(rows,source,patch));assert.equal(result.length,1);assert.equal(result[0].value.entries[0].defaultToAdd,false);assert.equal(result[0].type,'list');}
 const result=reduceCommand(rows,tableEdit(rows,source,{defaultToAdd:true}));assert.equal(result[0].value.entries[0].defaultToAdd,true);assert.equal(rows[0].value.entries[0].defaultToAdd,false);assert.throws(()=>tableEdit(rows,{...source,scope:'shopping'},{defaultToAdd:false}),/saved-list/);
 const added=reduceCommand(rows,tableAdd(rows,'list--recipe','Apples').command)[0];assert.equal(added.value.entries[0].defaultToAdd,false);assert.equal(added.value.entries[1].defaultToAdd,true);
});
test('selection deduplication accepts any explicitly default-on occurrence and defaults sort as booleans',()=>{
 assert.equal(listChoices([{...butter,defaultToAdd:false},{...butter,defaultToAdd:false}])[0].defaultToAdd,false);assert.equal(listChoices([{...butter,defaultToAdd:false},butter])[0].defaultToAdd,true);assert.equal(listChoices([butter,{...butter,defaultToAdd:false}])[0].defaultToAdd,true);
 const items=[{...butter,key:'a',defaultToAdd:true},{...butter,key:'b',defaultToAdd:false}];assert.equal(sortedTableItems(items,{column:'defaultToAdd'})[0].key,'b');assert.equal(sortedTableItems(items,{column:'defaultToAdd',direction:-1})[0].key,'a');
});
