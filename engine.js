import {festivalChange,festivalView,teamOf,festivalMisses} from './festival.js?v=mx6t1h7y';
import {animals,animalId} from './animals.js?v=mx6t1h7y';
import {questions,publicQuestion,answerOf,roleCard,flagCount,questionOf} from './questions.js?v=mx6t1h7y';
export class GameError extends Error {constructor(message,status=400){super(message);this.status=status;}}
const deny=()=>{throw new GameError("입장 정보를 확인해 줘.",403)};
function cleanName(room,raw,self){
 const name=String(raw||'').trim().slice(0,18);if(!name)throw new GameError("이름을 입력해 줘.");
 if(Object.values(room.players).some(p=>p!==self&&p.name===name))throw new GameError("같은 이름이 있어. 다른 이름을 써 줘.");
 return name;
}
function findByName(room,name){
 const hit=Object.entries(room.players).find(([,p])=>p.name===name);
 if(!hit)throw new GameError("그 학생을 찾을 수 없어. 화면을 새로 고쳐 줘.",404);
 return hit;
}
const teacherTools=['rename','kick','allow','team','balance'];
const limits=[0,10,15,20,30];
const limitOf=room=>limits.includes(room.limit)?room.limit:20;
// 방금까지 공개된 문항 기준 연속 정답 수
function streakOf(player,before){let n=0;for(let k=before-1;k>=0&&player.answers?.[k]?.correct;k--)n++;return n}
export function stats(player,before=Infinity){
 const answers=Object.values(player.answers||{}).filter(a=>a && a.index<before), correct=answers.filter(a=>a.correct);
 const accuracy=answers.length?Math.round(correct.length*100/answers.length):0;
 // 청기백기는 카메라 인식 시간이 기기마다 달라서 빠르기를 점수·순위에 넣지 않는다.
 const timed=correct.filter(a=>a.index>=flagCount),speed=timed.reduce((s,a)=>s+Math.max(0,20-Math.floor(a.ms/1000)),0);
 const marks=questions.map((_,k)=>{const a=(player.answers||{})[k];return !a||a.index>=before?'':a.correct?'O':'X'});
 return {marks,name:player.name,correct:correct.length,total:answers.length,accuracy,ms:timed.length?Math.round(timed.reduce((s,a)=>s+a.ms,0)/timed.length):null,score:1000*correct.length+speed+Math.round(accuracy/2),quizCorrect:correct.filter(a=>a.index>=flagCount).length,quizTotal:answers.filter(a=>a.index>=flagCount).length};
}
export function ranked(room,before=Infinity){
 const rows=Object.values(room.players||{}).map(p=>stats(p,before));
 rows.sort((a,b)=>b.score-a.score||b.correct-a.correct||b.accuracy-a.accuracy||(a.ms??Infinity)-(b.ms??Infinity)||a.name.localeCompare(b.name,'ko'));
 let last='',rank=0;return rows.map((p,i)=>{let k=[p.score,p.correct,p.accuracy,p.ms].join('/');if(k!==last)rank=i+1;last=k;return {...p,rank}});
}
export function mutate(room,action,body,token,now){
 room.players||={};
 const i=room.index;
 if(action.startsWith('field'))return festivalChange(room,action,body,token,now);
 if(room.festival?.active&&!['rank','join','timer',...teacherTools].includes(action))throw new GameError('팀 박 터뜨리기가 진행 중이야.');
 if(action==='join'){
   if(room.players[token])return;
   const ended=room.phase==='end'&&!(room.festival?.active&&room.festival.phase!=='end');
   let name=String(body.name||'').trim().slice(0,18);if(!name)throw new GameError("이름을 입력해 줘.");
   const same=Object.entries(room.players).find(([,p])=>p.name===name);
   if(same){
     const [oldToken,p]=same;
     if(!(p.rejoinUntil>now))throw new GameError("같은 이름이 있어. 처음 입장이면 이름 뒤에 학번 끝 두 자리를 붙여 줘. 기기를 바꿨다면 선생님께 '재입장 허용'을 부탁해 줘.");
     delete p.rejoinUntil;delete room.players[oldToken];room.players[token]=p;return;
   }
   if(ended)throw new GameError("이미 끝난 수업이야. 반 코드를 확인해 줘.");
   const list=Object.values(room.players);
   if(list.length>=120)throw new GameError("이 수업방의 정원이 찼어.");
   const size=[0,0];for(const p of list)size[teamOf(p)]++;
   room.players[token]={name,animal:animalId(body.animal),seat:list.reduce((m,p)=>Math.max(m,(p.seat??0)+1),0),team:size[1]<size[0]?1:0,answers:{}};return;
 }
 if(action==='animal'){
   const student=room.players[token];if(!student)deny();
   if(room.phase!=='lobby')throw new GameError('동물은 대기실에서 바꿀 수 있어.');
   if(typeof body.animal!=='string'||!Object.hasOwn(animals,body.animal))throw new GameError('동물을 골라 줘.');
   student.animal=body.animal;return;
 }
 if(action==='answer'){
   const p=room.players[token];if(!p)deny();p.answers||={};
   if(p.answers[body.index]&&!questions[body.index]?.ox)return;
   if(room.phase!=='open'||i!==body.index)throw new GameError("이 문제의 제출이 마감됐어.");
   if(limitOf(room)&&now>room.start+limitOf(room)*1000+2500)throw new GameError("시간이 끝났어.");
   if(!Number.isInteger(body.choice)||body.choice<0||body.choice>=(questions[i].options||[0,1]).length)throw new GameError("보기를 골라 줘.");
   p.answers[i]={index:i,choice:body.choice,correct:body.choice===answerOf(i,room.topic),ms:Math.max(0,now-room.start)};
   return;
 }
 if(action==='rename'&&token!==room.owner){
   const p=room.players[token];if(!p)deny();
   if(room.phase!=='lobby')throw new GameError('이름은 대기실에서 바꿀 수 있어. 지금은 선생님께 부탁해 줘.');
   p.name=cleanName(room,body.to,p);return;
 }
 if(token!==room.owner)deny();
 if(action==='balance'){
   Object.values(room.players).sort((a,b)=>(a.seat??0)-(b.seat??0)).forEach((p,k)=>{p.team=k%2});return;
 }
 if(teacherTools.includes(action)){
   const [key,p]=findByName(room,body.name);
   if(action==='rename')p.name=cleanName(room,body.to,p);
   if(action==='kick')delete room.players[key];
   if(action==='allow'){if(body.on===false)delete p.rejoinUntil;else p.rejoinUntil=now+5*60*1000;}
   if(action==='team'){if(body.team!==0&&body.team!==1)throw new GameError('팀을 골라 줘.');p.team=body.team;}
   return;
 }
 if(action==='rank'){room.show=body.show===true;return}
 if(action==='timer'){if(!limits.includes(body.seconds))throw new GameError('제한 시간을 골라 줘.');room.limit=body.seconds;return}
 if(body.phase!==room.phase||body.index!==i) return;
 if(action==='end'){room.phase='end';return}
 // 개인 종목(청기백기·OX 달리기)은 각각 어디까지 열었는지 기억해 두고, 고르면 그다음 문항부터 이어 간다.
 const reach=room.reach||={},nextFlag=reach.f||0,nextOx=reach.o||flagCount;
 const openAt=k=>{room.index=k;room.phase='open';room.start=now;if(k<flagCount)reach.f=Math.max(nextFlag,k+1);else reach.o=Math.max(nextOx,k+1)};
 if(action==='jump'){
   const k=body.to==='ox'?nextOx:nextFlag,limit=body.to==='ox'?questions.length:flagCount;
   if(k>=limit)throw new GameError('이 종목은 준비한 문제를 모두 했어.');
   openAt(k);return;
 }
 if(action==='reveal'&&room.phase==='open'){room.phase='reveal';return}
 if(action==='next'&&['lobby','reveal'].includes(room.phase)){
   const k=room.phase==='lobby'?nextFlag:i+1===flagCount?nextOx:i+1;
   if(k>=questions.length||(i<flagCount&&room.phase==='lobby'&&k>=flagCount)){room.phase='end';return}
   openAt(k);return;
 }
 throw new GameError("현재 단계에서 사용할 수 없는 진행 방식이야.");
}
export function view(room,token,now=Date.now()){
 const teacher=room.owner===token,p=(room.players||{})[token];if(!teacher&&!p)deny();
 const q=questions[room.index],revealed=room.phase==='reveal'||room.phase==='end',flag=!!q?.news;
 const shown=room.phase==='open'?room.index:room.index+1,card=flag?roleCard(room.index,undefined,room.topic):null;
 const players=Object.values(room.players||{}),cur=p?.answers?.[room.index];
 const out={teacher,topic:room.topic||"price",code:room.code,label:room.label,phase:room.phase,index:room.index,show:!!room.show,storage:room.storage,count:players.length,submitted:players.filter(p=>p.answers?.[room.index]).length,question:publicQuestion(room.index,room.topic),length:questions.length,flags:flagCount,limit:limitOf(room)};
 if(teacher){out.reach={flags:room.reach?.f||0,ox:(room.reach?.o||flagCount)-flagCount};const kinds=[...(room.fieldPast||[]),...(room.festival?[room.festival]:[])].map(f=>f.kind||'gourd');out.played={tug:kinds.includes('tug'),gourd:kinds.includes('gourd'),relay:kinds.includes('relay')};}
 if(room.phase==='open'&&out.limit)out.deadline=room.start+out.limit*1000;
 if(room.festival)out.festival=festivalView(room,p,teacher);
 if(q&&revealed&&!flag){const t=questionOf(room.index,room.topic);Object.assign(out,{correct:t.answer,why:t.why})}
 if(card&&revealed)Object.assign(out,{correct:card.answer,why:card.why});
 if(p){out.mine={name:p.name,animal:animalId(p.animal),choice:cur?.choice,streak:streakOf(p,shown)};if(revealed)out.mine.stats=stats(p);if(room.phase==='end'){
   // 끝난 뒤 다시 보기: 수업에서 실제로 열었던 문항만(못 낸 문항 포함) 정답과 함께 보낸다.
   const flagsOpened=room.reach?.f||0,oxOpened=room.reach?.o||flagCount;
   out.review=questions.map((q,k)=>{
    const a=p.answers?.[k],opened=k<flagCount?k<flagsOpened:k<oxOpened;if(!a&&!opened)return null;
    const c=q.news?roleCard(k,undefined,room.topic):questionOf(k,room.topic),pub=publicQuestion(k,room.topic);
    return {q:c.who,text:pub.text,options:pub.options,answer:c.answer,choice:a?a.choice:null,correct:!!a?.correct,why:c.why};
   }).filter(Boolean);
  }}
 out.people=players.map((student,i)=>{const a=student.answers?.[room.index];return {name:student.name,animal:animalId(student.animal),seat:student.seat??i,team:teamOf(student),streak:streakOf(student,shown),...(teacher&&student.rejoinUntil>now?{rejoin:true}:{}),submitted:!!a,...(a&&(teacher||revealed)?{choice:a.choice}:{}),...(a&&revealed?{right:a.correct}:{})}}).sort((a,b)=>a.seat-b.seat);
 if(teacher)out.results=ranked(room);
 // 교사 수업 결과: 많이 틀린 문제 TOP 3(틀린 학생 수 순, 같으면 틀린 비율 순). 수업에서 연 문항 + 가장 최근 팀 경기.
 if(teacher&&room.phase==='end'){
  const flagsOpened=room.reach?.f||0,oxOpened=room.reach?.o||flagCount,list=[];
  questions.forEach((q,k)=>{
   if(!(k<flagCount?k<flagsOpened:k<oxOpened))return;
   let answered=0,wrong=0;for(const st of players){const a=st.answers?.[k];if(!a)continue;answered++;if(!a.correct)wrong++}
   const c=q.news?roleCard(k,undefined,room.topic):questionOf(k,room.topic),pub=publicQuestion(k,room.topic);
   list.push({q:(q.ox?'OX 달리기':'청기백기')+' · '+c.who,text:pub.text,options:pub.options,answer:c.answer,why:c.why,answered,wrong});
  });
  out.hard=[...list,...festivalMisses(room)].filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.wrong/b.answered-a.wrong/a.answered).slice(0,3);
 }
 if(room.show&&!teacher){out.results=ranked(room,room.phase==="open"?room.index:Infinity).map(({marks,...r})=>r);}
 return out;
}
