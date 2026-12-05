import {stopCamera} from './flag-camera.js?v=mxaesfs3';
import {call,pages,clock} from './backend.js?v=mxaesfs3';
import {createRally} from './rally.js?v=mxaesfs3';
import {createRelay} from './relay.js?v=mxaesfs3';
import {soloRace} from './solo.js?v=mxaesfs3';
import {stadiumSound,syncSoundButtons} from './stadium-sound.js?v=mxaesfs3';
import {studentEntry,teacherBanner} from './entry.js?v=mxaesfs3';
import {fieldCard,fieldRecords} from './field.js?v=mxaesfs3';
import {animals,animalId,animalSprite} from './animals.js?v=mxaesfs3';
import {clubCard,bindClub,refreshClub,leaveClub} from './club.js?v=mxaesfs3';
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dialog');
const icons={flag:'<path d="M5 21V3m0 2c5-5 9 4 15-1v11c-6 5-10-4-15 0"/>',sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2.5 2 2.5 6 0 8m3-11c4 4 4 10 0 14"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3zM17 9l5 6m0-6l-5 6"/>',full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',teacher:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v5m-4 0h8M7 11l3-3 3 2 4-4"/>',book:'<path d="M3 4c3-1 6-1 9 2 3-3 6-3 9-2v14c-3-1-6-1-9 2-3-3-6-3-9-2zM12 6v14"/>',pad:'<path d="M7 7h10c3 0 5 8 4 10-1 3-4 1-6-2H9c-2 3-5 5-6 2-1-2 1-10 4-10zM8 9v5m-2.5-2.5h5m5-1h.1m2 2h.1"/>',ticket:'<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 8v2m0 3v2"/>',play:'<path d="m8 4 12 8-12 8z"/>',check:'<path d="m4 12 5 5L20 6"/>',clip:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1"/><path d="m8 13 3 3 5-6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-8 16-8 16 0"/>',qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4h-6v-2"/>',home:'<path d="m3 11 9-8 9 8M5 10v11h14V10m-9 11v-7h4v7"/>',cup:'<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 5 1 7 5 7m9-7h4c0 5-1 7-5 7m-4 3v5m-5 1h10"/>'};
function ic(k){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(icons[k]||'')+'</svg>'}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function get(k,d=null){try{return JSON.parse(localStorage.getItem('mulga2:'+k))??d}catch{return d}}
function put(k,v){localStorage.setItem('mulga2:'+k,JSON.stringify(v))}
const key=()=>crypto.randomUUID();
const params=()=>new URLSearchParams(location.search);
let state=null,room='',token='',role='',mode='',snapshot='',epoch=0,busy=false,polling=false,timer,noticeTimer,practice=null,lastOnline=true;
let rally=null, rallyKey='', solo=null;
function leaveRally(){if(rally)rally.destroy();rally=null;rallyKey='';document.body.classList.remove('in-rally')}
function showRally(s,handler){
 const relay=s.festival?.kind==='relay',k=s.code+'/'+(s.solo?'solo':s.teacher?'teacher':'student')+(relay?'/relay':'');
 if(!rally||rallyKey!==k){
  leaveRally();document.body.classList.add('in-rally');
  app.innerHTML='<div class="rally-shell"></div>';
  rally=(relay?createRelay:createRally)(app.firstElementChild,handler);rallyKey=k;
 }
 rally.update(s);
}
function playSolo(){
 leaveClub();mode='solo';role='';nav();document.body.classList.remove('playing');
 solo=soloRace(get('soloRace1'),get('soloBest1',0),preferredAnimal(),v=>put('soloRace1',v),v=>put('soloBest1',v));
 const move=(kind,value)=>{
  if(kind==='exit'){if(pages.inPage)home();else location.href=pages.student;return}
  solo.move(kind,value);showRally(solo.view(),move);
 };
 showRally(solo.view(),move);
}
function toast(msg){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').hidden=true,3500)}
function modal(html){$('#modal').innerHTML=html;if(!dlg.open)dlg.showModal()}
$('.modal-close').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
function soundUI(){const on=get('sound',false);stadiumSound(on);queueMicrotask(syncSoundButtons);$('#sound').innerHTML=ic(on?'sound':'mute');$('#sound').setAttribute('aria-label',on?'소리 끄기':'음악과 효과음 켜기');$('#sound').setAttribute('aria-pressed',on)}
let ctx;
function beep(high=true){if(!get('sound',false))return;try{ctx||=new AudioContext();ctx.resume();let o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.frequency.value=high?660:330;g.gain.setValueAtTime(.055,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.18);o.start();o.stop(ctx.currentTime+.19)}catch{}}
$('#sound').onclick=()=>{put('sound',!get('sound',false));soundUI();beep()};soundUI();const fullButton = $('#full');
function syncFullButton(){
 const active=!!document.fullscreenElement||document.body.classList.contains('viewport-mode');
 fullButton.innerHTML=ic('full');fullButton.setAttribute('aria-pressed',String(active));
 fullButton.setAttribute('aria-label',active?'전체 화면 닫기':'전체 화면');
 fullButton.title=active?'전체 화면 닫기':'전체 화면';
}
function exitViewport(){document.body.classList.remove('viewport-mode');syncFullButton()}
fullButton.onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(document.body.classList.contains('viewport-mode')){exitViewport();return}
 try{
  if(!document.documentElement.requestFullscreen)throw Error();
  await document.documentElement.requestFullscreen();
 }catch{document.body.classList.add('viewport-mode')}
 syncFullButton();
};
document.addEventListener('fullscreenchange',syncFullButton);
document.addEventListener('keydown',event=>{if(event.key==='Escape')exitViewport()});
syncFullButton();
function go(query){location.href=pages.teacher+query}
function nav(){
 const t=mode==='teacherList'||role==='teacher';
 $('#roleLabel').textContent=t?'교사용':'학생용';
 $('.brand').href=t?pages.teacher:pages.student;
 $('#qr').hidden=!t;$('#qr').onclick=()=>qr(mode==='live'?room:'');
}
async function api(path,b,auth=token){return call(path,b,auth)}
const field=(id,label,ph,extra='')=>'<label class="field">'+label+'<input id="'+id+'" placeholder="'+ph+'" '+extra+'></label>';
const primary=(id,label,icon='')=>'<button class="primary" id="'+id+'">'+(icon?ic(icon):'')+label+'</button>';
const small=(id,label)=>'<button class="small" id="'+id+'">'+label+'</button>';
function animalPicker(selected){
 return '<fieldset class="animal-picker"><legend>내 동물 고르기</legend><div class="animal-options">'+Object.entries(animals).map(([id,label])=>
  '<label class="animal-option"><input type="radio" name="animal" value="'+id+'" '+(id===selected?'checked':'')+'><span><img src="'+animalSprite(id)+'" alt=""><b>'+label+'</b></span></label>'
 ).join('')+'</div></fieldset>';
}
function preferredAnimal(){return animalId(get('animal'))}
function home(){
 leaveRally();leaveClub();
 document.body.classList.remove('playing');mode='home';nav();let code=(params().get('room')||'').replace(/\D/g,'').slice(0,6);
 const register='<form id="join"><div class="registration-fields">'+field('code','반 코드','숫자 6자리','inputmode="numeric" autocomplete="off" required pattern="[0-9]{6}" maxlength="6" value="'+code+'"')+field('name','이름','내 이름','maxlength="18" autocomplete="off" required')+'</div>'+animalPicker(preferredAnimal())+primary('enter','우리 반 입장','flag')+'</form>';
 app.innerHTML=studentEntry({register,selected:preferredAnimal(),code,icon:ic,home:pages.student});
 if(pages.inPage)app.querySelectorAll('a[href*="play=arena"]').forEach(a=>a.onclick=e=>{e.preventDefault();playSolo()});
 $('#jumpRegister').onclick=()=>{$('#register').scrollIntoView({block:'center',behavior:'smooth'});$('#code').focus({preventScroll:true})};
 $('#join .animal-picker').onchange=e=>{
  const id=animalId(e.target.value);put('animal',id);
  $('.selected-player').src=animalSprite(id,'cheer');
 };
 $('#join').onsubmit=async e=>{e.preventDefault();const code=$('#code').value,name=$('#name').value.trim();if(!name)return toast('이름을 입력해 줘.');await task(async()=>{const stored=get('p'+code),id=stored?.token||key();put('p'+code,{token:id,name});let data=await api(code+'/join',{name,animal:preferredAnimal()},id);put('p'+code,{token:id,name:data.mine.name});launch(data,id,'student')},$('#enter'))};
 $('#practice').onclick=()=>task(()=>startPractice(),$('#practice'));
 $('#practiceFX').onclick=()=>task(()=>startPractice('exchange'),$('#practiceFX'));
}
async function task(fn,btn){if(busy)return;busy=true;epoch++;if(btn)btn.disabled=true;try{await fn()}catch(e){if(dlg.open){let a=$('.modal-error');if(!a){a=document.createElement('p');a.className='modal-error';$('#modal').append(a)}a.textContent=e.message}else toast(e.message)}finally{busy=false;if(btn)btn.disabled=false;if(mode==='live'&&role==='student'&&(get('pending'+room)||get('fieldPending'+room)||get('throwPending'+room)))renderLive()}}
function teacherList(){
 stopCamera();
 leaveRally();document.body.classList.remove('playing');mode='teacherList';nav();const history=get('history',[]),f=get('firebase',null);
 app.innerHTML='<section class="teacher-desk">' +teacherBanner()+ '<div class="desk-layout"><section class="panel counter-card"><div class="paper-heading"><span class="paper-icon">'+ic('ticket')+'</span><h2>새 수업방</h2></div><form id="createform" class="mainaction">'+field('label','수업 이름','예) 3학년 2반 · 물가','required maxlength="35"')+'<label class="field">청기백기 주제<select id="flagTopic"><option value="price">물가 · 누구에게 유리할까?</option><option value="exchange">환율 · 누구에게 유리할까?</option></select></label>'+primary('create','수업방 만들기','flag')+'</form>'+(pages.settings?'<details><summary>저장소 설정 · '+(f?'Firebase':'기본 서버')+'</summary><div class="setting"><p>설정은 새로 만드는 수업방에 적용돼. 기존 기록은 수업을 만든 저장소에서 계속 열 수 있어.</p><button class="small" id="fbconfig">Firebase 연결 설정</button></div></details>':'')+'</section><section class="panel ledger"><div class="paper-heading"><span class="paper-icon">'+ic('book')+'</span><h2>수업 기록부</h2><span class="room-count">'+history.length+'개</span></div><div class="roomlist">'+(history.length?history.map(r=>'<div class="roomrow"><div><b>'+esc(r.label)+'</b><div class="muted">'+esc(r.date)+' · '+esc(r.code)+'</div></div><button data-room="'+esc(r.code)+'" class="small">열기</button></div>').join(''):'<p class="empty">아직 개설한 수업이 없어.</p>')+'</div><div class="hr"></div>'+small('recover',ic('ticket')+' 교사용 키로 수업 열기')+'</section></div></section>';
 $('#createform').onsubmit=e=>{e.preventDefault();task(async()=>{let id=key();let d=await api('create',{label:$('#label').value.trim(),topic:$('#flagTopic').value,firebase:get('firebase')},id);remember(d,id);launch(d,id,'teacher')},$('#create'))};
 document.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>go('?teacher='+b.dataset.room));if($('#fbconfig'))$('#fbconfig').onclick=openFirebase;
 $('#recover').onclick=()=>{modal('<h2>교사용 키로 수업 열기</h2><form id="reco">'+field('rc','반 코드','숫자 6자리','required pattern="[0-9]{6}"')+field('rk','교사용 접근 키','수업방에서 보관한 키','required')+primary('restore','기록 열기')+'</form>');$('#reco').onsubmit=e=>{e.preventDefault();task(async()=>{const c=$('#rc').value.trim(),id=$('#rk').value.trim();if(!/^\d{6}$/.test(c))throw Error('반 코드 여섯 자리를 입력해 줘.');const d=await api(c+'/state',undefined,id);if(!d.teacher)throw Error('교사용 키를 확인해 줘.');remember(d,id);dlg.close();launch(d,id,'teacher')},$('#restore'))}};
}
async function openFirebase(){await task(async()=>{const d=await api('rules'),f=get('firebase',{});modal('<h2>Firebase 연결 설정</h2><div class="setting"><ol><li>Firebase 프로젝트에서 Authentication의 익명 로그인을 켜.</li><li>Realtime Database를 만들고 아래 flagClasses 규칙을 기존 rules 안에 추가해. 이 경로의 상위 읽기·쓰기도 비공개로 설정해.</li><li>웹 API 키와 데이터베이스 URL을 입력해. 새 수업방을 만들 때 연결을 확인해.</li></ol><details><summary>전용 경로 규칙 보기</summary><pre>'+esc(d.rules)+'</pre></details></div><form id="fset" class="mainaction">'+field('url','Realtime Database URL','https://…firebasedatabase.app','type="url" required')+field('akey','웹 API 키','프로젝트 설정에 있는 웹 API 키','required')+primary('savefb','새 수업방에 적용')+'</form><div class="actions">'+small('defaultdb','기본 서버 사용')+'</div>');$('#url').value=f?.url||'';$('#akey').value=f?.apiKey||'';$('#fset').onsubmit=e=>{e.preventDefault();put('firebase',{url:$('#url').value.trim(),apiKey:$('#akey').value.trim()});dlg.close();teacherList()};$('#defaultdb').onclick=()=>{put('firebase',null);dlg.close();teacherList()}})}
function remember(d,id){put('t'+d.code,id);let h=get('history',[]);if(!h.some(r=>r.code===d.code))put('history',[{code:d.code,label:d.label,date:new Date().toLocaleDateString('ko-KR')},...h]);}
function launch(d,id,r){mode='live';state=d;token=id;role=r;room=d.code;history.replaceState(null,'',(r==='teacher'?pages.teacher+'?teacher=':pages.student+'?room=')+room);snapshot=JSON.stringify(d);nav();renderLive();clearInterval(timer);timer=setInterval(poll,1200);if(r==='student')queueMicrotask(poll)}
async function poll(){if(mode!=='live'||busy||polling||document.hidden)return;let version=epoch;polling=true;try{let d=await api(room+'/state');const pending=role==='student'?get('pending'+room):null;
 const queued=role==='student'?get('fieldPending'+room):null;
 if(queued&&version===epoch&&!busy){
  const f=d.festival;
  if(f?.active&&f.phase==='open'&&f.index===queued.round&&f.choice==null)d=await api(room+'/fieldAnswer',queued);
  put('fieldPending'+room,null);
 }
 const toss=role==='student'?get('throwPending'+room):null;
 if(toss&&version===epoch&&!busy){
  const f=d.festival;
  if(f?.active&&f.phase==='reveal'&&f.index===toss.round&&!f.shot&&f.choice===f.correct)d=await api(room+'/fieldThrow',toss);
  if(version===epoch&&!busy)put('throwPending'+room,null);
 }
 if(pending&&!d.festival?.active&&version===epoch&&!busy){
   if(d.phase==='open'&&d.index===pending.index&&d.mine.choice==null){
     d=await api(room+'/answer',pending);
   }
   if(d.mine.choice!=null||d.phase!=='open'||d.index!==pending.index)put('pending'+room,null);
 }
 if(version!==epoch||busy)return;if(!lastOnline){lastOnline=true;toast('다시 연결됐어. 저장한 기록을 불러왔어.')}let s=JSON.stringify(d);if(snapshot!==s){
 const sameStudentScene=!d.festival?.active&&!state?.festival?.active&&!d.teacher&&state&&state.index===d.index&&state.phase===d.phase&&['open','reveal'].includes(d.phase)&&state.show===d.show&&(state.mine?.choice===d.mine?.choice||d.question?.ox)&&state.mine?.name===d.mine?.name;
 // 교사 화면: 같은 문항 안에서 학생 제출·이동만 바뀌면 화면 전체를 다시 그리지 않는다.
 const sameTeacherScene=d.teacher&&state&&!d.festival?.active&&!state.festival?.active&&state.index===d.index&&state.phase===d.phase&&d.phase!=='end'&&state.show===d.show&&state.limit===d.limit&&state.label===d.label&&JSON.stringify(state.reach)===JSON.stringify(d.reach)&&!!state.festival===!!d.festival;
 snapshot=s;state=d;
 if(sameTeacherScene){refreshClub(d,null);$('#joined').textContent=d.count+'명 입장';if($('#answered'))$('#answered').textContent=d.submitted+' / '+d.count+'명';$('#roster').innerHTML=rosterChips(d);if(d.show)$('#liverank').innerHTML=rankWidget(d.results);if(dlg.open&&$('#manage-list'))manageStudents();}
 else if(sameStudentScene){refreshClub(d,get('pending'+room));const board=document.querySelector('.world-ranks');if(board&&d.show)board.innerHTML=rankWidget(d.results||[]);}
 else renderLive();
 }}catch(e){if(e?.status===403&&role==='student'){put('p'+room,null);clearInterval(timer);if(dlg.open)dlg.close();home();toast('이 기기의 입장이 해제됐어. 이름을 넣고 다시 입장해 줘.')}else if(lastOnline){lastOnline=false;toast('재연결 중이야. 이 화면에서 잠시 기다려 줘.')}}finally{polling=false}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});window.addEventListener('online',poll);
