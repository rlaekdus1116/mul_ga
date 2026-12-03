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
 {role:'owner',p:7,w:3,i:9,s:12,h:5},
 {role:'pension',p:6,w:2,i:4,s:8,h:9},
 {role:'worker',p:4,w:9,i:2,s:6,h:1},
 {role:'lender',p:-3,w:1,i:2,s:-5,h:-6},
 {role:'saver',p:5,w:7,i:2,s:3,h:8}
];
export const roles = [
 {id:'debtor',name:'돈을 빌린 사람',short:'빌린 사람'},
 {id:'lender',name:'돈을 빌려준 사람',short:'빌려준 사람'},
 {id:'saver',name:'예금한 사람',short:'예금'},
 {id:'worker',name:'월급 받는 사람',short:'월급'},
 {id:'owner',name:'가게 주인',short:'가게'},
 {id:'house',name:'집을 가진 사람',short:'집'},
 {id:'pension',name:'연금으로 생활하는 사람',short:'연금'}
];
export const roleOf=index=>roles.find(r=>r.id===news[index].role);
const change=(n,up,down,same)=>n>0?n+'% '+up:n<0?(-n)+'% '+down:same;
export const priceLine=index=>'물가 '+change(news[index].p,'상승','하락','그대로');
const exchangeCards=[
 ['미국 유학 간 자녀에게 학비를 보내는 엄마','자녀에게 매달 1,000달러 학비를 보내야 하는데 원/달러 환율이 올랐어.',1,'같은 1,000달러를 사는 데 원화가 더 많이 들어서 엄마의 부담이 커져.'],
 ['미국에 물건을 파는 수출 회사 사장님','물건값으로 2,000달러를 받았는데, 원화로 바꾸기 전에 원/달러 환율이 올랐어.',0,'같은 2,000달러를 원화로 바꾸면 더 많은 원화를 받아.'],
 ['수입 과자 가게 주인','달러로 결제하는 과자 가격은 그대로인데 원/달러 환율이 내렸어.',0,'같은 수량을 들여오는 데 드는 원화 비용이 줄어.'],
 ['달러로 빌린 돈을 갚는 회사','다음 달에 빌린 돈 5,000달러를 갚아야 하는데 원/달러 환율이 올랐어.',1,'같은 5,000달러를 갚으려면 원화가 더 많이 필요해.'],
 ['미국 여행을 준비하는 사람','호텔 요금은 200달러 그대로인데 원/달러 환율이 내렸어.',0,'숙박비를 결제하는 데 필요한 원화가 줄어.'],
 ['통장에 달러를 모아 둔 사람','모아 둔 달러를 원화로 바꾸려는데 원/달러 환율이 내렸어.',1,'같은 달러를 바꿔도 받는 원화가 줄어.'],
 ['한국에 온 미국인 관광객','달러를 원화로 바꾸려는데 원/달러 환율이 올랐어.',0,'같은 달러로 더 많은 원화를 받아 한국에서 쓸 수 있어.'],
 ['미국에서 운동화를 직구하는 사람','100달러짜리 운동화를 사려는데 원/달러 환율이 올랐어.',1,'운동화의 달러 가격이 같아도 내야 하는 원화가 늘어.'],
 ['미국 공연을 하고 달러로 돈을 받는 가수','공연비로 1,000달러를 받았는데 원/달러 환율이 내렸어.',1,'1,000달러를 원화로 바꾸면 받는 돈이 줄어.'],
 ['미국에 사는 자녀에게 용돈을 보내는 부모님','매달 똑같이 달러로 용돈을 보내는데 원/달러 환율이 내렸어.',0,'같은 달러 용돈을 보내는 데 원화가 덜 들어.'],
 ['외국에서 석유를 사 오는 회사','석유의 달러 가격은 그대로인데 원/달러 환율이 올랐어.',1,'같은 양의 석유를 사 오는 데 원화가 더 많이 들어.'],
 ['달러로 빌린 돈을 갚는 사람','빌린 돈 3,000달러를 갚기 전에 원/달러 환율이 내렸어.',0,'같은 3,000달러를 더 적은 원화로 마련할 수 있어.']
];
export function roleCard(index,role=roleOf(index),topic='price'){
 if(topic==='exchange'){
  const [who,text,answer,why]=exchangeCards[index];
  return {who:'환율 뉴스 '+(index+1)+' · 나는 '+who,text,answer,why};
 }
 const n=news[index],up=n.p>0,beats=v=>v>n.p;
 const real=(what,good)=>up?(good?what+' 물가보다 더 많이 올라서 살 수 있는 양이 늘었어.':what+' 물가보다 덜 올라서 살 수 있는 양이 줄었어.'):(good?'물가는 내렸는데 '+what+' 그만큼 줄지 않아서 살 수 있는 양이 늘었어.':what+' 물가보다 더 많이 내려서 살 수 있는 양이 줄었어.');
 const card={
  debtor:['갚을 돈은 10만 원 그대로',up,up?'갚을 10만 원으로 살 수 있는 양이 줄었어. 똑같이 10만 원을 갚아도 부담이 줄어서 빌린 사람에게 유리해.':'물가가 내려서 갚을 10만 원으로 살 수 있는 양이 늘었어. 같은 10만 원을 갚아도 부담이 커져.'],
  lender:['받을 돈은 20만 원 그대로',!up,up?'약속한 20만 원을 받아도 살 수 있는 양이 줄었어. 그래서 빌려준 사람은 불리해.':'물가가 내려서 받을 20만 원으로 살 수 있는 양이 늘었어.'],
  saver:['예금 이자 '+n.i+'%',beats(n.i),beats(n.i)?(up?'이자가 물가보다 더 많이 붙어서 예금으로 살 수 있는 양이 늘었어.':'물가는 내렸는데 이자까지 붙어서 예금으로 살 수 있는 양이 늘었어.'):'이자보다 물가가 더 올라서 예금으로 살 수 있는 양이 줄었어.'],
  worker:['월급 '+change(n.w,'인상','삭감','그대로'),beats(n.w),real('월급이',beats(n.w))],
  owner:['가게 소득 '+change(n.s,'증가','감소','그대로'),beats(n.s),real('가게 소득이',beats(n.s))],
  pension:['연금은 매달 50만 원 그대로',!up,up?'받는 연금은 그대로인데 물가가 올라서 살 수 있는 양이 줄었어.':'받는 연금은 그대로인데 물가가 내려서 살 수 있는 양이 늘었어.'],
  house:['집값 '+change(n.h,'상승','하락','그대로'),beats(n.h),real('집값이',beats(n.h))]
 }[role.id];
 return {who:'뉴스 '+(index+1)+' · 나는 '+role.name,text:card[0]+', '+priceLine(index)+'. 나에게 유리할까, 불리할까?',line:card[0],answer:card[1]?0:1,why:card[2]};
}
export const flagCount = news.length;
export const questions = [
 ...news.map((_,k)=>({who:'뉴스 '+(k+1),news:true})),
 {who:"OX 달리기 1",ox:true,text:"물가가 오르면 같은 돈으로 살 수 있는 양이 줄어든다.",options:["O","X"],answer:0,why:"물가가 오르면 물건값이 비싸져서 같은 돈으로 살 수 있는 양이 줄어. 이걸 '돈의 가치가 떨어졌다'고 해."},
 {who:"OX 달리기 2",ox:true,text:"물가가 오르면 돈을 빌려준 사람이 유리해진다.",options:["O","X"],answer:1,why:"돌려받는 돈으로 살 수 있는 양이 줄어서 빌려준 사람은 불리해. 유리한 쪽은 빌린 사람이야."},
 {who:"OX 달리기 3",ox:true,text:"월급이 5% 올랐는데 물가가 8% 올랐다면, 실제로 살 수 있는 양은 늘어난 것이다.",options:["O","X"],answer:1,why:"월급이 물가보다 덜 올랐어. 월급 액수는 커졌지만 살 수 있는 양은 줄었어."},
 {who:"OX 달리기 4",ox:true,text:"물가가 오를 때는 현금·예금보다 집이나 땅 같은 실물 자산을 가진 사람이 유리하다.",options:["O","X"],answer:0,why:"물가가 오르면 화폐 가치는 떨어지고 실물 자산의 가격은 함께 오르는 경향이 있어."},
 {who:"OX 달리기 5",ox:true,text:"물가가 오르면 화폐의 가치는 올라간다.",options:["O","X"],answer:1,why:"같은 돈으로 살 수 있는 양이 줄어드니 화폐의 가치는 떨어져."},
 {who:"OX 달리기 6",ox:true,text:"물가가 오르면 매달 정해진 연금으로 생활하는 사람은 불리해진다.",options:["O","X"],answer:0,why:"받는 금액은 그대로인데 물가가 오르면 살 수 있는 양이 줄어."},
 {who:"OX 달리기 7",ox:true,text:"예금 이자가 3%이고 물가가 5% 올랐다면, 예금으로 살 수 있는 양은 늘어난다.",options:["O","X"],answer:1,why:"이자보다 물가가 더 많이 올라서 예금으로 살 수 있는 양은 줄어."},
 {who:"OX 달리기 8",ox:true,text:"물가가 10% 오르고 월급도 10% 올랐다면, 살 수 있는 양은 그대로다.",options:["O","X"],answer:0,why:"월급이 오른 만큼 물건값도 올랐으니, 월급으로 살 수 있는 양은 그대로야."}
];
 // 환율 주제의 OX 달리기(같은 자리 번호에 끼워 쓴다)
