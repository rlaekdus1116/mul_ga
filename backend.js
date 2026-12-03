// GitHub Pages(서버 없는) 배포용 연결. scripts/pages.mjs가 이 파일을 site/backend.js로 복사한다.
// 수업방은 Firebase Realtime Database의 rooms/mulga_<반 코드> 아래에 저장된다.
import {GameError,mutate,view} from './engine.js?v=mx6tf4w9';
import {practice,exchangePractice} from './questions.js?v=mx6tf4w9';

export const FIREBASE_CONFIG={
 apiKey:"AIzaSyDiehLZ1aKv8E3N_pD4bNmw0zgMexau99U",
 authDomain:"marketgo-80ab5.firebaseapp.com",
 databaseURL:"https://marketgo-80ab5-default-rtdb.firebaseio.com",
 projectId:"marketgo-80ab5",
 storageBucket:"marketgo-80ab5.firebasestorage.app",
 messagingSenderId:"666715038541",
 appId:"1:666715038541:web:b0f84a9703aa70aeca4d04"
};
const ROOT='rooms/mulga_';
const SDK='https://www.gstatic.com/firebasejs/10.12.2/';

const teacherPage=()=>/teacher\.html$/.test(location.pathname);
export const pages={student:'./',teacher:'teacher.html',settings:false,isTeacher:teacherPage,isStudent:()=>!teacherPage()};

const fail=(message,status)=>Object.assign(Error(message),{status});
const offline=()=>fail('서버에 연결할 수 없어. 인터넷 연결을 확인해 줘.',503);
let loading,offset=0;
// Firebase 서버 시각에 맞춘 현재 시각(제한 시간 표시·기록용)
export const clock=()=>Date.now()+offset;
function firebase(){
 return loading||=(async()=>{
  const [{initializeApp},d]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-database.js')]);
  const db=d.getDatabase(initializeApp(FIREBASE_CONFIG));
  d.onValue(d.ref(db,'.info/serverTimeOffset'),s=>{offset=s.val()||0});
  return {d,db};
 })().catch(()=>{loading=null;throw offline()});
}
// Realtime Database는 숫자 키 객체를 배열로 바꾸고 빈 값을 지운다. 엔진이 쓰는 모양으로 되돌린다.
export function tidy(room){
 if(!room)return null;
 room.players||={};
 for(const p of Object.values(room.players))for(const k of ['answers','fieldAnswers','fieldShots','fieldAt','fieldCheers'])
  if(p[k])p[k]=Object.fromEntries(Object.entries(p[k]).filter(([,v])=>v!=null));
 return room;
}
const rooms=new Map();
function watch(f,code){
 let w=rooms.get(code);
 if(!w){
  let done;w={room:undefined,denied:false,ready:new Promise(r=>done=r)};rooms.set(code,w);
  f.d.onValue(f.d.ref(f.db,ROOT+code),s=>{w.room=tidy(s.val());done()},()=>{w.denied=true;rooms.delete(code);done()});
 }
 return w;
}
async function tokenHash(raw){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}

export async function call(path,b,auth){
 if(path==='practice')return practice;
 if(path==='practiceExchange')return exchangePractice;
 if(!/^[a-zA-Z0-9-]{32,80}$/.test(auth||''))throw fail('수업방 접근 키를 확인해 줘.',403);
 const token=await tokenHash(auth),f=await firebase();
 const run=(code,update)=>f.d.runTransaction(f.d.ref(f.db,ROOT+code),update,{applyLocally:false}).catch(()=>{throw fail('Firebase에 저장하지 못했어. 인터넷 연결과 데이터베이스 규칙(rooms)을 확인해 줘.',502)});
 if(path==='create'){
  for(let n=0;n<10;n++){
   const code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
   const room={code,topic:b?.topic==='exchange'?'exchange':'price',label:String(b?.label||'우리 반').trim().slice(0,35)||'우리 반',owner:token,phase:'lobby',index:-1,show:false,start:0,storage:'Firebase'};
   const r=await run(code,cur=>cur===null?room:undefined);
   if(r.committed)return view(tidy(r.snapshot.val()),token,clock());
  }
  throw fail('수업방을 다시 만들어 줘.',409);
 }
 const m=path.match(/^(\d{6})\/(\w+)$/);
 if(!m)throw fail('요청한 화면을 찾을 수 없어.',404);
 const [,code,action]=m,w=watch(f,code);await w.ready;
 if(w.denied)throw fail('Firebase에서 수업방을 읽을 수 없어. 데이터베이스 규칙(rooms)을 확인해 줘.',502);
 const missing=()=>fail('반 코드에 맞는 수업방이 없어. 여섯 자리를 확인해 줘.',404);
 try{
  if(action==='state'){if(!w.room)throw missing();return view(w.room,token,clock())}
  let stop=null;
  const r=await run(code,cur=>{
   stop=null;if(cur===null)return cur;
   const room=tidy(cur);
   try{mutate(room,action,b||{},token,clock())}catch(e){stop=e;return}
   return JSON.parse(JSON.stringify(room));
  });
  if(stop)throw stop;
  const room=tidy(r.snapshot.val());if(!room)throw missing();
  w.room=room;return view(room,token,clock());
 }catch(e){
  if(e instanceof GameError||e.status)throw fail(e.message,e.status);
  throw fail('연결이 잠시 끊겼어. 잠시 후 다시 시도해 줘.',503);
 }
}