async function action(a,b,btn){return task(async()=>{if(a==='answer')put('pending'+room,{index:state.index,choice:b.choice});const d=await api(room+'/'+a,{phase:state.phase,index:state.index,...b});if(a==='answer')put('pending'+room,null);const soft=a==='answer'&&d.question?.ox&&d.phase==='open'&&d.index===state.index&&document.querySelector('.oxrun');state=d;snapshot=JSON.stringify(d);if(soft)refreshClub(d,null);else renderLive();if(a==='answer')beep()},btn)}
function rosterChips(s){return s.people.map(p=>'<span class="person '+(p.submitted?'yes':'')+'">'+esc(p.name)+(p.submitted?' ✓':'')+'</span>').join('')||'<p class="empty">아직 입장한 학생이 없어.</p>'}
// 교사 수업 결과: 많이 틀린 문제 TOP 3. 누르면 크게 띄워서 다시 설명한다.
function hardList(list){
 return '<section class="panel hardlist"><div class="row between"><h2>많이 틀린 문제 TOP 3</h2><span class="note">눌러서 크게 띄우고 다시 설명해 봐</span></div>'+list.map((h,i)=>{const pct=Math.round(h.wrong/h.answered*100);
  return '<button class="hardcard" data-hard="'+i+'"><b class="hardrank">'+(i+1)+'</b><div><small>'+esc(h.q)+'</small><p>'+esc(h.text)+'</p><div class="hardbar"><i style="width:'+pct+'%"></i></div><span>틀린 비율 '+pct+'% ('+h.wrong+' / '+h.answered+'명) · 정답 '+esc(h.options[h.answer])+'</span></div></button>'}).join('')+'</section>';
}
function showHard(h){
 modal('<div class="hardbig"><small>'+esc(h.q)+'</small><h2>'+esc(h.text)+'</h2><ol>'+h.options.map((o,i)=>'<li class="'+(i===h.answer?'right':'')+'">'+esc(o)+(i===h.answer?' <b>정답</b>':'')+'</li>').join('')+'</ol><p class="why">'+esc(h.why)+'</p></div><div class="actions">'+small('closehard','닫기')+'</div>');
 $('#closehard').onclick=()=>dlg.close();
}
let picked=null,retry=null,squads=4; // squads: 계주 팀 수
// 학생 결과 화면
function finale(s){
 const m=s.mine,st=m.stats,list=s.review||[],missed=list.filter(r=>!r.correct);
 const card=r=>'<article class="review-card '+(r.correct?'ok':'no')+'"><b class="mark">'+(r.correct?'O':'X')+'</b><div><small>'+esc(r.q)+'</small><p>'+esc(r.text)+'</p><p class="mine">내 답 · '+(r.choice==null?'못 냈어':esc(r.options[r.choice]))+(r.correct?'':'　→　정답 · '+esc(r.options[r.answer]))+'</p><p class="why">'+esc(r.why)+'</p></div></article>';
 return '<section class="finale"><div class="finale-hero"><img src="'+animalSprite(m.animal,'cheer')+'" alt=""><div><small>'+esc(s.label)+'</small><h2>'+esc(m.name)+', 수고했어!</h2><p class="finale-score"><b>'+st.score.toLocaleString()+'</b>점</p></div></div>'+
  '<div class="finale-stats">'+[['맞힌 문제',st.correct+' / '+list.length],['정확도',st.accuracy+'%'],['OX 달리기',st.quizCorrect+' / '+st.quizTotal]].map(([l,v])=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
  (missed.length?'<button class="primary finale-retry" id="retry">'+ic('play')+'틀린 문제 '+missed.length+'개 다시 풀기</button>':list.length?'<p class="finale-perfect">틀린 문제가 하나도 없어. 완벽해!</p>':'')+
  '<details class="finale-list"'+(missed.length?'':' open')+'><summary>내 답과 해설 다시 보기 ('+list.length+'문제)</summary>'+list.map(card).join('')+'</details>'+scoreNote+'</section>';
}
// 틀린 문제 다시 풀기: 이 기기에서만 연습하고 점수에는 반영하지 않는다.
function renderRetry(){
 const r=retry,q=r.list[r.i],done=r.i>=r.list.length;
 if(done){
  app.innerHTML='<div class="student"><section class="finale retry"><div class="finale-hero"><img src="'+animalSprite(state.mine.animal,r.right===r.list.length?'cheer':'neutral')+'" alt=""><div><small>다시 풀기 끝</small><h2>'+r.list.length+'문제 중 '+r.right+'문제를 맞혔어!</h2><p>'+(r.right===r.list.length?'이제 다 알겠다!':'헷갈린 문제는 해설을 한 번 더 읽어 봐.')+'</p></div></div><div class="actions">'+(r.right<r.list.length?primary('again','한 번 더 풀기','play'):'')+small('back','내 결과로 돌아가기')+'</div></section></div>';
  if($('#again'))$('#again').onclick=()=>{retry={list:r.list,i:0,right:0,picked:null};renderRetry()};
  $('#back').onclick=()=>{retry=null;renderLive()};return;
 }
 const answered=r.picked!=null,ok=r.picked===q.answer;
 app.innerHTML='<div class="student"><section class="finale retry"><div class="row between"><b class="retry-step">다시 풀기 '+(r.i+1)+' / '+r.list.length+'</b>'+small('back','그만하기')+'</div><div class="retry-q"><small>'+esc(q.q)+'</small><p>'+esc(q.text)+'</p></div>'+
  '<div class="retry-options">'+q.options.map((o,i)=>'<button data-retry="'+i+'"'+(answered?' disabled':'')+' class="'+(answered?(i===q.answer?'right':i===r.picked?'wrong':''):'')+'">'+esc(o)+'</button>').join('')+'</div>'+
  (answered?'<div class="retry-result '+(ok?'ok':'no')+'"><b>'+(ok?'정답이야!':'아쉬워. 정답은 '+esc(q.options[q.answer])+'.')+'</b><p>'+esc(q.why)+'</p></div>'+primary('retryNext',r.i+1<r.list.length?'다음 문제':'결과 보기','play'):'')+'</section></div>';
 $('#back').onclick=()=>{retry=null;renderLive()};
 app.querySelectorAll('[data-retry]').forEach(b=>b.onclick=()=>{r.picked=Number(b.dataset.retry);if(r.picked===q.answer)r.right++;beep(r.picked===q.answer);renderRetry()});
 if($('#retryNext'))$('#retryNext').onclick=()=>{r.i++;r.picked=null;renderRetry()};
}
function gameTitle(s){return s.phase==='end'?'수업 결과':s.phase==='lobby'?'수업 대기실':(s.index<s.flags?'청기백기 '+(s.index+1)+' / '+s.flags:'OX 달리기 '+(s.index-s.flags+1)+' / '+(s.length-s.flags))}
function rankWidget(rows){return '<section class="panel results-sheet"><h2>'+ic('cup')+' 실시간 순위</h2><div class="ranklist">'+(rows.length?rows.map(p=>'<div class="rankrow"><span><b>'+p.rank+'위</b>　'+esc(p.name)+'</span><b>'+p.score.toLocaleString()+'점</b></div>').join(''):'<p class="empty">학생이 입장하면 순위가 표시돼.</p>')+'</div></section>'}
function resultTable(rows){return '<div class="tablewrap"><table><thead><tr>'+['순위','이름','점수','정답/제출','정확도','OX 정답 평균 시간','OX 정답/제출'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+[r.rank,esc(r.name),r.score,r.correct+'/'+r.total,r.accuracy+'%',r.ms==null?'—':(r.ms/1000).toFixed(1)+'초',r.quizCorrect+'/'+r.quizTotal].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
const scoreNote='<details><summary>점수 계산 방법</summary><p class="note">정답마다 1,000점이야. OX 달리기는 속도 점수 0~20점을 더해(문제를 연 뒤 1초마다 1점 줄어). 청기백기는 카메라 인식 시간이 기기마다 달라서 속도를 안 따져. 정확도는 정답 수 ÷ 제출 수이고 최대 50점으로 반영해. 오답과 미제출은 문항 점수가 없어. 점수가 같으면 정답 수, 정확도, OX 정답 평균 시간 순으로 비교해.</p></details>';
function renderLive(){document.body.classList.toggle('ox-names',!!state?.teacher&&get('oxNames',false));retry=null;const s=state,t=s.teacher,open=s.phase==='open',reveal=s.phase==='reveal',end=s.phase==='end';
 document.body.classList.toggle('playing',!t&&(open||reveal));
 const pending=!t&&open&&s.mine.choice==null?get('pending'+room):null;
 let top='<div class="titlebar"><div class="row between"><div class="eyeline">'+ic(t?'teacher':'user')+esc(t?s.label:s.mine.name)+' · <span class="digits">'+s.code+'</span></div><div class="row">'+(t?small('manage','학생 관리')+small('allrooms','수업 목록'):s.phase==='lobby'?small('changeName','이름 바꾸기')+small('changeAnimal','동물 바꾸기'):'')+'</div></div><h1>'+gameTitle(s)+'</h1></div>';
 if(s.festival?.active){renderFestival(s);return}
 leaveRally();
 if(end)leaveClub();
 let stage=end?(t?'<section class="panel results-sheet"><div class="row between"><h2>학생별 최종 기록</h2>'+small('csv','CSV 내려받기')+'</div>'+resultTable(s.results)+scoreNote+'</section>':finale(s)):clubCard(s,pending);

 let controls=t?'<section class="panel"><div class="row between"><h2>수업 진행</h2><span class="tag" id="joined">'+s.count+'명 입장</span></div>'+(s.phase==='lobby'?'<p class="note">반 코드</p><p class="bigcode">'+s.code+'</p>':!end?'<p class="note">현재 문항 응답　<b id="answered">'+s.submitted+' / '+s.count+'명</b></p>':'<p class="note">저장 완료 · '+esc(s.storage)+'</p>')+(!end&&s.phase!=='lobby'?'<div class="mainaction">'+primary('advance',open?'마감하고 정답 공개':s.index===s.flags-1?'OX 달리기 시작':s.index===s.length-1?'최종 결과 보기':'다음 문제',open?'check':'play')+'</div>':'')+'<div class="hr"></div><button class="switch" id="showrank" role="switch" aria-checked="'+s.show+'"><span class="track"></span>학생 순위 공개 '+(s.show?'켜짐':'꺼짐')+'</button><p class="note">게임 중에도 언제든 바꿀 수 있어.</p><button class="switch" id="oxnames" role="switch" aria-checked="'+get('oxNames',false)+'"><span class="track"></span>OX 달리기 이름 보이기 '+(get('oxNames',false)?'켜짐':'꺼짐')+'</button><p class="note">꺼 두면 OX 달리기에서 친구 이름이 안 보이고, 학생 화면엔 자기 캐릭터에만 \'나\'가 떠.</p><div class="row timerpick"><b>제한 시간</b>'+[0,10,15,20,30].map(n=>'<button class="small" data-limit="'+n+'" aria-pressed="'+(s.limit===n)+'">'+(n?n+'초':'끔')+'</button>').join('')+'</div><p class="note">시간이 끝나거나 모두 제출하면 자동으로 정답을 공개해.</p><div class="actions">'+small('backup','교사용 키 보관')+(!end?small('end','수업 종료'):'')+'</div></section>':'';
 if(t){
  const inFlags=!end&&s.phase!=='lobby'&&s.index<s.flags,inOx=!end&&s.phase!=='lobby'&&!inFlags,oxAll=s.length-s.flags;
  const events=[
   {id:'flags',name:(s.topic==='exchange'?'환율':'물가')+' 손들기 청기백기',note:s.reach.flags+' / '+s.flags+' 라운드 진행',done:s.reach.flags>=s.flags,now:inFlags},
   {id:'ox',name:'OX 달리기',note:s.reach.ox+' / '+oxAll+' 문제 진행',done:s.reach.ox>=oxAll,now:inOx},
   {id:'tug',name:'줄다리기',note:s.played.tug?'팀 경기 · 다시 할 수 있어':'팀 경기 · 아직 안 했어',team:true},
   {id:'gourd',name:'박 터뜨리기',note:s.played.gourd?'팀 경기 · 다시 할 수 있어':'팀 경기 · 아직 안 했어',team:true},
   {id:'relay',name:'계주',note:s.played.relay?'여러 팀 · 다시 할 수 있어':'여러 팀 · 맞힐수록 빨라져',team:true}];
  let chosen=events.find(e=>e.id===picked&&!e.done);if(!chosen)picked=null;
  const blocked=chosen?.team&&open;
  controls='<section class="panel eventpick"><h2>'+(end?'더 할 종목 고르기':'종목 고르기')+'</h2><div class="eventgrid">'+events.map(e=>'<button data-pick="'+e.id+'" aria-pressed="'+(picked===e.id)+'" aria-current="'+!!e.now+'"'+(e.done?' disabled':'')+'>'+e.name+'<small>'+(e.done?'준비한 문제를 모두 했어':e.note)+'</small></button>').join('')+'</div>'+
   (picked==='relay'?'<div class="squadpick"><b>팀 수</b>'+[2,3,4,5,6].map(n=>'<button data-squads="'+n+'" aria-pressed="'+(squads===n)+'">'+n+'팀</button>').join('')+'<small>'+s.count+'명 → 한 팀 '+Math.floor(s.count/squads)+(s.count%squads?'~'+Math.ceil(s.count/squads):'')+'명</small></div>':'')+
   '<div class="mainaction"><button class="primary" id="startEvent"'+(!chosen||blocked?' disabled':'')+'>'+ic('play')+(chosen?chosen.name+' 시작하기':'종목을 먼저 골라 줘')+'</button></div>'+
   '<p class="note">'+(blocked?'열려 있는 문제를 먼저 마감해야 팀 경기를 시작할 수 있어.':end?'고른 종목을 시작하면 수업이 다시 열려. 끝나면 수업 종료를 다시 눌러 줘.':'종목을 고른 뒤 시작하기를 눌러야 시작해. 개인 종목은 하던 곳 다음부터 이어져.')+'</p></section>'+controls;
 }
 if(s.festival?.phase==='end')stage+=fieldRecords(s.festival);
 if(t&&end&&s.hard?.length)stage=hardList(s.hard)+stage;
 let people=t&&!end?'<section class="panel"><h2>참가 학생</h2><div class="people" id="roster">'+rosterChips(s)+'</div></section>':'';
 app.innerHTML='<div class="'+(t?'':'student')+'">'+top+(t?'<div class="cols"><div class="gap" style="align-content:start">'+stage+'<div id="liverank">'+(s.show&&!end?rankWidget(s.results):'')+'</div></div><aside class="gap" style="align-content:start">'+controls+people+'</aside></div>':'<div class="gap">'+stage+(s.show?'<div class="world-ranks">'+rankWidget(s.results||[])+'</div>':'')+'</div>')+'</div>';
 if(t){$('#manage').onclick=manageStudents;app.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{picked=picked===b.dataset.pick?null:b.dataset.pick;renderLive()});
  app.querySelectorAll('[data-squads]').forEach(b=>b.onclick=()=>{squads=Number(b.dataset.squads);renderLive()});
  $('#startEvent').onclick=e=>{const id=picked,btn=e.currentTarget,name={flags:'청기백기',ox:'OX 달리기'}[id];picked=null;
   if(id==='relay'){fieldAction('fieldStart',btn,squads,'relay');return}
   if(!name){fieldAction('fieldStart',btn,undefined,id==='tug'?'tug':undefined);return}
   if(!open){action('jump',{to:id},btn);return}
   modal('<h2>'+name+'(으)로 넘어갈까?</h2><p>지금 열려 있는 문제는 이대로 닫혀. 아직 안 낸 학생은 미제출로 기록돼.</p><div class="actions">'+small('cancel','계속 진행')+primary('dojump',name+' 열기')+'</div>');
   $('#cancel').onclick=()=>dlg.close();$('#dojump').onclick=()=>{dlg.close();action('jump',{to:id})};
  };$('#allrooms').onclick=()=>go('?teacher=1');$('#backup').onclick=()=>{modal('<h2>교사용 접근 키</h2><p>다른 기기에서 수업 기록을 열 때 쓰는 키야. 학생에게 공유하는 QR에는 들어 있지 않아.</p><div class="setting"><b>반 코드 '+room+'</b><p class="mono">'+esc(token)+'</p></div>')};$('#showrank').onclick=e=>action('rank',{show:!s.show},e.currentTarget);$('#oxnames').onclick=()=>{put('oxNames',!get('oxNames',false));renderLive()};app.querySelectorAll('[data-limit]').forEach(b=>b.onclick=()=>action('timer',{seconds:Number(b.dataset.limit)},b));if(!end){if($('#advance'))$('#advance').onclick=e=>action(open?'reveal':'next',{},e.currentTarget);$('#end').onclick=()=>{modal('<h2>여기서 수업을 끝낼까?</h2><p>지금까지 제출한 답으로 최종 점수를 저장해. 종료한 수업은 결과만 열 수 있어.</p><div class="actions">'+small('cancel','계속 진행')+primary('finish','수업 종료')+'</div>');$('#cancel').onclick=()=>dlg.close();$('#finish').onclick=()=>{dlg.close();action('end',{})}}}else $('#csv').onclick=exportCSV;
 }
 app.querySelectorAll('[data-hard]').forEach(b=>b.onclick=()=>showHard(s.hard[Number(b.dataset.hard)]));
 if($('#retry'))$('#retry').onclick=()=>{retry={list:(s.review||[]).filter(r=>!r.correct),i:0,right:0,picked:null};renderRetry()};
 if(!t&&s.phase==='lobby')$('#changeAnimal').onclick=()=>{
  modal(animalPicker(animalId(s.mine.animal))+primary('applyAnimal','이 동물로 참여'));
  $('#applyAnimal').onclick=e=>{const animal=$('#modal input[name="animal"]:checked').value;const btn=e.currentTarget;
   task(async()=>{const d=await api(room+'/animal',{animal});put('animal',animal);dlg.close();state=d;snapshot=JSON.stringify(d);renderLive()},btn);
  };
 };
 if(!t&&s.phase==='lobby')$('#changeName').onclick=()=>{
  modal('<h2>이름 바꾸기</h2><form id="nameform">'+field('newname','새 이름','선생님이 알아볼 이름','maxlength="18" autocomplete="off" required')+primary('applyName','이 이름으로 바꾸기')+'</form>');
  $('#newname').value=s.mine.name;
  $('#nameform').onsubmit=e=>{e.preventDefault();const to=$('#newname').value.trim();
   task(async()=>{const d=await api(room+'/rename',{to});put('p'+room,{token,name:d.mine.name});dlg.close();state=d;snapshot=JSON.stringify(d);renderLive()},$('#applyName'));
  };
 };
 if(!t&&s.phase!=='lobby'&&dlg.open&&($('#applyAnimal')||$('#applyName')))dlg.close();
 if(t&&dlg.open&&$('#manage-list'))manageStudents();
 if(t&&$('[data-qr]'))$('[data-qr]').onclick=()=>qr(room);
 if(!end)bindClub(s,{clock,pending,submit:(choice,btn)=>action('answer',{choice},btn),next:btn=>action(open?'reveal':'next',{},btn)});
}
const teamNames=['청팀','홍팀'];
function manageStudents(){
 const s=state,size=[0,1].map(i=>s.people.filter(p=>p.team===i).length);
 modal('<h2>학생 관리 · '+s.count+'명</h2><p class="note">청팀 '+size[0]+'명 · 홍팀 '+size[1]+'명</p><div class="actions">'+small('balance','팀 인원 다시 맞추기')+'</div><div id="manage-list">'+(s.people.map((p,i)=>'<div class="managerow" data-i="'+i+'"><div class="managename"><b>'+esc(p.name)+'</b><span class="teamchip team-'+p.team+'">'+teamNames[p.team]+'</span>'+(p.rejoin?'<span class="teamchip rejoin">재입장 대기</span>':'')+'</div><div class="managebtns"><button class="small" data-do="team">'+teamNames[1-p.team]+'으로</button><button class="small" data-do="rename">이름 변경</button><button class="small" data-do="allow">'+(p.rejoin?'재입장 취소':'재입장 허용')+'</button><button class="small danger" data-do="kick">내보내기</button></div></div>').join('')||'<p class="empty">아직 입장한 학생이 없어.</p>')+'</div><p class="note">재입장 허용을 누르면 5분 동안, 그 학생이 다른 기기에서 같은 이름으로 들어와 원래 동물·팀·기록을 이어받을 수 있어.</p>');
 const run=(a,b,btn)=>task(async()=>{const d=await api(room+'/'+a,b);state=d;snapshot=JSON.stringify(d);renderLive();manageStudents()},btn);
 $('#balance').onclick=e=>run('balance',{},e.currentTarget);
 $('#manage-list').onclick=e=>{const b=e.target.closest('[data-do]');if(!b)return;const p=s.people[b.closest('.managerow').dataset.i],a=b.dataset.do;
  if(a==='team')run('team',{name:p.name,team:1-p.team},b);
  if(a==='allow')run('allow',{name:p.name,on:!p.rejoin},b);
  if(a==='rename'){
   modal('<h2>'+esc(p.name)+' 이름 변경</h2><form id="tname">'+field('tnew','새 이름','바꿀 이름','maxlength="18" autocomplete="off" required')+primary('tapply','이름 변경')+'</form><div class="actions">'+small('tback','학생 목록으로')+'</div>');
   $('#tnew').value=p.name;$('#tback').onclick=manageStudents;
   $('#tname').onsubmit=ev=>{ev.preventDefault();run('rename',{name:p.name,to:$('#tnew').value.trim()},$('#tapply'))};
  }
  if(a==='kick'){
   modal('<h2>'+esc(p.name)+' 학생을 내보낼까?</h2><p>이 학생의 제출 기록과 팀 명중 기록이 함께 지워져. 되돌릴 수 없어.</p><div class="actions">'+small('tback','취소')+primary('tkick','내보내기')+'</div>');
   $('#tback').onclick=manageStudents;$('#tkick').onclick=ev=>run('kick',{name:p.name},ev.currentTarget);
  }
 };
}
function renderFestival(s){
 stopCamera();
 leaveClub();document.body.classList.remove('playing');
 const f=s.festival,queued=get('fieldPending'+room);
 const display=queued&&f.phase==='open'&&f.index===queued.round&&f.choice==null&&!s.teacher?{...s,festival:{...f,choice:queued.choice,pending:true}}:s;
 if(f.version===2){
  const toss=s.teacher?null:get('throwPending'+room);
  const projected=toss&&toss.round===f.index&&!f.shot?{...display,festival:{...display.festival,throwPending:true}}:display;
  if(s.teacher&&dlg.open&&$('#manage-list'))manageStudents();
  showRally(projected,(kind,value,btn)=>{
   if(kind==='answer'){fieldAction('fieldAnswer',btn,value);return}
   if(kind==='throw'){sendThrow(value);return}
   if(kind==='manage'){manageStudents();return}
   if(kind==='cheer'){fieldAction('fieldCheer',btn);return}
   if(kind==='toggleRank'){action('rank',{show:!state.show},btn);return}
   if(kind==='fieldEnd'){
    modal('<h2>팀 경기를 마칠까?</h2><p>지금까지의 기록을 저장하고 결과를 보여 줘.</p><div class="actions">'+small('continueMatch','계속하기')+primary('finishMatch','경기 마치기')+'</div>');
    $('#continueMatch').onclick=()=>dlg.close();$('#finishMatch').onclick=()=>{dlg.close();fieldAction(kind,btn)};return;
   }
   fieldAction(kind,btn);
  });return;
 }
 leaveRally();
 app.innerHTML='<div class="student field-wrap"><div class="titlebar"><div class="row between"><div class="eyeline">'+esc(s.label)+' · '+s.code+'</div>'+(s.teacher?small('manage','학생 관리'):'')+'</div><h1>운동회 경기장</h1></div>'+fieldCard(display)+(f.phase==='end'&&s.teacher?fieldRecords(f):'')+'</div>';
 if(s.teacher){
  $('#manage').onclick=manageStudents;if(dlg.open&&$('#manage-list'))manageStudents();
  app.querySelectorAll('[data-field]').forEach(btn=>btn.onclick=()=>{
   if(btn.dataset.field==='fieldEnd'){
    modal('<h2>팀 경기를 여기서 마칠까?</h2><p>지금까지 제출한 답으로 결과를 저장해.</p>'+small('stayField','계속하기')+primary('stopField','종목 종료'));
    $('#stayField').onclick=()=>dlg.close();$('#stopField').onclick=()=>{dlg.close();fieldAction('fieldEnd',btn)};return;
   }
   fieldAction(btn.dataset.field,btn);
  });
 }else app.querySelectorAll('[data-field-choice]').forEach(btn=>btn.onclick=()=>fieldAction('fieldAnswer',btn,Number(btn.dataset.fieldChoice)));
}
function sendThrow(value){
 const f=state.festival,payload={round:f.index,...value};
 put('throwPending'+room,payload);renderLive();
 return task(async()=>{
  const d=await api(room+'/fieldThrow',payload);
  put('throwPending'+room,null);state=d;snapshot=JSON.stringify(d);renderLive();
 });
}
function fieldAction(actionName,btn,choice,kind){
 const f=state.festival,payload={round:f?.index,fieldPhase:f?.phase,choice,kind};
 return task(async()=>{
  if(actionName==='fieldAnswer')put('fieldPending'+room,payload);
  const d=await api(room+'/'+actionName,payload);
  if(actionName==='fieldAnswer')put('fieldPending'+room,null);
  state=d;snapshot=JSON.stringify(d);renderLive();
 },btn);
}
function qr(code){const u=new URL(pages.student,location.href);if(code)u.searchParams.set('room',code);
 modal('<div class="qrbox"><h2>학생 입장 · 재입장 QR</h2><canvas id="qrc" aria-label="학생 입장 QR 코드"></canvas>'+(code?'<div class="bigcode">'+esc(code)+'</div><p class="note">처음 온 학생은 이름을 입력해. 튕긴 학생은 같은 기기와 브라우저로 이 QR을 다시 열면 원래 자리에서 이어져.</p>':'<p>학생 입장 화면으로 연결돼. 수업방을 열면 반 코드가 담긴 전용 QR을 볼 수 있어.</p>')+'<div class="actions">'+small('copy','학생 링크 복사')+'</div><input readonly aria-label="학생 입장 주소" id="shareurl"></div>');$('#shareurl').value=u.href;const q=new window.QRCode(-1,1);q.addData(u.href);q.make();const cv=$('#qrc'),n=q.getModuleCount(),scale=8;cv.width=cv.height=(n+8)*scale;let g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#172e23';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*scale,(y+4)*scale,scale,scale);$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(u.href);$('#copy').textContent='복사했어'}catch{$('#shareurl').select()}}}
function exportCSV(){const cols=['수업','반 코드','순위','이름','점수','정답','제출','정확도(%)','OX 정답 평균 초','OX 정답','OX 제출',...Array.from({length:state.length},(_,k)=>k<state.flags?'깃발'+(k+1):'OX'+(k-state.flags+1))];const quote=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';const team=state.festival?.version===2&&state.festival.phase==='end'?new Map((state.festival.records||[]).map(r=>[r.name,r])):null;if(team)cols.push('운동회 팀','팀 정답','팀 제출','정중앙','팀 기여점');const lines=[cols,...state.results.map(p=>{const row=[state.label,room,p.rank,p.name,p.score,p.correct,p.total,p.accuracy,p.ms==null?'':(p.ms/1000).toFixed(2),p.quizCorrect,p.quizTotal,...(p.marks||[]).map(m=>m||'미제출')];if(team){const r=team.get(p.name);row.push(r?(state.festival.teams?.[r.team]?.name||['청팀','홍팀'][r.team]):'',r?.correct??0,r?.total??0,r?.perfect??0,r?.hits??0)}return row})];const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(l=>l.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='물가마을_'+room+'_결과.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
async function startPractice(topic){const qs=await api(topic==='exchange'?'practiceExchange':'practice');mode='practice';practice={qs,i:0,choice:null,right:0,animal:preferredAnimal(),id:key()};practiceView()}
function practiceView(){
 const p=practice,q=p.qs[p.i];document.body.classList.toggle('playing',!!q);
 if(!q){stopCamera();leaveClub();app.innerHTML='<section class="panel student results-sheet"><h2>연습 완료 · '+p.qs.length+'문제 중 '+p.right+'문제 정답</h2><div class="actions">'+primary('return','수업방 입장하기')+'</div></section>';$('#return').onclick=home;return}
 const submitted=p.choice!=null,student={name:'연습생',animal:p.animal,submitted,choice:p.choice};
 const s={code:p.id,label:'연습',index:p.i,practice:true,phase:submitted?'reveal':'open',question:q,correct:submitted?q.correct:null,why:q.why,teacher:false,mine:student,people:[student],count:1,submitted:Number(submitted)};
 app.innerHTML='<div class="student"><div class="row between titlebar"><h1>깃발 연습 '+(p.i+1)+' / '+p.qs.length+'</h1>'+small('back','입장 화면')+'</div>'+clubCard(s)+'</div>';$('#back').onclick=home;
 bindClub(s,{submit:choice=>{if(p.choice!=null)return;p.choice=choice;if(choice===q.correct)p.right++;beep(choice===q.correct);practiceView()},next:()=>{p.i++;p.choice=null;practiceView()}});
}
async function init(){if(params().get('play')==='arena'){playSolo();return}if(params().get('play')==='1'){nav();try{await startPractice();return}catch(e){toast(e.message)}}let t=pages.isStudent()?null:params().get('teacher')||(pages.isTeacher()?'1':null),c=params().get('room');if(t){if(!/^\d{6}$/.test(t)){teacherList();return}let id=get('t'+t);if(id)try{launch(await api(t+'/state',undefined,id),id,'teacher');return}catch(e){toast(e.message)}teacherList();return}if(c&&/^\d{6}$/.test(c)){const saved=get('p'+c);if(saved)try{launch(await api(c+'/state',undefined,saved.token),saved.token,'student');return}catch(e){toast(e.message)}}home()}init();
