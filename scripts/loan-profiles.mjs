import {readFile,writeFile} from 'node:fs/promises';
import {baseMatch,configuredPlayer,summarizeMatches} from './fetch-loan-watch.js';
const path='data/loan-watch.json';
const cfg=JSON.parse(await readFile('config/loan-watch-players.json'));
let old=JSON.parse(await readFile(path));
if(process.env.PREV_LOAN_WATCH_URL){
  try{
    const prior=await (await fetch(process.env.PREV_LOAN_WATCH_URL,{signal:AbortSignal.timeout(12000)})).json();
    if(prior.players?.length && prior.generated_at>old.generated_at)old=prior;
  }catch{console.warn('Using bundled loan records')}
}
const now=new Date();
const roster=[...cfg.players,...cfg.fan_picks.map(p=>({...p,fan_pick:true}))];
let refreshed=0;
const players=[];
for(const p of roster){
  const prior=old.players.find(x=>x.key===p.key);
  const due=Date.parse(prior?.next_match?.date)+3*3600000;
  if(prior?.profile_at && now-Date.parse(prior.profile_at)<8*3600000 &&
    !(due<=now && Date.parse(prior.profile_at)<due)){players.push(prior);continue}
  try{
    const r=await fetch('https://www.fotmob.com/players/'+p.fotmob_id,{signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    const page=await r.text();
    const profile=JSON.parse(page.match(/<script[^>]+id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/)?.[1]).props.pageProps.data;
    if(Number(profile.id)!==Number(p.fotmob_id)||!Array.isArray(profile.recentMatches))throw Error('unexpected profile');
    const player=configuredPlayer(p,prior,now);
    const matches=new Map(player.matches.map(m=>[String(m.id),m]));
    for(const m of profile.recentMatches){
      const date=Date.parse(m.matchDate?.utcTime);
      if(m.teamId!=p.fotmob_team_id||!(date>=Date.parse(p.tracking_from||cfg.season_start)&&date<=now)||m.homeScore==null||m.awayScore==null)continue;
      if(!m.playedInMatch&&!m.onBench)continue;
      const row=baseMatch(m);
      matches.set(row.id,{...matches.get(row.id),...row});
    }
    player.matches=[...matches.values()].sort((a,b)=>b.date.localeCompare(a.date));
    player.summary=summarizeMatches(player.matches);
    const f=profile.nextMatch,home=f?.homeId==p.fotmob_team_id;
    player.next_match=f&&(home||f.awayId==p.fotmob_team_id)&&!f.status?.cancelled&&Date.parse(f.matchDate)>now?
      {id:String(f.matchId),date:new Date(f.matchDate).toISOString(),opponent:home?f.awayName:f.homeName,is_home:home,competition:f.leagueName}:null;
    const pending=(prior?.schedule||[]).filter(m=>Date.parse(m.date)<=now && now-Date.parse(m.date)<27*3600000 && !matches.has(String(m.id)));
    player.schedule=[...pending,...(player.next_match?[player.next_match]:[])];
    player.profile_at=now.toISOString();
    players.push(player);refreshed++;
  }catch(e){console.warn(p.key,e.message);if(prior)players.push(prior)}
}
if(refreshed){
  const stamp=now.toISOString();
  const data={version:2,generated_at:stamp,checked_at:stamp,season_start:cfg.season_start,
    provider:{name:'FotMob',url:'https://www.fotmob.com',note:'根据球员页已收录的比赛统计，赛程显示各自下一场。'},
    total:cfg.players.length,priority_count:cfg.players.filter(p=>p.priority).length,fan_pick_count:cfg.fan_picks.length,
    available:players.filter(p=>p.profile_at).length,players};
  await writeFile(path,JSON.stringify(data,null,2)+'\n');
}else if(old.players?.length && process.env.PREV_LOAN_WATCH_URL)await writeFile(path,JSON.stringify(old));
console.log('Refreshed profiles:',refreshed);
