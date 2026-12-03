import {GameError} from './engine.js?v=mx6tci4h';
import {gradeThrow} from './throw-rules.js?v=mx6tci4h';
const events=[
 ['운동회 간식권','작년에는 1,000원짜리 간식권으로 주먹밥을 2개 샀어. 올해 한 개가 1,000원이 됐다면 간식권으로 살 수 있는 주먹밥은?',['늘었어','줄었어','같아'],1,'같은 간식권으로 살 수 있는 주먹밥이 2개에서 1개로 줄었어.'],
 ['응원단의 예금','예금 이자는 3%, 물가 상승률은 1%였어. 1년 뒤 이 예금으로 살 수 있는 양은?',['늘었어','줄었어','그대로야'],0,'예금 잔액이 물가보다 더 빠르게 늘었어.'],
 ['체육복 값','체육복 한 종류만 비싸졌어. 이것만 보고 나라 전체의 물가가 올랐다고 말할 수 있을까?',['말할 수 있어','여러 상품과 서비스 가격도 봐야 해'],1,'물가는 여러 상품과 서비스의 가격을 종합한 평균적인 가격 수준이야.'],
 ['약속한 상금','릴레이 상금은 5만 원으로 정해졌어. 상금을 받기 전에 물가가 예상보다 크게 올랐다면?',['같은 상금으로 더 살 수 있어','살 수 있는 양은 같아','같은 상금으로 덜 살 수 있어'],2,'받는 금액은 5만 원 그대로인데 물가가 올라서, 그 돈으로 살 수 있는 양이 줄어.'],
 ['응원 가게','비용을 빼고 남은 소득이 8% 늘었고 물가도 8% 올랐어. 가게 주인이 그 소득으로 살 수 있는 양은?',['늘었어','같아','줄었어'],1,'소득과 물가가 같은 비율로 변하면 살 수 있는 양은 같아.'],
 ['돌려줄 돈','갚을 금액이 10만 원으로 정해진 뒤 물가가 예상보다 올랐어. 누구에게 유리할까?',['빌린 사람','빌려준 사람'],0,'10만 원으로 살 수 있는 양이 줄어서, 같은 10만 원을 갚아도 빌린 사람의 부담이 줄어.'],
 ['운동회 일당','일당이 4% 올랐지만 물가는 7% 올랐어. 하루 일당으로 살 수 있는 양은?',['늘었어','같아','줄었어'],2,'일당은 4% 올랐는데 물건값은 7%나 올라서, 일당으로 살 수 있는 양이 줄었어.'],
 ['장바구니 비교','지난해 2만 원이던 같은 물건 묶음이 올해 2만 2천 원이 됐어. 작년과 똑같이 사려면 얼마가 필요할까?',['1만 8천 원','2만 원','2만 2천 원'],2,'같은 물건 묶음을 다시 사려면 오른 가격만큼 돈이 더 필요해.']
];
// 줄다리기 문항 (박 터뜨리기와 겹치지 않게 따로 둔다)
const tugEvents=[
 ['물가란?','여러 상품과 서비스의 가격을 종합해 평균한 것을 무엇이라고 할까?',['물가','환율','이자율'],0,'물가는 여러 상품과 서비스의 가격을 종합한 평균적인 가격 수준이야.'],
 ['계속 오르는 물가','물가가 지속적으로 오르는 현상을 무엇이라고 할까?',['디플레이션','인플레이션','환율'],1,'물가가 지속적으로 오르는 현상이 인플레이션이야.'],
 ['돈의 가치','물가가 오르면 화폐의 가치는?',['올라간다','떨어진다','변함없다'],1,'같은 돈으로 살 수 있는 양이 줄어드니 화폐의 가치는 떨어져.'],
 ['연금 받는 할머니','매달 정해진 금액의 연금을 받는 할머니. 물가가 계속 오르면?',['유리해','불리해'],1,'받는 금액은 그대로인데 물가가 올라서 살 수 있는 양이 줄어.'],
 ['수출과 수입','우리나라 물가가 다른 나라보다 많이 오르면 우리 상품의 수출은?',['늘어난다','줄어든다'],1,'우리 상품이 상대적으로 비싸져서 수출은 줄고 수입은 늘어.'],
 ['저축할까, 살까','물가가 빠르게 오를 것 같으면 사람들은 대체로?',['저축을 늘린다','저축을 줄이고 물건을 미리 산다'],1,'화폐 가치가 떨어질 것으로 보이면 저축보다 물건이나 실물 자산을 사려는 경향이 커져.'],
 ['월급은 그대로','월급은 그대로인데 물가가 내렸어. 월급으로 살 수 있는 양은?',['늘어난다','줄어든다','그대로다'],0,'물건값이 싸져서 같은 월급으로 더 많이 살 수 있어.'],
 ['빚 갚는 부담','갚을 금액이 정해진 뒤 물가가 올랐어. 빌린 사람이 갚는 부담은?',['커진다','작아진다'],1,'갚을 돈은 그대로인데 그 돈으로 살 수 있는 양이 줄어서, 빌린 사람의 부담은 작아져.']
];
// 계주 문항: 짧게 읽고 바로 고를 수 있게. 정답 비율이 높은 팀의 주자가 더 빨리 달린다.
const relayEvents=[
 ['과자 한 봉지','작년에 1,000원이던 과자가 올해 1,200원이 됐어. 1,000원으로 이 과자를 살 수 있을까?',['살 수 있어','살 수 없어'],1,'과자 값이 올라서 1,000원으로는 모자라. 물가가 오르면 같은 돈으로 살 수 있는 양이 줄어.'],
 ['용돈 1만 원','용돈은 1만 원 그대로인데 물가가 올랐어. 용돈으로 살 수 있는 양은?',['늘어','줄어','그대로야'],1,'받는 돈은 같은데 물건값이 올라서 살 수 있는 양이 줄어.'],
 ['물가가 내리면','물가가 내리면 같은 돈으로 살 수 있는 양은?',['늘어','줄어'],0,'물건값이 싸지니까 같은 돈으로 더 많이 살 수 있어.'],
 ['월급도 물가도 5%','월급이 5% 오르고 물가도 5% 올랐어. 월급으로 살 수 있는 양은?',['늘어','줄어','그대로야'],2,'월급과 물가가 같은 비율로 오르면 살 수 있는 양은 그대로야.'],
 ['저금통 10만 원','저금통에 10만 원을 3년 동안 넣어 뒀는데 그동안 물가가 올랐어. 이 돈으로 살 수 있는 양은?',['늘었어','줄었어','그대로야'],1,'돈의 액수는 그대로지만 물건값이 올라서 살 수 있는 양이 줄었어.'],
 ['빌린 사람, 빌려준 사람','물가가 많이 오르면 누가 유리할까?',['돈을 빌린 사람','돈을 빌려준 사람'],0,'갚을 돈의 액수는 정해져 있는데 그 돈으로 살 수 있는 양이 줄어. 그래서 빌린 사람이 유리해.'],
 ['집을 가진 사람','물가가 오를 때 집값도 함께 올랐어. 집을 가진 사람은?',['유리해','불리해'],0,'가진 집의 가격이 올라서 재산의 가치가 지켜지거나 늘어.'],
 ['정해진 돈을 받는 사람','물가가 빨리 오르면 특히 힘들어지는 사람은?',['물건을 많이 가진 사람','매달 정해진 돈을 받는 사람'],1,'연금처럼 정해진 돈을 받는 사람은 받는 돈은 그대로인데 살 수 있는 양이 줄어.']
];
// 환율 주제(수업방을 '환율'로 만들면 팀 경기도 이 문제로 한다). 보기·정답 형식은 위와 같다.
const tugFX=[
 ['환율이란?','우리 돈과 다른 나라 돈을 바꾸는 비율을 무엇이라고 할까?',['환율','물가','이자율'],0,'환율은 두 나라 돈을 바꾸는 비율이야.'],
 ['1달러 = 1,300원','1달러에 1,200원이던 것이 1,300원이 됐어. 원/달러 환율은?',['올랐다','내렸다','그대로다'],0,'1달러를 사는 데 필요한 원화가 늘었으니 환율이 오른 거야.'],
 ['원화의 가치','원/달러 환율이 오르면 원화의 가치는?',['올라간다','떨어진다','변함없다'],1,'1달러에 더 많은 원화를 내야 하니 원화의 가치는 떨어진 거야.'],
 ['수출 회사','원/달러 환율이 오르면 미국에 물건을 파는 수출 회사는?',['유리해','불리해'],0,'달러로 번 돈을 원화로 바꾸면 더 많은 원화가 돼.'],
 ['미국 여행','원/달러 환율이 내리면 미국 여행 비용은?',['늘어난다','줄어든다'],1,'같은 달러를 더 적은 원화로 살 수 있어.'],
 ['달러를 찾는 사람','해외여행·유학으로 달러를 사려는 사람이 크게 늘었어. 원/달러 환율은?',['오른다','내린다'],0,'달러를 찾는 사람이 많아지면 달러 값, 곧 환율이 올라.'],
 ['수입 바나나','원/달러 환율이 오르면 수입 바나나 값은?',['오를 수 있다','내릴 수 있다'],0,'바나나를 사 오는 데 원화가 더 들어서 값이 오를 수 있어.'],
 ['외국인 관광객','원/달러 환율이 오르면 한국에 놀러 온 미국인 관광객은?',['유리해','불리해'],0,'같은 달러를 바꾸면 원화를 더 많이 받아서 한국에서 더 많이 쓸 수 있어.']
];
const gourdFX=[
 ['응원 머리띠 직구','10달러짜리 응원 머리띠를 해외 직구하려는데 원/달러 환율이 1,200원에서 1,300원이 됐어. 내야 할 돈은?',['1만 원','1만 2천 원','1만 3천 원'],2,'10달러 × 1,300원 = 1만 3천 원이야. 환율이 올라 원화를 더 내야 해.'],
 ['체육복 수출 회사','체육복을 한 벌에 20달러를 받고 미국에 팔아. 원/달러 환율이 오르면 한 벌에 받는 원화는?',['늘어','줄어','같아'],0,'같은 20달러를 원화로 바꾸면 더 많은 원화가 돼.'],
 ['미국 친구의 선물','미국 친구가 100달러를 줬어. 원/달러 환율이 내린 뒤 원화로 바꾸면 받는 돈은?',['늘어','줄어','같아'],1,'1달러로 받는 원화가 줄어서 바꾼 돈도 줄어.'],
 ['원료를 사 오는 공장','달러로 원료를 사 오는 공장. 원/달러 환율이 오르면 원료를 사는 데 드는 원화는?',['늘어','줄어','같아'],0,'같은 달러를 사는 데 원화가 더 들어.'],
 ['유학 간 언니','미국에서 공부하는 언니에게 매달 1,000달러를 보내. 원/달러 환율이 내리면 우리 집 부담은?',['커져','작아져','같아'],1,'1,000달러를 보내는 데 필요한 원화가 줄어.'],
 ['달러 저금통','달러를 모아 둔 저금통이 있어. 원/달러 환율이 오른 뒤 원화로 바꾸면?',['더 많은 원화를 받아','더 적은 원화를 받아','같아'],0,'1달러가 더 많은 원화로 바뀌니까 이득이야.'],
 ['환율과 물가','원/달러 환율이 크게 오르면 우리나라 물가는?',['오를 수 있다','내릴 수 있다'],0,'수입품과 원료를 사 오는 데 원화가 더 들어서 물건값이 오를 수 있어.'],
 ['원화가 강해지면','원/달러 환율이 1,400원에서 1,200원으로 내렸어. 원화의 가치는?',['올랐다','떨어졌다','그대로다'],0,'1달러를 더 적은 원화로 살 수 있으니 원화의 가치가 올라간 거야.']
];
const relayFX=[
 ['1달러 사기','1달러에 1,000원이던 환율이 1,200원이 됐어. 1,000원으로 1달러를 살 수 있을까?',['살 수 있어','살 수 없어'],1,'이제 1달러를 사려면 1,200원이 필요해.'],
 ['미국 여행','원/달러 환율이 올랐어. 미국 여행을 가는 사람은?',['유리해','불리해'],1,'같은 달러를 사는 데 원화가 더 들어.'],
 ['수출 회사','원/달러 환율이 올랐어. 미국에 물건을 파는 회사는?',['유리해','불리해'],0,'달러로 번 돈을 원화로 바꾸면 더 많아져.'],
 ['수입 장난감 가게','원/달러 환율이 내렸어. 미국에서 장난감을 사 오는 가게는?',['유리해','불리해'],0,'같은 장난감을 더 적은 원화로 사 올 수 있어.'],
 ['원화의 가치','원/달러 환율이 내리면 원화의 가치는?',['올라','떨어져'],0,'1달러를 더 적은 원화로 살 수 있으니 원화의 가치가 오른 거야.'],
 ['외국인 관광객','원/달러 환율이 오르면 한국에 놀러 오는 외국인 관광객은?',['늘어날 수 있어','줄어들 수 있어'],0,'외국인에게 한국 여행이 싸게 느껴져서 관광객이 늘 수 있어.'],
 ['달러로 빌린 돈','달러로 돈을 빌린 회사. 원/달러 환율이 오르면 갚을 부담은?',['커져','작아져'],0,'같은 달러를 갚는 데 원화가 더 많이 필요해.'],
 ['달러를 찾는 사람','달러를 사려는 사람이 크게 늘었어. 원/달러 환율은?',['올라','내려'],0,'달러를 찾는 사람이 많아지면 달러 값, 곧 환율이 올라.']
];
export const relayNames=['빨강팀','파랑팀','노랑팀','초록팀','보라팀','주황팀'];
const eventsOf=f=>{const fx=f?.topic==='exchange';return f?.kind==='tug'?(fx?tugFX:tugEvents):f?.kind==='relay'?(fx?relayFX:relayEvents):(fx?gourdFX:events)};
const bySeat=room=>Object.entries(room.players||{}).sort(([,a],[,b])=>(a.seat??0)-(b.seat??0));
// 계주 팀: 시작할 때 자리 순서대로 나눠 둔 배정(roster)을 쓴다. 그 뒤에 들어온 학생은 인원이 가장 적은 팀으로.
function squadsOf(room){
 const f=room.festival,n=f.squads,list=bySeat(room),size=Array(n).fill(0),out=new Map();
 for(const [t] of list){const k=f.roster?.[t];if(Number.isInteger(k)&&k>=0&&k<n){out.set(t,k);size[k]++}}
 for(const [t] of list)if(!out.has(t)){const k=size.indexOf(Math.min(...size));out.set(t,k);size[k]++}
 return out;
}
export function teamOf(p){return p.team===0||p.team===1?p.team:(p.seat??0)%2}
export function festivalChange(room,action,b,token,now=Date.now()){
 const f=room.festival,owner=room.owner===token,events=eventsOf(f);
 if(action==='fieldAnswer'){
  const p=room.players[token];
  if(!p||!f||!f.active||f.index!==b.round)throw new GameError('지금 진행 중인 문항을 확인해 줘.');
  const answers=p.fieldAnswers||={};
  if(answers[f.index]!=null)return;
  if(f.phase!=='open'||!Number.isInteger(b.choice)||b.choice<0||b.choice>=events[f.index][2].length)throw new GameError('제출 시간이 끝났거나 보기를 확인해야 해.');
  answers[f.index]=b.choice;(p.fieldAt||={})[f.index]=now;return;
 }
 // 계주 응원: 문제마다 한 번(파이어베이스 쓰기 횟수를 줄이려고). 속도에는 영향 없음.
 if(action==='fieldCheer'){
  const p=room.players[token];
  if(!p||f?.kind!=='relay'||!f.active||f.phase==='end'||b.round!==f.index)throw new GameError('지금은 응원할 수 없어.');
  (p.fieldCheers||={})[f.index]=1;return;
 }
 if(action==='fieldThrow'){
  const p=room.players[token];
  if(!p||f?.version!==2||f.kind||!f.active||b.round!==f.index)throw new GameError('현재 라운드를 다시 확인해 줘.');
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
   for(const p of Object.values(room.players)){delete p.fieldAnswers;delete p.fieldShots;delete p.fieldAt;delete p.fieldCheers;}
  }
  if(b.kind==='relay'){
   // 계주: 팀 수는 choice로 받는다(2~6, 기본 4).
   // 팀 수는 학생 수보다 많을 수 없다(최소 2팀). 팀마다 인원이 달라도 그대로 시작한다.
   const people=Object.keys(room.players||{}).length,n=Math.min(6,Math.max(2,Math.min(Number.isInteger(b.choice)?b.choice:4,people))),roster={};
   bySeat(room).forEach(([t],i)=>roster[t]=i%n);
   // legs: 속도가 바뀐 시각과 팀별 속도. 시작할 땐 모두 기본 속도 1로 달린다.
   room.festival={version:2,kind:'relay',topic:room.topic==='exchange'?'exchange':'price',squads:n,roster,legs:[{at:now,speeds:Array(n).fill(1)}],opened:{0:now},active:true,index:0,phase:'open',goal:0};return;
  }
  room.festival={version:2,...(b.kind==='tug'?{kind:'tug'}:{}),topic:room.topic==='exchange'?'exchange':'price',active:true,index:0,phase:'open',goal:0};return;
 }
 if(!f||!f.active||b.round!==f.index||b.fieldPhase!==f.phase)return;
 if(action==='fieldReturn'&&f.phase==='end'){f.active=false;return;}
 if(f.phase==='open'&&['fieldReveal','fieldEnd'].includes(action)){
  if(!f.goal)f.goal=Math.max(2,Math.ceil(Object.keys(room.players).length/2));
  f.phase=action==='fieldReveal'?'reveal':'end';
  if(f.kind==='relay'){if(f.phase==='reveal')relaySpeedUp(room,now);else f.endAt=now}
  return;
 }
 if(action==='fieldEnd'){f.phase='end';if(f.kind==='relay')f.endAt=now;return;}
 if(action==='fieldNext'&&f.phase==='reveal'){
  if(f.index+1===events.length){f.phase='end';if(f.kind==='relay')f.endAt=now}
  else{f.phase='open';f.index++;if(f.kind==='relay')(f.opened||={})[f.index]=now}
 }
}
export function festivalView(room,player,teacher){
 const f=room.festival;if(!f)return null;
 const [title,text,options,correct,why]=events[f.index],shown=f.phase!=='open';
 if(f.kind==='relay')return relayView(room,player,teacher);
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
  ...(player?{team:teamOf(player),mates:players.filter(p=>teamOf(p)===teamOf(player)).sort((a,b)=>(a.seat??0)-(b.seat??0)).map(p=>p.name),choice:player.fieldAnswers?.[f.index]??null,shot:player.fieldShots?.[f.index]??null,
  ...(end?{personal:records.find(r=>r.name===player.name)}:{})}:{}),
  ...(end&&teacher?{records}:{}),...(teacher&&room.fieldPast?.length?{past:room.fieldPast}:{}),...(room.show?{leaders:[...records].sort((a,b)=>b.hits-a.hits||b.correct-a.correct).slice(0,5).map(r=>({name:r.name,hits:r.hits}))}:{})};
}

