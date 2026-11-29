import test from 'node:test';
import assert from 'node:assert/strict';
import {wholeQuantityStep} from '../shared/grocery-quantity.js';

test('quantity buttons move to the adjacent whole number in their direction',()=>{
 for(const [value,down,up] of [[1,1,2],[2,1,3],[1.5,1,2],[2.75,2,3],[9998.5,9998,9999],[9999,9998,9999],[0.5,0.5,1]]){assert.equal(wholeQuantityStep(value,-1),down);assert.equal(wholeQuantityStep(value,1),up);}
});
test('blank or zero uses the existing one-item default without introducing zero',()=>{
 for(const value of ['',0,'0','  ',null,undefined]){assert.equal(wholeQuantityStep(value,-1),1);assert.equal(wholeQuantityStep(value,1),2);}
});
test('invalid quantities or directions are not silently changed',()=>{
 for(const value of [-1,NaN,Infinity,'bad',10000])assert.throws(()=>wholeQuantityStep(value,1));for(const direction of [0,2,'1',null])assert.throws(()=>wholeQuantityStep(1,direction));
});
