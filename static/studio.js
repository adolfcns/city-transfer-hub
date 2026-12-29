const homeURL='https://adolfcns.github.io/city-transfer-hub/';
const shareIntro='只看曼城，不用四处找消息：跟队报道有中文、有原文，聊战术还能自己排阵。';
function exportPNG(canvas,name,host){
  const url=canvas.toDataURL('image/png');
  const a=document.createElement('a');
  a.href=url;a.download=name+'.png';a.textContent='↓ 保存图片';
  const share=document.createElement('button');
  share.textContent='分享图片 ↗';
  let file;
  canvas.toBlob(blob=>{if(blob)file=new File([blob],a.download,{type:'image/png'})});
  share.onclick=async()=>{
    try{
      if(file && navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:name});
      else {a.click();hint.textContent='已请求下载，也可以长按图片保存后分享。'}
    }catch(e){if(e.name!=='AbortError')a.click()}
  };
  const hint=document.createElement('p');
  hint.textContent='支持长按保存，或下载后发到球迷群。';
  const img=new Image();img.src=url;img.alt=name;img.className='poster';
  host.replaceChildren(share,a,hint,img);
}
async function redPoster(){
  show('小红书分享图','<div class="output">正在生成专属海报…</div>');
  const host=$('.output');
  try{
    const {pin,open}=await refreshRewards(false,'',true);
    if(!open||!pin){host.textContent='邀请码暂不可用，请使用功勋榜的专属链接。';return}
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;
    const ctx=canvas.getContext('2d'),navy='#06253f',blue='#9be1ff';
    const [crest,stadium]=await Promise.all(['man-city-crest.svg','etihad-night-hero.webp'].map(async file=>{
      const image=new Image();image.src='assets/'+file;await image.decode();return image;
    }));
    const text=(s,x,y,size,color='white',weight=750,width=950)=>{
      ctx.font=weight+' '+size+'px "Microsoft YaHei",system-ui,sans-serif';
      ctx.fillStyle=color;ctx.fillText(s,x,y,width);
    };
    ctx.fillStyle=navy;ctx.fillRect(0,0,1080,1440);
    const scale=Math.max(1080/stadium.width,610/stadium.height);
    ctx.drawImage(stadium,1080-stadium.width*scale,0,stadium.width*scale,stadium.height*scale);
    const shade=ctx.createLinearGradient(0,0,0,610);
    shade.addColorStop(0,'#001e3866');shade.addColorStop(.45,'#001e3844');shade.addColorStop(1,navy);
    ctx.fillStyle=shade;ctx.fillRect(0,0,1080,610);
    ctx.drawImage(crest,66,55,100,100);text('众志成城   /   C.T.I.D',190,121,40);
    const date=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    if(date==='2026-12-29'){
      text('12.29   /   法国《队报》消息',66,248,38,'#ffdf86');
      text('谢尔基要离队？',60,383,116);
      text('最快就在一月！',60,524,108,blue);
      text('最近 5 次英超出场，谢尔基有 4 次是替补。',66,637,45);
      text('打纽卡之前，他还不愿意冬窗离开曼城。',66,733,43,'white',550);
      text('那场比赛，他只踢了 10 分钟。',66,800,43,'white',550);
      text('据《队报》报道，赛后他开始考虑冬窗离队。',66,876,42,'white',550);
      ctx.fillStyle='#31536d';ctx.fillRect(66,921,948,2);
      text('如果你是马雷斯卡，下场会让他首发吗？',66,992,46,blue);
    }else{
      text('曼城冬窗消息',60,380,112);text('一页看完',60,513,116,blue);
      text('曼城跟队报道 · 中文翻译和原文一起看',66,615,42);
      text('转会追踪　曼城想买谁？报了多少？谈到哪了？',66,746,42);
      text('消息来源　谁报的？原话怎么说？',66,859,42);
      text('战术室　　排出你的首发，和城迷聊聊怎么踢。',66,972,42);
    }
    ctx.fillStyle='#e7f7ff';ctx.beginPath();ctx.roundRect(54,1045,972,263,32);ctx.fill();
    text('看曼城消息  /  输入时把两个「/」换成「.」',89,1111,30,navy);
    text(backupHost.replaceAll('.','/'),89,1182,44,navy,800,640);
    text('邀请码',796,1111,32,navy);text(pin,768,1190,68,'#006592');
    text('选「有邀请码？」填右边的数字，再去主站确认。',89,1262,32,navy,550);
    text('因为曼城而相聚，因为足球而留下。',66,1390,38,blue);
    exportPNG(canvas,'众志成城-曼城冬窗情报站-'+pin,host);
  }catch{host.textContent='暂时无法生成分享图，请检查网络后重试。'}
}
async function frontPage(){
  if(!rewardInfo)try{await refreshRewards()}catch{return notice('邀请服务暂不可用，请刷新重试')}
  show('曼城头版','<div class="output">正在排版…</div>');
  const host=$('.output');
  const c=document.createElement('canvas');c.width=1080;c.height=1500;
  const x=c.getContext('2d');
  const ink='#0a2641',sky='#9ce0ff';
  const block=(color,y,h)=>{x.fillStyle=color;x.fillRect(0,y,1080,h)};
  const print=(str,left,y,size,color=ink,weight=700)=>{
    x.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';x.fillStyle=color;x.fillText(str,left,y);
  };
  try{
    const [crest,bg]=await Promise.all(['man-city-crest.svg','etihad-night-hero.webp'].map(async src=>{
      const image=new Image();image.src='assets/'+src;await image.decode();return image;
    }));
    block('#f5f8fa',0,1500);
    x.drawImage(bg,0,0,1080,340);block('#001f3baa',0,340);
    x.drawImage(crest,60,47,98,98);
    print('C.T.I.D   /   CITY PRESS',186,111,34,sky);
    print('曼城头版',56,238,94,'white',900);
    print(shareIntro,60,305,27,'white');
    const fresh=entries.filter(i=>i.type!=='回顾' && i.body.length>22 && i.source).slice(0,3);
    const stamp=fresh.length?fresh[0].time.split(' ')[0]:'2026.12';
    print((fresh.length?'社媒摘选  /  ':'冬窗特刊  /  ')+stamp,632,235,30,'white');
    let y=393;
    const clips=fresh.map(i=>{
      const text=i.body.replace(/https?:\/\/\S+/g,'').replace(/#ManCity/ig,'曼城').replace(/\s+/g,' ').trim();
      const first=text.match(/^.{8,34}?[。！？]/u)?.[0];
      const headline=first||({'引援':'冬窗引援动态','离队':'球员去向','114专题':'曼城财务案','续约':'续约动态'}[i.type]||'曼城队内动态');
      const rest=first?text.slice(first.length).trim():text;
      const body=Array.from(rest).slice(0,82).join('')+(Array.from(rest).length>82?'…':'');
      return {...i,source:String(i.source).slice(0,20),title:headline,body};
    });
    for(const i of [...clips,reports[1],reports[0],reports[3]].slice(0,3)){
      print(i.source+'   /   '+i.time,60,y,28,'#086b94');
      const wrap=(str,size,weight,top,step)=>{
        let line='';x.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';
        for(const char of str){
          if(x.measureText(line+char).width>952){print(line,60,top,size,ink,weight);line='';top+=step}
          line+=char;
        }
        print(line,60,top,size,ink,weight);return top;
      };
      y=wrap(i.title,41,800,y+55,48);
      y=wrap(i.body,29,500,y+43,37);
      x.fillStyle='#c5d9e7';x.fillRect(60,y+24,960,2);y+=70;
    }
    block(ink,1250,250);
    print('因为曼城而相聚，因为足球而留下。',54,1330,36,'white');
    print(homeURL.slice(8),54,1400,32,sky);
    print('扫码看原文 · 参与战术讨论',54,1452,25,'#d1e6f3');
    drawInvite(x);
    exportPNG(c,'曼城头版-'+stamp.replaceAll('/','-'),host);
  }catch{host.textContent='图片加载失败，请刷新后再试。'}
}
function mountBoard(box){
  box.innerHTML=`<div class="boardTools"><select aria-label="阵型"><option>4-3-3</option><option>4-2-3-1</option><option>3-4-3</option><option>4-4-2</option></select>
    <button data-mode="move" aria-pressed="true">移动</button><button data-mode="arrow" aria-pressed="false">画跑位</button>
    <button data-edit="undo">撤销</button><button data-edit="reset">重置</button></div>
    <p class="tip">拖动球员或足球，点一下球员可改名。选「画跑位」后划出箭头。</p>
    <canvas width="900" height="1060" aria-label="可拖动的足球战术板"></canvas>
    <div class="boardTools"><input maxlength="6" aria-label="球员名字" placeholder="先选球员"><button data-edit="name">改名</button><button data-edit="opponent">显示对手</button><button data-edit="export">出图 ↗</button></div>
    <p class="tip">阵型自动保存在本机。换阵或重置后可以撤销。</p>`;
  const c=box.querySelector('canvas'),x=c.getContext('2d'),select=box.querySelector('select'),input=box.querySelector('input');
  const storage='city-board-v1',history=[];
  function team(formation,other=false){
    const rows=[1,...formation.split('-').map(Number)];
    let n=0;
    return rows.flatMap((count,r)=>Array.from({length:count},(_,j)=>({
      x:70+760*(j+.5)/count,y:other?76+670*r/(rows.length-1):980-680*r/(rows.length-1),
      label:String(++n),other
    })));
  }
  const initial=formation=>({formation,players:[...team(formation),{x:552,y:450,ball:true}],lines:[]});
  let state=JSON.parse(localStorage.getItem(storage)||'null')||initial(select.value),mode='move',drag,selected=-1;
  function remember(){history.push(JSON.stringify(state));if(history.length>40)history.shift()}
  function save(){localStorage.setItem(storage,JSON.stringify(state));draw()}
  function circle(a,b,r,fill){
    x.beginPath();x.arc(a,b,r,0,Math.PI*2);if(fill){x.fillStyle=fill;x.fill()}x.stroke();
  }
  function arrow(a,b){
    x.save();x.translate(a.x,a.y);x.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    x.fillStyle=x.strokeStyle='#ffe080';x.lineWidth=9;
    x.beginPath();x.moveTo(0,0);x.lineTo(Math.max(0,d-18),0);x.stroke();
    x.beginPath();x.moveTo(d,0);x.lineTo(d-32,-18);x.lineTo(d-32,18);x.fill();x.restore();
  }
  function draw(){
    select.value=state.formation;
    box.querySelector('[data-edit=opponent]').textContent=state.players.length>12?'隐藏对手':'显示对手';
    x.lineWidth=4;x.strokeStyle='#b6eddb99';
    for(let i=0;i<10;i++){x.fillStyle=i%2?'#146757':'#115e52';x.fillRect(0,106*i,900,106)}
    x.strokeRect(34,35,832,990);x.strokeRect(34,35,832,495);circle(450,530,110);
    for(const y of [35,1025]){
      const s=y===35?1:-1;
      x.strokeRect(204,y,492,159*s);x.strokeRect(344,y,212,62*s);circle(450,y+110*s,4,'white');
    }
    for(const l of state.lines)arrow(...l);
    if(drag?.to)arrow(drag.from,drag.to);
    x.textAlign='center';x.textBaseline='middle';
    state.players.forEach((p,i)=>{
      x.strokeStyle=i===selected?'#ffdd76':'#fff';x.lineWidth=i===selected?9:4;
      if(p.ball){x.font='46px sans-serif';x.fillText('⚽',p.x,p.y);return}
      circle(p.x,p.y,40,p.other?'#a43b51':'#8ddcff');
      x.font='bold 34px sans-serif';x.fillStyle=p.other?'white':'#072544';x.fillText(p.label,p.x,p.y,76);
    });
  }
  function point(e){
    const r=c.getBoundingClientRect();
    return {x:Math.max(44,Math.min(856,(e.clientX-r.left)*900/r.width)),y:Math.max(44,Math.min(1016,(e.clientY-r.top)*1060/r.height))};
  }
  c.onpointerdown=e=>{
    if(drag)return;
    const from=point(e);
    if(mode==='move'){
      const distances=state.players.map(p=>Math.hypot(from.x-p.x,from.y-p.y));
      selected=Math.min(...distances)<65?distances.indexOf(Math.min(...distances)):-1;
      input.value=state.players[selected]?.label||'';draw();if(selected<0)return;
    }
    c.setPointerCapture(e.pointerId);drag={id:e.pointerId,from};
  };
  c.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const p=point(e);
    if(mode==='arrow')drag.to=p;
    else{if(!drag.moved){remember();drag.moved=true}Object.assign(state.players[selected],p)}
    draw();
  };
  c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.to&&e.type==='pointerup'&&Math.hypot(drag.to.x-drag.from.x,drag.to.y-drag.from.y)>35){
      remember();state.lines.push([drag.from,drag.to]);
    }
    drag=null;save();
  };
  select.onchange=()=>{remember();state=initial(select.value);selected=-1;input.value='';save()};
  box.onclick=e=>{
    const {edit,mode:m}=e.target.dataset;
    if(drag)return;
    if(m){mode=m;box.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===e.target)));return}
    if(!edit)return;
    if(edit==='export'){selected=-1;draw();show('我的战术板','<div class="output"></div>');exportPNG(c,'曼城战术板',$('.output'));return}
    if(edit==='undo'){if(history.length)state=JSON.parse(history.pop())}
    else if(edit==='reset'){remember();state=initial(select.value)}
    else if(edit==='opponent'){remember();if(state.players.length>12)state.players.length=12;else state.players.push(...team('4-4-2',true))}
    else if(edit==='name'){
      if(!state.players[selected]?.label||!input.value.trim())return notice('请点选球员后输入名字');
      remember();state.players[selected].label=input.value.trim();
    }
    selected=-1;input.value='';save();
  };
  draw();
}