// 계주: 정답을 공개할 때마다 팀 속도를 다시 정한다.
// 학생 점수 = 맞히면 0.5 + 0.5 × 빠르기(문제가 열리고 8초 안이면 1, 30초 뒤면 0), 틀리면 0.
// 팀 속도 = 1 + 2 × (팀원 점수 평균). 다 같이 빨리 맞히면 ×3, 다 맞혔지만 느리면 ×2, 다 틀리면 ×1. 인원이 달라도 공평.
const LAP_MS=30000; // 속도 1이면 한 바퀴 30초. 공개 때 정한 속도는 아래 BOOST_ 값만큼씩 줄어든다.
const QUICK_MS=8000,SLOW_MS=30000;
const relayScore=(p,f,r)=>{
 if(p.fieldAnswers?.[r]!==eventsOf(f)[r][3])return 0;
 const used=(p.fieldAt?.[r]??Infinity)-(f.opened?.[r]??0);
 return .5+.5*Math.max(0,Math.min(1,1-(used-QUICK_MS)/(SLOW_MS-QUICK_MS)));
};
function relaySpeedUp(room,now){
 const f=room.festival,squad=squadsOf(room),sum=Array(f.squads).fill(0),size=Array(f.squads).fill(0);
 for(const [t,p] of Object.entries(room.players||{})){const k=squad.get(t);size[k]++;sum[k]+=relayScore(p,f,f.index)}
 (f.legs||=[]).push({at:now,round:f.index,speeds:sum.map((v,k)=>Math.round((1+2*v/Math.max(1,size[k]))*100)/100)});
}
// 빨라진 속도는 계속 가지 않는다: 4초마다 ×0.5씩 줄어 ×1(기본)로 돌아온다. ×3이면 3 → 2.5 → 2 → 1.5 → 1(16초).
const BOOST_STEP_MS=4000,BOOST_DROP=.5;
const speedAt=(s,ms)=>Math.max(1,s-BOOST_DROP*Math.floor(Math.max(0,ms)/BOOST_STEP_MS));
function legDistance(s,from,to,at){let d=0,t=from;while(t<to){const j=Math.floor((t-at)/BOOST_STEP_MS),v=Math.max(1,s-BOOST_DROP*j);if(v<=1){d+=to-t;break}const end=Math.min(to,at+(j+1)*BOOST_STEP_MS);d+=v*(end-t);t=end}return d}
// 달린 바퀴 수: 속도가 바뀐 구간마다 (속도 × 시간)을 더한다. 화면(web/relay.js)도 같은 식으로 매 순간 계산한다.
export function relayLaps(legs,k,t){
 let d=0;for(let i=0;i<legs.length;i++){const a=legs[i].at,b=Math.min(t,legs[i+1]?.at??t);if(b>a)d+=legDistance(legs[i].speeds[k],a,b,a)}
 return d/LAP_MS;
}
export const relaySpeedNow=(legs,k,t)=>{const l=[...legs].reverse().find(x=>x.at<=t)||legs[0];return l?speedAt(l.speeds[k],t-l.at):1};
function relayView(room,player,teacher){
 const f=room.festival,set=eventsOf(f),len=set.length,[title,text,options,correct,why]=set[f.index];
 const open=f.phase==='open',end=f.phase==='end',last=open?f.index-1:f.index,squad=squadsOf(room),list=bySeat(room);
 const legs=(f.legs||[]).map(l=>({at:l.at,round:l.round??null,speeds:l.speeds}));
 const teams=Array.from({length:f.squads},(_,k)=>({name:relayNames[k],members:0,hits:0,runner:null,speed:legs.at(-1)?.speeds[k]??1,cheers:0,cheerTotal:0}));
 const crew=teams.map(()=>[]),records=[],streaks=[],quick=[];
 let submitted=0;
 for(const [t,p] of list){
  const k=squad.get(t),answers=p.fieldAnswers||{};
  teams[k].members++;crew[k].push(p);
  if(answers[f.index]!=null)submitted++;
  if(p.fieldCheers?.[f.index])teams[k].cheers++;teams[k].cheerTotal+=Object.values(p.fieldCheers||{}).filter(Boolean).length;
  let right=0,total=0,streak=0,best=0,time=0;
  for(let r=0;r<=last;r++){const v=answers[r];if(v!=null)total++;if(v!=null&&v===set[r][3]){right++;streak++;best=Math.max(best,streak);time+=(p.fieldAt?.[r]??0)-(f.opened?.[r]??0)}else streak=0}
  teams[k].hits+=right;
  records.push({name:p.name,team:k,correct:right,total,perfect:0,hits:right,best,avg:right?Math.round(time/right/100)/10:null});
  // 이번 문제를 빨리 맞힌 친구(잘한 사람만 알린다)
  if(!open&&answers[f.index]===correct&&p.fieldAt?.[f.index]!=null&&f.opened?.[f.index]!=null)quick.push({name:p.name,team:k,sec:Math.max(0,Math.round(((p.fieldAt[f.index])-f.opened[f.index])/100)/10)});
  if(!open&&streak>=2)streaks.push({name:p.name,team:k,streak});
 }
 // 주자는 문제마다 팀원이 자리 순서대로 돌아가며 맡는다(바통 터치).
 teams.forEach((team,k)=>{const c=crew[k];team.runner=c.length?{name:c[f.index%c.length].name,animal:c[f.index%c.length].animal}:null});
 if(end&&f.endAt){
  teams.forEach((team,k)=>team.laps=Math.round(relayLaps(f.legs||[],k,f.endAt)*100)/100);
  const order=teams.map((t,k)=>k).sort((a,b)=>teams[b].laps-teams[a].laps);
  order.forEach((k,i)=>teams[k].rank=i&&teams[order[i-1]].laps===teams[k].laps?teams[order[i-1]].rank:i+1);
 }
 // 끝나면 시상: 팀별 MVP(많이 맞힌 순, 같으면 더 빨리 맞힌 사람), 번개왕(평균 시간이 가장 짧은 사람, 2문제 이상 맞힌 학생 중), 연속 정답왕
 let awards=null;
 if(end){
  const better=(a,b)=>b.correct-a.correct||(a.avg??99)-(b.avg??99);
  const mvp=teams.map((t,k)=>records.filter(r=>r.team===k&&r.correct>0).sort(better)[0]).map((r,k)=>r?{team:k,name:r.name,correct:r.correct}:null).filter(Boolean);
  const fast=records.filter(r=>r.correct>=2).sort((a,b)=>a.avg-b.avg)[0];
  const chain=records.filter(r=>r.best>=2).sort((a,b)=>b.best-a.best)[0];
  const loud=teams.map((t,k)=>({team:k,total:t.cheerTotal})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total)[0];
  awards={mvp,fast:fast?{name:fast.name,team:fast.team,sec:fast.avg}:null,chain:chain?{name:chain.name,team:chain.team,streak:chain.best}:null,cheer:loud||null};
 }
 const me=player&&list.find(([,p])=>p===player),mine=me?squad.get(me[0]):null;
 return {version:2,kind:'relay',active:f.active,phase:f.phase,index:f.index,length:len,squads:f.squads,teams,legs,endAt:f.endAt??null,lapMs:LAP_MS,boost:{step:BOOST_STEP_MS,drop:BOOST_DROP},submitted,title,text,options,
  ...(!open?{correct,why}:{}),streaks:streaks.sort((a,b)=>b.streak-a.streak).slice(0,8),quick:quick.sort((a,b)=>a.sec-b.sec).slice(0,3),awards,
  ...(player?{team:mine,mates:crew[mine]?.map(p=>p.name)||[],cheered:!!player.fieldCheers?.[f.index],choice:player.fieldAnswers?.[f.index]??null,...(end?{personal:records.find(r=>r.name===player.name)}:{})}:{}),
  ...(end&&teacher?{records}:{}),...(teacher&&room.fieldPast?.length?{past:room.fieldPast}:{})};
}

// 수업 결과용: 가장 최근 팀 경기에서 문항별로 몇 명이 틀렸는지(답을 낸 학생 기준).
export function festivalMisses(room){
 const f=room.festival;if(!f)return [];
 const events=eventsOf(f),last=f.phase==='open'?f.index-1:f.index,name=f.kind==='tug'?'줄다리기':f.kind==='relay'?'계주':'박 터뜨리기',out=[];
 for(let r=0;r<=last;r++){
  let answered=0,wrong=0;
  for(const p of Object.values(room.players||{})){const v=p.fieldAnswers?.[r];if(v==null)continue;answered++;if(v!==events[r][3])wrong++}
  const [title,text,options,answer,why]=events[r];
  out.push({q:name+' '+(r+1)+' · '+title,text,options,answer,why,answered,wrong});
 }
 return out;
}
