import {animalSprite} from './animals.js?v=mx6s6xa1';
const teams=['청팀','홍팀'];
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seen=new Set();
export function fieldResult(f){
 if(f.kind==='relay'){const top=f.teams.filter(t=>t.rank===1).map(t=>t.name);return top.join('·')+(top.length>1?' 공동 1등':' 1등!')}
 const [blue,red]=f.kind==='tug'?[f.rope,-f.rope]:f.teams.map(t=>t.hits);
 return blue===red?'두 팀 무승부':teams[blue>red?0:1]+' 승리!';
}
function gameLane(s,f,t,i,animate){
 const n=t.hits,goal=f.goal,pops=Math.floor(n/goal),newPop=t.roundHits>0&&Math.floor((n-t.roundHits)/goal)<pops;
 const burst=f.phase!=='open'&&newPop, flying=animate&&t.roundHits;
 const balls=flying?Array.from({length:Math.min(t.roundHits,8)},(_,j)=>'<i class="flying-bag" style="--j:'+j+'"></i>').join(''):'';
 const students=s.people.filter(p=>(p.team??p.seat%2)===i);
 return '<div class="field-lane team-'+i+'"><div class="team-score"><b>'+teams[i]+'</b><span>터진 박 <strong>'+pops+'</strong>개</span></div>'+
 '<div class="target-space"><div class="sling"></div><div class="gourd '+(burst?'burst ':'')+(animate?'moving':'')+'"><i class="shell left"></i><i class="shell right"></i><span class="streamer">'+(burst?'성공!':'')+'</span></div>'+balls+'</div>'+
 '<div class="team-animals">'+students.slice(0,6).map(p=>'<img alt="" src="'+animalSprite(p.animal)+'">').join('')+'</div>'+
 '<div class="lane-report"><b>명중 '+n+'회</b><span>'+t.members+'명 · 다음 박까지 '+(goal-n%goal)+'회</span></div></div>';
}
export function fieldCard(s){
 const f=s.festival,open=f.phase==='open',end=f.phase==='end';
 const key=s.code+'/'+f.index,animate=!open&&!seen.has(key);
 if(!open)seen.add(key);
 const heading=end?fieldResult(f):'팀 박 터뜨리기';
 let controls='';
 if(s.teacher){
  controls='<div class="field-controls"><b>제출 '+f.submitted+' / '+s.count+'명</b>'+
   (end?'<button class="primary" data-field="fieldReturn">수업으로 돌아가기</button>':'<button class="primary" data-field="'+(open?'fieldReveal':'fieldNext')+'">'+(open?'마감하고 콩주머니 던지기':f.index+1===f.length?'팀 결과 보기':'다음 문제')+'</button><button class="small" data-field="fieldEnd">종목 종료</button>')+'</div>';
 }else if(open&&f.choice==null){
  controls='<div class="field-options">'+f.options.map((v,i)=>'<button class="small" data-field-choice="'+i+'">'+escapeText(v)+'</button>').join('')+'</div>';
 }else if(!end){
  controls='<p class="field-status">'+(open?(f.pending?'기기에 보관했어. 재연결하면 다시 제출해.':'제출 완료 · '+escapeText(f.options[f.choice])):f.choice==null?'이번 문제는 미제출이야.':f.choice===f.correct?'정답! 내 콩주머니가 박에 명중했어.':'내 답 · '+escapeText(f.options[f.choice]))+'</p>';
 }
 const prompt=end?'<h2>'+heading+'</h2>':'<div class="field-eyebrow">'+(f.index+1)+' / '+f.length+' · '+escapeText(f.title)+'</div><h2>'+escapeText(f.text)+'</h2>';
 return '<section class="field-game"><div class="field-banner"><b>팀 박 터뜨리기</b><span>'+(s.teacher?'교사용 경기판':'내 팀 · '+teams[f.team])+'</span></div><div class="field-arena">'+f.teams.map((t,i)=>gameLane(s,f,t,i,animate)).join('')+'</div><div class="field-question">'+prompt+
 (!open&&!end?'<p class="field-reason"><b>정답 · '+escapeText(f.options[f.correct])+'</b><br>'+escapeText(f.why)+'</p>':'')+controls+
 (!end?'<p class="field-rule">정답 하나에 콩주머니 하나! '+f.goal+'번 맞히면 박이 터져. 누적 명중이 많은 팀이 이겨.</p>':'<p class="field-rule">청팀 '+f.teams[0].hits+'회 · 홍팀 '+f.teams[1].hits+'회 명중</p>')+'</div></section>';
}
function pastGames(f){
 return (f.past||[]).map((g,k)=>{const v2=g.version===2,unit=v2?'점':'회';
  if(g.kind==='relay')return '<details><summary>지난 계주 '+(k+1)+'회차 · 팀별 정답 '+g.hits.join(' · ')+'</summary></details>';
  return '<details><summary>지난 '+(g.kind==='tug'?'줄다리기':'팀 경기')+' '+(k+1)+'회차 · 청팀 '+g.hits[0]+unit+' · 홍팀 '+g.hits[1]+unit+'</summary><div class="tablewrap"><table><thead><tr><th>이름</th><th>팀</th>'+(v2?'<th>정답/제출</th><th>정중앙</th><th>기여 점수</th>':'<th>명중</th><th>제출</th>')+'</tr></thead><tbody>'+(g.records||[]).map(r=>'<tr><td>'+escapeText(r.name)+'</td><td>'+teams[r.team]+'</td>'+(v2?'<td>'+r.correct+' / '+r.total+'</td><td>'+r.perfect+'</td><td>'+r.hits+'</td>':'<td>'+r.hits+'</td><td>'+r.total+'</td>')+'</tr>').join('')+'</tbody></table></div></details>';
 }).join('');
}
export function fieldRecords(f){
 if(f.kind==='relay'){
  const rows=(f.records||[]).map(r=>'<tr><td>'+escapeText(r.name)+'</td><td>'+escapeText(f.teams[r.team]?.name)+'</td><td>'+r.correct+' / '+r.total+'</td></tr>').join('');
  return '<section class="panel results-sheet"><h2>계주 기록 · '+fieldResult(f)+'</h2><p>'+[...f.teams].sort((a,b)=>a.rank-b.rank).map(t=>t.rank+'등 '+escapeText(t.name)+' '+(t.laps??0).toFixed(1)+'바퀴').join(' · ')+'</p>'+(rows?'<details><summary>학생별 기록 보기</summary><div class="tablewrap"><table><thead><tr><th>이름</th><th>팀</th><th>정답/제출</th></tr></thead><tbody>'+rows+'</tbody></table></div></details>':'')+pastGames(f)+'</section>';
 }
 if(f.version===2){
  const summary='<h2>'+(f.kind==='tug'?'줄다리기':'박 터뜨리기')+' 기록 · '+fieldResult(f)+'</h2><p>'+(f.kind==='tug'?'청팀 정답 '+f.teams[0].hits+'개 · 홍팀 정답 '+f.teams[1].hits+'개':'청팀 '+f.teams[0].hits+'점 · 홍팀 '+f.teams[1].hits+'점')+'</p>';
  const rows=(f.records||[]).map(r=>'<tr><td>'+escapeText(r.name)+'</td><td>'+teams[r.team]+'</td><td>'+r.correct+' / '+r.total+'</td><td>'+r.perfect+'</td><td>'+r.hits+'</td></tr>').join('');
  return '<section class="panel results-sheet">'+summary+(rows?'<details><summary>학생별 기여 보기</summary><div class="tablewrap"><table><thead><tr><th>이름</th><th>팀</th><th>정답/제출</th><th>정중앙</th><th>기여 점수</th></tr></thead><tbody>'+rows+'</tbody></table></div></details>':'')+pastGames(f)+'</section>';
 }
 return '<section class="panel results-sheet"><h2>팀 박 터뜨리기 · '+fieldResult(f)+'</h2><p>청팀 '+f.teams[0].hits+'회 · 홍팀 '+f.teams[1].hits+'회 명중</p>'+
 (f.records?'<details><summary>학생별 경기 기록</summary><div class="tablewrap"><table><thead><tr><th>이름</th><th>팀</th><th>명중</th><th>제출</th></tr></thead><tbody>'+f.records.map(p=>'<tr><td>'+escapeText(p.name)+'</td><td>'+teams[p.team]+'</td><td>'+p.hits+'</td><td>'+p.total+'</td></tr>').join('')+'</tbody></table></div></details>':'')+pastGames(f)+'</section>';
}
