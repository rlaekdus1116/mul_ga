import {gradeThrow} from './throw-rules.js?v=mx71oraj';
const challenges=[
 {title:'분식집 앞에서',text:'용돈은 한 달에 만 원으로 그대로야. 간식값이 전반적으로 오르면 내 용돈으로 살 수 있는 양은?',options:['줄어들어','늘어나','그대로야'],correct:0,why:'돈의 액수가 같아도 가격이 오르면 같은 돈으로 살 수 있는 양은 줄어.'},
 {title:'방송부의 약속',text:'방송부가 오늘 3만 원을 빌리고 한 달 뒤 똑같이 3만 원을 갚기로 했어. 그사이 예상보다 물가가 오르면 누구에게 유리할까?',options:['돈을 빌려준 사람','돈을 빌린 방송부'],correct:1,why:'돌려줄 3만 원으로 살 수 있는 양이 줄어들어. 그래서 빌린 방송부가 갚는 부담이 작아져.'},
 {title:'달리기 코치의 월급',text:'코치의 월급은 6% 올랐고 물가는 3% 올랐어. 월급 전체로 살 수 있는 양은 어떻게 됐을까?',options:['줄었어','그대로야','늘었어'],correct:2,why:'월급이 물가보다 더 큰 비율로 올랐으니 코치가 월급으로 살 수 있는 양은 늘었어.'}
];
export function soloRace(saved, best, animal, save, setBest){
 let data=saved?.format===1&&Number.isInteger(saved.index)&&saved.index>=0&&saved.index<challenges.length?saved:null;
 function reset(){data={format:1,index:0,phase:'warmup',answers:{},shots:{},warmShot:null};save(data)}
 if(!data)reset();
 function total(){return Object.values(data.shots).reduce((sum,s)=>sum+s.points,0)}
 function move(name,value){
  const n=data.index,q=challenges[n],phase=data.phase;
  if(name==='again'){reset();return}
  if(name==='answer'&&phase==='open'&&Number.isInteger(value)&&q.options[value]){
   data.answers[n]=value;data.phase='reveal';
  }else if(name==='throw'&&(phase==='warmup'&&!data.warmShot||phase==='reveal'&&data.answers[n]===q.correct&&!data.shots[n])){
   const shot={x:value.x,y:value.y,points:gradeThrow(value.x,value.y,value.power)};
   if(phase==='warmup')data.warmShot=shot;else data.shots[n]=shot;
  }else if(name==='next'){
   if(phase==='warmup')data.phase='open';
   else if(phase==='reveal'&&(data.answers[n]!==q.correct||data.shots[n])){
    if(n+1===challenges.length){data.phase='end';best=Math.max(best,total());setBest(best)}
    else{data.index++;data.phase='open'}
   }
  }
  save(data);
 }
 function view(){
  const {phase,index}=data,q=challenges[index],warm=phase==='warmup',end=phase==='end',shot=warm?data.warmShot:data.shots[index];
  const choice=warm?null:(data.answers[index]??null),points=total(),correctCount=challenges.filter((v,i)=>data.answers[i]===v.correct).length;
  const volleys=shot&&!end?[{id:(warm?'warm':index)+'-solo',seat:0,team:0,name:'나',animal,...shot}]:[];
  return {code:'solo',label:'혼자 한 판',count:1,teacher:false,solo:true,mine:{name:'나',animal},people:[{seat:0,name:'나',animal}],
   festival:{version:2,phase,index,length:challenges.length,goal:2,teams:[{hits:points,members:1},{hits:0,members:0}],choice,team:0,
    submitted:Number(choice!==null),ready:Number(warm||choice===q.correct),volleys,shot,personal:{correct:correctCount,hits:points,perfect:Object.values(data.shots).filter(v=>v.points===2).length,total:Object.keys(data.answers).length},best,
    title:q.title,text:q.text,options:q.options,...(phase==='reveal'||end?{correct:q.correct,why:q.why}:{})}};
 }
 return {move,view};
}
