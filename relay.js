// 계주: 2~6팀. 문제마다 각 팀의 주자 한 명이 달리고, 팀 정답 비율이 높을수록 빨리(멀리) 달린다.
// 화면 구성은 다른 종목과 같다: 위 문제 띠 → 가운데 트랙 → 아래 답 버튼(학생) / 진행 버튼(교사).
import {animalSprite} from './animals.js?v=mx5tkkdp';
import {cue} from './stadium-sound.js?v=mx5tkkdp';

const colors=['#e5533d','#2f6fc0','#e2a91c','#2e9b57','#8a52c4','#ef7d1f'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RUN_MS=2600;
let focus=false; // 운동장 전체화면(교사). 다시 그려도 유지.

export function createRelay(host,handler){
 host.innerHTML='<section class="relay-game"><header class="match-bar"><div><small class="round-cap"></small><h1>계주</h1></div><div class="relay-mine" hidden></div><button type="button" class="match-expand" data-act="expand">운동장 전체화면</button></header>'+
  '<div class="clubq match-q"><b></b><p></p></div><div class="relay-track"><div class="relay-flash" hidden></div><div class="relay-lanes"></div></div><div class="relay-panel"></div></section>';
 const root=host.firstElementChild,lanes=root.querySelector('.relay-lanes'),track=root.querySelector('.relay-track'),panel=root.querySelector('.relay-panel'),flash=root.querySelector('.relay-flash'),expand=root.querySelector('.match-expand');
 let state=null,sceneKey='',popSeen='',timers=[];
 const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
 const setFocus=on=>{focus=on;document.body.classList.toggle('rally-focus',on);expand.textContent=on?'전체화면 닫기':'운동장 전체화면'};
 setFocus(focus);

 function build(f){
  lanes.innerHTML=f.teams.map((t,k)=>'<div class="relay-lane" data-k="'+k+'" style="--c:'+colors[k]+'"><div class="lane-tag"><b>'+esc(t.name)+'</b><small></small></div>'+
   '<div class="lane-run"><i class="start-line"></i><i class="finish-line"></i><div class="relay-runner"><span class="speed" hidden></span><img alt="" draggable="false"><i class="baton"></i><span class="who"></span></div><b class="lane-rank" hidden></b></div></div>').join('');
 }
 const place=(el,pos)=>el.style.left='calc('+Math.min(100,pos)+'% * .9)';

 function update(s){
  const f=s.festival,key=f.index+'/'+f.phase,changed=key!==sceneKey,first=!state;
  state=s;
  if(lanes.children.length!==f.teams.length)build(f);
  const mine=s.teacher?null:f.team;
  root.classList.toggle('teacher',!!s.teacher);
  expand.hidden=!s.teacher;
  root.querySelector('.round-cap').textContent=(s.teacher?s.label+' · '+s.code:'우리 반 계주')+'　/　'+(f.index+1)+'번째 주자 · '+f.length+'구간';
  const chip=root.querySelector('.relay-mine');chip.hidden=mine==null;
  if(mine!=null){chip.style.setProperty('--c',colors[mine]);chip.innerHTML='<small>우리 팀</small><b>'+esc(f.teams[mine].name)+'</b>'}
  const band=root.querySelector('.match-q');band.querySelector('b').textContent='계주 '+(f.index+1)+' · '+f.title;band.querySelector('p').textContent=f.text;
  band.hidden=f.phase==='end';

  const run=changed&&!first&&f.phase==='reveal';
  if(changed)timers.forEach(clearTimeout),timers=[];
  f.teams.forEach((t,k)=>{
   const lane=lanes.children[k],runner=lane.querySelector('.relay-runner'),img=runner.querySelector('img'),rank=lane.querySelector('.lane-rank'),speed=runner.querySelector('.speed');
   lane.classList.toggle('mine',k===mine);
   lane.querySelector('.lane-tag small').textContent=k===mine?'우리 팀':t.members+'명';
   const who=t.runner;
   if(who){const src=animalSprite(who.animal,'pull');if(img.getAttribute('src')!==src)img.src=src}
   runner.querySelector('.who').textContent=who?who.name:'';
   const shown=f.phase!=='open';
   speed.hidden=!shown||t.ratio==null;
   if(shown&&t.ratio!=null)speed.textContent='속도 ×'+(1+2*t.ratio).toFixed(1);
   if(run){
    runner.classList.remove('running');runner.style.transition='none';place(runner,t.prev);rank.hidden=true;
    void runner.offsetWidth;
    runner.style.transition='left '+RUN_MS+'ms linear';runner.classList.add('running');place(runner,t.pos);
    later(()=>{runner.classList.remove('running');rank.hidden=false},RUN_MS);
   }else if(changed||first){runner.style.transition='none';runner.classList.remove('running');place(runner,t.pos);rank.hidden=f.phase==='open'&&f.index===0}
   rank.textContent=t.rank+'등';rank.classList.toggle('gold',t.rank===1&&f.phase!=='open');
  });

  // 속보: 연속 정답만 알린다(누가 틀렸는지는 보여 주지 않는다).
  const streaks=f.phase!=='open'?f.streaks:[];
  flash.hidden=!streaks.length;
  if(streaks.length)flash.innerHTML='<strong>속보</strong>'+streaks.map(x=>'<i style="--c:'+colors[x.team]+'">'+esc(x.name)+' <b>'+x.streak+'연속 정답!</b></i>').join('');

  // 새 문제는 학생 화면에 팝업으로 먼저 보여 준다(다른 종목과 같은 방식).
  const pop=track.querySelector('.qpop'),want=!s.teacher&&f.phase==='open'&&f.choice==null&&!f.pending&&popSeen!==key;
  if(pop&&!want)pop.remove();
  if(want&&!pop)track.insertAdjacentHTML('beforeend','<div class="qpop"><div class="qpop-card"><small>계주 '+(f.index+1)+' · '+esc(f.title)+'</small><p>'+esc(f.text)+'</p><button type="button" class="gold" data-act="qpop">확인했어, 답 고르기</button></div></div>');

  panel.innerHTML=s.teacher?teacherPanel(s,f):studentPanel(f);
  if(changed&&!first){if(f.phase==='open')cue('whistle');else if(f.phase==='reveal')cue('launch');else cue('perfect')}
  sceneKey=key;
 }

 function teacherPanel(s,f){
  const links='<div class="relay-links"><button type="button" class="linkish" data-act="manage">학생 관리</button>'+(f.phase!=='end'?'<button type="button" class="linkish" data-act="fieldEnd">경기 마치기</button>':'')+'</div>';
  if(f.phase==='end')return podium(f)+'<div class="relay-actions"><button type="button" class="gold" data-act="fieldReturn">수업으로 돌아가기</button></div>'+links;
  if(f.phase==='open')return '<ol class="relay-options">'+f.options.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol><div class="relay-actions"><button type="button" class="gold" data-act="fieldReveal">마감하고 달리기</button><span>제출 '+f.submitted+' / '+s.count+'명</span></div>'+links+'<p class="relay-note">팀에서 맞힌 비율이 높을수록 주자가 빨리 달려. 인원이 달라도 공평해.</p>';
  const last=f.index+1>=f.length;
  return '<div class="solution"><b>정답 · '+esc(f.options[f.correct])+'</b><p>'+esc(f.why)+'</p></div><div class="relay-actions"><button type="button" class="gold" data-act="fieldNext">'+(last?'결과 보기':'다음 주자 출발 준비')+'</button></div>'+links;
 }
 function studentPanel(f){
  const mates=f.mates?.length?'<p class="relay-mates"><b>우리 팀</b> '+f.mates.map(n=>esc(n)).join(' · ')+'</p>':'';
  if(f.phase==='end'){const my=f.teams[f.team];return '<div class="relay-result"><h2>'+esc(my.name)+' '+my.rank+'등!</h2><p>나는 '+(f.personal?.correct??0)+'문제를 맞혔어.</p></div>'+podium(f)+mates}
  if(f.phase==='open'){
   if(f.choice==null)return '<div class="relay-answers">'+f.options.map((o,i)=>'<button type="button" data-act="answer" data-v="'+i+'">'+esc(o)+'</button>').join('')+'</div>'+mates;
   return '<p class="relay-wait"><b>'+(f.pending?'보내는 중…':'제출했어!')+'</b> 내 답 · '+esc(f.options[f.choice])+'<br>우리 팀이 많이 맞힐수록 주자가 빨라져.</p>'+mates;
  }
  const right=f.choice===f.correct;
  return '<div class="solution '+(right?'ok':'no')+'"><b>'+(f.choice==null?'이번엔 못 냈어 · ':right?'정답! · ':'아쉬워 · ')+'정답은 '+esc(f.options[f.correct])+'</b><p>'+esc(f.why)+'</p></div>'+mates;
 }
 function podium(f){
  const order=f.teams.map((t,k)=>[t,k]).sort((a,b)=>a[0].rank-b[0].rank);
  return '<ol class="relay-podium">'+order.map(([t,k])=>'<li style="--c:'+colors[k]+'"><b>'+t.rank+'등</b> '+esc(t.name)+'</li>').join('')+'</ol>';
 }

 function click(e){
  const b=e.target.closest('[data-act]');if(!b||!root.contains(b))return;
  const act=b.dataset.act;
  if(act==='qpop'){popSeen=sceneKey;b.closest('.qpop').remove();return}
  if(act==='expand'){if(focus){setFocus(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}else{setFocus(true);if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{})}return}
  if(act==='answer'){handler('answer',Number(b.dataset.v),b);return}
  handler(act,undefined,b);
 }
 let fsWas=!!document.fullscreenElement;
 const fsChange=()=>{if(!document.fullscreenElement&&focus&&fsWas)setFocus(false);fsWas=!!document.fullscreenElement};
 document.addEventListener('fullscreenchange',fsChange);
 host.addEventListener('click',click);
 return {update,destroy(){timers.forEach(clearTimeout);host.removeEventListener('click',click);document.removeEventListener('fullscreenchange',fsChange);document.body.classList.remove('rally-focus')}};
}
