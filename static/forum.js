const voter=localStorage.getItem('ctid-member')||crypto.randomUUID();
localStorage.setItem('ctid-member',voter);
let forum={points:0,posts:[]},sortHot=true;
async function requestForum(data){
  const r=await fetch('https://city-transfer-hub.pages.dev/comments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data,voter})});
  const result=await r.json();
  if(!result.ok)throw new Error(({nickname_locked:'昵称七天内只能改一次',attack:'请就事论事，去掉人身攻击后再发',slow_down:'请间隔 30 秒再发布',comment_link:'暂不支持外链',nickname_blocked:'请换个昵称',nickname_chars:'昵称请用中文、英文或数字',nickname_length:'昵称需要 2–10 个字',comment_length:'观点需要 2–120 个字'})[result.reason]||'暂时无法提交，请稍后再试');
  return result;
}
function updateLevel(){
  const n=thresholds.findLastIndex(v=>forum.points>=v),title='Lv.'+(n+1)+'　'+levels[n];
  $('.member').textContent=title+' ›';
  if(!$('.levels'))return;
  $('.levels h2').textContent=title;
  $('.levels p').textContent=forum.points+' 积分 · '+(n===6?'已达到最高等级':'距离'+levels[n+1]+'还差 '+(thresholds[n+1]-forum.points)+' 分');
  $('.levels progress').max=thresholds[n+1]||2000;$('.levels progress').value=forum.points;
}
function controversy(p){
  const against=p.down+p.mock;
  return p.up*against/(p.up+against||1);
}
async function syncForum(data={action:'winter'}){
  const result=await requestForum(data);
  forum=result.posts?result:await requestForum({action:'winter'});
  updateLevel();renderPosts();
}
function renderPosts(){
  const list=$('#threads');if(!list)return;
  list.replaceChildren();
  const rows=[...forum.posts];
  if(sortHot)rows.sort((a,b)=>controversy(b)-controversy(a)||b.created_at-a.created_at);
  if(!rows.length)list.textContent='还没有人发帖。你会怎么安排左路防守？';
  for(const row of rows){
    const el=document.createElement('article'),label=document.createElement('b'),body=document.createElement('p'),actions=document.createElement('div');
    label.textContent=row.nickname+' · '+new Date(row.created_at).toLocaleString('zh-CN');
    body.textContent=row.body;actions.className='boardTools';
    for(const [kind,text] of Object.entries({up:'👍',down:'👎',mock:'🤡 嘲讽',report:'举报'})){
      const btn=document.createElement('button');
      btn.textContent=text+' '+(row[kind]??'');btn.setAttribute('aria-pressed',String(row.mine===kind));
      btn.onclick=async()=>{
        if(kind==='report'&&!confirm('举报这条发言中的人身攻击或违规内容？'))return;
        btn.disabled=true;
        try{
          await syncForum({action:kind==='report'?'report':'winter_vote',kind:row.mine===kind?'none':kind,comment_id:row.id});
          if(kind==='report')notice('已提交举报');
        }catch(e){notice(e.message)}finally{btn.disabled=false}
      };
      actions.append(btn);
    }
    el.append(label,body,actions);list.append(el);
  }
}
function mountForum(box){
  box.innerHTML=`<h2>战术讨论</h2><p class="note">因为曼城而相聚，因为足球而留下。</p>
    <p>反驳观点，不攻击人。每条不同的公开主帖加 5 分，隐藏帖不计。身份跟随当前浏览器，请勿清除站点数据。</p>
    <form id="publish"><input aria-label="昵称" required minlength="2" maxlength="10" placeholder="昵称（七天可改一次）">
    <textarea aria-label="公开观点" required minlength="2" maxlength="120" placeholder="你会怎么布置？最多 120 字"></textarea>
    <button>发布观点</button></form>
    <div class="boardTools"><button id="hot">争议优先</button><button id="recent">最新发布</button></div>
    <div id="threads">正在读取讨论…</div>`;
  const form=box.querySelector('form');
  form.elements[0].value=localStorage.getItem('ctid-name')||'';
  form.onsubmit=async e=>{
    e.preventDefault();const [name,body,submit]=form.elements;
    submit.disabled=true;
    try{
      await requestForum({id:'winter27',nickname:name.value,comment:body.value});
      localStorage.setItem('ctid-name',name.value);body.value='';notice('已发布');
      await syncForum().catch(()=>notice('已发布，请刷新查看'));
    }catch(err){notice(err.message)}finally{submit.disabled=false}
  };
  function selectSort(hot){
    sortHot=hot;
    $('#hot').setAttribute('aria-pressed',String(hot));$('#recent').setAttribute('aria-pressed',String(!hot));renderPosts();
  }
  $('#hot').onclick=()=>selectSort(true);$('#recent').onclick=()=>selectSort(false);
  selectSort(sortHot);
  syncForum().catch(()=>{box.querySelector('#threads').textContent='讨论暂时未连接，请稍后刷新。'});
}
