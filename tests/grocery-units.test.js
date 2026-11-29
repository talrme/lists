import test from 'node:test';
import assert from 'node:assert/strict';
import {unitChoices} from '../shared/grocery-units.js';
import {units} from '../shared/grocery-catalog.js';

test('no-history units start common-first and preserve the complete option set',()=>{
 assert.deepEqual(unitChoices().slice(0,5),['each','lb','bag','pack','oz']);assert.deepEqual([...unitChoices()].sort(),[...units].sort());
});
test('actual purchase frequency wins, with undone purchases excluded',()=>{
 const rows=['bag','lb','lb','oz'].map(unit=>({type:'purchase',value:{unit,undone:false}}));rows.push(...Array.from({length:5},()=>({type:'purchase',value:{unit:'box',undone:true}})),{type:'item',value:{unit:'pack',active:true}});
 assert.deepEqual(unitChoices(rows).slice(0,3),['lb','bag','oz']);assert.deepEqual(unitChoices(rows),unitChoices([...rows].reverse()));
});
test('new households use active items or saved defaults, retaining custom selections',()=>{
 assert.equal(unitChoices([{type:'item',value:{unit:'dozen',active:true}}])[0],'dozen');assert.equal(unitChoices([{type:'catalog',value:{unit:'jar'}}])[0],'jar');const choices=unitChoices([],'sleeve');assert(choices.includes('sleeve'));assert.equal(new Set(choices).size,choices.length);
});
