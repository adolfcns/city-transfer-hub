import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import worker from '../cloudflare/pages-worker.js';
const sql=new DatabaseSync(':memory:');
const DB={
  batch:items=>Promise.all(items.map(item=>item.run())),
  prepare(query){
    const stmt=()=>sql.prepare(query);
    let args=[];
    return {bind(...values){args=values;return this},first:()=>stmt().get(...args),run:()=>stmt().run(...args),all:()=>({results:stmt().all(...args)})};
  }
};
let time=Date.parse('2026-12-28T08:00Z');
Date.now=()=>time;
async function call(id,opts={},network=id){
  const req=new Request('https://city-transfer-hub.pages.dev/share-events',{method:'POST',
    headers:{'CF-Connecting-IP':'192.0.2.'+network},
    body:JSON.stringify({action:'winter_rewards',voter:String(id).padStart(36,'0'),...opts})});
  const data=await (await worker.fetch(req,{DB})).json();
  assert.equal(data.ok,true,JSON.stringify(data));return data;
}
const owner=await call(1,{issue:true});
assert.match(owner.pin,/^\d{4}$/);
assert.equal((await call(1,{issue:true})).pin,owner.pin);
const claim={claim:owner.pin};
assert.equal((await call(1,claim)).bound,false);
assert.equal((await call(2,claim,1)).bound,false);
await call(3);
assert.equal((await call(3,claim)).accepted,true);
assert.equal((await call(4,claim,3)).bound,false);
assert.equal((await call(3,{claim:(await call(5,{issue:true})).pin})).accepted,false);
assert.equal((await call(6,{ref:owner.code})).bound,true);
assert.equal((await call(3,{read:true})).valid,0);
assert.equal((await call(1)).valid,0);
time+=86400000;
assert.equal((await call(5,claim)).accepted,false);
for(const id of [3,3,6])await call(id,{read:true});
assert.equal((await call(1)).valid,2);
console.log('Invitation checks passed');
