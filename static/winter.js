const $ = selector => document.querySelector(selector);
const stages = ['关注','接触','报价','谈判','官宣'];
const rewards = [100,80,50];
const entries = [];
const reports=[
  {id:'appeal',type:'114专题',source:'天空体育 · 媒体报道',time:'2026-12-22',title:'曼城上诉听证结束，接下来等裁决',body:'天空体育报道，曼城就114项违规认定提出的上诉已完成听证。上诉委员会须在听证结束后30天内通知双方。通知双方和对外公布，可能不是同一天。',url:'https://www.skysports.com/football/news/13626611/man-city-charges-appeal-hearing-concludes-as-club-awaits-decision-over-premier-league-rule-breaches'},
  {id:'newcastle',type:'比赛',source:'曼城官网 · 比赛中心',time:'2026-12-26',title:'纽卡斯尔 1–2 曼城｜扳平后三分钟，多库又把比分改写了',body:'哈兰德第17分钟首开纪录，墨菲第41分钟扳平，多库第44分钟打进制胜球。赛后马雷斯卡特别提到，中卫格瓦迪奥尔在球队控球时给了进攻很多帮助。',url:'https://www.mancity.com/matchday/fixtures/mens/2026/premier-league/newcastle-v-man-city-26-dec-2026?page=stats'},
  {id:'club',type:'114专题',source:'曼城官网 · 俱乐部声明',time:'10月1日提交上诉',title:'曼城的异议在哪？赞助款究竟由谁支付',body:'曼城表示，阿布扎比的赞助商及其股东向委员会提交了当时的材料，支持俱乐部老板没有代付赞助费的说法。俱乐部认为委员会错误地驳回了这些证据。',url:'https://www.mancity.com/news/club/manchester-city-statement-63932161'},
  {id:'decision',type:'114专题',source:'英超 · 官方公告',time:'2026-12-06',title:'英超公布完整裁决，处罚将另行审理',body:'英超公布了独立委员会的核心裁决和37份附件。委员会认定涉及九个赛季的严重财务违规指控全部成立，不配合调查的指控大部分成立。曼城否认违规并提起上诉。',url:'https://www.premierleague.com/en/news/4787008/independent-commissions-full-decision-on-manchester-city-6-december-2026'}
];
const levels=['蓝月新援','伊蒂哈德常客','南看台成员','蓝月铁杆','曼城第十二人','绝杀 93:20','蓝月传奇'];
const thresholds=[0,50,150,300,600,1000,2000];
const key='ctid:winter27:';
const saved=new Set(JSON.parse(localStorage.getItem(key+'saved')||'[]'));
const follows=new Set(JSON.parse(localStorage.getItem(key+'follows')||'[]'));
let filter='全部', query='', timer;
const page=()=>location.hash.slice(1)||'news';
const amounts=rewards.map((n,i)=>'<div>第'+['一','二','三'][i]+'名<b>¥'+n+'</b></div>').join('');
$('.amounts').innerHTML=amounts;
$('#intro').textContent='因为曼城而相聚，因为足球而留下。';
function button(action,label,id=''){
  return '<button type="button" data-do="'+action+'" data-id="'+id+'">'+label+'</button>';
}
function track(i){
  return '<div class="row"><div><b>'+i.player+'</b><p>'+i.type+' · '+stages[i.stage]+'</p><div class="track">'+stages.map((_,n)=>'<i class="'+(n<=i.stage?'on':'')+'"></i>').join('')+'</div></div>'+button('detail','看进度 →',i.id)+'</div>';
}
function card(i){
  if(i.live){
    const clean=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    return '<article><div class="meta"><span class="tag">'+i.type+'</span>'+clean(i.source)+' · '+clean(i.time)+'</div><p>'+clean(i.body)+'</p>'+tweetReactions.bar(i.id.slice(2))+'<div class="tools"><a class="link" href="'+clean(i.url)+'" target="_blank" rel="noopener">查看原文 ↗</a>'+button('save',saved.has(i.id)?'★ 已收藏':'☆ 收藏',i.id)+button('share','↗ 分享',i.id)+'</div></article>';
  }
  if(i.url)return '<article><div class="meta"><span class="tag">'+i.type+'</span>'+i.source+' · '+i.time+'</div><h3>'+i.title+'</h3><p>'+i.body+'</p><div class="tools"><a class="link" target="_blank" rel="noopener" href="'+i.url+'">查看原文 ↗</a><a class="link" href="'+(i.type==='比赛'?'#tactics':'#case')+'">'+(i.type==='比赛'?'聊战术':'专题')+'</a>'+button('save',saved.has(i.id)?'★ 已收藏':'☆ 收藏',i.id)+button('share','↗ 分享',i.id)+'</div></article>';
  return '<article><div class="meta"><span class="tag '+(i.type==='离队'?'out':'')+'">'+i.type+'</span>'+i.source+' · 示例　'+i.time+'</div><h3>'+i.title+'</h3><p>'+i.body+'</p><div class="tools">'+button('detail','转会进度 →',i.id)+button('save',saved.has(i.id)?'★ 已收藏':'☆ 收藏',i.id)+button('share','↗ 分享',i.id)+'</div></article>';
}
function list(){
  tweetReactions.schedule();
  const rows=[...entries,...reports].filter(i=>(page()!=='mine'||saved.has(i.id))&&
    (filter==='全部'||(filter==='新闻'&&!i.live)||(filter==='ITK'&&i.itk)||i.type===filter||i.source===filter||(filter==='关注'&&follows.has(i.id)))&&
    [i.player,i.title,i.body,i.source].join(' ').toLowerCase().includes(query.toLowerCase()));
  $('#list').innerHTML=rows.map(card).join('')||'<p class="note">'+(query?'没找到相关消息，试试别的关键词。':filter==='关注'?'在转会进度里关注球员，更新就会出现在这里。':page()==='mine'?'还没有收藏。':'当前分类暂无消息。')+'</p>';
}
function renderRoom(content){
  content.innerHTML=`<section class="panel room"><small>战术室　/　纽卡斯尔 1–2 曼城</small>
    <h2>格瓦迪奥尔往前走，谁来补他身后？</h2>
    <p class="note">马雷斯卡赛后专门夸了格瓦迪奥尔的有球表现。假如对方边锋跟着他往里收，多库就有机会在边线单挑。可一旦传球被断，纽卡第一脚往曼城左后卫身后送，谁能先到？</p>
    <a class="link" href="${reports[1].url}" target="_blank" rel="noopener">看赛后采访出处 ↗</a>
    <h3>如果你来布置，会选哪种保护方式？</h3>
    <div id="plans"></div><p class="note">可以反驳战术，别给球迷贴标签。带上比赛分钟和具体跑位，大家更容易看懂。</p>
    <label for="opinion">我的看法 · 仅保存在这台设备，其他人不可见</label>
    <textarea id="opinion" maxlength="600" placeholder="比如：如果后腰拉到边路，禁区弧顶该谁守？"></textarea>
    <button class="link" id="keep">保存讨论草稿</button></section>`;
  const plans=[
    ['后腰向左补位','能尽快堵住边路反击，但中路少了一个接应点。你会让哪位中场回撤？'],
    ['另一侧边后卫内收','中卫可以往左移，代价是远端边路空了。对手长传转移时，谁去追？'],
    ['让左边锋先反抢','能给后卫争取回位时间。要是第一下没抢到，你会继续压还是退回来？']
  ];
  plans.forEach(([label,answer],n)=>{
    const b=document.createElement('button');
    b.textContent=label;
    b.setAttribute('aria-pressed',String(localStorage.getItem(key+'plan')===String(n)));
    b.onclick=()=>{localStorage.setItem(key+'plan',n);$('#plans').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#question').textContent=answer};
    $('#plans').append(b);
  });
  const question=document.createElement('p');
  question.id='question';
  question.textContent=plans[localStorage.getItem(key+'plan')]?.[1]||'选一项，看看这套安排的代价。';
  $('#plans').append(question);
  $('#opinion').value=localStorage.getItem(key+'draft')||'';
  $('#keep').onclick=()=>{localStorage.setItem(key+'draft',$('#opinion').value);notice('草稿已保存在本机')};
}
function transfers(){
  const rows=entries.filter(i=>['引援','离队'].includes(i.type));
  return rows.length?rows.slice(0,6).map(i=>'<div class="row"><a class="link" target="_blank" rel="noopener" href="'+encodeURI(i.url).replaceAll('"','%22')+'">'+i.type+' · '+i.body.slice(0,40).replaceAll('&','&amp;').replaceAll('<','&lt;')+' ↗</a></div>').join(''):'<p class="note">还没有可展示的转会消息。</p>';
}
function render(){
  const p=page();
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+p));
  $('#watch').innerHTML='<div class="head"><h2>转会追踪</h2><a class="link" href="#track">全部 →</a></div>'+transfers();
  $('aside').hidden=['rank','track','tactics'].includes(p);
  $('.layout').style.gridTemplateColumns=$('aside').hidden?'1fr':'';
  $('.hero').hidden=p!=='news';
  const content=$('#content');
  if(p==='case'){
    tweetReactions.schedule();
    content.innerHTML='<section class="panel"><a class="link" href="#news">← 情报站</a><h2>114｜曼城财务案</h2><p class="note">专题资料截至 2026 年 12 月 22 日 · 社媒动态请核对原文</p>'+[...entries,...reports].filter(i=>i.type==='114专题').map(card).join('')+'</section>';
    return;
  }
  if(p==='tactics'){
    content.innerHTML='<section class="panel studio"><h2>战术板</h2><div id="pitch"></div></section><div id="room"></div><section class="panel room" id="forum"></section>';
    mountBoard($('#pitch'));renderRoom($('#room'));mountForum($('#forum'));return;
  }
  if(p==='rank'){
    content.innerHTML='<section class="panel prize"><span class="kicker">C.T.I.D　/　冬窗分享奖</span><h2>冬窗功勋榜 · 总奖金 ¥'+rewards.reduce((a,b)=>a+b,0)+'</h2><div class="amounts">'+amounts+'</div></section><section class="panel"><h2>分享奖励规则</h2><p class="note">新球迷通过你的专属链接首次访问，或首次访问当天在主站填写你的四位邀请码，并在另一天回来阅读，算一次有效邀请。同一位新球迷只计一次。自己点、反复刷新、机器访问都不算。</p><h3>怎么排名？</h3><p class="note">按有效邀请人数排序，人数相同，先达到该人数的排在前面。冬窗结束后人工核验前三名，再发放奖金。</p><h3>截止和核验</h3><p class="note">北京时间 2027 年 2 月 2 日 07:00 截止。新访客首次进入本站后，在之后的北京时间自然日用同一浏览器重新打开绑定时的网站并停留 15 秒计入。相同邀请人来自同一网络地址只计一人，与邀请人同地址不计。使用匿名浏览器编号和加盐网络地址摘要去重。异常邀请须复核，领奖请保留原浏览器，站内另行公布核验安排。</p></section>';
    content.insertAdjacentHTML('afterbegin','<section class="panel levels"><small>我的球迷等级</small><h2>Lv.1　蓝月新援</h2><p>0 积分 · 距离伊蒂哈德常客还差 50 分</p><progress max="50" value="0"></progress><details><summary>查看全部 7 个等级</summary>'+levels.map((name,n)=>'<div class="row"><b>Lv.'+(n+1)+'　'+name+'</b><span>'+thresholds[n]+' 分</span></div>').join('')+'</details><p class="note">战术室每条不同的公开主帖加 5 分，隐藏后扣回。积分与现金榜分开。</p></section>');
    content.insertAdjacentHTML('afterbegin','<section class="panel" id="invites">正在获取邀请链接…</section>');
    renderRewards();
    if(!rewardInfo)refreshRewards().catch(()=>{if($('#invites'))$('#invites').textContent='邀请服务连接失败，请刷新重试。'});
    updateLevel();
    return;
  }
  if(p==='track'){
    content.innerHTML='<section class="panel"><h2>转会追踪</h2><p class="note">按发布时间汇总 · 点开查看原文</p>'+transfers()+'</section>';
    return;
  }
  content.innerHTML='<section class="panel"><div class="head"><h2>'+(p==='mine'?'我的收藏':'最新情报')+'</h2><input type="search" placeholder="搜球员、消息" aria-label="搜索消息"></div><div class="tags"></div><div id="list"></div></section>';
  if(p==='news')content.insertAdjacentHTML('afterbegin','<a class="topic" href="#rank"><b>分享有奖</b><span>前三名 100 / 80 / 50 元</span>→</a><a class="topic" href="#tactics"><b>战术室</b><span>格瓦迪奥尔前插，谁来补位？</span>→</a>');
  if(p==='news')$('.tags').insertAdjacentHTML('afterend','<div class="sync"></div>');
  if($('.sync'))$('.sync').textContent=syncLabel;
  $('#content input[type=search]').value=query;
  $('#content input[type=search]').oninput=e=>{query=e.target.value.trim();list()};
  for(const f of ['全部','新闻','114专题','引援','离队','ITK']){
    const b=document.createElement('button');
    b.textContent=f;b.classList.toggle('active',filter===f);
    b.setAttribute('aria-pressed',String(filter===f));
    b.onclick=()=>{filter=f;render()};
    $('.tags').append(b);
  }
  list();
}
function show(title,body){
  $('#detail').innerHTML='<h2 id="dialog-title">'+title+'</h2>'+body;
  if(!$('dialog').open)$('dialog').showModal();
}
function detail(i){
  show(i.player+' · '+stages[i.stage],i.history.map((event,n)=>'<p>'+stages[n]+'　'+event+'</p>').join('')+'<div class="tools">'+button('follow',follows.has(i.id)?'取消关注':'＋ 关注球员',i.id)+button('share','↗ 分享',i.id)+'</div>');
}
function notice(t){
  clearTimeout(timer);$('#notice').textContent=t;
  timer=setTimeout(()=>$('#notice').textContent='',2200);
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-do]');
  if(!b)return;
  const action=b.dataset.do,i=[...reports,...entries].find(x=>x.id===b.dataset.id);
  if(action==='board')location.hash='tactics';
  if(action==='paper')frontPage();
  if(action==='rank')location.hash='rank';
  if(action==='digest')show('新闻简报 · 手选',reports.map(x=>'<h3>'+x.title+'</h3><a class="link" target="_blank" rel="noopener" href="'+x.url+'">'+x.source+' ↗</a>').join(''));
  if(action==='detail')detail(i);
  if(action==='save'||action==='follow'){
    const set=action==='save'?saved:follows;
    if(set.has(i.id))set.delete(i.id);else set.add(i.id);
    localStorage.setItem(key+(set===saved?'saved':'follows'),JSON.stringify([...set]));
    render();
    if(set===follows)detail(i);
  }
  if(action==='share'){
    const text=i.url?i.title+'｜'+i.source+' '+i.url+'\n\n'+shareIntro+'\n'+inviteURL():'【曼城冬窗情报站 · 模拟消息，非真实报道】'+i.title+'。'+i.body;
    try{
      if(navigator.share)await navigator.share({text});
      else{await navigator.clipboard.writeText(text);$('dialog').close();notice(i.url?'已复制标题与原文链接':'已复制，含模拟消息标识')}
    }catch(err){
      if(err.name!=='AbortError')show('长按复制分享文案','<p>'+text+'</p>');
    }
  }
});
window.addEventListener('hashchange',()=>{filter='全部';query='';render();window.scrollTo(0,0)});
let syncLabel='正在读取社媒动态…';
render();
syncForum().catch(()=>{$('.member').textContent='等级暂不可用';});
let loadingFeed=false,lastCheck=0;
async function loadFeed(){
  if(loadingFeed||document.hidden||Date.now()-lastCheck<60000)return;
  loadingFeed=true;lastCheck=Date.now();
  try{
    const response=await fetch('data/social-feed.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error();
    const feed=await response.json();
    const next=[];
    for(const i of feed.items){
      if(!/^https:\/\//i.test(i.url)||!i.text||!/^[\w-]+$/.test(i.id))continue;
      const body=i.text_zh||i.text;
      const t=i.text+' '+body;
      const financial=/\b11[45]\b|financial rules|英超指控|财务案|上诉|独立委员会/i.test(t);
      const city=/曼城|蓝月|man\s*city|manchester city|mcfc|马雷斯卡|多库|哈兰德|格瓦迪奥尔|多纳鲁马|福登|谢尔基|胡萨诺夫|塞梅尼奥|布阿迪|格伊|奥赖利|马尔穆什|艾特.努里|科瓦契奇|萨维尼奥|罗德里\b/i.test(t);
      const dedicated=['city_chief','city_xtra','city_report','etihad_intel','fpl_maine_road','mcfcous'].includes(i.source_key);
      if(!city&&!financial&&!(dedicated&&/训练|比赛|首发|替补|英超|赛季|球员|球队|进球|联赛|中场|门将|转会|签约|加盟/.test(body)))continue;
      if(/他妈的|混蛋|傻逼|废物|彻头彻尾的骗子/.test(body))continue;
      const type=financial?'114专题':/年前的今天|历史上的今天|on this day/i.test(t)?'回顾':/离开曼城|离队|租借|卖出|外租|leave city|depart/i.test(t)?'离队':/续约|长期合同/.test(t)?'续约':/引援|签下|报价|转会|target|signing|transfer/i.test(t)?'引援':'社媒';
      next.push({live:true,id:'x_'+i.id,body,title:body,type,url:i.url,source:i.source_name_zh||i.source_name,itk:i.tier==='ITK',time:new Date(i.published_at).toLocaleString('zh-CN')});
    }
    entries.splice(0,entries.length,...next);
    const synced=feed.last_success||feed.generated_at;
    const stamp=feed.x_failures?feed.x_last_success:synced;
    syncLabel=(feed.x_failures?'X 暂未恢复 · ':'')+(stamp?'X 最近同步：'+new Date(stamp).toLocaleString('zh-CN')+' · ':'')+(entries.length?'最新消息：'+entries[0].time:'暂无社媒更新 · 以下为编辑选读');
  }catch{syncLabel=entries.length?'同步暂时失败 · 保留上次消息':'社媒暂未连接 · 以下为编辑选读'}
  finally{loadingFeed=false}
  if(['news','track','mine','case'].includes(page())&&!$('#content input:focus'))render();
  else if($('.sync'))$('.sync').textContent=syncLabel;
}
loadFeed();
setInterval(loadFeed,5*60000);
document.addEventListener('visibilitychange',loadFeed);
startRewards();

const prayer=$('#city-prayer');
let prayerRequest=0;
async function syncPrayer(hit=false){
  const seq=++prayerRequest;
  if(hit){
    prayer.disabled=true;
    navigator.vibrate?.(25);
  }
  try{
    const r=await fetch('https://city-transfer-hub.pages.dev/prayer',{
      method:hit?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(8000)
    });
    const {count}=await r.json();
    if(seq!==prayerRequest)return;
    if(!Number.isSafeInteger(count)||count<0||(!r.ok&&r.status!==429))throw Error();
    const next=(Math.floor(count/1000)+1)*1000;
    $('#prayer-count').textContent='全站 '+count.toLocaleString('zh-CN')+' 次\n距 '+next.toLocaleString('zh-CN')+' 还差 '+(next-count)+' 次';
    if(hit)notice(r.ok?'咚！蓝月好运 +1 💙':'慢一点，再敲一下 💙');
  }catch{
    if(seq===prayerRequest)$('#prayer-count').textContent='全站计数暂不可用';
    if(hit)notice('暂时无法确认计数，请稍后刷新');
  }finally{if(hit)prayer.disabled=false}
}
prayer.onclick=()=>syncPrayer(true);
syncPrayer();
