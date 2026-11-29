import test from 'node:test';
import assert from 'node:assert/strict';
import {categoryNames} from '../shared/grocery-category-field.js';
test('category choices retain Other and reuse household categories, including archived history and exact current values',()=>{
 const names=categoryNames([{type:'catalog',key:'custom',value:{name:'Party plates',category:'Party supplies',archived:true}},{type:'item',value:{catalogId:'legacy',name:'Legacy',category:'Garden',active:false}},{type:'catalog',key:'second',value:{name:'Cups',category:'party SUPPLIES'}}],'Odd custom category');assert(names.includes('Other'));assert(names.some(name=>name.toLowerCase()==='party supplies'));assert(names.includes('Garden'));assert(names.includes('Odd custom category'));assert.equal(names.filter(name=>name.toLowerCase()==='party supplies').length,1);
 assert(categoryNames([],'produce').includes('produce'));
});
