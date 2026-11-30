import {GameError} from './engine.js?v=mx2slx99';
import {gradeThrow} from './throw-rules.js?v=mx2slx99';
const events=[
 ['운동회 간식권','작년에는 1,000원짜리 간식권으로 주먹밥을 2개 샀어. 올해 한 개가 1,000원이 됐다면 간식권의 구매력은?',['커졌어','작아졌어','같아'],1,'같은 간식권으로 살 수 있는 주먹밥이 2개에서 1개로 줄었어.'],
 ['응원단의 예금','예금 이자는 3%, 물가 상승률은 1%였어. 1년 뒤 이 예금으로 살 수 있는 양은?',['늘었어','줄었어','그대로야'],0,'예금 잔액이 물가보다 더 빠르게 늘었어.'],
 ['체육복 값','체육복 한 종류만 비싸졌어. 이것만 보고 나라 전체의 물가가 올랐다고 말할 수 있을까?',['말할 수 있어','여러 상품과 서비스 가격도 봐야 해'],1,'물가는 여러 상품과 서비스의 가격을 종합한 평균적인 가격 수준이야.'],
 ['약속한 상금','릴레이 상금은 5만 원으로 정해졌어. 상금을 받기 전에 물가가 예상보다 크게 올랐다면?',['같은 상금으로 더 살 수 있어','살 수 있는 양은 같아','같은 상금으로 덜 살 수 있어'],2,'받는 금액이 고정되어 있어서 물가가 오르면 상금의 실질 가치가 줄어.'],
 ['응원 가게','비용을 빼고 남은 소득이 8% 늘었고 물가도 8% 올랐어. 가게 주인의 실질 소득은?',['늘었어','같아','줄었어'],1,'소득과 물가가 같은 비율로 변하면 살 수 있는 양은 같아.'],
 ['돌려줄 돈','갚을 금액이 10만 원으로 정해진 뒤 물가가 예상보다 올랐어. 갚을 돈의 실질 가치 하락이 유리한 쪽은?',['빌린 사람','빌려준 사람'],0,'빌린 사람은 실질 가치가 낮아진 돈으로 약속한 금액을 갚을 수 있어.'],
 ['운동회 일당','일당이 4% 올랐지만 물가는 7% 올랐어. 하루 일당으로 살 수 있는 양은?',['늘었어','같아','줄었어'],2,'일당이 물가보다 적게 올랐기 때문에 실질 구매력이 낮아졌어.'],
 ['장바구니 비교','지난해 2만 원이던 같은 물건 묶음이 올해 2만 2천 원이 됐어. 구매력을 유지하려면 얼마가 필요할까?',['1만 8천 원','2만 원','2만 2천 원'],2,'같은 물건 묶음을 다시 사려면 오른 가격만큼 돈이 더 필요해.']
];
// 줄다리기 문항 (박 터뜨리기와 겹치지 않게 따로 둔다)
const tugEvents=[
 ['물가란?','여러 상품과 서비스의 가격을 종합해 평균한 것을 무엇이라고 할까?',['물가','환율','이자율'],0,'물가는 여러 상품과 서비스의 가격을 종합한 평균적인 가격 수준이야.'],
 ['계속 오르는 물가','물가가 지속적으로 오르는 현상을 무엇이라고 할까?',['디플레이션','인플레이션','구매력'],1,'물가가 지속적으로 오르는 현상이 인플레이션이야.'],
 ['돈의 가치','물가가 오르면 화폐의 가치는?',['올라간다','떨어진다','변함없다'],1,'같은 돈으로 살 수 있는 양이 줄어드니 화폐의 가치는 떨어져.'],
 ['연금 받는 할머니','매달 정해진 금액의 연금을 받는 할머니. 물가가 계속 오르면?',['유리해','불리해'],1,'받는 금액은 그대로인데 물가가 올라서 살 수 있는 양이 줄어.'],
 ['수출과 수입','우리나라 물가가 다른 나라보다 많이 오르면 우리 상품의 수출은?',['늘어난다','줄어든다'],1,'우리 상품이 상대적으로 비싸져서 수출은 줄고 수입은 늘어.'],
 ['저축할까, 살까','물가가 빠르게 오를 것 같으면 사람들은 대체로?',['저축을 늘린다','저축을 줄이고 물건을 미리 산다'],1,'화폐 가치가 떨어질 것으로 보이면 저축보다 물건이나 실물 자산을 사려는 경향이 커져.'],
 ['월급은 그대로','월급은 그대로인데 물가가 내렸어. 월급으로 살 수 있는 양은?',['늘어난다','줄어든다','그대로다'],0,'같은 월급으로 더 많이 살 수 있으니 실질 소득이 늘어.'],
 ['빚 갚는 부담','갚을 금액이 정해진 뒤 물가가 올랐어. 빌린 사람이 느끼는 실질 부담은?',['커진다','작아진다'],1,'갚을 돈의 실질 가치가 낮아져서 빌린 사람의 부담은 작아져.']
];
const eventsOf=f=>f?.kind==='tug'?tugEvents:events;
export function teamOf(p){return p.team===0||p.team===1?p.team:(p.seat??0)%2}
export function festivalChange(room,action,b,token){
 const f=room.festival,owner=room.owner===token,events=eventsOf(f);
 if(action==='fieldAnswer'){
  const p=room.players[token];
  if(!p||!f||!f.active||f.index!==b.round)throw new GameError('지금 진행 중인 문항을 확인해 줘.');
  const answers=p.fieldAnswers||={};
  if(answers[f.index]!=null)return;
  if(f.phase!=='open'||!Number.isInteger(b.choice)||b.choice<0||b.choice>=events[f.index][2].length)throw new GameError('제출 시간이 끝났거나 보기를 확인해야 해.');
  answers[f.index]=b.choice;return;
 }
 if(action==='fieldThrow'){
  const p=room.players[token];
  if(!p||f?.version!==2||f.kind==='tug'||!f.active||b.round!==f.index)throw new GameError('현재 라운드를 다시 확인해 줘.');
  if(p.fieldShots?.[f.index])return;
  if(f.phase!=='reveal'||p.fieldAnswers?.[f.index]!==events[f.index][3])throw new GameError('정답 공개 후 받은 콩주머니로 던질 수 있어.');
  const {x,y,power}=b;
  if(![x,y,power].every(Number.isFinite)||Math.abs(x)>1||Math.abs(y)>1||power<0||power>1)throw new GameError('조준 위치를 확인해 줘.');
  p.fieldShots||={};p.fieldShots[f.index]={points:gradeThrow(x,y,power),x,y};
  return;
 }
 if(!owner)throw new GameError('교사 화면에서 진행해 줘.',403);
 if(action==='fieldStart'){
  if(f?.active)return;
  if(room.phase==='open')throw new GameError('현재 깃발 문제를 마감하고 시작해 줘.');
  if(f){
   const last=festivalView(room,null,true);
   (room.fieldPast||=[]).push({version:f.version||1,...(f.kind?{kind:f.kind}:{}),hits:last.teams.map(t=>t.hits),records:last.records||[]});if(room.fieldPast.length>5)room.fieldPast.shift();
   for(const p of Object.values(room.players)){delete p.fieldAnswers;delete p.fieldShots;}
  }
  room.festival={version:2,...(b.kind==='tug'?{kind:'tug'}:{}),active:true,index:0,phase:'open',goal:0};return;
 }
 if(!f||!f.active||b.round!==f.index||b.fieldPhase!==f.phase)return;
 if(action==='fieldReturn'&&f.phase==='end'){f.active=false;return;}
 if(f.phase==='open'&&['fieldReveal','fieldEnd'].includes(action)){
  if(!f.goal)f.goal=Math.max(2,Math.ceil(Object.keys(room.players).length/2));
  f.phase=action==='fieldReveal'?'reveal':'end';return;
 }
 if(action==='fieldEnd'){f.phase='end';return;}
 if(action==='fieldNext'&&f.phase==='reveal'){
  if(f.index+1===events.length)f.phase='end';
  else{f.phase='open';f.index++;}
 }
}
export function festivalView(room,player,teacher){
 const f=room.festival;if(!f)return null;
 const [title,text,options,correct,why]=events[f.index],shown=f.phase!=='open';
 if(f.version===2)return rallyView(room,player,teacher);
 const teams=[0,1].map(()=>({members:0,hits:0,roundHits:0}));
 let submitted=0;
 for(const p of Object.values(room.players||{})){
  const team=teams[teamOf(p)];team.members++;
  if(p.fieldAnswers?.[f.index]!=null)submitted++;
  for(const [round,choice] of Object.entries(p.fieldAnswers||{})){
   if(+round===f.index&&!shown)continue;
   if(choice===events[round][3]){team.hits++;if(+round===f.index)team.roundHits++;}
  }
 }
 return {active:f.active,phase:f.phase,index:f.index,length:events.length,goal:f.goal||Math.max(2,Math.ceil(Object.keys(room.players||{}).length/2)),teams,submitted,title,text,options,...(shown?{correct,why}:{}),...(player?{team:teamOf(player),choice:player.fieldAnswers?.[f.index]??null}:{}),
 ...(teacher&&f.phase==='end'?{records:Object.values(room.players||{}).map(p=>({name:p.name,team:teamOf(p),hits:Object.entries(p.fieldAnswers||{}).filter(([round,v])=>v!=null&&v===events[round][3]).length,total:Object.values(p.fieldAnswers||{}).filter(v=>v!=null).length}))}:{}),...(teacher&&room.fieldPast?.length?{past:room.fieldPast}:{})};
}

