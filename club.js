import {configureCamera,stopCamera} from './flag-camera.js?v=mx73717x';
import {animals,animalId,animalSprite,poseShift} from './animals.js?v=mx73717x';
import {cue,blip,enterStadium,syncSoundButtons} from './stadium-sound.js?v=mx73717x';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const poses=['blue','white'], names=['청기','백기'];
let key='',seen='',draft=null,focused=false,masked=true,watch,ticker,hooks={},autoAt=0,fullSince=0,beeped='';
function exitFocus(){focused=false;document.body.classList.remove('club-focus');const b=document.querySelector('[data-expand]');if(b)b.textContent='광장 전체화면'}
export function leaveClub(){configureCamera(()=>null,()=>{});stopCamera();clearInterval(ticker);ticker=null;watch?.disconnect();if(focused&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});exitFocus()}
document.addEventListener('fullscreenchange',()=>{if(focused&&!document.fullscreenElement)exitFocus()});
document.addEventListener('keydown',e=>{if(focused&&e.key==='Escape')exitFocus()});
function visible(s){return s.phase==='reveal'||(s.teacher&&!masked)}
function choice(s,p,pending){
 if(s.phase==='open'&&s.mine?.name===p.name)return s.question?.ox?draft??s.mine.choice??pending?.choice:s.mine.choice??pending?.choice??draft;
 return visible(s)?p.choice:null;
}
// OX 달리기: 운동장 왼쪽이 O, 오른쪽이 X. 내 캐릭터는 방향키(또는 버튼)를 누르고 있는 동안 달린다.
const runKeys={ArrowLeft:[-1,0],a:[-1,0],A:[-1,0],ArrowRight:[1,0],d:[1,0],D:[1,0],ArrowUp:[0,-1],w:[0,-1],W:[0,-1],ArrowDown:[0,1],s:[0,1],S:[0,1]};
const held=new Set();
let myX=50,myY=75,runDir=0,runUp=0,runTo=null,runRaf=0,runLast=0,runKey='',cueMark='';
const zoneOf=x=>x<46?0:x>54?1:null;
// 다른 친구들이 설 자리: 구역 안에서 겹치지 않게 흩어 놓는다.
function slot(i,pick){const r=(i*37%100)/100;return [pick===0?7+r*33:pick===1?60+r*33:44+r*12,56+(i*53%100)/100*38]}
function oxSync(root,s,pending){
 const list=root.querySelector('.seats'),sig=s.code+'|'+s.index+'|'+s.people.map(p=>p.name+':'+p.animal).join('|');
 let field=list.querySelector('.oxrun');
 if(!field||field.dataset.sig!==sig){
  const size=s.people.length>24?'s':s.people.length>10?'m':'l';
  list.innerHTML='<div class="oxrun size-'+size+'"><div class="oxside o" data-zone="0"><b>O</b></div><div class="oxside x" data-zone="1"><b>X</b></div><i class="oxline"></i>'+s.people.map((p,i)=>'<div class="runner'+(p.name===s.mine?.name?' myself':'')+'" data-i="'+i+'"><div class="figurine"><img src="'+animalSprite(p.animal,'neutral')+'" draggable="false" alt="'+animals[animalId(p.animal)]+'"></div><span class="nametag" title="'+esc(p.name)+'">'+(p.name===s.mine?.name?'나 · ':'')+esc(p.name)+'</span></div>').join('')+'</div>';
  list.lastMarkup=null;field=list.firstChild;field.dataset.sig=sig;
  if(runKey!==s.code+':'+s.index){runKey=s.code+':'+s.index;const mine=s.mine?.choice,at=s.people.findIndex(p=>p.name===s.mine?.name);myX=mine===0?24:mine===1?76:50;myY=slot(Math.max(0,at),null)[1];runDir=runUp=0;runTo=null;held.clear()}
 }
 const reveal=s.phase==='reveal';
 field.dataset.win=reveal?s.correct:'';
 s.people.forEach((p,i)=>{
  const el=field.children[i+3],own=p.name===s.mine?.name,pick=choice(s,p,pending);let [x,y]=slot(i,pick);
  if(own){x=myX;y=myY}
  else{const before=parseFloat(el.style.left);if(!Number.isNaN(before)&&Math.abs(before-x)>.5){el.classList.toggle('left',x<before);el.classList.add('running');clearTimeout(el.stop);el.stop=setTimeout(()=>el.classList.remove('running'),750)}}
  el.style.left=x+'%';el.style.top=y+'%';el.style.zIndex=Math.round(y);
  el.classList.toggle('miss',p.right===false);el.classList.toggle('hit',p.right===true);
  const img=el.querySelector('img'),src=animalSprite(p.animal,p.right?'cheer':'neutral');if(img.getAttribute('src')!==src)img.src=src;
 });
}
function runLoop(now){
 const root=document.querySelector('.club'),s=root?.clubState,el=root?.querySelector('.runner.myself');
 const stop=()=>{runRaf=0;el?.classList.remove('running')};
 if(!el||s.teacher||s.phase!=='open'||root.querySelector('.qpop')){runDir=runUp=0;runTo=null;held.clear();stop();return}
 const dt=Math.min(.05,(now-runLast)/1000);runLast=now;
 let dir=runDir;
 if(!dir&&runTo!=null){if(Math.abs(runTo-myX)<1.2)runTo=null;else dir=Math.sign(runTo-myX)}
 if(!dir&&!runUp){stop();return}
 myX=Math.max(5,Math.min(95,myX+dir*48*dt));myY=Math.max(48,Math.min(96,myY+runUp*40*dt));
 el.style.left=myX+'%';el.style.top=myY+'%';el.style.zIndex=Math.round(myY);el.classList.add('running');if(dir)el.classList.toggle('left',dir<0);
 const zone=zoneOf(myX);
 if(zone!=null&&zone!==(draft??s.mine.choice)){draft=zone;hooks.submit(zone)}
 runRaf=requestAnimationFrame(runLoop);
}
// dir: -1 왼쪽, 1 오른쪽, 0 멈춤. to: 그 지점까지 알아서 달려가기.
function run(dir,to=null,up=0){
 const s=document.querySelector('.club')?.clubState;
 if(!s||s.teacher||s.phase!=='open'||!s.question?.ox)return;
 runDir=dir;runUp=up;runTo=to;
 if((dir||up||to!=null)&&!runRaf){runLast=performance.now();runRaf=requestAnimationFrame(runLoop)}
}
// 누르고 있는 방향키를 모아 가로·세로 방향을 정한다(대각선도 된다).
function steer(){let x=0,y=0;for(const k of held){x+=runKeys[k][0];y+=runKeys[k][1]}run(Math.sign(x),null,Math.sign(y))}
document.addEventListener('keyup',e=>{if(held.delete(e.key))steer()});window.addEventListener('blur',()=>{held.clear();run(0)});
function people(s,pending){
 if(!s.people.length)return '<div class="emptyclub"><b>친구들을 기다리는 중</b><br>반 코드 '+esc(s.code)+'</div>';
 return s.people.map(p=>{
   const pick=choice(s,p,pending),own=p.name===s.mine?.name,answered=Number.isInteger(pick),quiz=s.question?.quiz;
   const pose=answered&&!quiz?poses[pick]:'neutral',badge=answered?(quiz?(pick+1)+'번':names[pick]):p.submitted?'제출':'';
   const interactive=own&&!quiz&&s.phase==='open'&&s.mine.choice==null&&!pending;
   return '<div class="clubmate '+(own?'myself':'')+(p.right===false?' miss':'')+'"><div class="figurine">'+(p.streak>1?'<i class="streak">연속 '+p.streak+'</i>':'')+'<img src="'+animalSprite(p.animal,pose)+'" style="translate:'+poseShift(p.animal,pose)+'% 0" draggable="false" alt="'+animals[animalId(p.animal)]+'">'+(interactive?'<button data-hand="1" aria-label="왼손 백기 · 불리"></button><button data-hand="0" aria-label="오른손 청기 · 유리"></button>':'')+'</div><span class="nametag" title="'+esc(p.name)+'">'+(own?'나 · ':'')+esc(p.name)+(badge?' <b>'+badge+'</b>':'')+'</span></div>';
 }).join('');
}
function footer(s,pending){
 const open=s.phase==='open',lobby=s.phase==='lobby';
 if(s.teacher)return '<div class="clubfoot"><b data-tally></b><div class="clubbtns">'+(open?'<button data-mask></button>':'')+(lobby?'<small>오른쪽에서 종목을 고르고 시작하기를 눌러 줘.</small>':'<button class="gold" data-next>'+(open?'마감하고 정답 공개':s.index===s.flags-1?'OX 달리기 시작':s.index===s.length-1?'최종 결과 보기':'다음 문제')+'</button>')+'</div></div>';
 if(lobby)return '<div class="clubfoot">선생님이 시작하면 첫 번째 사연이 열려.</div>';
 if(!open)return '<div class="clubfoot"><b>내 응답 · '+esc(s.mine.choice==null?'미제출':s.question.options[s.mine.choice])+'</b>'+(s.practice?'<button class="gold" data-next>다음으로</button>':'')+'</div>';
 if(s.question.ox)return '<div class="clubfoot oxbar"><button data-ox="-1" class="bluehand">← O 로 달리기</button><small>버튼이나 운동장을 <b>한 번만 누르면</b> 달려가! (키보드는 방향키)<br>'+(s.deadline?'시간이 끝날 때':'선생님이 마감할 때')+' 서 있는 쪽이 내 답이야.</small><button data-ox="1" class="whitehand">X 로 달리기 →</button></div>';
 if(pending||s.mine.choice!=null)return '<div class="clubfoot">'+(pending?'답을 기기에 보관했어. 다시 연결 중이야.':'제출 완료 · '+esc(s.question.options[s.mine.choice]))+'</div>';
 if(s.question.quiz)return '<div class="clubfoot quizchoices">'+s.question.options.map((o,i)=>'<button data-option="'+i+'">'+['①','②','③','④'][i]+' '+esc(o)+'</button>').join('')+'</div>';
 return '<div class="clubfoot handbar"><button data-hand="1" class="whitehand"><small>왼손 · 백기</small><b>불리해</b></button><button data-hand="0" class="bluehand"><small>오른손 · 청기</small><b>유리해</b></button></div>';
}
// 새 문제 팝업. 역할이 있는 라운드는 '당신은 ○○입니다.'를 먼저 보여 주고, 다음 화면에서 상황을 보여 준다.
function popup(s){
 const q=s.question,[label,who]=q.who.split(' · '),role=who?.replace(/^나는 /,'');
 const go='<button class="gold" data-qpop>'+(q.ox?'확인했어, 달리기 준비!':q.quiz?'확인했어, 답 고르기':'확인했어, 깃발 들기')+'</button>';
 if(!role)return '<div class="qpop"><div class="qpop-card"><small>'+esc(label)+'</small><p>'+esc(q.text)+'</p>'+go+'</div></div>';
 return '<div class="qpop"><div class="qpop-card" data-step="role"><small>'+esc(label)+'</small><p class="qpop-role">당신은<br><strong>'+esc(role)+'</strong>입니다.</p><button class="gold" data-qnext>상황 보기 →</button></div>'+
  '<div class="qpop-card" data-step="case" hidden><small>'+esc(label)+' · '+esc(role)+'</small><p>'+esc(q.text)+'</p>'+go+'</div></div>';
}
// 역할이 있는 라운드: 문제 띠에 '나는 ○○' 을 크게, 라운드가 열리면 역할 카드가 3초쯤 떴다가 저절로 사라진다(눌러서 닫지 않아도 돼서 카메라 손들기를 막지 않는다).
let splashKey='';
function roleParts(who){const [label,...rest]=String(who||'').split(' · '),role=rest.join(' · ');return /^나는 /.test(role)?{label,role:role.replace(/^나는 /,'')}:null}
function roleLine(who){const r=roleParts(who);return r?'<div class="clubrole"><small>'+esc(r.label)+'</small><strong>나는 '+esc(r.role)+'</strong></div>':'<b>'+esc(who)+'</b>'}
function roleSplash(s){
 const r=s.question&&!s.question.quiz&&s.phase==='open'&&roleParts(s.question.who),k=s.code+'/'+s.index;
 if(!r||splashKey===k)return '';
 splashKey=k;
 return '<div class="rolesplash" aria-hidden="true"><div><small>'+esc(r.label)+'</small><p>당신은</p><strong>'+esc(r.role)+'</strong><p>입니다</p></div></div>';
}
// 정답 공개 뒤 속보: 이번 문제 정답자, 맞힌 개수 순위(교사 화면, 학생은 순위 공개를 켰을 때만), 연속 정답.
function flash(s){
 const right=s.people.filter(p=>p.right),streak=s.people.filter(p=>p.streak>1).sort((a,b)=>b.streak-a.streak).slice(0,5),top=(s.results||[]).filter(r=>r.correct>0&&r.rank<=3).slice(0,5);
 const row=(label,body)=>'<div><b>'+label+'</b><span>'+body+'</span></div>';
 return '<div class="flash"><strong>속보</strong>'+row('정답자 '+right.length+' / '+s.count+'명',s.question?.ox&&!document.body.classList.contains('ox-names')?'<i>잘했어!</i>':right.length?right.map(p=>'<i>'+esc(p.name)+'</i>').join(''):'아직 없어')+
  (top.length?row('맞힌 개수 순위',top.map(r=>'<i class="rank">'+r.rank+'위 '+esc(r.name)+' · '+r.correct+'개</i>').join('')):'')+
  (streak.length?row('연속 정답',streak.map(p=>'<i class="fire">'+esc(p.name)+' · '+p.streak+'연속</i>').join('')):'')+'</div>';
}
export function clubCard(s,pending){
 if(key!==s.code+'/'+s.index){draft=null;key=s.code+'/'+s.index}
 const flag=!s.question?.quiz;return '<section class="club'+(flag?' flag-stadium':'')+'"><div class="clubhead"><b>'+esc(s.label)+' 운동장</b><span class="timer" data-timer hidden></span><span data-count></span>'+(flag&&!s.teacher?'<button data-camera-setup>카메라 켜기</button>':'')+(s.teacher?'<button data-qr>학생 QR</button>':'')+'<button data-soundbtn></button><button data-expand>'+(focused?'전체화면 닫기':'광장 전체화면')+'</button></div>'+
 (s.question?'<div class="clubq">'+roleLine(s.question.who)+'<p>'+esc(s.question.text)+'</p>'+'<i class="timebar" data-timebar hidden></i></div>':'')+
 '<div class="clubstage"><div class="seats"></div><b class="bigcount" data-big hidden></b>'+roleSplash(s)+(s.question?.quiz&&!s.teacher&&s.phase==='open'&&s.mine?.choice==null&&!pending&&seen!==key?popup(s):'')+'</div>'+footer(s,pending)+
 (s.phase==='reveal'&&s.correct!=null?'<div class="clubreason"><b>정답 · '+esc(s.question.options[s.correct])+'</b> '+esc(s.why)+'</div>'+flash(s):'')+'</section>';
}
function layout(list){
 const count=list.children.length,w=list.clientWidth,h=list.clientHeight;if(!w||!h||!count)return;
 let best=0,cols=1;for(let n=1;n<=count;n++){const height=h/Math.ceil(count/n);const side=Math.min(w/n,height-18);if(side>best){best=side;cols=n}}
 list.style.setProperty('--cols',cols);list.style.setProperty('--rows',Math.ceil(count/cols));list.style.setProperty('--charsize',Math.max(15,Math.min(320,best))+'px');list.style.setProperty('--label',count>60?'10px':count>32?'12px':'14px');
}
export function refreshClub(s,pending=null){
 const root=document.querySelector('.club');if(!root)return;
 root.clubState=s;root.clubPending=pending;
 const list=root.querySelector('.seats');
 if(s.question?.ox&&s.people.length)oxSync(root,s,pending);
 else{const body=people(s,pending);if(list.lastMarkup!==body){list.innerHTML=body;list.lastMarkup=body}layout(list)}
 root.querySelector('[data-count]').textContent=s.phase==='lobby'?s.count+'명 입장':s.submitted+' / '+s.count+'명 제출';
 const tally=root.querySelector('[data-tally]');if(tally){tally.textContent=s.phase==='lobby'?'반 코드 '+s.code:visible(s)?s.question.options.map((x,i)=>(s.question.ox?x:s.question.quiz?(i+1)+'번':names[i])+' '+s.people.filter(p=>p.choice===i).length+'명').join('　·　'):'제출 여부만 표시';}
 const mask=root.querySelector('[data-mask]');if(mask)mask.textContent=masked?'제출 깃발 보기':'투사용 깃발 가리기';
 const send=root.querySelector('[data-submit]');if(send){send.disabled=draft==null;const picked=root.querySelector('[data-picked]');picked.textContent=draft==null?'① 손을 눌러 깃발 들기':names[draft]+' 들었어 · ② 제출을 눌러야 끝나!';picked.classList.toggle('ready',draft!=null);root.querySelectorAll('.handbar [data-hand]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.hand)===draft)))}
}
function tick(){
 const root=document.querySelector('.club'),s=root?.clubState;
 if(!s){clearInterval(ticker);ticker=null;return}
 if(s.question?.ox&&!s.teacher&&s.phase==='open'&&draft!=null&&draft!==s.mine.choice&&Date.now()-autoAt>700){autoAt=Date.now();hooks.submit(draft)}
 const el=root.querySelector('[data-timer]'),bar=root.querySelector('[data-timebar]'),big=root.querySelector('[data-big]'),on=s.phase==='open'&&s.deadline&&hooks.clock;
 el.hidden=!on;if(bar)bar.hidden=!on;if(!on){big.hidden=true;return}
 const left=s.deadline-hooks.clock(),now=Date.now();
 el.textContent=left>0?Math.ceil(left/1000)+'초':'시간 끝';el.classList.toggle('hurry',left<=5000);
 const sec=Math.ceil(left/1000);big.hidden=left<=-1200;big.textContent=left>0?sec:'끝!';big.classList.toggle('hurry',left<=5000);
 if(sec<=5&&sec>=0&&beeped!==key+'/'+sec){beeped=key+'/'+sec;blip(sec===0)}
 if(bar)bar.style.width=Math.max(0,Math.min(100,left/(s.limit*10)))+'%';
 if(now-autoAt<2000)return;
 if(s.teacher){
  const full=s.count>0&&s.submitted>=s.count;fullSince=full?fullSince||now:0;
  if(left<=-1200||(full&&now-fullSince>1200)){autoAt=now;hooks.next()}
 }else if(left<=0&&s.mine?.choice==null&&!root.clubPending&&draft!=null){autoAt=now;hooks.submit(draft)}
}
export function bindClub(s,{pending=null,submit,next,clock}){
 hooks={submit,next,clock};
 configureCamera(()=>{
  const el=document.querySelector('.club'),st=el?.clubState;
  if(!st||st.teacher||st.question?.quiz)return null;
  return {key:st.code+'/'+st.index,open:st.phase==='open'&&!el.clubPending&&(!st.deadline||!hooks.clock||hooks.clock()<=st.deadline),locked:st.mine?.choice!=null||!!el.clubPending};
 },choice=>hooks.submit(choice));fullSince=0;if(!ticker)ticker=setInterval(tick,250);enterStadium(true);syncSoundButtons();
 // 효과음(소리를 켠 기기만): 새 문제 휘슬, 정답 공개
 const mark=s.code+':'+s.index+':'+s.phase;
 if(cueMark&&cueMark!==mark&&!s.practice){if(s.phase==='open')cue('whistle');else if(s.phase==='reveal')cue(s.teacher?'burst':s.mine?.choice===s.correct?'perfect':'launch')}
 cueMark=mark;
 const root=document.querySelector('.club');if(!root)return;refreshClub(s,pending);const list=root.querySelector('.seats');
 if(s.mine&&!s.teacher)for(const pose of ['neutral',...poses])new Image().src=animalSprite(s.mine.animal,pose);
watch?.disconnect();watch=new ResizeObserver(()=>layout(list));watch.observe(list);
 // 달리기 버튼은 누르고 있는 동안 달린다.
 root.onpointerdown=e=>{const b=e.target.closest('[data-ox]');if(b){e.preventDefault();run(0,Number(b.dataset.ox)<0?24:76)}};
 root.onclick=async e=>{const b=e.target.closest('button');
 if(!b){const zone=e.target.closest('[data-zone]');if(zone)run(0,zone.dataset.zone==='0'?24:76);return}
 if(b.disabled||b.dataset.ox!=null)return;
const s=root.clubState,pending=root.clubPending;
 if(b.hasAttribute('data-qnext')){const box=b.closest('.qpop');box.querySelector('[data-step=role]').hidden=true;box.querySelector('[data-step=case]').hidden=false;return}
 if(b.hasAttribute('data-qpop')){seen=key;b.closest('.qpop').remove();return}
 if(b.hasAttribute('data-expand')){
  if(focused){exitFocus();if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});return}
  focused=true;document.body.classList.add('club-focus');b.textContent='전체화면 닫기';if(!document.fullscreenElement)try{await document.documentElement.requestFullscreen()}catch{}return
 }
 if(b.hasAttribute('data-mask')){masked=!masked;refreshClub(s,pending);return}
 if(b.hasAttribute('data-next')){next(b);return}
 if(s.teacher||s.phase!=='open'||s.mine.choice!=null||pending)return;
 if(b.dataset.hand!=null){submit(Number(b.dataset.hand),b);}
 else if(b.hasAttribute('data-submit')&&draft!=null)submit(draft,b);
 else if(b.dataset.option!=null)submit(Number(b.dataset.option),b);
 };
}

document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 const root=document.querySelector('.club'),s=root?.clubState;
 if(!s||s.teacher||s.phase!=='open')return;
 const pop=root.querySelector('.qpop-card:not([hidden]) button');if(pop){if(e.key==='Enter'){e.preventDefault();pop.click()}return}
 if(s.question.ox){if(runKeys[e.key]){e.preventDefault();held.add(e.key);steer()}return}
 if(s.mine?.choice!=null||root.clubPending)return;
 const i=Number(e.key)-1;
 const b=s.question.quiz?(Number.isInteger(i)&&i>=0?root.querySelector('[data-option="'+i+'"]'):null):
 e.key==='1'||e.key==='2'?root.querySelector('.handbar [data-hand="'+i+'"]'):e.key==='Enter'&&!e.target.closest?.('button,a')?root.querySelector('[data-submit]'):null;
 if(b&&!b.disabled){e.preventDefault();b.click()}
});
