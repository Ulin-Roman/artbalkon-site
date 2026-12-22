import test from 'node:test';
import assert from 'node:assert/strict';
import {shellWithQuiz} from '../src/components.mjs';

test('badge and gift picker retain the January campaign date across Moscow New Year',t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-31T20:59:59.999Z')});
 for(const path of ['/','/osteklenie-balkonov/']){
  const html=shellWithQuiz('<main></main>',{path});
  const badge=html.match(/<button class="gift-badge"[^>]*>[\s\S]*?<\/button>/)?.[0];
  assert.ok(badge);
  assert.equal(badge.replace(/<[^>]*>/g,''),'Подарок до 11.01.2027');
  assert.ok(badge.includes('aria-label="Подарок до 11.01.2027 — выбрать подарок"'));
  assert.match(html,/<h2 id="gift-title">.*до 11\.01\.2027 подарок на выбор<\/h2>/);
  assert.doesNotMatch(html,/data-promotion-(?:label|month)|Подарок до конца/);
  t.mock.timers.tick(1);
 }
});
