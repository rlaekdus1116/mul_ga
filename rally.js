import {animalSprite} from './animals.js?v=mxaesfs3';
import {fieldRecords,fieldResult} from './field.js?v=mxaesfs3';
import {cue,enterStadium,syncSoundButtons} from './stadium-sound.js?v=mxaesfs3';

const names=['청팀','홍팀'],colors=['blue','red'];
let focus=false; // 운동장 전체화면 상태(종목을 바꿔도 유지)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=n=>Math.max(-1,Math.min(1,n));
const compactMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const action=(key,label,style='rally-primary')=>'<button type="button" class="'+style+'" data-act="'+key+'">'+label+'</button>';
function fill(el,markup){if(el.lastMarkup!==markup){el.innerHTML=markup;el.lastMarkup=markup}}
function line(el,value){if(el.textContent!==value)el.textContent=value}
function laneMarkup(i){
 return '<div class="stadium-lane side-'+i+'"><div class="clay-hanger"><div class="hanger-string"></div><button type="button" class="aim-target" data-lane="'+i+'" aria-label="'+names[i]+' 박 조준" disabled><img class="paper-gourd" alt="" draggable="false"><span class="crosshair" aria-hidden="true"></span></button></div><div class="throwers" aria-hidden="true"></div><div class="lane-toast" role="status"></div></div>';
}
function controls(s){
 const f=s.festival,tug=f.kind==='tug',warm=f.phase==='warmup',open=f.phase==='open',right=f.choice!=null&&f.choice===f.correct,available=!tug&&(warm||right);
 const lesson=!s.solo&&!warm?'':!warm?'<div class="question-kicker">'+esc(f.title)+'</div><h2>'+esc(f.text)+'</h2>':'<div class="question-kicker">연습 투구</div><h2>첫 콩주머니를 던져 봐!</h2>';
 if(s.teacher){
  const counts='<span class="response-tally">'+(open?'제출 '+f.submitted+' / '+s.count+'명':tug?'정답 '+f.ready+'명':'투구 '+f.volleys.length+' / 정답 '+f.ready+'명')+'</span>';
  return lesson+(open?'<ol class="teacher-options">'+f.options.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol>':answerNote(f))+
   '<div class="pitch-actions">'+action(open?'fieldReveal':'fieldNext',open?(tug?'마감하고 줄 당기기':'마감하고 투구 열기'):f.index+1===f.length?'팀 결과 보기':'다음 문제')+counts+'</div>'+
   '<div class="director-links">'+action('toggleRank','개인 순위 '+(s.show?'끄기':'켜기'),'rally-link')+action('manage','학생 관리','rally-link')+action('fieldEnd','경기 마치기','rally-link')+'</div>'+
   (!open?'<p class="rally-hint">'+(tug?'맞힌 비율이 높은 팀 쪽으로 줄이 움직여.':'다음으로 넘어가면 남은 정답 콩주머니도 1점씩 기록돼.')+'</p>':'');
 }
 if(open){
  return lesson+(f.choice==null?'<div class="answer-list">'+f.options.map((o,i)=>'<button type="button" data-choice="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(o)+'</button>').join('')+'</div>':
   '<p class="answer-slip"><b>'+(f.pending?'재연결 후 제출':'제출 완료')+'</b> '+esc(f.options[f.choice])+'</p><p class="rally-hint">'+(tug?'선생님이 마감하면 줄이 움직여.':'선생님이 마감하면 투구가 열려.')+'</p>');
 }
 const status=warm?'':right?(tug?'정답! 우리 팀이 줄을 당겼어.':'정답이야. 콩주머니 하나 획득!'):f.choice==null?'이번 문제는 미제출이야.':'이번 정답을 확인해 봐.';
 let body=warm?lesson:(s.solo?'<div class="question-kicker">'+esc(f.title)+'</div>':'')+'<h2>'+status+'</h2>'+answerNote(f);
 if(available&&!f.shot&&!f.throwPending){
  body+='<p class="aim-guide">박이나 아래 버튼을 <b>꾹 눌러</b> 힘을 모으고, 힘 표시가 <b>노란 칸</b>에 오면 손을 떼!</p><div class="charge-wrap"><div class="charge-track"><span class="sweet-zone"></span><i></i></div><span>던지는 힘</span></div>'+
   '<div class="pitch-actions">'+action('easy','간편 투구 · 1점','rally-secondary')+(warm?action('next','연습 건너뛰기','rally-link'):'')+'</div>';
 }else if(available){
  body+='<p class="answer-slip"><b>'+(f.throwPending?'투구 저장 중':f.shot?.points===2?'정중앙! +2점':warm?'연습 명중!':'명중! +1점')+'</b>'+(warm?'　실전 점수는 첫 문제부터 쌓여.':'')+'</p>';
 }
 if(s.solo&&(warm?!!f.shot:!right||f.shot))body+='<div class="pitch-actions">'+action('next',warm?'첫 문제 시작':f.index+1===f.length?'내 기록 보기':'다음 문제')+'</div>';
 if(!s.solo&&!available)body+='<p class="rally-hint">'+(tug?(f.pull?'이번 판은 '+names[f.pull>0?0:1]+' 쪽으로 줄이 움직였어.':'이번 판은 줄이 움직이지 않았어.'):'팀 친구들의 투구를 응원해 줘.')+'</p>';
 return body;
}
function answerNote(f){return '<div class="solution"><b>정답 · '+esc(f.options[f.correct])+'</b><p>'+esc(f.why)+'</p></div>'}
function podium(s){
 const f=s.festival,r=f.personal,solo=s.solo;
 const title=solo?(r.hits===6?'퍼펙트 피처!':r.hits>=3?'운동장의 에이스!':'도전 완주!'):fieldResult(f);
 const metrics=solo?[['정답',r.correct+' / '+f.length],['투구 점수',r.hits+' / 6'],['최고 기록',f.best+'점']]:f.kind==='tug'?[['청팀 정답',f.teams[0].hits+'개'],['홍팀 정답',f.teams[1].hits+'개'],...(r?[['내 정답',r.correct+' / '+f.length]]:[])]:[['청팀',f.teams[0].hits+'점'],['홍팀',f.teams[1].hits+'점'],...(r?[['내 기여',r.hits+'점']]:[])];
 const win=!solo&&f.kind!=='tug'&&f.kind!=='relay'?(f.teams[0].hits===f.teams[1].hits?[0,1]:[f.teams[0].hits>f.teams[1].hits?0:1]):[];
 return '<div class="podium-scene">'+(win.length?'<div class="win-burst">'+win.map(i=>'<img src="gourd-'+colors[i]+'-burst.webp" alt="">').join('')+'<b>펑!</b>'+Array.from({length:26},(_,k)=>'<i style="--x:'+((k*37)%100)+'%;--d:'+((k*13)%10)/10+'s;--c:'+['#ffd447','#e5533d','#3f7fd6','#7fe08a','#fff'][k%5]+'"></i>').join('')+'</div>':'')+'<div class="podium-caption"><span>경기 결과</span><h1>'+esc(title)+'</h1><p>'+(solo?'물가마을 박 터뜨리기':'우리 반 대항전')+'</p></div></div><div class="podium-details"><div class="podium-stats">'+metrics.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div><div class="pitch-actions">'+
 (solo?action('again','다시 도전')+action('exit','선수 등록으로','rally-secondary'):s.teacher?action('fieldReturn','수업으로 돌아가기')+action('manage','학생 관리','rally-secondary'): '<p class="rally-hint">선생님이 수업으로 돌아가면 화면이 바뀌어.</p>')+'</div></div>'+
 (s.teacher?fieldRecords(f):'');
}

export function createRally(host,respond){
 host.innerHTML='<section class="rally-game"><header class="match-bar"><div><small class="round-cap"></small><h1>박 터뜨리기</h1></div><div class="relay-mine" hidden></div><div class="match-scores"></div><button type="button" class="match-expand" data-soundbtn></button><button type="button" class="match-expand" data-act="expand">운동장 전체화면</button></header><div class="round-meter" aria-hidden="true"></div><div class="clubq match-q" hidden><b></b><p></p></div><div class="match-layout"><div class="stadium-scene"><div class="lanes">'+laneMarkup(0)+laneMarkup(1)+'</div><div class="tug-scene" hidden><div class="tug-meter" aria-hidden="true"><b>청팀</b><span><i></i></span><b>홍팀</b></div><i class="tug-center"></i><i class="tug-win w0"></i><i class="tug-win w1"></i><div class="tug-rope"><div class="tug-team side-0"></div><i class="tug-knot"></i><div class="tug-team side-1"></div></div></div><div class="scene-caption"></div><div class="power-meter" aria-hidden="true"><span class="sweet-zone"></span><i></i><b>힘</b></div><button type="button" class="hold-throw" hidden><b>꾹 눌러서 힘 모으기</b><small>노란 칸에서 손을 떼면 정중앙!</small></button><div class="fx-layer" aria-hidden="true"></div></div><div class="match-panel" aria-live="polite"></div></div><div class="match-standings"></div></section><section class="podium-view" hidden></section>';
 const root=host.firstElementChild,panel=root.querySelector('.match-panel'),stage=root.querySelector('.stadium-scene'),fx=stage.querySelector('.fx-layer'),holdBtn=stage.querySelector('.hold-throw'),pod=root.nextElementSibling;
 const lanes=[...stage.querySelectorAll('.stadium-lane')],targets=lanes.map(l=>l.querySelector('.aim-target'));
 const seen=new Set(),bursts=[null,null],burstTimers=[0,0];
 let popSeen='';const band=root.querySelector('.match-q'),expand=root.querySelector('.match-expand');
 function setFocus(on){focus=on;document.body.classList.toggle('rally-focus',on);line(expand,on?'전체화면 닫기':'운동장 전체화면')}
 setFocus(focus);
 let state=null,sceneKey='',holding=null,frame=0,locked=false,disposed=false;
 const animations=new Set(),timeouts=new Set();
 function later(fn,ms){const id=setTimeout(()=>{timeouts.delete(id);if(!disposed)fn()},ms);timeouts.add(id);return id}
 function animate(el,frames,options,remove=false){
  if(compactMotion()||!el.animate){if(remove)el.remove();return}
  const anim=el.animate(frames,options);animations.add(anim);anim.onfinish=()=>{animations.delete(anim);if(remove)el.remove()};anim.oncancel=()=>animations.delete(anim);
 }
 function canAim(){const f=state?.festival;return !!f&&f.kind!=='tug'&&!state.teacher&&!locked&&!f.throwPending&&!f.shot&&(f.phase==='warmup'||(f.phase==='reveal'&&f.choice!=null&&f.choice===f.correct))}
 function resetAim(){
  if(holding?.pointer!=null){const t=targets[holding.team];if(t.hasPointerCapture?.(holding.pointer))t.releasePointerCapture(holding.pointer)}
  holding=null;cancelAnimationFrame(frame);root.classList.remove('charging');
  root.style.setProperty('--charge','0%');
  for(const target of targets){target.style.removeProperty('--aim-x');target.style.removeProperty('--aim-y')}
 }
 function power(){return .5-.5*Math.cos((performance.now()-holding.since)*Math.PI/850)}
 function paintGauge(){if(!holding)return;root.style.setProperty('--charge',(power()*100)+'%');frame=requestAnimationFrame(paintGauge)}
 function aimPoint(event){
  const r=targets[holding.team].getBoundingClientRect();
  holding.x=clamp((event.clientX-r.left-r.width*.5)/(r.width*.4));
  holding.y=clamp((event.clientY-r.top-r.height*.51)/(r.height*.33));
  const t=targets[holding.team];t.style.setProperty('--aim-x',(50+holding.x*40)+'%');t.style.setProperty('--aim-y',(51+holding.y*33)+'%');
 }
 function startAim(i,e){
  if(!canAim()||holding||i!==state.festival.team)return;
  holding={team:i,since:performance.now(),x:0,y:0,pointer:e?.pointerId};
  if(e){targets[i].setPointerCapture(e.pointerId);aimPoint(e)}
  root.classList.add('charging');paintGauge();
 }
 function release(simple){
  if(!canAim()||!simple&&!holding)return;
  const data=simple?{x:0,y:0,power:.35}:{x:holding.x,y:holding.y,power:power()};
  resetAim();locked=true;cue('launch');respond('throw',data);
 }
 function roster(s,i,pose='pitch'){
  const actors=s.people.filter(p=>(p.team??p.seat%2)===i);
  if(!actors.length)return '';
  const featured=s.solo?actors:actors.slice(0,6);
  return featured.map(p=>'<img class="athlete" data-seat="'+Number(p.seat)+'" draggable="false" src="'+animalSprite(p.animal,pose)+'" alt="">').join('')+(featured.length<actors.length?'<b>+'+(actors.length-featured.length)+'</b>':'');
 }
 function targetState(i){
  const f=state.festival,t=f.teams[i],amount=t.hits;
  // 팀 경기: 경기 중엔 금만 가고(목표 점수의 절반부터), 끝날 때 이긴 팀 박이 한 번 터진다.
  const pose=bursts[i]===sceneKey?'burst':state.solo?(amount%f.goal>=Math.ceil(f.goal/2)?'crack':'whole'):(amount>=Math.ceil(f.goal/2)?'crack':'whole');
  const img=targets[i].querySelector('img'),url='gourd-'+colors[i]+'-'+pose+'.webp';
  if(img.getAttribute('src')!==url)img.setAttribute('src',url);
 }
 // 줄 높이를 캐릭터가 앞으로 뻗은 손 높이(그림 위에서 56%)에 맞춘다. 화면 크기마다 캐릭터 크기가 달라서 직접 잰다.
 function alignRope(){
  const rope=stage.querySelector('.tug-rope'),a=stage.querySelector('.tug-team .athlete');
  if(!rope||!a||!a.complete||!a.getBoundingClientRect().height)return;
  const r=a.getBoundingClientRect(),c=rope.getBoundingClientRect();
  rope.style.setProperty('--hand',Math.max(10,Math.min(85,(c.bottom-(r.top+r.height*.56))/c.height*100)).toFixed(1)+'%');
 }
 stage.addEventListener('load',e=>{if(e.target.classList?.contains('athlete'))alignRope()},true);
 addEventListener('resize',alignRope);
 function shake(big){animate(stage,[{transform:'translate(0,0)'},{transform:'translate('+(big?-9:-4)+'px,'+(big?6:2)+'px)'},{transform:'translate('+(big?8:3)+'px,'+(big?-5:-2)+'px)'},{transform:'translate('+(big?-5:-2)+'px,3px)'},{transform:'none'}],{duration:big?420:260})}
 function shout(text,x,y,cls=''){const el=document.createElement('b');el.className='shout '+cls;el.textContent=text;el.style.left=x+'px';el.style.top=y+'px';fx.append(el);animate(el,[{transform:'translate(-50%,-50%) scale(.3) rotate(-8deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1.25) rotate(-8deg)',opacity:1,offset:.25},{transform:'translate(-50%,-50%) scale(1) rotate(-8deg)',opacity:1,offset:.75},{transform:'translate(-50%,-70%) scale(1) rotate(-8deg)',opacity:0}],{duration:1300},true);if(compactMotion())later(()=>el.remove(),1300)}
 // 줄다리기: 이긴 팀이 영차 하고 당긴다.
 function heave(team){
  const sr=stage.getBoundingClientRect(),side=stage.querySelector('.tug-team.side-'+team);if(!sr.width||!side)return;
  for(const a of side.querySelectorAll('.athlete'))animate(a,[{translate:'0 0',rotate:'0deg'},{translate:(team?18:-18)+'px 0',rotate:(team?-10:10)+'deg',offset:.3},{translate:(team?8:-8)+'px 0',rotate:(team?-5:5)+'deg',offset:.6},{translate:'0 0',rotate:'0deg'}],{duration:900,iterations:2});
  shout(names[team]+' 쪽으로 쭉!',sr.width*(team?.72:.28),sr.height*.3,'side-'+team);shake(false);
  const r=side.getBoundingClientRect(),count=compactMotion()?0:14;
  for(let j=0;j<count;j++){const bit=document.createElement('i');bit.className='impact-bit dust';bit.style.left=(r.left-sr.left+Math.random()*r.width)+'px';bit.style.top=(r.bottom-sr.top-6)+'px';fx.append(bit);animate(bit,[{transform:'translate(0,0) scale(1)',opacity:.8},{transform:'translate('+((team?-1:1)*(20+Math.random()*50))+'px,'+(-10-Math.random()*26)+'px) scale(2.4)',opacity:0}],{duration:700+Math.random()*400},true)}
 }
 function celebration(event,breaks){
  const lane=lanes[event.team],target=targets[event.team],sr=stage.getBoundingClientRect(),r=target.getBoundingClientRect();
  if(!sr.width||!r.width)return;
  const actor=lane.querySelector('[data-seat="'+Number(event.seat)+'"]')||lane.querySelector('.athlete');
  const ar=actor?.getBoundingClientRect();
  const sx=ar?ar.left+ar.width*.54-sr.left:sr.width*(event.team?.75:.25),sy=ar?ar.top+ar.height*.45-sr.top:sr.height*.88;
  const dx=r.left+r.width*(.5+event.x*.28)-sr.left,dy=r.top+r.height*(.51+event.y*.24)-sr.top;
  const bag=document.createElement('i');bag.className='bean-flight side-'+event.team;fx.append(bag);
  const pts=[];for(let j=0;j<=12;j++){const k=j/12,x=sx+(dx-sx)*k,y=sy+(dy-sy)*k-Math.sin(Math.PI*k)*Math.min(260,sr.height*.42);pts.push({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+(k*540)+'deg) scale('+(1.5-.75*k)+')',opacity:k===1?0:1,offset:k})}
  if(actor){const d=event.team?-1:1;animate(actor,[{rotate:'0deg',translate:'0 0'},{rotate:(-16*d)+'deg',translate:(-6*d)+'px 4px',offset:.35},{rotate:(14*d)+'deg',translate:(8*d)+'px -10px',offset:.6},{rotate:'0deg',translate:'0 0'}],{duration:520})}
  animate(bag,pts,{duration:680,easing:'linear',delay:160,fill:'backwards'},true);
  later(()=>{
   if(breaks){bursts[event.team]=sceneKey;targetState(event.team);clearTimeout(burstTimers[event.team]);burstTimers[event.team]=setTimeout(()=>{bursts[event.team]=null;if(!disposed)targetState(event.team)},2100)}
   cue(breaks?'burst':event.points===2?'perfect':'hit');
   animate(target.querySelector('img'),[{transform:'rotate(0) scale(1)'},{transform:'rotate(-15deg) scale(1.2,.84)',offset:.2},{transform:'rotate(11deg) scale(.94,1.08)',offset:.5},{transform:'rotate(-5deg) scale(1.03,.98)',offset:.75},{transform:'none'}],{duration:640});
   shake(breaks);if(breaks){shout('펑!',dx,dy,'boom');const fl=document.createElement('i');fl.className='boom-flash';fl.style.left=dx+'px';fl.style.top=dy+'px';fx.append(fl);animate(fl,[{transform:'translate(-50%,-50%) scale(.2)',opacity:.95},{transform:'translate(-50%,-50%) scale(3.2)',opacity:0}],{duration:520,easing:'ease-out'},true);if(compactMotion())fl.remove()}
   if(actor){const cheer=animalSprite(event.animal,'cheer'),old=actor.getAttribute('src');actor.src=cheer;later(()=>{if(actor.isConnected&&actor.getAttribute('src')===cheer)actor.src=old},850)}
   const label=lane.querySelector('.lane-toast');line(label,(breaks?'박 터졌다! ':event.points===2?'정중앙! ':'명중! ')+'+'+event.points);label.classList.add('on');
   const stamp=String(performance.now());label.dataset.stamp=stamp;later(()=>{if(label.dataset.stamp===stamp)label.classList.remove('on')},1450);
   const palette=['#ffda52','#ff7661','#30b8b0','#fff8df','#479de1'];
   const count=compactMotion()?0:breaks?70:18;
   for(let j=0;j<count;j++){const bit=document.createElement('i');bit.className='impact-bit';bit.style.background=palette[j%palette.length];bit.style.left=dx+'px';bit.style.top=dy+'px';fx.append(bit);const a=Math.random()*Math.PI*2,len=(breaks?90:34)+Math.random()*(breaks?230:70),ex=Math.cos(a)*len,ey=Math.sin(a)*len;animate(bit,[{transform:'translate(0,0)',opacity:1},{transform:'translate('+ex+'px,'+(ey+26)+'px) rotate(160deg)',opacity:0}],{duration:(breaks?900:560)+Math.random()*520,easing:'cubic-bezier(.12,.56,.3,.99)'},true)}
  },compactMotion()?0:830);
 }
 function update(s){
  const f=s.festival,old=state,first=!old,key=s.code+'/'+f.index+'/'+f.phase,changed=sceneKey!==key;
  state=s;if(changed){resetAim();locked=false;sceneKey=key;bursts.fill(null);if(!first&&f.phase==='open')cue('whistle')}
  if(!f.throwPending&&!f.shot&&old?.festival.throwPending)locked=false;
  if(f.shot||f.throwPending)locked=true;
  const end=f.phase==='end';root.hidden=end;pod.hidden=!end;
  if(end){if(changed)cue('burst');fill(pod,podium(s));return}
  const tug=f.kind==='tug';
  root.classList.toggle('solo-match',!!s.solo);root.classList.toggle('teacher-match',s.teacher);root.classList.toggle('tug-match',tug);
  line(root.querySelector('.match-bar h1'),tug?'줄다리기':'박 터뜨리기');
  root.classList.toggle('big-stage',!s.solo);expand.hidden=!!s.solo;
  const asked=!s.solo&&f.phase!=='warmup';band.hidden=!asked;if(asked){line(band.querySelector('b'),(tug?'줄다리기 ':'박 터뜨리기 ')+(f.index+1)+' · '+f.title);line(band.querySelector('p'),f.text)}
  // 새 문제는 청기백기처럼 팝업으로 먼저 보여 준다.
  const pop=stage.querySelector('.qpop'),want=asked&&!s.teacher&&f.phase==='open'&&f.choice==null&&!f.pending&&popSeen!==key;
  if(pop&&!want)pop.remove();
  if(want&&!pop)stage.insertAdjacentHTML('beforeend','<div class="qpop"><div class="qpop-card"><small>'+esc((tug?'줄다리기 ':'박 터뜨리기 ')+(f.index+1)+' · '+f.title)+'</small><p>'+esc(f.text)+'</p><button type="button" class="gold" data-act="qpop">확인했어, 답 고르기</button></div></div>');root.classList.toggle('mine-0',!s.teacher&&f.team===0);root.classList.toggle('mine-1',!s.teacher&&f.team===1);
  const throwing=!s.solo&&canAim();root.classList.toggle('can-throw',throwing);holdBtn.hidden=!throwing;
  stage.querySelector('.lanes').hidden=tug;stage.querySelector('.tug-scene').hidden=!tug;
  if(tug){
   for(let i=0;i<2;i++)fill(stage.querySelector('.tug-team.side-'+i),roster(s,i,'pull'));setTimeout(alignRope,60);
   // 정답 공개: 먼저 양 팀이 '영차영차' 버티는 장면을 보여 주고, 그 뒤에 줄이 이긴 쪽으로 쭉 끌려간다.
   const setRope=()=>{stage.querySelector('.tug-rope').style.transform='translateX('+(-f.rope*.3)+'%)';stage.querySelector('.tug-meter i').style.left=(50-f.rope*.5)+'%';root.classList.toggle('lean-0',f.rope>0);root.classList.toggle('lean-1',f.rope<0)};
   if(changed&&!first&&f.phase==='reveal'&&!compactMotion()){
    const scene=stage.querySelector('.tug-scene'),sr=stage.getBoundingClientRect();scene.classList.add('heaving');cue('whistle');
    for(let k=0;k<4;k++)later(()=>{if(sceneKey===key)shout(k%2?'영차!':'영차!',sr.width*(k%2?.7:.3),sr.height*(.24+.05*(k%2)),'side-'+(k%2))},k*380);
    later(()=>{scene.classList.remove('heaving');if(sceneKey!==key)return;setRope();cue(f.pull?'hit':'whistle');if(f.pull)heave(f.pull>0?0:1);else shout('팽팽해!',sr.width*.5,sr.height*.3)},1650);
   }else if(!stage.querySelector('.tug-scene.heaving'))setRope();
  }
  // 학생: 내가 어느 팀인지 오른쪽 위에 크게
  const chip=root.querySelector('.relay-mine'),showChip=!s.teacher&&!s.solo&&(f.team===0||f.team===1);chip.hidden=!showChip;
  if(showChip&&chip.dataset.team!==String(f.team)){chip.dataset.team=f.team;chip.style.setProperty('--c',f.team?'#c8473f':'#2466aa');chip.innerHTML='<small>우리 팀</small><b>'+names[f.team]+'</b>'}
  line(root.querySelector('.round-cap'),(s.solo?'혼자 한 판':s.teacher?s.label+' · '+s.code:'우리 반 대항전 · '+names[f.team])+'　/　'+(f.phase==='warmup'?'준비 운동':(f.index+1)+'라운드'));
  const board=s.solo?'<div class="live-score"><small>내 점수</small><strong>'+f.teams[0].hits+'</strong></div><div class="best-chip">최고 '+f.best+'점</div>':
   f.teams.map((t,i)=>'<div class="live-score side-'+i+'"><small>'+names[i]+'</small><strong>'+t.hits+'</strong></div>').join('');
  fill(root.querySelector('.match-scores'),board);
  fill(root.querySelector('.round-meter'),Array.from({length:f.length},(_,i)=>'<i class="'+(f.phase==='warmup'?'':i<f.index?'past':i===f.index?'current':'')+'"></i>').join(''));
  for(let i=0;i<2;i++){
   const lane=lanes[i];lane.hidden=!!s.solo&&i===1;
   if(!tug)fill(lane.querySelector('.throwers'),roster(s,i));
   if(tug)continue;
   targetState(i);const enabled=canAim()&&i===f.team;
   targets[i].disabled=!enabled;targets[i].classList.toggle('aimable',enabled);
  }
  fill(panel,controls(s)+(!s.teacher&&!s.solo&&f.mates?.length?'<p class="relay-mates"><b>우리 팀 · '+names[f.team]+'</b> '+f.mates.map(esc).join(' · ')+'</p>':''));
  const caption=tug?(f.rope?names[f.rope>0?0:1]+' 쪽으로 '+Math.abs(f.rope)+'% · 승리선까지 100%':'팽팽해! 맞힌 비율이 높은 팀이 줄을 당겨.'):s.solo?(f.phase==='warmup'?'가운데 조준 × 노란 힘 구간':Math.floor(f.teams[0].hits/f.goal)+'개 터뜨림 · '+f.goal+'점마다 박 터짐'):
   '청팀 '+Math.floor(f.teams[0].hits/f.goal)+'개　·　홍팀 '+Math.floor(f.teams[1].hits/f.goal)+'개　/　박 하나당 '+f.goal+'점';
  line(stage.querySelector('.scene-caption'),caption);
  const standings=root.querySelector('.match-standings');
  fill(standings,f.leaders?.length?'<b>개인 기여 순위</b>'+f.leaders.map(p=>'<span>'+esc(p.name)+' <strong>'+p.hits+'</strong></span>').join(''):'');standings.hidden=!f.leaders?.length;
  const events=f.volleys||[],fresh=events.filter(e=>!seen.has(e.id)),running=f.teams.map(t=>t.hits);
  for(const e of fresh)running[e.team]-=e.points;
  for(let j=0;j<fresh.length;j++){const e=fresh[j];seen.add(e.id);const prior=running[e.team];running[e.team]+=e.points;
   if(!first){const breaks=!!s.solo&&f.phase!=='warmup'&&Math.floor(running[e.team]/f.goal)>Math.floor(prior/f.goal);later(()=>{if(sceneKey===key)celebration(e,breaks)},Math.min(j,8)*95)}
  }
 }
 holdBtn.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();holdBtn.setPointerCapture(e.pointerId);startAim(state.festival.team)};
 holdBtn.onpointerup=()=>{if(holding&&holding.pointer==null)release(false)};
 holdBtn.onpointercancel=()=>{if(holding&&holding.pointer==null)resetAim()};
 holdBtn.oncontextmenu=e=>e.preventDefault();
 holdBtn.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)startAim(state.festival.team)}};
 holdBtn.onkeyup=e=>{if(holding&&[' ','Enter'].includes(e.key)){e.preventDefault();release(false)}};
 for(const [i,target] of targets.entries()){
  target.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();startAim(i,e)};
  target.onpointermove=e=>{if(holding?.pointer===e.pointerId)aimPoint(e)};
  target.onpointerup=e=>{if(holding?.pointer!==e.pointerId)return;aimPoint(e);release(false)};
  target.onpointercancel=e=>{if(holding?.pointer===e.pointerId)resetAim()};
  target.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)startAim(i)}};
  target.onkeyup=e=>{if(holding&&[' ','Enter'].includes(e.key)){e.preventDefault();release(false)}};
  target.onblur=()=>{if(holding&&!holding.pointer)resetAim()};
 }
 function click(e){const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-choice'))respond('answer',Number(b.dataset.choice),b);else if(b.dataset.act==='easy')release(true);else if(b.dataset.act==='qpop'){popSeen=sceneKey;b.closest('.qpop').remove()}else if(b.dataset.act==='expand'){if(focus){setFocus(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}else{setFocus(true);if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{})}}else if(b.dataset.act)respond(b.dataset.act,null,b)}
 function fsChange(){if(!document.fullscreenElement&&focus&&fsWas)setFocus(false);fsWas=!!document.fullscreenElement}
 let fsWas=!!document.fullscreenElement;document.addEventListener('fullscreenchange',fsChange);
 host.addEventListener('click',click);enterStadium(true);syncSoundButtons();
 function destroy(){disposed=true;removeEventListener('resize',alignRope);resetAim();clearTimeout(burstTimers[0]);clearTimeout(burstTimers[1]);for(const id of timeouts)clearTimeout(id);for(const a of animations)a.cancel();host.removeEventListener('click',click);document.removeEventListener('fullscreenchange',fsChange);document.body.classList.remove('rally-focus');enterStadium(false)}
 return {update,destroy};
}