const oxFX=[
 {text:"원/달러 환율이 오르면 1달러를 사는 데 원화가 더 많이 필요하다.",answer:0,why:"환율이 오르면 같은 1달러를 사는 데 원화를 더 내야 해."},
 {text:"원/달러 환율이 오르면 미국 여행을 가는 사람은 유리해진다.",answer:1,why:"같은 달러를 사는 데 원화가 더 들어서 여행 비용이 늘어. 불리해."},
 {text:"원/달러 환율이 오르면 미국에 물건을 파는 수출 회사는 유리해진다.",answer:0,why:"달러로 번 돈을 원화로 바꾸면 더 많은 원화가 돼."},
 {text:"원/달러 환율이 내리면 외국에서 물건을 사 오는 수입 회사는 불리해진다.",answer:1,why:"같은 물건을 더 적은 원화로 사 올 수 있어서 유리해."},
 {text:"원/달러 환율이 오르면 원화의 가치는 올라간다.",answer:1,why:"1달러에 더 많은 원화를 내야 하니 원화의 가치는 떨어진 거야."},
 {text:"외국인 관광객이 많이 와서 달러를 원화로 많이 바꾸면 원/달러 환율은 내려갈 수 있다.",answer:0,why:"우리나라에 들어오는 달러가 많아지면 달러 값, 곧 환율이 내려가."},
 {text:"원/달러 환율이 오르면 석유 같은 수입 원료 값이 올라 우리나라 물가가 오를 수 있다.",answer:0,why:"원료를 사 오는 데 원화가 더 들어서 물건값이 오를 수 있어."},
 {text:"원/달러 환율이 내리면 달러로 빌린 돈을 갚는 회사의 부담은 커진다.",answer:1,why:"같은 달러를 더 적은 원화로 마련할 수 있어서 부담이 작아져."}
];
// 주제에 맞는 문항: 환율이면 OX 달리기 자리에 oxFX를 넣는다.
export function questionOf(i,topic){
 const q=questions[i];if(!q||topic!=='exchange'||!q.ox)return q;
 const k=questions.slice(0,i).filter(x=>x.ox).length,fx=oxFX[k];
 return fx?{...q,who:'OX 달리기 '+(k+1),text:fx.text,answer:fx.answer,why:fx.why}:q;
}
export const flagOptions=["청기 · 유리해","백기 · 불리해"];
export function publicQuestion(i,topic){
 const q=questionOf(i,topic);if(!q)return q;
 if(!q.news)return {who:q.who,text:q.text,quiz:true,ox:!!q.ox,options:q.options};
 const c=roleCard(i,undefined,topic);return {who:c.who,text:c.text,quiz:false,options:flagOptions};
}
export const answerOf=(i,topic)=>questions[i].news?roleCard(i,undefined,topic).answer:questionOf(i,topic).answer;
export const practice=[
 {who:'연습 · 나는 장바구니를 든 사람',text:'가진 돈은 만 원 그대로, 물가 5% 상승. 나에게 유리할까, 불리할까?',quiz:false,options:['청기 · 유리해','백기 · 불리해'],correct:1,why:'같은 만 원으로 장바구니에 담을 수 있는 물건이 줄어서 불리해.'},
 {who:'연습 · 나는 월급 받는 사람',text:'월급 12% 인상, 물가 3% 상승. 나에게 유리할까, 불리할까?',quiz:false,options:['청기 · 유리해','백기 · 불리해'],correct:0,why:'소득이 물가보다 빠르게 늘어서 물건과 서비스를 더 많이 살 수 있어.'},
 {who:'돈으로 살 수 있는 양',text:'물가가 오르면 1만 원으로 살 수 있는 물건의 양은?',quiz:true,options:['늘어나','줄어들어','그대로야'],correct:1,why:'물건값이 올라서 같은 1만 원으로 살 수 있는 양이 줄어. 이걸 \'돈의 가치가 떨어졌다\'고 해.'}
];

export const exchangePractice=exchangeCards.slice(0,4).map((_,i)=>({...publicQuestion(i,'exchange'),correct:answerOf(i,'exchange'),why:roleCard(i,undefined,'exchange').why}));
