import test from 'node:test';
import assert from 'node:assert/strict';
import {groceryPreferenceId,groceryPreferences,orderedSavedLists,movedSavedList} from '../shared/grocery-list-preferences.js';
const row=(id,name,archived=false)=>({id:'list--'+id,type:'list',value:{name,archived,entries:[]}}),rows=[row('c','Carrots'),row('b','Beans'),row('a','Apples'),row('gone','Gone',true)];
test('personal stars sort first, A-Z ignores stars, and custom appends new lists alphabetically',()=>{
 const settings={starred:['list--c'],order:['list--b','list--c'],listSort:'starred'},before=structuredClone(rows);
 assert.deepEqual(orderedSavedLists(rows,settings).map(row=>row.value.name),['Carrots','Apples','Beans']);assert.deepEqual(orderedSavedLists(rows,{...settings,listSort:'name'}).map(row=>row.value.name),['Apples','Beans','Carrots']);assert.deepEqual(orderedSavedLists(rows,{...settings,listSort:'custom'}).map(row=>row.value.name),['Beans','Carrots','Apples']);assert.deepEqual(rows,before);
 assert.deepEqual(movedSavedList(rows,settings,'list--a',-1),['list--b','list--a','list--c']);assert.deepEqual(movedSavedList(rows,settings,'list--b',-1),['list--b','list--c','list--a']);
});
test('preference normalization retains archived IDs but ignores malformed entries and scopes are collision-free',()=>{
 assert.equal(groceryPreferenceId('a-b','c'),groceryPreferenceId('a-b','c'));assert.notEqual(groceryPreferenceId('a-b','c'),groceryPreferenceId('a','b-c'));
 const settings=groceryPreferences({starred:['list--gone','bad','list--gone',null],order:['list--c','list--c'],listSort:'bad',showAisles:false});assert.deepEqual(settings.starred,['list--gone']);assert.deepEqual(settings.order,['list--c']);assert.equal(settings.listSort,'starred');assert.equal(settings.showAisles,false);assert.equal(groceryPreferences(null).groupBy,'category');
});
test('recent order uses immutable creation times, not edit times, with undated lists last',()=>{
 const recent=[{...row('a','Apples'),value:{...row('a','Apples').value,createdAt:10},updatedAt:999},{...row('b','Beans'),value:{...row('b','Beans').value,createdAt:30},updatedAt:30},{...row('c','Carrots'),value:{...row('c','Carrots').value,createdAt:20},updatedAt:40},{...row('d','Dates'),updatedAt:1000}];
 assert.equal(groceryPreferences({listSort:'recent'}).listSort,'recent');assert.deepEqual(orderedSavedLists(recent,{listSort:'recent'}).map(row=>row.value.name),['Beans','Carrots','Apples','Dates']);
});
