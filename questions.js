// 청기백기 8라운드는 '뉴스 속보 + 역할 카드'다. 라운드마다 반 전체가 같은 역할(role)을 받는다.
// p 물가 상승률, w 월급 인상률, i 예금 이자율, s 가게 소득 증가율, h 집값 상승률 (모두 %)
export const news = [
 {role:'worker',p:5,w:2,i:3,s:9,h:12},
 {role:'debtor',p:8,w:10,i:4,s:3,h:6},
 {role:'saver',p:3,w:1,i:5,s:7,h:1},
 {role:'debtor',p:-2,w:0,i:1,s:-6,h:-5},
 {role:'house',p:10,w:4,i:6,s:15,h:20},
 {role:'owner',p:2,w:5,i:3,s:1,h:4},
 {role:'lender',p:6,w:9,i:2,s:4,h:3},
 {role:'owner',p:7,w:3,i:9,s:12,h:5}
];
export const roles = [
 {id:'debtor',name:'돈을 빌린 사람',short:'빌린 사람'},
 {id:'lender',name:'돈을 빌려준 사람',short:'빌려준 사람'},
 {id:'saver',name:'예금한 사람',short:'예금'},
 {id:'worker',name:'월급 받는 사람',short:'월급'},
 {id:'owner',name:'가게 주인',short:'가게'},
 {id:'house',name:'집을 가진 사람',short:'집'}
];
export const roleOf=index=>roles.find(r=>r.id===news[index].role);
const change=(n,up,down,same)=>n>0?n+'% '+up:n<0?(-n)+'% '+down:same;
export const priceLine=index=>'물가 '+change(news[index].p,'상승','하락','그대로');
export function roleCard(index,role=roleOf(index)){
 const n=news[index],up=n.p>0,beats=v=>v>n.p;
 const real=(what,good)=>up?(good?what+' 물가보다 더 많이 올라서 살 수 있는 양이 늘었어.':what+' 물가보다 덜 올라서 살 수 있는 양이 줄었어.'):(good?'물가는 내렸는데 '+what+' 그만큼 줄지 않아서 살 수 있는 양이 늘었어.':what+' 물가보다 더 많이 내려서 살 수 있는 양이 줄었어.');
 const card={
  debtor:['갚을 돈은 10만 원 그대로',up,up?'갚을 10만 원으로 살 수 있는 양이 줄었어. 갚는 돈의 실질 가치가 낮아져서 빌린 사람에게 유리해.':'물가가 내려서 갚을 10만 원의 실질 가치가 커졌어. 빌린 사람의 부담이 늘어.'],
  lender:['받을 돈은 20만 원 그대로',!up,up?'약속한 20만 원을 받아도 살 수 있는 양이 줄었어. 받는 돈의 실질 가치가 낮아져.':'물가가 내려서 받을 20만 원으로 살 수 있는 양이 늘었어.'],
  saver:['예금 이자 '+n.i+'%',beats(n.i),beats(n.i)?(up?'이자가 물가보다 더 많이 붙어서 예금으로 살 수 있는 양이 늘었어.':'물가는 내렸는데 이자까지 붙어서 예금으로 살 수 있는 양이 늘었어.'):'이자보다 물가가 더 올라서 예금으로 살 수 있는 양이 줄었어.'],
  worker:['월급 '+change(n.w,'인상','삭감','그대로'),beats(n.w),real('월급이',beats(n.w))],
  owner:['가게 소득 '+change(n.s,'증가','감소','그대로'),beats(n.s),real('가게 소득이',beats(n.s))],
  house:['집값 '+change(n.h,'상승','하락','그대로'),beats(n.h),real('집값이',beats(n.h))]
 }[role.id];
 return {who:'뉴스 '+(index+1)+' · 나는 '+role.name,text:card[0]+', '+priceLine(index)+'. 나에게 유리할까, 불리할까?',line:card[0],answer:card[1]?0:1,why:card[2]};
}
export const questions = [
 {who:"뉴스 1",news:true},
 {who:"뉴스 2",news:true},
 {who:"뉴스 3",news:true},
 {who:"뉴스 4",news:true},
 {who:"뉴스 5",news:true},
 {who:"뉴스 6",news:true},
 {who:"뉴스 7",news:true},
 {who:"뉴스 8",news:true},
 {who:"OX 달리기 1",ox:true,text:"물가가 오르면 같은 돈으로 살 수 있는 양이 줄어든다.",options:["O","X"],answer:0,why:"물가가 오르면 화폐의 가치(구매력)가 떨어져. 같은 돈으로 살 수 있는 양이 줄어."},
 {who:"OX 달리기 2",ox:true,text:"물가가 오르면 돈을 빌려준 사람이 유리해진다.",options:["O","X"],answer:1,why:"돌려받는 돈의 실질 가치가 낮아져서 빌려준 사람은 불리해. 유리한 쪽은 빌린 사람이야."},
 {who:"OX 달리기 3",ox:true,text:"월급이 5% 올랐는데 물가가 8% 올랐다면, 실제로 살 수 있는 양은 늘어난 것이다.",options:["O","X"],answer:1,why:"월급이 물가보다 덜 올랐어. 월급 액수는 커졌지만 살 수 있는 양은 줄었어."},
 {who:"OX 달리기 4",ox:true,text:"물가가 오를 때는 현금·예금보다 집이나 땅 같은 실물 자산을 가진 사람이 유리하다.",options:["O","X"],answer:0,why:"물가가 오르면 화폐 가치는 떨어지고 실물 자산의 가격은 함께 오르는 경향이 있어."}
];
export const flagOptions=["청기 · 유리해","백기 · 불리해"];
export function publicQuestion(i){
 const q=questions[i];if(!q)return q;
 if(!q.news)return {who:q.who,text:q.text,quiz:true,ox:!!q.ox,options:q.options};
 const c=roleCard(i);return {who:c.who,text:c.text,quiz:false,options:flagOptions};
}
export const answerOf=i=>questions[i].news?roleCard(i).answer:questions[i].answer;
export const practice=[
 {who:'연습 · 나는 장바구니를 든 사람',text:'가진 돈은 만 원 그대로, 물가 5% 상승. 나에게 유리할까, 불리할까?',quiz:false,options:['청기 · 유리해','백기 · 불리해'],correct:1,why:'같은 만 원으로 장바구니에 담을 수 있는 물건이 줄어서 불리해.'},
 {who:'연습 · 나는 월급 받는 사람',text:'월급 12% 인상, 물가 3% 상승. 나에게 유리할까, 불리할까?',quiz:false,options:['청기 · 유리해','백기 · 불리해'],correct:0,why:'소득이 물가보다 빠르게 늘어서 물건과 서비스를 더 많이 살 수 있어.'},
 {who:'돈으로 살 수 있는 양',text:'물건을 살 수 있는 돈의 힘을 무엇이라고 할까?',quiz:true,options:['이자율','구매력','판매량'],correct:1,why:'구매력은 일정한 돈으로 재화와 서비스를 얼마나 살 수 있는지 나타내.'}
];
