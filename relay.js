// 계주: 운동장 타원 트랙을 팀마다 캐릭터 한 명이 계속 달린다.
// 정답을 공개할 때마다 그 팀 속도가 바뀐다(속도 = 1 + 2 × 팀 정답 비율). 위치는 서버가 준 legs와 현재 시각으로 계산하므로 모든 화면이 같다.
// 화면은 다른 종목처럼 위 문제 띠 → 가운데 트랙 → 아래 답 버튼(학생)/진행 버튼(교사). 경기 중엔 화면 전체를 쓴다.
import {animalSprite} from './animals.js?v=mx661nld';
import {cue} from './stadium-sound.js?v=mx661nld';
import {clock} from './backend.js?v=mx661nld';

const colors=['#e5533d','#2f6fc0','#e2a91c','#2e9b57','#8a52c4','#ef7d1f'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 트랙 크기(SVG 좌표). 직선은 x 300~700, 반원 중심 (300,335)·(700,335). 위쪽 직선 주자 머리가 잘리지 않게 위를 넉넉히 비움.
const W=1000,H=600,X1=300,X2=700,CY=335,R_OUT=240,R_IN=118;
const laneR=(k,n)=>R_OUT-(k+.5)*(R_OUT-R_IN)/n;
// 출발선(아래 직선 가운데)에서 시작해 시계 반대 방향으로 한 바퀴.
const lanePath=r=>`M500 ${CY+r} L${X2} ${CY+r} A${r} ${r} 0 0 0 ${X2} ${CY-r} L${X1} ${CY-r} A${r} ${r} 0 0 0 ${X1} ${CY+r} Z`;
const oval=r=>`M${X1} ${CY+r} L${X2} ${CY+r} A${r} ${r} 0 0 0 ${X2} ${CY-r} L${X1} ${CY-r} A${r} ${r} 0 0 0 ${X1} ${CY+r} Z`;
// server/festival.js relayLaps와 같은 식
function laps(legs,k,t,lapMs){let d=0;for(let i=0;i<legs.length;i++){const a=legs[i].at,b=Math.min(t,legs[i+1]?.at??t);if(b>a)d+=legs[i].speeds[k]*(b-a)}return d/lapMs}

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
  let g='<path d="'+oval(R_OUT+16)+'" fill="#e9dcc0"/><path d="'+oval(R_OUT)+'" fill="#c65a3e"/>';
  for(let k=0;k<n;k++)g+='<path d="'+oval(laneR(k,n))+'" fill="none" stroke="'+colors[k]+'" stroke-opacity=".25" stroke-width="'+(step-3)+'"/>';
  for(let k=1;k<n;k++)g+='<path d="'+oval(R_OUT-k*step)+'" fill="none" stroke="#fff" stroke-width="2.5"/>';
  g+='<path d="'+oval(R_OUT)+'" fill="none" stroke="#fff" stroke-width="4"/><path d="'+oval(R_IN)+'" fill="#3f9b4d" stroke="#fff" stroke-width="4"/>';
  g+='<path d="'+oval(R_IN-16)+'" fill="none" stroke="#ffffff66" stroke-width="2" stroke-dasharray="10 10"/>';
  g+='<defs><pattern id="chk" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fff"/><rect width="6" height="6" fill="#222"/><rect x="6" y="6" width="6" height="6" fill="#222"/></pattern></defs><rect x="494" y="'+(CY+R_IN)+'" width="12" height="'+(R_OUT-R_IN)+'" fill="url(#chk)"/>';
  for(let k=0;k<n;k++)g+='<path class="lane" d="'+lanePath(laneR(k,n))+'" fill="none" stroke="none"/>';
  svg.innerHTML=g;
  paths=[...svg.querySelectorAll('.lane')];lens=paths.map(p=>p.getTotalLength());
  runners.innerHTML=f.teams.map((t,k)=>'<div class="relay-runner" data-k="'+k+'" style="--c:'+colors[k]+'"><span class="bubble" hidden></span><span class="speed"></span><span class="hearts"></span><img alt="" draggable="false"><span class="who"></span></div>').join('');
  fit();
 }

 // 매 프레임: 팀마다 지금까지 달린 바퀴 수로 트랙 위 위치를 정한다.
 function frame(){
  raf=requestAnimationFrame(frame);
  const s=state;if(!s||!paths.length)return;
  const f=s.festival,t=f.endAt??clock(),list=[];
  f.teams.forEach((team,k)=>{
   const el=runners.children[k];if(!el)return;
   const d=laps(f.legs,k,t,f.lapMs),len=lens[k],at=(d-Math.floor(d))*len,p=paths[k].getPointAtLength(at),q=paths[k].getPointAtLength((at+4)%len);
   el.style.left=(p.x/W*100)+'%';el.style.top=(p.y/H*100)+'%';el.style.zIndex=Math.round(p.y);
   el.classList.toggle('left',q.x<p.x-.3);
   list.push({k,d});
  });
  const now=performance.now();
  if(now-lastBoard>300){lastBoard=now;drawBoard(f,list)}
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
   if(who){const src=animalSprite(who.animal,'pull');if(img.getAttribute('src')!==src)img.src=src}
   el.querySelector('.who').textContent=(k===mine?'우리 팀 · ':'')+(who?who.name:t.name);
   el.classList.toggle('mine',k===mine);
   el.querySelector('.speed').textContent='×'+t.speed.toFixed(1)+(t.cheers?'  ♥'+t.cheers:'');
   // 응원이 새로 들어오면 그 팀 주자 위로 하트가 떠오른다
   const more=t.cheers-(prev&&prev.index===f.index?prev.teams?.[k]?.cheers??0:0);
   if(!first&&more>0)for(let h=0;h<Math.min(more,6);h++)setTimeout(()=>heart(el),h*140);
   el.classList.toggle('fast',t.speed>=2);el.classList.toggle('blaze',t.speed>=2.8);el.classList.toggle('stopped',end);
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
 return {update,destroy(){cancelAnimationFrame(raf);raf=0;ro.disconnect();bubbles.forEach(clearTimeout);host.removeEventListener('click',click);document.removeEventListener('fullscreenchange',fsChange);document.body.classList.remove('relay-on')}};
}
