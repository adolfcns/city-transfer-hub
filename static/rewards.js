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
async function refreshRewards(read=false){
  const r=await fetch('https://city-transfer-hub.pages.dev/share-events',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'winter_rewards',voter,ref:referral,read})});
  const data=await r.json();
  if(!data.ok)throw Error();
  rewardInfo=data;renderRewards();
}
function renderRewards(){
  const target=$('#invites');if(!target||!rewardInfo)return;
  const {open,code,valid,visits,top}=rewardInfo;
  target.replaceChildren();
  const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;target.append(e);return e};
  add('small',open?'分享奖励进行中':'活动已截止 · 等待核验');
  add('p',shareIntro).className='share-intro';
  add('h2','有效邀请 '+valid+' 人 · 待回访 '+(visits-valid)+' 人');
  if(code)add('p','我的编号：'+code+' · 请保留当前浏览器数据');
  if(open&&code){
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
    actions.append(invite,img,copy);
  }
  add('h3','有效邀请榜 · 前十名');
  if(!top.length)add('p','还没有完成跨日回访的邀请。');
  top.forEach((r,n)=>{add('div',(n+1)+'　球迷 '+r.code.slice(-6)+(code===r.code?'（我）':'')+'　'+r.n+' 人').className='row'});
  add('button','刷新排名').onclick=()=>refreshRewards().catch(()=>notice('网络异常，请重试'));
}
function startRewards(){
  refreshRewards().catch(()=>{if($('#invites'))$('#invites').textContent='邀请服务连接失败，请刷新重试。'});
  let start;
  const check=()=>{
    clearTimeout(start);
    if(document.visibilityState==='visible')start=setTimeout(()=>refreshRewards(true).catch(()=>{}),15000);
  };
  document.addEventListener('visibilitychange',check);check();
}
