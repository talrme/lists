import test from 'node:test';
import assert from 'node:assert/strict';
import {mealDays,mealCommand} from '../shared/meal-plan.js';
import {reduceCommand,projected} from '../shared/grocery-core.js';

test('meal days are ten calendar dates, including weekends and month/year/DST boundaries',()=>{
 for(const [start,end] of [['2026-11-28','2026-12-07'],['2026-12-28','2027-01-06'],['2026-03-06','2026-03-15']]){
  const days=mealDays(start);assert.equal(days.length,10);assert.equal(new Set(days).size,10);assert.equal(days[0],start);assert.equal(days[9],end);
 }
 assert.throws(()=>mealDays('bad'));assert.throws(()=>mealDays('2026-02-30'));
});
test('previous meal days extend backward without moving the future window',()=>{
 for(const start of ['2026-01-03','2026-03-09','2026-11-03']){
  const normal=mealDays(start),history=mealDays(start,14);assert.equal(history.length,24);assert.deepEqual(history.slice(14),normal);assert.equal(new Set(history).size,24);assert.deepEqual(history,[...history].sort());
 }
 assert.equal(mealDays('2026-01-03',7)[0],'2025-12-27');
 for(const count of [-1,1.5,NaN,Infinity,'7'])assert.throws(()=>mealDays('2026-01-03',count));
});
test('meal commands preserve multiline text and use the calendar date, with blank clearing and bounded input',()=>{
 const command=mealCommand('2026-11-28','  Pasta\nSalad  '),row=command.rows[0];
 assert.equal(row.id,'meal--2026-11-28');assert.equal(row.type,'meal');assert.equal(row.key,'2026-11-28');assert.deepEqual(row.value,{text:'Pasta\nSalad'});
 assert.equal(mealCommand('2026-11-28','  ').rows[0].value.text,'');
 for(const value of [null,123,'x'.repeat(1001)])assert.throws(()=>mealCommand('2026-11-28',value));
 assert.throws(()=>mealCommand('2026-13-01','Soup'));
});
test('meal replay keeps separate days and last uploaded text wins only for the same day',()=>{
 const initial=reduceCommand([],{...mealCommand('2026-11-28','Pasta'),at:1});
 const rows=projected(initial,[{command:{...mealCommand('2026-11-29','Soup'),at:2}},{command:{...mealCommand('2026-11-28','Pizza'),at:3}}]);
 assert.equal(rows.find(row=>row.key==='2026-11-28').value.text,'Pizza');assert.equal(rows.find(row=>row.key==='2026-11-29').value.text,'Soup');
 const cleared=reduceCommand(rows,mealCommand('2026-11-28',''));assert.equal(cleared[0].value.text,'');assert.equal(cleared[0].rev,3);
});
