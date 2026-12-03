// Camera preview and gesture detection stay on the student's device.
const runtime=new URL('./hand-flags/runtime/',import.meta.url);
let panel,video,stream,model,frame=0,generation=0,lastFrame=0,lastVideo=-1;
let state='off',detail='',context=()=>null,submit=()=>{},neutralSince=0,armed=false;
let candidate='',since=0,round='',lastPick='',motion=false,reference=null,calibrateAt=0;
const sample=document.createElement('canvas');sample.width=64;sample.height=48;
const pixels=sample.getContext('2d',{willReadFrequently:true});
const tiny=document.createElement('canvas');tiny.width=16;tiny.height=12;const tinyPen=tiny.getContext('2d');
let showFace=false;try{showFace=localStorage.getItem('mulga-cam-face')==='1';}catch{}
let screen,pen;
function reset(){armed=false;candidate='';neutralSince=0;round='';since=0;lastFrame=0;lastVideo=-1;}
function makePanel(){
 if(panel)return;
 panel=document.createElement('aside');panel.className='camera-desk';panel.hidden=true;
 panel.innerHTML='<div class="camera-title"><strong>손들기 카메라</strong><button type="button" data-close aria-label="카메라 닫고 끄기">닫기 ×</button></div><video autoplay muted playsinline></video><canvas class="camera-mask" width="320" height="240" aria-label="얼굴 없이 팔 위치만 보여 주는 화면"></canvas><p data-message role="status"></p><div class="camera-tools"><button data-retry>다시 켜기</button><button data-cal>동작 영역 맞추기</button><button data-face></button><button data-fold>작게 보기</button></div>';
 document.body.append(panel);video=panel.querySelector('video');screen=panel.querySelector('canvas');pen=screen.getContext('2d');
 panel.querySelector('[data-face]').onclick=()=>{showFace=!showFace;try{localStorage.setItem('mulga-cam-face',showFace?'1':'0');}catch{}update();};
 panel.querySelector('[data-close]').onclick=stopCamera;
 panel.querySelector('[data-retry]').onclick=startCamera;
 panel.querySelector('[data-cal]').onclick=()=>{motion=true;loopStart();reference=null;calibrateAt=performance.now()+1400;reset();say('양손을 내리고 잠시 가만히 있어 줘. 기준 화면을 맞추는 중이야.');};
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
 try{model?.close();}catch{}model=null;state='off';update();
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
 const wait=setTimeout(fallback,9000);
 try{
  const {PoseLandmarker}=await import(new URL('vision.mjs',runtime).href);
  const m=await PoseLandmarker.createFromOptions({wasmLoaderPath:new URL('vision-loader.js',runtime).href,wasmBinaryPath:new URL('vision.wasm',runtime).href},{baseOptions:{modelAssetPath:new URL('pose.task',runtime).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:1});
  if(id!==generation||motion){m.close();return;}
  model=m;state='ready';say('양손을 내리고 한 손을 어깨 위로 들어 봐.');update();
 }catch(e){fallback();}finally{clearTimeout(wait);if(id===generation)loopStart();}
}
export function configureCamera(getContext,onPick){context=getContext;submit=onPick;update();}
document.addEventListener('click',e=>{if(!e.target.closest('[data-camera-setup]'))return;if(state==='off'||state==='error')startCamera();else{panel.classList.remove('compact');panel.querySelector('[data-fold]').textContent='작게 보기';panel.hidden=false;}});
window.addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',()=>{reset();});
function visible(p,loose){return p && (p.visibility??1)>(loose?.3:.5) && p.x>-.1 && p.x<1.1 && p.y>(loose?-.5:0) && p.y<(loose?1.2:1);}
// Lift of one arm: wrist above shoulder, or (when the hand leaves the top of the frame up close) elbow at shoulder height.
function lift(p,s,e,w,margin){
 const S=p[s],E=visible(p[e],1)?p[e]:null,W=visible(p[w],1)?p[w]:null;
 if(W&&S.y-W.y>margin)return 1;
 if(E&&S.y-E.y>-margin*.15&&(!W||W.y<E.y))return 1;
 if(W)return S.y-W.y<-.025?-1:0;
 if(E)return S.y-E.y<-margin?-1:0;
 return null;
}
export function classify(p){
 if(!p||!visible(p[11],1)||!visible(p[12],1))return 'missing';
 const margin=Math.max(.045,Math.min(.11,Math.abs(p[11].x-p[12].x)*.27));
 const L=lift(p,11,13,15,margin),R=lift(p,12,14,16,margin);
 if(L===null&&R===null)return 'missing';
 if(L===1&&R===1)return 'both';
 if(R===1&&L!==1)return 'blue';
 if(L===1&&R!==1)return 'white';
 if((L===null||L<0)&&(R===null||R<0))return 'down';
 return 'middle';
}
// Face-free preview: stick arms from pose points, or a coarse mosaic in motion mode.
function drawMask(p){
 if(showFace||!pen)return;
 const W=screen.width,H=screen.height;pen.fillStyle='#203931';pen.fillRect(0,0,W,H);
 if(motion||!model){tinyPen.drawImage(video,0,0,16,12);pen.imageSmoothingEnabled=false;pen.globalAlpha=.55;pen.drawImage(tiny,0,0,W,H);pen.globalAlpha=1;return;}
 if(!p)return;
 const at=i=>visible(p[i],1)?[p[i].x*W,p[i].y*H]:null;
 pen.lineCap='round';pen.lineWidth=10;
 const line=(a,b,c)=>{const A=at(a),B=at(b);if(!A||!B)return;pen.strokeStyle=c;pen.beginPath();pen.moveTo(...A);pen.lineTo(...B);pen.stroke();};
 line(11,12,'#fff7e4');line(11,23,'#fff7e4');line(12,24,'#fff7e4');line(23,24,'#fff7e4');
 line(12,14,'#5aa0ff');line(14,16,'#5aa0ff');line(11,13,'#f4f4f4');line(13,15,'#f4f4f4');
 const L=at(11),R=at(12);if(L&&R){pen.fillStyle='#ffdb7b';pen.beginPath();pen.arc((L[0]+R[0])/2,Math.min(L[1],R[1])-Math.abs(L[0]-R[0])*.45,Math.abs(L[0]-R[0])*.28,0,7);pen.fill();}
 for(const i of [15,16]){const A=at(i);if(A){pen.fillStyle=i===16?'#5aa0ff':'#fff';pen.beginPath();pen.arc(A[0],A[1],11,0,7);pen.fill();}}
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
function judge(pose,now){
 const info=context();const key=info?.key||'practice';
 if(round!==key){round=key;armed=false;neutralSince=0;candidate='';lastPick='';}
 if(pose==='calibrating')return;
 if(pose==='missing'||pose==='both'){armed=false;neutralSince=0;candidate='';say(pose==='both'?'한 손만 들어 줘.':'양쪽 어깨가 화면에 나오게 태블릿을 살짝 뒤로 젖혀 줘.');return;}
 if(pose==='down'){neutralSince||=now;if(now-neutralSince>=180)armed=true;candidate='';say(info?.locked?'답을 제출했어.':armed?'준비 완료 · 오른손 유리, 왼손 불리':'양손을 내려 준비해 줘.');return;}
 neutralSince=0;
 if(pose!=='blue'&&pose!=='white'){candidate='';return;}
 if(info?.locked||!armed){if(info?.locked)say('답을 제출했어.');return;}
 if(candidate!==pose){candidate=pose;since=now;}
 if(now-since<370)return;
 armed=false;candidate='';const n=pose==='blue'?0:1;
 say(n===0?'오른손 · 청기 · 유리':'왼손 · 백기 · 불리');
 if(info?.open&&lastPick!==key){lastPick=key;submit(n);}
}
function loopStart(){cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);}
function loop(now){
 if(!stream)return;
 if(!document.hidden&&!model&&!motion&&video.readyState>=2&&now-lastFrame>200){lastFrame=now;drawMask();}
 if(!document.hidden&&(model||motion)&&video.readyState>=2&&video.currentTime!==lastVideo&&now-lastFrame>90){
  lastFrame=now;lastVideo=video.currentTime;
  try{if(motion){judge(motionPose(now),now);drawMask();}else{const lm=model.detectForVideo(video,now).landmarks?.[0];drawMask(lm);judge(classify(lm),now);}}
  catch{if(!motion){try{model?.close();}catch{}model=null;state='fallback';say('영상은 켜졌어. “동작 영역 맞추기”를 눌러 계속해 줘.');update();}}
 }
 frame=requestAnimationFrame(loop);
}
