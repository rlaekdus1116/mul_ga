import {animals,animalId,animalSprite,poseShift} from './animals.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const poses=['blue','white'], names=['청기','백기'];
let key='',seen='',draft=null,focused=false,masked=true,watch,ticker,hooks={},autoAt=0,fullSince=0;
function exitFocus(){focused=false;document.body.classList.remove('club-focus');const b=document.querySelector('[data-expand]');if(b)b.textContent='광장 전체화면'}
export function leaveClub(){clearInterval(ticker);ticker=null;watch?.disconnect();if(focused&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});exitFocus()}
document.addEventListener('fullscreenchange',()=>{if(focused&&!document.fullscreenElement)exitFocus()});
document.addEventListener('keydown',e=>{if(focused&&e.key==='Escape')exitFocus()});
function visible(s){return s.phase==='reveal'||(s.teacher&&!masked)}
function choice(s,p,pending){
 if(s.phase==='open'&&s.mine?.name===p.name)return s.question?.ox?draft??s.mine.choice??pending?.choice:s.mine.choice??pending?.choice??draft;
 return visible(s)?p.choice:null;
}
// OX 달리기: O 구역 · 가운데 · X 구역에 캐릭터를 세운다.
function oxField(s,pending){
 const zones=[[],[],[]],win=s.phase==='reveal'?s.correct:null;
 for(const p of s.people){
  const pick=choice(s,p,pending),own=p.name===s.mine?.name;
  zones[pick===0?0:pick===1?2:1].push('<div class="clubmate '+(own?'myself':'')+(p.right===false?' miss':'')+'"><div class="figurine">'+(p.streak>1?'<i class="streak">연속 '+p.streak+'</i>':'')+'<img src="'+animalSprite(p.animal,p.right?'cheer':'neutral')+'" draggable="false" alt="'+animals[animalId(p.animal)]+'"></div><span class="nametag" title="'+esc(p.name)+'">'+(own?'나 · ':'')+esc(p.name)+'</span></div>');
 }
 const size=s.people.length>24?'s':s.people.length>10?'m':'l';
 return '<div class="oxfield size-'+size+'">'+[['O',0],['',null],['X',1]].map(([mark,i],k)=>'<div class="oxzone z'+k+(win!=null&&i!=null?(win===i?' win':' lose'):'')+'"'+(i!=null?' data-zone="'+i+'"':'')+'>'+(mark?'<b class="oxmark">'+mark+'</b>':'<b class="oxmid">'+(win==null?'출발선':'미이동')+'</b>')+'<div class="oxrow">'+zones[k].join('')+'</div></div>').join('')+'</div>';
}
function oxRun(i){
 const root=document.querySelector('.club'),s=root?.clubState;
 if(!s||s.teacher||s.phase!=='open'||!s.question?.ox||root.querySelector('[data-qpop]'))return;
 if((draft??s.mine.choice)===i)return;
 draft=i;refreshClub(s,root.clubPending);hooks.submit(i);
}
function people(s,pending){
 if(s.question?.ox&&s.people.length)return oxField(s,pending);
 if(!s.people.length)return '<div class="emptyclub"><b>친구들을 기다리는 중</b><br>반 코드 '+esc(s.code)+'</div>';
 return s.people.map(p=>{
   const pick=choice(s,p,pending),own=p.name===s.mine?.name,answered=Number.isInteger(pick),quiz=s.question?.quiz;
   const pose=answered&&!quiz?poses[pick]:'neutral',badge=answered?(quiz?(pick+1)+'번':names[pick]):p.submitted?'제출':'';
   const interactive=own&&!quiz&&s.phase==='open'&&s.mine.choice==null&&!pending;
   return '<div class="clubmate '+(own?'myself':'')+(p.right===false?' miss':'')+'"><div class="figurine">'+(p.streak>1?'<i class="streak">연속 '+p.streak+'</i>':'')+'<img src="'+animalSprite(p.animal,pose)+'" style="translate:'+poseShift(p.animal,pose)+'% 0" draggable="false" alt="'+animals[animalId(p.animal)]+'">'+(interactive?'<button data-hand="0" aria-label="내 왼손 청기"></button><button data-hand="1" aria-label="내 오른손 백기"></button>':'')+'</div><span class="nametag" title="'+esc(p.name)+'">'+(own?'나 · ':'')+esc(p.name)+(badge?' <b>'+badge+'</b>':'')+'</span></div>';
 }).join('');
}
function footer(s,pending){
 const open=s.phase==='open',lobby=s.phase==='lobby';
 if(s.teacher)return '<div class="clubfoot"><b data-tally></b><div class="clubbtns">'+(open?'<button data-mask></button>':'')+'<button class="gold" data-next>'+(lobby?'깃발 게임 시작':open?'마감하고 정답 공개':s.index===s.flags-1?'OX 달리기 시작':s.index===s.length-1?'최종 결과 보기':'다음 문제')+'</button></div></div>';
 if(lobby)return '<div class="clubfoot">선생님이 시작하면 첫 번째 사연이 열려.</div>';
 if(!open)return '<div class="clubfoot"><b>내 응답 · '+esc(s.mine.choice==null?'미제출':s.question.options[s.mine.choice])+'</b>'+(s.practice?'<button class="gold" data-next>다음으로</button>':'')+'</div>';
 if(s.question.ox)return '<div class="clubfoot oxbar"><button data-ox="0" class="bluehand">← O 쪽으로</button><small>키보드 <b>← →</b> 로 달려가!<br>'+(s.deadline?'시간이 끝날 때':'선생님이 마감할 때')+' 서 있는 쪽이 내 답이야.</small><button data-ox="1" class="whitehand">X 쪽으로 →</button></div>';
 if(pending||s.mine.choice!=null)return '<div class="clubfoot">'+(pending?'답을 기기에 보관했어. 다시 연결 중이야.':'제출 완료 · '+esc(s.question.options[s.mine.choice]))+'</div>';
 if(s.question.quiz)return '<div class="clubfoot quizchoices">'+s.question.options.map((o,i)=>'<button data-option="'+i+'">'+['①','②','③','④'][i]+' '+esc(o)+'</button>').join('')+'</div>';
 return '<div class="clubfoot handbar"><button data-hand="0" class="bluehand"><b>왼손 청기</b> · 유리해</button><div><small data-picked></small><button class="gold" data-submit>깃발 제출</button></div><button data-hand="1" class="whitehand"><b>오른손 백기</b> · 불리해</button></div>';
}
// 새 문제 팝업. 역할이 있는 라운드는 '당신은 ○○입니다.'를 먼저 보여 주고, 다음 화면에서 상황을 보여 준다.
function popup(s){
 const q=s.question,[label,who]=q.who.split(' · '),role=who?.replace(/^나는 /,'');
 const go='<button class="gold" data-qpop>'+(q.ox?'확인했어, 달리기 준비!':q.quiz?'확인했어, 답 고르기':'확인했어, 깃발 들기')+'</button>';
 if(!role)return '<div class="qpop"><div class="qpop-card"><small>'+esc(label)+'</small><p>'+esc(q.text)+'</p>'+go+'</div></div>';
 return '<div class="qpop"><div class="qpop-card" data-step="role"><small>'+esc(label)+'</small><p class="qpop-role">당신은<br><strong>'+esc(role)+'</strong>입니다.</p><button class="gold" data-qnext>상황 보기 →</button></div>'+
  '<div class="qpop-card" data-step="case" hidden><small>'+esc(label)+' · '+esc(role)+'</small><p>'+esc(q.text)+'</p>'+go+'</div></div>';
}
export function clubCard(s,pending){
 if(key!==s.code+'/'+s.index){draft=null;key=s.code+'/'+s.index}
 return '<section class="club"><div class="clubhead"><b>'+esc(s.label)+' 운동장</b><span class="timer" data-timer hidden></span><span data-count></span>'+(s.teacher?'<button data-qr>학생 QR</button>':'')+'<button data-expand>'+(focused?'전체화면 닫기':'광장 전체화면')+'</button></div>'+
 (s.question?'<div class="clubq"><b>'+esc(s.question.who)+'</b><p>'+esc(s.question.text)+'</p>'+'<i class="timebar" data-timebar hidden></i></div>':'')+
 '<div class="clubstage"><div class="seats"></div>'+(s.question&&!s.teacher&&s.phase==='open'&&s.mine?.choice==null&&!pending&&seen!==key?popup(s):'')+'</div>'+footer(s,pending)+
 (s.phase==='reveal'&&s.correct!=null?'<div class="clubreason"><b>정답 · '+esc(s.question.options[s.correct])+'</b> '+esc(s.why)+'</div>':'')+'</section>';
}
function layout(list){
 const count=list.children.length,w=list.clientWidth,h=list.clientHeight;if(!w||!h||!count)return;
 let best=0,cols=1;for(let n=1;n<=count;n++){const height=h/Math.ceil(count/n);const side=Math.min(w/n,height-18);if(side>best){best=side;cols=n}}
 list.style.setProperty('--cols',cols);list.style.setProperty('--rows',Math.ceil(count/cols));list.style.setProperty('--charsize',Math.max(15,Math.min(320,best))+'px');list.style.setProperty('--label',count>60?'10px':count>32?'12px':'14px');
}
export function refreshClub(s,pending=null){
 const root=document.querySelector('.club');if(!root)return;
 root.clubState=s;root.clubPending=pending;
 const list=root.querySelector('.seats'),body=people(s,pending);if(list.lastMarkup!==body){list.innerHTML=body;list.lastMarkup=body}layout(list);
 root.querySelector('[data-count]').textContent=s.phase==='lobby'?s.count+'명 입장':s.submitted+' / '+s.count+'명 제출';
 const tally=root.querySelector('[data-tally]');if(tally){tally.textContent=s.phase==='lobby'?'반 코드 '+s.code:visible(s)?s.question.options.map((x,i)=>(s.question.ox?x:s.question.quiz?(i+1)+'번':names[i])+' '+s.people.filter(p=>p.choice===i).length+'명').join('　·　'):'제출 여부만 표시';}
 const mask=root.querySelector('[data-mask]');if(mask)mask.textContent=masked?'제출 깃발 보기':'투사용 깃발 가리기';
 const send=root.querySelector('[data-submit]');if(send){send.disabled=draft==null;const picked=root.querySelector('[data-picked]');picked.textContent=draft==null?'① 손을 눌러 깃발 들기':names[draft]+' 들었어 · ② 제출을 눌러야 끝나!';picked.classList.toggle('ready',draft!=null);root.querySelectorAll('.handbar [data-hand]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.hand)===draft)))}
}
function tick(){
 const root=document.querySelector('.club'),s=root?.clubState;
 if(!s){clearInterval(ticker);ticker=null;return}
 if(s.question?.ox&&!s.teacher&&s.phase==='open'&&draft!=null&&draft!==s.mine.choice&&Date.now()-autoAt>700){autoAt=Date.now();hooks.submit(draft)}
 const el=root.querySelector('[data-timer]'),bar=root.querySelector('[data-timebar]'),on=s.phase==='open'&&s.deadline&&hooks.clock;
 el.hidden=!on;if(bar)bar.hidden=!on;if(!on)return;
 const left=s.deadline-hooks.clock(),now=Date.now();
 el.textContent=left>0?Math.ceil(left/1000)+'초':'시간 끝';el.classList.toggle('hurry',left<=5000);
 if(bar)bar.style.width=Math.max(0,Math.min(100,left/(s.limit*10)))+'%';
 if(now-autoAt<2000)return;
 if(s.teacher){
  const full=s.count>0&&s.submitted>=s.count;fullSince=full?fullSince||now:0;
  if(left<=-1200||(full&&now-fullSince>1200)){autoAt=now;hooks.next()}
 }else if(left<=0&&s.mine?.choice==null&&!root.clubPending&&draft!=null){autoAt=now;hooks.submit(draft)}
}
export function bindClub(s,{pending=null,submit,next,clock}){
 hooks={submit,next,clock};fullSince=0;if(!ticker)ticker=setInterval(tick,250);
 const root=document.querySelector('.club');if(!root)return;refreshClub(s,pending);const list=root.querySelector('.seats');
 if(s.mine&&!s.teacher)for(const pose of ['neutral',...poses])new Image().src=animalSprite(s.mine.animal,pose);
watch?.disconnect();watch=new ResizeObserver(()=>layout(list));watch.observe(list);
 root.onclick=async e=>{const b=e.target.closest('button');
 if(!b){const zone=e.target.closest('[data-zone]');if(zone)oxRun(Number(zone.dataset.zone));return}
 if(b.disabled)return;if(b.dataset.ox!=null){oxRun(Number(b.dataset.ox));return}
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
 if(b.dataset.hand!=null){const i=Number(b.dataset.hand);draft=draft===i?null:i;refreshClub(s,pending);root.querySelector('.myself .figurine img')?.animate?.([{transform:'translateY(3%) scale(.96)'},{transform:'translateY(-2%) scale(1.02)',offset:.6},{transform:'none'}],{duration:240,easing:'ease-out'})}
 else if(b.hasAttribute('data-submit')&&draft!=null)submit(draft,b);
 else if(b.dataset.option!=null)submit(Number(b.dataset.option),b);
 };
}

document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 const root=document.querySelector('.club'),s=root?.clubState;
 if(!s||s.teacher||s.phase!=='open')return;
 const pop=root.querySelector('.qpop-card:not([hidden]) button');if(pop){if(e.key==='Enter'){e.preventDefault();pop.click()}return}
 if(s.question.ox){const to={ArrowLeft:0,a:0,A:0,ArrowRight:1,d:1,D:1}[e.key];if(to!=null){e.preventDefault();oxRun(to)}return}
 if(s.mine?.choice!=null||root.clubPending)return;
 const i=Number(e.key)-1;
 const b=s.question.quiz?(Number.isInteger(i)&&i>=0?root.querySelector('[data-option="'+i+'"]'):null):
 e.key==='1'||e.key==='2'?root.querySelector('.handbar [data-hand="'+i+'"]'):e.key==='Enter'&&!e.target.closest?.('button,a')?root.querySelector('[data-submit]'):null;
 if(b&&!b.disabled){e.preventDefault();b.click()}
});
