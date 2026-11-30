import test from 'node:test';
import assert from 'node:assert/strict';
import {reduceCommand,projected} from '../shared/grocery-core.js';
const patch=value=>({id:'list--test',key:'test',type:'list',kind:'patch',value});
test('new list creation uses the original queued command time and survives edits/restoration',()=>{
 const command={action:'write',at:123456,rows:[{...patch({name:'Test',entries:[],archived:false,createdAt:999}),expectedRev:0}]},saved=reduceCommand([],command);assert.equal(saved[0].value.createdAt,123456);assert.equal(projected([],[{command}])[0].value.createdAt,123456);
 for(const value of [{name:'Renamed',createdAt:999},{entries:[{name:'Butter'}]},{archived:true},{archived:false}]){const changed=reduceCommand(saved,{action:'write',at:999999,rows:[patch(value)]});assert.equal(changed[0].value.createdAt,123456);}
});
test('legacy lists remain undated after edits and old commands without a time stay compatible',()=>{
 const legacy=reduceCommand([],{action:'write',rows:[patch({name:'Legacy',entries:[],archived:false})]});assert.equal(Object.hasOwn(legacy[0].value,'createdAt'),false);const edited=reduceCommand(legacy,{action:'write',at:123456,rows:[patch({name:'Edit',createdAt:123456})]});assert.equal(Object.hasOwn(edited[0].value,'createdAt'),false);
});