function rallyView(room, player, teacher) {
 const f=room.festival, tug=f.kind==='tug', events=eventsOf(f), [title,text,options,correct,why]=events[f.index];
 const open=f.phase==='open', end=f.phase==='end', players=Object.values(room.players||{});
 const teams=[0,1].map(()=>({members:0,hits:0,roundHits:0}));
 const volleys=[], records=[], pulls=events.map(()=>[0,0]);
 let submitted=0, ready=0;
 for(const p of players){
  const side=teamOf(p),team=teams[side],answers=p.fieldAnswers||{},shots=p.fieldShots||{};
  const record={name:p.name,team:side,hits:0,correct:0,perfect:0,total:0};
  team.members++;
  if(answers[f.index]!=null)submitted++;
  for(const [n,choice] of Object.entries(answers)){
   const round=Number(n);
   if(choice==null||round>f.index||(round===f.index&&open))continue;
   record.total++;
   if(choice!==events[round][3])continue;
   record.correct++;
   const shot=shots[n],current=round===f.index;
   if(current)ready++;
   pulls[round][side]++;
   const points=tug?1:shot?.points??(current&&!end?0:1);
   record.hits+=points;team.hits+=points;
   if(points===2)record.perfect++;
   if(current){
    team.roundHits+=points;
    if(shot)volleys.push({id:f.index+'-'+p.seat,seat:p.seat,team:side,animal:p.animal,name:p.name,...shot});
   }
  }
  records.push(record);
 }
 const step=([a,b])=>(a/Math.max(1,teams[0].members)-b/Math.max(1,teams[1].members))*34;
 const rope=Math.max(-100,Math.min(100,Math.round(pulls.reduce((sum,x)=>sum+step(x),0))));
 return {version:2,...(tug?{kind:'tug',rope,pull:open?0:Math.round(step(pulls[f.index]))}:{}),active:f.active,phase:f.phase,index:f.index,length:events.length,goal:f.goal||Math.max(2,Math.ceil(players.length/2)),
  teams,submitted,title,text,options,volleys,ready,...(!open?{correct,why}:{}),
  ...(player?{team:teamOf(player),choice:player.fieldAnswers?.[f.index]??null,shot:player.fieldShots?.[f.index]??null,
  ...(end?{personal:records.find(r=>r.name===player.name)}:{})}:{}),
  ...(end&&teacher?{records}:{}),...(teacher&&room.fieldPast?.length?{past:room.fieldPast}:{}),...(room.show?{leaders:[...records].sort((a,b)=>b.hits-a.hits||b.correct-a.correct).slice(0,5).map(r=>({name:r.name,hits:r.hits}))}:{})};
}
