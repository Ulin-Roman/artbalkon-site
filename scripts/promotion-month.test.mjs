import test from 'node:test';
import assert from 'node:assert/strict';
import {promotionMonth} from '../public/promotion-month.mjs';

test('the promotion already runs through December while it is still November',()=>{
 assert.equal(promotionMonth(new Date('2026-11-29T20:00:00.000Z')).month,'декабря');
});

test('Moscow midnight preserves the approved December deadline without extending it',()=>{
 for(const instant of [
  '2026-11-30T21:00:00.000Z',
  '2026-12-31T21:00:00.000Z'
 ]){
  const midnight=new Date(instant);
  assert.deepEqual(promotionMonth(new Date(midnight.getTime()-1)),{month:'декабря',millisecondsUntilMidnight:1});
  assert.deepEqual(promotionMonth(midnight),{month:'декабря',millisecondsUntilMidnight:86400000});
 }
});

test('the next refresh is the exact next Moscow midnight, independent of the input offset',()=>{
 const date=new Date('2026-11-01T00:20:00.125+03:00');
 assert.equal(promotionMonth(date).millisecondsUntilMidnight,85200000-125);
 assert.deepEqual(promotionMonth(new Date('2026-10-31T14:20:00.125-07:00')),promotionMonth(date));
 assert.equal(date.toISOString(),'2026-10-31T21:20:00.125Z','The helper must not mutate its input');
});
