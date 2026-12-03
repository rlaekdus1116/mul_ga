// 계주: 운동장 타원 트랙을 팀마다 캐릭터 한 명이 계속 달린다.
// 정답을 공개할 때마다 그 팀 속도가 바뀐다(속도 = 1 + 2 × 팀 정답 비율). 위치는 서버가 준 legs와 현재 시각으로 계산하므로 모든 화면이 같다.
// 화면은 다른 종목처럼 위 문제 띠 → 가운데 트랙 → 아래 답 버튼(학생)/진행 버튼(교사). 경기 중엔 화면 전체를 쓴다.
import {animalSprite} from './animals.js?v=mx6tjaco';
import {cue} from './stadium-sound.js?v=mx6tjaco';
import {clock} from './backend.js?v=mx6tjaco';

const colors=['#e5533d','#2f6fc0','#e2a91c','#2e9b57','#8a52c4','#ef7d1f'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 트랙 크기(SVG 좌표). 직선은 x 300~700, 반원 중심 (300,335)·(700,335). 위쪽 직선 주자 머리가 잘리지 않게 위를 넉넉히 비움.
const W=1000,H=600,X1=300,X2=700,CY=335,R_OUT=240,R_IN=118;
const laneR=(k,n)=>R_OUT-(k+.5)*(R_OUT-R_IN)/n;
// 출발선(아래 직선 가운데)에서 시작해 시계 반대 방향으로 한 바퀴.
const lanePath=r=>`M500 ${CY+r} L${X2} ${CY+r} A${r} ${r} 0 0 0 ${X2} ${CY-r} L${X1} ${CY-r} A${r} ${r} 0 0 0 ${X1} ${CY+r} Z`;
const oval=r=>`M${X1} ${CY+r} L${X2} ${CY+r} A${r} ${r} 0 0 0 ${X2} ${CY-r} L${X1} ${CY-r} A${r} ${r} 0 0 0 ${X1} ${CY+r} Z`;
// server/festival.js relayLaps·relaySpeedNow와 같은 식: 빨라진 속도는 boost.step(4초)마다 boost.drop(0.5)씩 줄어 1로 돌아온다.
function legDistance(s,from,to,at,b){let d=0,t=from;while(t<to){const j=Math.floor((t-at)/b.step),v=Math.max(1,s-b.drop*j);if(v<=1){d+=to-t;break}const end=Math.min(to,at+(j+1)*b.step);d+=v*(end-t);t=end}return d}
function laps(f,k,t){const legs=f.legs,b=f.boost||{step:1e12,drop:0};let d=0;for(let i=0;i<legs.length;i++){const a=legs[i].at,e=Math.min(t,legs[i+1]?.at??t);if(e>a)d+=legDistance(legs[i].speeds[k],a,e,a,b)}return d/f.lapMs}
function speedNow(f,k,t){const b=f.boost||{step:1e12,drop:0},l=[...f.legs].reverse().find(x=>x.at<=t)||f.legs[0];return l?Math.max(1,l.speeds[k]-b.drop*Math.floor(Math.max(0,t-l.at)/b.step)):1}

export function createRelay(host,handler){
 host.innerHTML='<section class="relay-game"><header class="match-bar"><div><small class="round-cap"></small><h1>계주</h1></div><div class="relay-mine" hidden></div><button type="button" class="match-expand relay-sound" data-act="sound"></button><button type="button" class="match-expand" data-act="expand">전체화면</button></header>'+
  '<div class="clubq match-q"><b></b><p></p></div><div class="relay-stadium"><div class="relay-box"><svg class="relay-svg" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"></svg><div class="relay-board"></div><div class="relay-flash" hidden></div><div class="relay-runners"></div></div></div><div class="relay-panel"></div></section>';
 const root=host.firstElementChild,stage=root.querySelector('.relay-stadium'),box=root.querySelector('.relay-box'),svg=root.querySelector('.relay-svg'),runners=root.querySelector('.relay-runners'),board=root.querySelector('.relay-board'),panel=root.querySelector('.relay-panel'),flash=root.querySelector('.relay-flash'),expand=root.querySelector('.match-expand');
 let state=null,sceneKey='',popSeen='',paths=[],lens=[],raf=0,lastBoard=0,bubbles=[];
 document.body.classList.add('relay-on');

 // 트랙 칸을 남는 자리에 꽉 차게(가로세로 비율 유지)
 const fit=()=>{const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;const w=Math.min(r.width,r.height*W/H);box.style.width=w+'px';box.style.height=w*H/W+'px'};
 const ro=new ResizeObserver(fit);ro.observe(stage);

 function build(f){
  const n=f.teams.length,step=(R_OUT-R_IN)/n;
  // 관중석 사람(점)은 매번 같은 자리에 오도록 고정된 난수로 찍는다.
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const crowdColors=['#e5533d','#2f6fc0','#f2c14e','#2e9b57','#ffffff','#8a52c4','#ef7d1f','#f7a6b8'];
  let crowd='';
  for(const r of [R_OUT+40,R_OUT+52,R_OUT+64,R_OUT+76]){
   const tmp=document.createElementNS('http://www.w3.org/2000/svg','path');tmp.setAttribute('d',oval(r));svg.append(tmp);const L=tmp.getTotalLength();
   for(let d=0;d<L;d+=9){if(rnd()<.18)continue;const p=tmp.getPointAtLength(d);if(p.y>H-6)continue;crowd+='<circle cx="'+(p.x+rnd()*3-1.5).toFixed(1)+'" cy="'+(p.y+rnd()*3-1.5).toFixed(1)+'" r="'+(3+rnd()*1.6).toFixed(1)+'" fill="'+crowdColors[Math.floor(rnd()*crowdColors.length)]+'"/>'}
   tmp.remove();
  }
  let g='<defs>'+
   '<pattern id="tartan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#c4503a"/><circle cx="2" cy="2" r="1" fill="#a9402d"/><circle cx="6" cy="5" r=".8" fill="#d4664f"/></pattern>'+
   '<pattern id="grass" width="56" height="10" patternUnits="userSpaceOnUse"><rect width="28" height="10" fill="#4aa457"/><rect x="28" width="28" height="10" fill="#419a4f"/></pattern>'+
   '<pattern id="chk" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fff"/><rect width="6" height="6" fill="#222"/><rect x="6" y="6" width="6" height="6" fill="#222"/></pattern>'+
   '<filter id="soft"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-opacity=".25"/></filter></defs>';
  // 관중석(콘크리트 계단 + 관중), 트랙 바깥 연석
  g+='<path d="'+oval(R_OUT+84)+'" fill="#8c9aa3"/><path d="'+oval(R_OUT+70)+'" fill="#a3b0b8"/><path d="'+oval(R_OUT+58)+'" fill="#b8c3c9"/><path d="'+oval(R_OUT+46)+'" fill="#cbd4d8"/>'+crowd;
  g+='<path d="'+oval(R_OUT+32)+'" fill="#e3e9e2" filter="url(#soft)"/><path d="'+oval(R_OUT+18)+'" fill="#3f9b4d"/>';
  // 우레탄 트랙과 레인
  g+='<path d="'+oval(R_OUT)+'" fill="url(#tartan)"/>';
  for(let k=0;k<n;k++)g+='<path d="'+oval(laneR(k,n))+'" fill="none" stroke="'+colors[k]+'" stroke-opacity=".18" stroke-width="'+(step-3)+'"/>';
  for(let k=1;k<n;k++)g+='<path d="'+oval(R_OUT-k*step)+'" fill="none" stroke="#fff" stroke-width="2.5"/>';
  g+='<path d="'+oval(R_OUT)+'" fill="none" stroke="#fff" stroke-width="4"/>';
  // 안쪽 연석과 잔디(줄무늬) + 축구장 선
  g+='<path d="'+oval(R_IN)+'" fill="url(#grass)" stroke="#f4f4f4" stroke-width="7"/>';
  const top=CY-R_IN+28,bot=CY+R_IN-28,l=X1-40,r=X2+40,line='fill="none" stroke="#ffffffcc" stroke-width="2.5"';
  g+='<rect x="'+l+'" y="'+top+'" width="'+(r-l)+'" height="'+(bot-top)+'" '+line+'/><line x1="500" y1="'+top+'" x2="500" y2="'+bot+'" '+line.replace('fill="none" ','')+'/><circle cx="500" cy="'+CY+'" r="34" '+line+'/><circle cx="500" cy="'+CY+'" r="3" fill="#fff"/>';
  for(const side of [-1,1]){const x=side<0?l:r,w=side*-58;g+='<rect x="'+Math.min(x,x+w)+'" y="'+(CY-58)+'" width="58" height="116" '+line+'/><rect x="'+Math.min(x,x+side*-22)+'" y="'+(CY-28)+'" width="22" height="56" '+line+'/><rect x="'+(side<0?x-10:x)+'" y="'+(CY-18)+'" width="10" height="36" fill="#ffffffee"/>'}
  // 결승선: 흰 선 + 체크무늬 + 레인 번호
  g+='<rect x="496" y="'+(CY+R_IN)+'" width="10" height="'+(R_OUT-R_IN)+'" fill="url(#chk)"/><rect x="491" y="'+(CY+R_IN)+'" width="4" height="'+(R_OUT-R_IN)+'" fill="#fff"/>';
  for(let k=0;k<n;k++)g+='<text x="560" y="'+(CY+laneR(k,n))+'" text-anchor="middle" dominant-baseline="central" font-size="'+Math.min(26,step*.7).toFixed(0)+'" fill="#ffffffd9" font-weight="700">'+(k+1)+'</text>';
  g+='<text x="500" y="'+(CY+R_IN-12)+'" text-anchor="middle" font-size="16" fill="#fff" opacity=".9">결승선</text>';
  for(let k=0;k<n;k++)g+='<path class="lane" d="'+lanePath(laneR(k,n))+'" fill="none" stroke="none"/>';
  svg.innerHTML=g;
  paths=[...svg.querySelectorAll('.lane')];lens=paths.map(p=>p.getTotalLength());
  runners.innerHTML=f.teams.map((t,k)=>'<div class="relay-runner" data-k="'+k+'" style="--c:'+colors[k]+'"><span class="bubble" hidden></span><span class="speed"></span><span class="hearts"></span><img alt="" draggable="false"><span class="who"></span></div>').join('');
  fit();
 }

 // 끝나면 축하 화면: 시상대 + 색종이·불꽃. '트랙 보기'를 누르면 닫힌다.
 let party=null;
 function celebrate(f){
  stage.querySelector('.relay-party')?.remove();cancelAnimationFrame(party);
  const order=f.teams.map((t,k)=>({t,k})).sort((a,b)=>a.t.rank-b.t.rank),win=order.filter(x=>x.t.rank===1);
  const slot=(x,place)=>x?'<div class="pod p'+place+'" style="--c:'+colors[x.k]+'"><img src="'+animalSprite(x.t.runner?.animal||'bunny','cheer')+'" alt=""><b>'+esc(x.t.name)+'</b><small>'+x.t.laps.toFixed(1)+'바퀴</small><div class="block">'+x.t.rank+'</div></div>':'<div class="pod empty"></div>';
  const rest=order.slice(3).map(x=>'<li style="--c:'+colors[x.k]+'">'+x.t.rank+'등 '+esc(x.t.name)+' · '+x.t.laps.toFixed(1)+'바퀴</li>').join('');
  stage.insertAdjacentHTML('beforeend','<div class="relay-party"><canvas></canvas><div class="party-card"><p class="party-kicker">계주 결과</p><h2><span>🏆</span> '+esc(win.map(x=>x.t.name).join(' · '))+(win.length>1?' 공동 우승!':' 우승!')+'</h2>'+(state&&!state.teacher&&f.team!=null?'<p class="party-mine">우리 '+esc(f.teams[f.team].name)+' '+f.teams[f.team].rank+'등 · 나는 '+(f.personal?.correct??0)+'문제를 맞혔어!</p>':'')+'<div class="podium">'+slot(order[1],2)+slot(order[0],1)+slot(order[2],3)+'</div>'+(rest?'<ol class="party-rest">'+rest+'</ol>':'')+'<div class="party-actions">'+(state?.teacher?'<button type="button" class="gold" data-act="fieldReturn">수업으로 돌아가기</button>':'')+'<button type="button" class="gold soft" data-act="closeParty">트랙 보기</button></div></div></div>');
  const cv=stage.querySelector('.relay-party canvas'),ctx=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
  const size=()=>{cv.width=cv.clientWidth*dpr;cv.height=cv.clientHeight*dpr};size();
  const palette=[...order.slice(0,3).map(x=>colors[x.k]),'#ffd447','#ffffff','#ff7aa8'],bits=[],sparks=[],t0=performance.now();
  const W2=()=>cv.width,H2=()=>cv.height;
  for(let i=0;i<180;i++)bits.push({x:Math.random()*W2(),y:-Math.random()*H2(),vx:(Math.random()-.5)*2*dpr,vy:(2+Math.random()*3)*dpr,r:Math.random()*6,vr:(Math.random()-.5)*.3,w:(6+Math.random()*6)*dpr,h:(3+Math.random()*4)*dpr,c:palette[i%palette.length]});
  const boom=()=>{const x=W2()*(.15+Math.random()*.7),y=H2()*(.12+Math.random()*.35),c=palette[Math.floor(Math.random()*palette.length)];for(let i=0;i<46;i++){const a=Math.PI*2*i/46,v=(2.5+Math.random()*2.5)*dpr;sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,c})}};
  let nextBoom=0;
  const tick=now=>{
   const el=now-t0;ctx.clearRect(0,0,W2(),H2());
   if(el<7000&&now>nextBoom){boom();nextBoom=now+450+Math.random()*450}
   for(const b of bits){b.x+=b.vx;b.y+=b.vy;b.r+=b.vr;if(b.y>H2()&&el<7000){b.y=-10;b.x=Math.random()*W2()}ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.r);ctx.fillStyle=b.c;ctx.fillRect(-b.w/2,-b.h/2,b.w,b.h);ctx.restore()}
   for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.05*dpr;p.vx*=.985;p.life-=.016;if(p.life<=0){sparks.splice(i,1);continue}ctx.globalAlpha=p.life;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,2.4*dpr,0,7);ctx.fill();ctx.globalAlpha=1}
   if(el<11000||sparks.length)party=requestAnimationFrame(tick);
  };
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)party=requestAnimationFrame(tick);
 }

 // 매 프레임: 팀마다 지금까지 달린 바퀴 수로 트랙 위 위치를 정한다.
 function frame(){
  raf=requestAnimationFrame(frame);
  const s=state;if(!s||!paths.length)return;
  const f=s.festival,t=f.endAt??clock(),list=[];
  f.teams.forEach((team,k)=>{
   const el=runners.children[k];if(!el)return;
   const d=laps(f,k,t),len=lens[k],at=(d-Math.floor(d))*len,p=paths[k].getPointAtLength(at),q=paths[k].getPointAtLength((at+4)%len);
   el.style.left=(p.x/W*100)+'%';el.style.top=(p.y/H*100)+'%';el.style.zIndex=Math.round(p.y);
   el.classList.toggle('left',q.x<p.x-.3);
   list.push({k,d});
  });
  const now=performance.now();
  if(now-lastBoard>300){
   lastBoard=now;drawBoard(f,list);
   // 지금 속도(시간이 지나면 0.5씩 줄어든다)
   f.teams.forEach((team,k)=>{const el=runners.children[k];if(!el)return;const v=f.phase==='end'?1:speedNow(f,k,t),sp=el.querySelector('.speed'),txt='×'+v.toFixed(1)+(team.cheers?'  ♥'+team.cheers:'');if(sp.textContent!==txt)sp.textContent=txt;el.classList.toggle('fast',v>=2);el.classList.toggle('blaze',v>=2.8);el.classList.toggle('boost',v>1)});
  }
 }
 function drawBoard(f,list){
  list.sort((a,b)=>b.d-a.d);
  const end=f.phase==='end',mine=state.teacher?null:f.team;
  board.innerHTML=(end?'<h2>'+esc(f.teams.filter(t=>t.rank===1).map(t=>t.name).join('·'))+' 우승!</h2>':'<h2>지금 순위</h2>')+
   '<ol>'+list.map((x,i)=>{const t=f.teams[x.k];return '<li class="'+(x.k===mine?'mine':'')+'" style="--c:'+colors[x.k]+'"><b>'+(end?t.rank:i+1)+'등</b><i>'+esc(t.name)+'</i><span>'+(end?t.laps:x.d).toFixed(1)+'바퀴</span></li>'}).join('')+'</ol>';
 }

 function update(s){
  const f=s.festival,key=f.index+'/'+f.phase,changed=key!==sceneKey,first=!state,prev=state?.festival;
  state=s;
  if(runners.children.length!==f.teams.length)build(f);
  const mine=s.teacher?null:f.team,end=f.phase==='end';
  root.classList.toggle('teacher',!!s.teacher);root.classList.toggle('ended',end);
  root.querySelector('.round-cap').textContent=(s.teacher?s.label+' · '+s.code:'우리 반 계주')+'　/　'+(f.index+1)+'번째 주자 · 전체 '+f.length+'문제';
  const chip=root.querySelector('.relay-mine');chip.hidden=mine==null;
  if(mine!=null){chip.style.setProperty('--c',colors[mine]);chip.innerHTML='<small>우리 팀</small><b>'+esc(f.teams[mine].name)+'</b>'}
  const band=root.querySelector('.match-q');band.querySelector('b').textContent='계주 '+(f.index+1)+' · '+f.title;band.querySelector('p').textContent=f.text;band.hidden=end;

  f.teams.forEach((t,k)=>{
   const el=runners.children[k],img=el.querySelector('img'),who=t.runner;
   const src=animalSprite(who?who.animal:['bunny','puppy','cat','panda'][k%4],'pull');if(img.getAttribute('src')!==src)img.src=src;
   el.classList.toggle('no-runner',!who);
   el.querySelector('.who').textContent=(k===mine?'우리 팀 · ':'')+(who?who.name:t.name);
   el.classList.toggle('mine',k===mine);

   // 응원이 새로 들어오면 그 팀 주자 위로 하트가 떠오른다
   const more=t.cheers-(prev&&prev.index===f.index?prev.teams?.[k]?.cheers??0:0);
   if(!first&&more>0)for(let h=0;h<Math.min(more,6);h++)setTimeout(()=>heart(el),h*140);
   el.classList.toggle('stopped',end);
   // 공개 순간: 속도가 바뀐 팀에 말풍선
   const before=prev?.teams?.[k]?.speed;
   if(changed&&!first&&f.phase==='reveal'&&before!=null&&t.speed!==before){
    const b=el.querySelector('.bubble');b.hidden=false;b.textContent=(t.speed>before?'속도 UP! ':'')+'×'+t.speed.toFixed(1);b.classList.toggle('up',t.speed>before);
    bubbles.push(setTimeout(()=>b.hidden=true,3500));
   }
  });

  // 속보: 잘한 친구만 알린다(빨리 맞힌 친구, 연속 정답). 누가 틀렸는지는 보여 주지 않는다.
  const quick=f.phase==='reveal'?f.quick||[]:[],streaks=f.phase==='reveal'?f.streaks:[];
  flash.hidden=!quick.length&&!streaks.length;
  if(!flash.hidden)flash.innerHTML='<strong>속보</strong>'+quick.map((x,i)=>'<i class="quick" style="--c:'+colors[x.team]+'">'+(i?'':'번개 정답 ')+esc(x.name)+' <b>'+x.sec.toFixed(1)+'초</b></i>').join('')+streaks.map(x=>'<i style="--c:'+colors[x.team]+'">'+esc(x.name)+' <b>'+x.streak+'연속 정답!</b></i>').join('');

  const pop=stage.querySelector('.qpop'),want=!s.teacher&&f.phase==='open'&&f.choice==null&&!f.pending&&popSeen!==key;
  if(pop&&!want)pop.remove();
  if(want&&!pop)stage.insertAdjacentHTML('beforeend','<div class="qpop"><div class="qpop-card"><small>계주 '+(f.index+1)+' · '+esc(f.title)+'</small><p>'+esc(f.text)+'</p><button type="button" class="gold" data-act="qpop">확인했어, 답 고르기</button></div></div>');

  panel.innerHTML=s.teacher?teacherPanel(s,f):studentPanel(f);
  if(end&&(changed||first))celebrate(f);
  if(!end)stage.querySelector('.relay-party')?.remove();
  if(changed&&!first){if(f.phase==='open')cue('whistle');else if(f.phase==='reveal')cue(f.teams.some((t,k)=>t.speed>(prev?.teams?.[k]?.speed??1))?'cheer':'launch');else{cue('cheer-big');cue('perfect')}}
  soundLabel();
  lastBoard=0;
  if(!raf)frame();
  sceneKey=key;
 }

 function awards(f){
  const a=f.awards;if(!a)return '';
  const tag=(team,name,extra)=>'<i style="--c:'+colors[team]+'">'+esc(name)+(extra?' <small>'+extra+'</small>':'')+'</i>';
  return '<div class="relay-awards"><div><b>팀별 MVP</b>'+(a.mvp.map(m=>tag(m.team,m.name,f.teams[m.team].name+' · '+m.correct+'문제')).join('')||'<span>-</span>')+'</div>'+
   (a.fast?'<div><b>번개왕</b>'+tag(a.fast.team,a.fast.name,'평균 '+a.fast.sec.toFixed(1)+'초')+'</div>':'')+
   (a.chain?'<div><b>연속 정답왕</b>'+tag(a.chain.team,a.chain.name,a.chain.streak+'연속')+'</div>':'')+
   (a.cheer?'<div><b>응원상</b>'+tag(a.cheer.team,f.teams[a.cheer.team].name,'♥ '+a.cheer.total)+'</div>':'')+'</div>';
 }
 function heart(el){const box=el.querySelector('.hearts'),h=document.createElement('i');h.textContent='♥';h.style.left=(20+Math.random()*60)+'%';h.style.setProperty('--dx',(Math.random()*40-20)+'px');box.append(h);setTimeout(()=>h.remove(),1600)}
 function teacherPanel(s,f){
  const links='<div class="relay-links"><button type="button" class="linkish" data-act="manage">학생 관리</button>'+(f.phase!=='end'?'<button type="button" class="linkish" data-act="fieldEnd">경기 마치기</button>':'')+'</div>';
  if(f.phase==='end')return awards(f)+'<div class="relay-row"><div class="relay-actions"><button type="button" class="gold" data-act="fieldReturn">수업으로 돌아가기</button></div>'+links+'</div>';
  if(f.phase==='open')return '<div class="relay-row"><ol class="relay-options">'+f.options.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol><div class="relay-actions"><button type="button" class="gold" data-act="fieldReveal">마감하고 속도 바꾸기</button><span>제출 '+f.submitted+' / '+s.count+'명</span></div>'+links+'</div><p class="relay-note">빨리, 정확하게 맞힌 팀일수록 더 빨라져(다 같이 빨리 맞히면 ×3).</p>';
  const last=f.index+1>=f.length;
  return '<div class="relay-row"><div class="solution"><b>정답 · '+esc(f.options[f.correct])+'</b><p>'+esc(f.why)+'</p></div><div class="relay-actions"><button type="button" class="gold" data-act="fieldNext">'+(last?'경기 끝내기':'다음 문제')+'</button></div>'+links+'</div>';
 }
 function studentPanel(f){
  const cheer=f.phase!=='end'?'<button type="button" class="relay-cheer" data-act="cheer"'+(f.cheered?' disabled':'')+'>'+(f.cheered?'응원 보냈어! ♥':'♥ 우리 팀 응원하기')+'</button>':'';
  const mates='<div class="relay-foot">'+cheer+(f.mates?.length?'<p class="relay-mates"><b>우리 팀</b> '+f.mates.map(n=>esc(n)).join(' · ')+'</p>':'')+'</div>';
  if(f.phase==='end'){const my=f.teams[f.team];return '<div class="relay-result"><h2>'+esc(my.name)+' '+my.rank+'등!</h2><p>'+my.laps.toFixed(1)+'바퀴를 달렸어. 나는 '+(f.personal?.correct??0)+'문제를 맞혔어.</p></div>'+awards(f)+mates}
  if(f.phase==='open'){
   if(f.choice==null)return '<div class="relay-answers">'+f.options.map((o,i)=>'<button type="button" data-act="answer" data-v="'+i+'">'+esc(o)+'</button>').join('')+'</div>'+mates;
   return '<p class="relay-wait"><b>'+(f.pending?'보내는 중…':'제출했어!')+'</b> 내 답 · '+esc(f.options[f.choice])+'　우리 팀이 <b>빨리, 많이</b> 맞힐수록 주자가 빨라져!</p>'+mates;
  }
  const right=f.choice===f.correct;
  return '<div class="solution '+(right?'ok':'no')+'"><b>'+(f.choice==null?'이번엔 못 냈어 · ':right?'정답! · ':'아쉬워 · ')+'정답은 '+esc(f.options[f.correct])+'</b><p>'+esc(f.why)+'</p></div>'+mates;
 }

 function click(e){
  const b=e.target.closest('[data-act]');if(!b||!root.contains(b))return;
  const act=b.dataset.act;
  if(act==='qpop'){popSeen=sceneKey;b.closest('.qpop').remove();return}
  if(act==='closeParty'){cancelAnimationFrame(party);b.closest('.relay-party').remove();return}
  if(act==='sound'){document.querySelector('#sound')?.click();soundLabel();return}
  if(act==='expand'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{});return}
  if(act==='answer'){handler('answer',Number(b.dataset.v),b);return}
  handler(act,undefined,b);
 }
 // 경기 화면이 위쪽 메뉴를 덮으므로, 메뉴의 소리 버튼을 여기서도 누를 수 있게 한다.
 function soundLabel(){const btn=document.querySelector('#sound'),b=root.querySelector('.relay-sound');b.hidden=!btn;if(btn){const off=/켜기/.test(btn.getAttribute('aria-label')||'');b.textContent=off?'소리 켜기':'소리 끄기';b.classList.toggle('muted',off)}}
 soundLabel();
 const fsChange=()=>expand.textContent=document.fullscreenElement?'전체화면 닫기':'전체화면';
 document.addEventListener('fullscreenchange',fsChange);fsChange();
 host.addEventListener('click',click);
 return {update,destroy(){cancelAnimationFrame(raf);cancelAnimationFrame(party);raf=0;ro.disconnect();bubbles.forEach(clearTimeout);host.removeEventListener('click',click);document.removeEventListener('fullscreenchange',fsChange);document.body.classList.remove('relay-on')}};
}
