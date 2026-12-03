// Camera preview and gesture detection stay on the student's device.
const handsBase=new URL('./hand-flags/hands/',import.meta.url);
const HOLD=1500,BOTTOM=.86; // 손을 이만큼 유지하면 제출 · 화면 맨 아래 띠의 손은 무시(책상 위 손)
let panel,video,stream,model,frame=0,generation=0,lastFrame=0,lastVideo=-1;
let state='off',detail='',context=()=>null,submit=()=>{},neutralSince=0,armed=false;
let candidate='',since=0,round='',lastPick='',motion=false,reference=null,calibrateAt=0;
const sample=document.createElement('canvas');sample.width=64;sample.height=48;
const pixels=sample.getContext('2d',{willReadFrequently:true});
const tiny=document.createElement('canvas');tiny.width=16;tiny.height=12;const tinyPen=tiny.getContext('2d');
let showFace=false;try{showFace=localStorage.getItem('mulga-cam-face')==='1';}catch{}
let screen,pen,busy=false,hold;
function reset(){armed=false;candidate='';neutralSince=0;round='';since=0;lastFrame=0;lastVideo=-1;}
function makePanel(){
 if(panel)return;
 panel=document.createElement('aside');panel.className='camera-desk';panel.hidden=true;
 panel.innerHTML='<div class="camera-title"><strong>손들기 카메라</strong><button type="button" data-close aria-label="카메라 닫고 끄기">닫기 ×</button></div><div class="camera-view"><video autoplay muted playsinline></video><canvas class="camera-mask" width="320" height="240" aria-label="얼굴 없이 손 위치만 보여 주는 화면"></canvas><div class="camera-sides"><span>⚪ 백기 · 왼손</span><span>오른손 · 청기 🔵</span></div></div><p data-message role="status"></p><div class="camera-tools"><button data-retry>다시 켜기</button><button data-cal>동작 영역 맞추기</button><button data-face></button><button data-fold>작게 보기</button></div>';
 document.body.append(panel);hold=document.createElement('div');hold.className='cam-hold';hold.hidden=true;hold.innerHTML='<b></b><i><s></s></i>';document.body.append(hold);video=panel.querySelector('video');screen=panel.querySelector('canvas');pen=screen.getContext('2d');
 panel.querySelector('[data-face]').onclick=()=>{showFace=!showFace;try{localStorage.setItem('mulga-cam-face',showFace?'1':'0');}catch{}update();};
 panel.querySelector('[data-close]').onclick=stopCamera;
 panel.querySelector('[data-retry]').onclick=startCamera;
 panel.querySelector('[data-cal]').onclick=()=>{motion=true;loopStart();reference=null;calibrateAt=performance.now()+1400;reset();say('손을 화면 밖으로 내리고 잠시 가만히 있어 줘. 기준 화면을 맞추는 중이야.');};
 panel.querySelector('[data-fold]').onclick=e=>{const small=panel.classList.toggle('compact');e.target.textContent=small?'크게 보기':'작게 보기'};
}
function say(msg){detail=msg;const el=panel?.querySelector('[data-message]');if(el&&el.textContent!==msg)el.textContent=msg;}
function update(){
 if(!panel)return;
 panel.hidden=state==='off';panel.dataset.state=state;
 panel.querySelector('[data-retry]').hidden=state!=='error';
 panel.querySelector('[data-cal]').hidden=!stream||(!motion&&state!=='fallback');
 panel.querySelector('[data-fold]').hidden=!stream;
 panel.classList.toggle('face-on',showFace);const f=panel.querySelector('[data-face]');f.hidden=!stream;f.textContent=showFace?'얼굴 가리기':'얼굴 보이기';
 document.querySelectorAll('[data-camera-setup]').forEach(b=>{b.textContent=state==='off'?'카메라 켜기':state==='error'?'카메라 다시 켜기':'카메라 보기';});
}
export function stopCamera(){
 generation++;cancelAnimationFrame(frame);reset();lastPick='';motion=false;reference=null;calibrateAt=0;
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
 if(video)video.srcObject=null;
 try{model?.close();}catch{}model=null;busy=false;showHold('');state='off';update();
}
function describe(e){
 if(e.name==='NotAllowedError'||e.name==='SecurityError'){
  if(document.permissionsPolicy?.allowsFeature('camera')===false||document.featurePolicy?.allowsFeature('camera')===false)return '이 창에서 카메라 사용이 제한돼 있어. 학생용 주소를 Chrome 새 탭으로 직접 열어 줘.';
  return '카메라 권한이 차단됐어. 주소창 왼쪽 사이트 설정에서 카메라를 허용하고 다시 켜 줘. Windows에서는 설정의 카메라 개인정보 옵션에서 데스크톱 앱 접근도 켜 줘.';
 }
 if(e.name==='NotFoundError'||e.name==='DevicesNotFoundError')return '사용할 카메라를 찾지 못했어. 웹캠 연결과 노트북 카메라 스위치를 확인해 줘.';
 if(e.name==='NotReadableError'||e.name==='AbortError')return '카메라 영상을 열지 못했어. 화상회의 앱을 닫고 다시 켜 줘. USB 웹캠은 연결 상태도 확인해 줘.';
 return '카메라를 시작하지 못했어 ('+(e.name||'연결 오류')+'). 브라우저에서 카메라 장치를 확인한 뒤 다시 켜 줘.';
}
async function startCamera(){
 stopCamera();makePanel();const id=generation;panel.classList.remove('compact');panel.querySelector('[data-fold]').textContent='작게 보기';state='request';update();say('브라우저에서 카메라 사용을 허용해 줘.');
 if(!navigator.mediaDevices?.getUserMedia){state='error';say('학생용 HTTPS 주소를 Chrome 또는 Edge의 새 탭에서 직접 열어 줘.');update();return;}
 try{
  let input;
  try{input=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480}},audio:false});}
  catch(e){if(e.name!=='OverconstrainedError')throw e;input=await navigator.mediaDevices.getUserMedia({video:true,audio:false});}
  if(generation!==id){input.getTracks().forEach(t=>t.stop());return;}
  try{const t=input.getVideoTracks()[0],c=t.getCapabilities?.();if(c?.zoom)await t.applyConstraints({advanced:[{zoom:c.zoom.min}]});}catch{}
  stream=input;video.srcObject=input;await video.play();if(id!==generation)return;
  stream.getVideoTracks()[0].onended=()=>{if(id!==generation)return;stopCamera();state='error';say('카메라 연결이 끊겼어. 연결한 뒤 다시 켜 줘.');update();};
 }catch(e){if(id!==generation)return;stopCamera();state='error';say(describe(e));update();return;}
 state='loading';say('영상 연결 완료 · 손들기 인식 준비 중');update();loopStart();
 const fallback=()=>{if(id!==generation||model||motion)return;state='fallback';say('영상은 연결됐어. 두 손을 내리고 “동작 영역 맞추기”를 누르면 움직임으로 답할 수 있어.');update();};
 const wait=setTimeout(fallback,15000);
 try{
  if(!window.Hands)await new Promise((ok,no)=>{const t=document.createElement('script');t.src=new URL('hands.js',handsBase).href;t.onload=ok;t.onerror=no;document.head.append(t);});
  const m=new window.Hands({locateFile:f=>new URL(f,handsBase).href});
  m.setOptions({maxNumHands:2,modelComplexity:0,minDetectionConfidence:.6,minTrackingConfidence:.5,selfieMode:false});
  m.onResults(r=>{if(id!==generation||motion)return;const list=r.multiHandLandmarks||[];drawMask(list);judge(classify(list),performance.now());});
  await m.initialize();
  if(id!==generation||motion){m.close();return;}
  model=m;state='ready';say('손을 화면 밖으로 내렸다가, 답하는 쪽 손바닥을 카메라에 보여 줘.');update();
 }catch(e){fallback();}finally{clearTimeout(wait);if(id===generation)loopStart();}
}
export function configureCamera(getContext,onPick){context=getContext;submit=onPick;update();}
document.addEventListener('click',e=>{if(!e.target.closest('[data-camera-setup]'))return;if(state==='off'||state==='error')startCamera();else{panel.classList.remove('compact');panel.querySelector('[data-fold]').textContent='작게 보기';panel.hidden=false;}});
window.addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',()=>{reset();});
// 손 하나의 위치: 손목(0)과 가운뎃손가락 뿌리(9)의 가운데. 좌우 반전 안 된 영상이라 화면 왼쪽(x<.5)이 학생의 오른손 쪽.
const center=h=>({x:(h[0].x+h[9].x)/2,y:(h[0].y+h[9].y)/2});
export function classify(list){
 const sides=new Set();
 for(const h of list||[]){if(!h?.[0]||!h[9])continue;const c=center(h);if(c.y>BOTTOM)continue;sides.add(c.x<.5?'blue':'white');}
 return sides.size===2?'both':sides.size?[...sides][0]:'down';
}
const bones=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
// 얼굴 없는 미리보기: 손 뼈대만, 모델이 없거나 움직임 모드면 굵은 모자이크.
function drawMask(list){
 if(showFace||!pen)return;
 const W=screen.width,H=screen.height;pen.fillStyle='#203931';pen.fillRect(0,0,W,H);
 if(motion||!model){tinyPen.drawImage(video,0,0,16,12);pen.imageSmoothingEnabled=false;pen.globalAlpha=.55;pen.drawImage(tiny,0,0,W,H);pen.globalAlpha=1;return;}
 pen.fillStyle='#2b4a3f';pen.fillRect(0,H*BOTTOM,W,H);pen.strokeStyle='#ffffff55';pen.setLineDash([6,6]);pen.lineWidth=2;pen.beginPath();pen.moveTo(W/2,0);pen.lineTo(W/2,H*BOTTOM);pen.stroke();pen.setLineDash([]);
 for(const h of list||[]){if(!h?.[9])continue;const c=center(h),col=c.y>BOTTOM?'#7f9a8e':c.x<.5?'#5aa0ff':'#ffffff';
  pen.strokeStyle=col;pen.lineWidth=5;pen.lineCap='round';
  for(const [a,b] of bones){pen.beginPath();pen.moveTo(h[a].x*W,h[a].y*H);pen.lineTo(h[b].x*W,h[b].y*H);pen.stroke();}
  pen.fillStyle=col;for(const q of h){pen.beginPath();pen.arc(q.x*W,q.y*H,3.5,0,7);pen.fill();}}
}
function showHold(text,part=0,done=false){
 if(!hold)return;hold.hidden=!text;if(!text)return;
 hold.querySelector('b').textContent=text;hold.querySelector('s').style.width=Math.round(part*100)+'%';hold.classList.toggle('done',done);
}
function motionPose(now){
 pixels.drawImage(video,0,0,64,48);const data=pixels.getImageData(0,0,64,48).data;
 if(!reference){if(now<calibrateAt)return 'calibrating';reference=data.slice();state='ready';update();return 'down';}
 const boxes=[0,0];for(let y=3;y<25;y++)for(let x=3;x<61;x++){
  if(x>=24&&x<40)continue;
  const i=(64*y+x)*4;const diff=Math.abs(data[i]-reference[i])+Math.abs(data[i+1]-reference[i+1])+Math.abs(data[i+2]-reference[i+2]);
  if(diff>105)boxes[x<24?0:1]++;
 }
 // Unmirrored sensor left corresponds to the user's right hand facing the lens.
 const [r,l]=boxes.map(n=>n>42);return r&&l?'both':r?'blue':l?'white':'down';
}
let doneUntil=0;
function judge(pose,now){
 const info=context();const key=info?.key||'practice';
 if(round!==key){round=key;armed=false;neutralSince=0;candidate='';lastPick='';}
 if(pose==='calibrating')return;
 const quiet=()=>{if(now>doneUntil)showHold('');};
 if(pose==='both'){armed=false;neutralSince=0;candidate='';quiet();say('한 손만 보여 줘.');return;}
 if(pose==='down'){neutralSince||=now;if(now-neutralSince>=180)armed=true;candidate='';quiet();say(info?.locked?'답을 제출했어.':armed?'준비 완료 · 오른손 보이면 청기(유리), 왼손 보이면 백기(불리)':'손을 화면 밖으로 내려 줘.');return;}
 neutralSince=0;
 if(pose!=='blue'&&pose!=='white'){candidate='';quiet();return;}
 if(info?.locked||!armed){quiet();say(info?.locked?'답을 제출했어.':'손을 화면 밖으로 내렸다가 다시 보여 줘.');return;}
 if(candidate!==pose){candidate=pose;since=now;}
 const left=HOLD-(now-since),name=pose==='blue'?'🔵 오른손 · 청기':'⚪ 왼손 · 백기';
 if(left>0){const msg=name+' 인식 중…\n'+(left/1000).toFixed(1)+'초 그대로!';showHold(msg,1-left/HOLD);say(msg);return;}
 armed=false;candidate='';const n=pose==='blue'?0:1;
 const msg=n===0?'🔵 청기(유리) 제출!':'⚪ 백기(불리) 제출!';say(msg);showHold(msg,1,true);doneUntil=now+1300;setTimeout(()=>{if(performance.now()>=doneUntil)showHold('');},1350);
 if(info?.open&&lastPick!==key){lastPick=key;submit(n);}
}
function loopStart(){cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);}
function loop(now){
 if(!stream)return;
 // 청기백기가 아닌 화면(OX 달리기 등)에서는 카메라 창을 숨기고 인식도 쉰다. 카메라 자체는 켜 둬서 다시 허용을 안 물음.
 const away=!!document.querySelector('.club')&&!context();panel.classList.toggle('away',away);if(away){showHold('');reset();frame=requestAnimationFrame(loop);return;}
 if(!document.hidden&&!model&&!motion&&video.readyState>=2&&now-lastFrame>200){lastFrame=now;drawMask();}
 if(!document.hidden&&(model||motion)&&video.readyState>=2&&video.currentTime!==lastVideo&&now-lastFrame>90&&!busy){
  lastFrame=now;lastVideo=video.currentTime;
  if(motion){try{judge(motionPose(now),now);drawMask();}catch{}}
  else{busy=true;const m=model;m.send({image:video}).then(()=>{busy=false;},()=>{busy=false;if(model!==m)return;try{m.close();}catch{}model=null;state='fallback';say('영상은 켜졌어. “동작 영역 맞추기”를 눌러 계속해 줘.');update();});}
 }
 frame=requestAnimationFrame(loop);
}
