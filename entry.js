import {animalSprite} from './animals.js?v=mx2slx99';
export function studentEntry({register,selected,code,icon,home='/student'}){
 const artwork='<div class="cover-picture" aria-hidden="true"></div>';
 return '<div class="sports-home '+(code?'has-code':'')+'"><section class="sports-cover">'+artwork+
 '<div class="cover-copy"><span class="cover-tag">중학교 사회 ② · 물가</span><h1>물가마을<br><em>대운동회</em></h1><p>물가가 오르면, 누가 웃을까?</p><div class="cover-buttons"><a class="launch-button" href="'+home+'?play=arena">'+icon('play')+' 혼자 한 판</a><button type="button" class="cover-link" id="jumpRegister">반 코드로 입장 ↓</button></div></div></section>'+
 '<div class="registration-grid"><section class="registration-box" id="register"><div class="registration-heading"><div><small>우리 반 경기</small><h2>선수 등록</h2></div><img class="selected-player" src="'+animalSprite(selected,'cheer')+'" alt=""></div>'+register+'</section>'+
 '<div class="event-list"><h2>경기 종목</h2><article class="event-tile flag-event"><div><small>개인 경기</small><h3>청기백기</h3><p>유리하면 청기, 불리하면 백기.<br>내 동물의 손을 눌러 들어 봐.</p><button type="button" id="practice">깃발 들어 보기　→</button></div><img src="bunny-blue.webp" alt=""></article>'+
 '<article class="event-tile gourd-event"><div><small>팀 대항전</small><h3>박 터뜨리기</h3><p>정답을 맞혀 콩주머니를 얻고<br>우리 팀 박을 조준해!</p><a href="'+home+'?play=arena">투구해 보기　→</a></div><img src="gourd-red-burst.webp" alt=""></article></div></div></div>';
}
export function teacherBanner(){
 return '<div class="sports-cover teacher-cover"><div class="cover-picture" aria-hidden="true"></div><div class="cover-copy"><span class="cover-tag">교사용 · 물가마을 대운동회</span><h1>운동회 <em>본부</em></h1><p>수업방을 열고 우리 반 경기를 시작해.</p></div></div>';
}
