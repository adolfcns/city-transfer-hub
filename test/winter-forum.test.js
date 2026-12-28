import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from '../cloudflare/pages-worker.js';

test('冬窗讨论：拦截辱骂、切换投票、隐藏违规帖后扣回积分',async()=>{
  const db=new DatabaseSync(':memory:');
  const DB={prepare(sql){
    let args=[];
    return {bind(...a){args=a;return this},run(){return {meta:db.prepare(sql).run(...args)}},
      first(){return db.prepare(sql).get(...args)},all(){return {results:db.prepare(sql).all(...args)}}};
  },batch(stmts){return stmts.map(s=>s.run())}};
  globalThis.caches={default:{match:async()=>null,put:async()=>{}}};
  const post=async(body,voter='city_testing_0001')=>(await worker.fetch(new Request('https://city-transfer-hub.pages.dev/comments',{method:'POST',headers:{Origin:'https://adolfcns.github.io','Content-Type':'application/json'},body:JSON.stringify({voter,...body})}),{DB})).json();
  const msg={id:'winter27',nickname:'蓝月球迷',comment:'你是个脑残'};
  assert.equal((await post(msg)).reason,'attack');
  const reply=await post({...msg,comment:'我选后腰补位'});
  assert.equal(reply.ok,true);
  const comment_id=reply.comment.id;
  const vote=kind=>post({action:'winter_vote',kind,comment_id});
  assert.equal((await vote('up')).posts[0].up,1);
  const result=await vote('mock');
  assert.equal(result.points,5);
  assert.equal(result.posts[0].up,0);
  assert.equal(result.posts[0].mock,1);
  for(let i=0;i<3;i++)await post({action:'report',comment_id},'city_reporting_'+i);
  const hidden=await post({action:'winter'});
  assert.equal(hidden.points,0);
  assert.equal(hidden.posts.length,0);
  const original=Date.now;
  try{
    let now=Date.parse('2026-12-28T12:00:00Z');
    Date.now=()=>now;
    const invite=async(voter,ip,ref='',read=false)=>(await worker.fetch(new Request('https://city-transfer-hub.pages.dev/share-events',{method:'POST',headers:{Origin:'https://adolfcns.github.io','Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({action:'winter_rewards',voter,ref,read})}),{DB})).json();
    const a=crypto.randomUUID(),b=crypto.randomUUID();
    const {code}=await invite(a,'1');
    assert.match(code,/^[a-f0-9]{16}$/);
    await invite(a,'1',code,true);
    await invite(crypto.randomUUID(),'1',code);
    await invite(b,'2',code,true);
    await invite(crypto.randomUUID(),'2',code);
    assert.equal((await invite(a,'1')).visits,1);
    assert.equal((await invite(a,'1')).valid,0);
    now+=86400000;
    await invite(b,'2','',true);
    await invite(b,'2','',true);
    assert.equal((await invite(a,'1')).valid,1);
    assert.equal((await invite(a,'1')).top[0].code,code);
    now=Date.parse('2027-02-01T23:00:00Z');
    assert.equal((await invite(a,'1')).open,false);
  }finally{Date.now=original}
  db.close();
});
