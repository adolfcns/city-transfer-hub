const tweetReactions=(()=>{
  const choices=[
    ['fire','🙅','你不要过来啊'],['heart','💙','速度入城'],['watch','👀','再探！再报！'],
    ['wild','😂','什么鬼'],['doubt','🤨','不可能！绝对不可能！']
  ];
  const endpoint='https://city-transfer-hub.pages.dev/reactions';
  const key='cth_item_reactions_v1';
  let prefs;
  try{prefs=JSON.parse(localStorage.getItem(key))}catch{}
  if(!prefs?.votes||!prefs?.voter)prefs={voter:'v_'+crypto.randomUUID().replaceAll('-',''),votes:{}};
  const counts=new Map(),busy=new Set(),updated=new Map();
  let timer;
  function buttons(id){
    return choices.map(([k,icon,label])=>{
      const n=Number(counts.get(id)?.[k])||0;
      const active=prefs.votes[id]===k;
      return '<button type="button" data-choice="'+k+'" aria-pressed="'+active+'" title="'+label+' · '+n+'" aria-label="'+label+'，全站 '+n+' 次"'+(busy.has(id)?' disabled':'')+'><span>'+icon+'</span>'+(n?'<b>'+(n>=1000?(n/1000).toFixed(1)+'k':n)+'</b>':'')+'</button>';
    }).join('');
  }
  function bar(id){
    return '<div class="tweet-votes" role="group" aria-label="你怎么看？" data-tweet="'+id+'">'+buttons(id)+'</div>';
  }
  function draw(id){
    document.querySelectorAll('[data-tweet="'+id+'"]').forEach(el=>el.innerHTML=buttons(id));
  }
  async function request(path,options){
    const r=await fetch(endpoint+path,{cache:'no-store',signal:AbortSignal.timeout(8000),...options});
    const data=await r.json();
    if(!r.ok||!data.ok||!data.counts)throw Error();
    return data.counts;
  }
  async function refresh(){
    const start=Date.now();
    const ids=[...new Set(Array.from(document.querySelectorAll('[data-tweet]'),el=>el.dataset.tweet))]
      .filter(id=>start-(updated.get(id)||0)>60000);
    while(ids.length){
      const batch=ids.splice(0,48);
      try{
        const result=await request('?ids='+encodeURIComponent(batch.join(',')));
        for(const id of batch){
          if(!result[id]||busy.has(id)||updated.get(id)>=start)continue;
          counts.set(id,result[id]);updated.set(id,Date.now());draw(id);
        }
      }catch{return}
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest('.tweet-votes button');
    if(!b)return;
    const id=b.parentElement.dataset.tweet,reaction=b.dataset.choice;
    const label=choices.find(c=>c[0]===reaction)[2];
    if(busy.has(id))return;
    if(prefs.votes[id]===reaction)return notice('你已选过「'+label+'」');
    busy.add(id);draw(id);
    try{
      const result=await request('',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id,reaction,voter:prefs.voter})});
      if(!result[id])throw Error();
      counts.set(id,result[id]);updated.set(id,Date.now());
      prefs.votes[id]=reaction;
      if(prefs.pending)delete prefs.pending[id];
      try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
      notice(label);
    }catch{notice('表情没发出去，请再试一次')}
    finally{busy.delete(id);draw(id)}
  });
  return {bar,schedule(){clearTimeout(timer);timer=setTimeout(refresh,160)}};
})();
