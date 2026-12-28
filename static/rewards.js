let rewardInfo;
const referral=new URLSearchParams(location.search).get('ref')||'';
function inviteURL(){
  return rewardInfo?.open&&rewardInfo.code?homeURL+'?ref='+rewardInfo.code:homeURL;
}
function drawInvite(x){
  const qr=qrcode(0,'M');qr.addData(inviteURL());qr.make();
  const count=qr.getModuleCount(),size=Math.floor(210/(count+8)),offset=Math.floor((210-size*count)/2);
  x.fillStyle='white';x.fillRect(819,1270,210,210);
  x.fillStyle='#061b30';
  for(let y=0;y<count;y++)for(let a=0;a<count;a++)if(qr.isDark(y,a))x.fillRect(819+offset+a*size,1270+offset+y*size,size,size);
}
const backupHost='city-transfer-hub.pages.dev';
const backup=location.hostname===backupHost;
async function refreshRewards(read=false,claim='',issue=false){
  const r=await fetch('https://city-transfer-hub.pages.dev/share-events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'winter_rewards',voter,ref:referral,read,claim,issue:issue||!!$('#invites')}),signal:AbortSignal.timeout(12000)});
  const data=await r.json();
  if(!data.ok)throw Error();
  if(!data.pin&&data.code===rewardInfo?.code)data.pin=rewardInfo.pin;
  rewardInfo=data;renderRewards();
  if(!backup&&data.eligible===false&&!$('#pin-box').open)$('#pin-box').hidden=true;
  return data;
}
function renderRewards(){
  const target=$('#invites');if(!target||!rewardInfo)return;
  const {open,code,valid,visits,top}=rewardInfo;
  target.replaceChildren();
  const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;target.append(e);return e};
  add('small',open?'分享奖励进行中':'活动已截止 · 等待核验');
  add('p',shareIntro).className='share-intro';
  add('h2','有效邀请 '+valid+' 人 · 待回访 '+(visits-valid)+' 人');
  if(code)add('p','球迷编号：'+code.slice(-6)+' · 请保留当前浏览器数据');
  if(open&&code){
    if(rewardInfo.pin)add('p','我的邀请码  '+rewardInfo.pin).className='my-pin';
    else add('p','可用专属链接邀请，四位码暂不可用。');
    const input=add('input','');input.value=inviteURL();input.readOnly=true;input.style.width='100%';input.onclick=()=>input.select();
    const actions=add('div','');actions.className='boardTools';
    const copy=add('button','复制专属链接');copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);notice('已复制专属邀请链接')}catch{input.select();notice('长按选中内容复制')}};
    const img=add('button','分享头版二维码');img.onclick=frontPage;
    const invite=add('button','复制介绍和链接');
    invite.onclick=async()=>{
      const text=shareIntro+'\n'+input.value;
      try{await navigator.clipboard.writeText(text);notice('已复制网站介绍和专属链接')}
      catch{
        let area=target.querySelector('textarea');
        if(!area){area=add('textarea','');area.readOnly=true;area.rows=5;area.style.width='100%'}
        area.value=text;area.focus();area.select();notice('请长按复制介绍和链接');
      }
    };
    const red=add('button','小红书分享图');red.onclick=redPoster;
    actions.append(red,invite,img,copy);
  }
  add('h3','有效邀请榜 · 前十名');
  if(!top.length)add('p','还没有完成跨日回访的邀请。');
  top.forEach((r,n)=>{add('div',(n+1)+'　球迷 '+r.code.slice(-6)+(code===r.code?'（我）':'')+'　'+r.n+' 人').className='row'});
  add('button','刷新排名').onclick=()=>refreshRewards().catch(()=>notice('网络异常，请重试'));
}
function startRewards(){
  setupGateway();
  refreshRewards().catch(()=>{if($('#invites'))$('#invites').textContent='邀请服务连接失败，请刷新重试。'});
  let start;
  const check=()=>{
    clearTimeout(start);
    if(document.visibilityState==='visible')start=setTimeout(()=>refreshRewards(true).catch(()=>{}),15000);
  };
  document.addEventListener('visibilitychange',check);check();
}

function setupGateway(){
  const main=$('#main-site'),form=$('#pin-form'),box=$('#pin-box'),note=$('#pin-note');
  const query=new URLSearchParams(location.search);
  const url=new URL(homeURL);
  if(/^[a-f0-9]{16}$/.test(referral))url.searchParams.set('ref',referral);
  url.searchParams.set('bookmark','1');
  $('#red-poster').onclick=redPoster;
  if(backup){
    main.hidden=false;main.href=url.href;
    form.querySelector('button').textContent='带码去主站 →';
    note.textContent='到主站确认绑定，之后请用同一浏览器回访主站。';
  }else if(query.has('bookmark')||query.has('pin')){
    const pin=query.get('pin');
    if(/^\d{4}$/.test(pin)){box.open=true;form.querySelector('input').value=pin}
    history.replaceState(null,'',location.pathname+location.hash);
    const hint=/iPhone|iPad|iPod/.test(navigator.userAgent)?'点浏览器的分享按钮，选择「添加书签」。':
      /Android|Mobile/.test(navigator.userAgent)?'点浏览器菜单，选择「☆」或「收藏」。':
      '按 '+(/Mac/.test(navigator.platform)?'⌘':'Ctrl')+' + D 收藏主站。';
    const tip=document.createElement('div');tip.className='panel';
    tip.textContent='已到主站。'+hint+' 如果没有收藏选项，请在系统浏览器中打开。';
    const close=document.createElement('button');close.textContent='　知道了';close.onclick=()=>tip.remove();
    tip.append(close);$('#gateway').after(tip);
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const pin=form.querySelector('input').value;
    if(backup){url.searchParams.set('pin',pin);location.assign(url.href);return}
    const button=form.querySelector('button');button.disabled=true;
    try{
      const data=await refreshRewards(false,pin);
      note.textContent=data.accepted?'绑定成功！明天记得用这个浏览器回来看看。':data.bound?'已绑定邀请人，不能重复绑定。':!data.eligible?'仅限活动期间首次访问当天绑定。':'无法绑定，请核对邀请码。不能自邀或使用相同网络。';
      if(!data.eligible)form.hidden=true;
    }catch{note.textContent='网络异常，请重试。'}finally{button.disabled=false}
  };
}
