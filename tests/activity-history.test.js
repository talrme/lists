import test from 'node:test';
import assert from 'node:assert/strict';
import {activityInPeriod,activityOrder,activityStamp} from '../shared/activity-history.js';

test('history date ranges use Pacific calendar days, inclusive of today',()=>{
 const at=Date.parse('2026-11-29T07:59:00Z');
 assert(!activityInPeriod(at,'today','2026-11-29'));
 assert(activityInPeriod(at+120000,'today','2026-11-29'));
 assert(activityInPeriod(Date.parse('2026-11-23T08:00:00Z'),'7','2026-11-29'));
 assert(!activityInPeriod(Date.parse('2026-11-23T07:59:00Z'),'7','2026-11-29'));
 assert(!activityInPeriod(Date.parse('2026-11-30T08:00:00Z'),'7','2026-11-29'));
 assert(activityInPeriod(Date.parse('2026-10-31T07:00:00Z'),'30','2026-11-29'));
 assert(!activityInPeriod(Date.parse('2026-10-31T06:59:00Z'),'30','2026-11-29'));
});
test('legacy unknown times remain in all dates, never guessed into recent periods',()=>{
 for(const at of [undefined,null,NaN,-1,Infinity,1e20]){
  assert(activityInPeriod(at,'all','2026-11-29'));
  assert(!activityInPeriod(at,'today','2026-11-29'));
  assert.equal(activityStamp(at),'Date unavailable');
 }
});
test('newest/oldest keep unknown dates last; alphabetical and ties are stable',()=>{
 const rows=[{id:'u',name:'Apricots',at:null},{id:'b',name:'Bananas',at:2},{id:'a',name:'Apples',at:3},{id:'c',name:'Cherries',at:2}];
 assert.deepEqual([...rows].sort((a,b)=>activityOrder(a,b)).map(row=>row.id),['a','b','c','u']);
 assert.deepEqual([...rows].sort((a,b)=>activityOrder(a,b,'oldest')).map(row=>row.id),['b','c','a','u']);
 assert.deepEqual([...rows].sort((a,b)=>activityOrder(a,b,'name')).map(row=>row.id),['a','u','b','c']);
 assert.deepEqual(rows.map(row=>row.id),['u','b','a','c']);
 assert.match(activityStamp(Date.parse('2026-11-29T08:00:00Z')),/Nov 29, 2026/);
});
