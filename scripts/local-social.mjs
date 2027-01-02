import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawn} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import YAML from 'yaml';
import {selectSocialSources,SOCIAL_SOURCE_KEYS,isSocialPost} from './fetch-social-feed.js';
import {makeMatchers} from './lib/pipeline.js';
import {fetchSource} from './lib/sources.js';
import {mapLimit} from './lib/http.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const local=path.join(root,'.local-rsshub');
const log=msg=>fs.appendFileSync(path.join(local,'sync.log'),new Date().toISOString()+' '+msg+'\n');
const gh=path.join(process.env.LOCALAPPDATA,'Programs','GitHub CLI','bin','gh.exe');
const base='http://127.0.0.1:1200';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(){
  try{return await (await fetch(base+'/healthz',{signal:AbortSignal.timeout(3000)})).text()==='ready'}catch{return false}
}
async function start(){
  if(await ready())return;
  const proc=spawn(path.join(local,'node_modules/node-win-x64/bin/node.exe'),['local.mjs'],
    {cwd:local,windowsHide:true,detached:true,stdio:'ignore'});
  let failed=false;
  proc.on('error',()=>{failed=true});
  proc.unref();
  for(let i=0;i<100&&!failed;i++){await wait(1000);if(await ready())return}
  throw Error('RSSHub unavailable');
}
const state=path.join(local,'last-full.txt');
const manual=process.argv.includes('--first');
async function run(){
  const full=manual||!fs.existsSync(state)||Date.now()-Number(fs.readFileSync(state,'utf8'))>=29*60000;
  log('start '+(manual?'first':'scheduled')+' '+(full?'all':'core'));
  const available=await start().then(()=>true,()=>{log('RSSHub unavailable; cloud fallback');return false});
  const config=YAML.parse(fs.readFileSync(path.join(root,'config/sources.yaml'),'utf8'));
  const matchers=makeMatchers(config);
  const sources=selectSocialSources(config)
    .filter(s=>full||SOCIAL_SOURCE_KEYS.includes(s.key));
  const rows=await mapLimit(available?sources:[],3,async s=>{
    try{
      const items=await fetchSource({...s,keyword_fallback:'',route_params:''},{rsshubUrl:base});
      return [s.key,items.filter(i=>i.text&&i.url&&Date.parse(i.published_at)>Date.now()-864000000).slice(0,6)
        .map(i=>isSocialPost(s,i.text,matchers)?i:{seen:true})];
    }catch{return [s.key,[]]}
  });
  const count=rows.filter(([,items])=>items.length).length;
  log('read '+count+'/'+rows.length);
  const snapshot={at:new Date().toISOString(),manual,rows:Object.fromEntries(rows)};
  const encode=()=>gzipSync(JSON.stringify(snapshot)).toString('base64');
  let payload=encode();
  for(let n=5;n>0&&payload.length>63000;n--){
    for(const key of Object.keys(snapshot.rows))snapshot.rows[key]=snapshot.rows[key].slice(0,n);
    payload=encode();
  }
  if(payload.length>63000)throw Error('snapshot too large');
  const source=count?'local':'windows';
  const input=JSON.stringify({source,snapshot:count?payload:''});
  for(let retry=0;;retry++){
    try{
      const result=execFileSync(gh,['workflow','run','fetch.yml','--repo','adolfcns/city-transfer-hub','--ref','main','--json'],
        {input,encoding:'utf8',windowsHide:true,timeout:35000,stdio:['pipe','pipe','pipe']});
      log(source+' '+result.trim());
      if(full&&count)fs.writeFileSync(state,String(started));
      break;
    }catch(e){log('dispatch error '+e.status);if(retry===2)throw e;await wait(5000)}
  }
}
const started=Date.now();
run().catch(e=>{log('error '+e.name);process.exitCode=1});
