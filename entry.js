import {animalSprite} from './animals.js?v=mx6s6xa1';
export function studentEntry({register,selected,code,icon,home='/student'}){
 const artwork='<div class="cover-picture" aria-hidden="true"></div>';
 return '<div class="sports-home '+(code?'has-code':'')+'"><section class="sports-cover">'+artwork+
 '<div class="cover-copy"><span class="cover-tag">물가 · 환율 손들기 경기</span><h1>물가마을<br><em>대운동회</em></h1><p>오른손은 청기 · 유리, 왼손은 백기 · 불리</p><div class="cover-buttons"><button class="launch-button" id="jumpRegister">반 코드로 입장</button><button class="cover-link" type="button" data-camera-setup>카메라 켜기</button></div></div></section>'+
 '<div class="registration-grid"><section class="registration-box" id="register"><div class="registration-heading"><div><small>우리 반 경기</small><h2>선수 등록</h2></div><img class="selected-player" src="'+animalSprite(selected,'cheer')+'" alt=""></div>'+register+'</section>'+
 '<div class="event-list"><h2>경기 종목</h2><article class="event-tile flag-event"><div><small>개인 경기</small><h3>청기백기</h3><p>유리하면 청기, 불리하면 백기.<br>손을 들거나 화면의 깃발을 눌러 봐.</p><button type="button" id="practice">물가 연습</button> <button type="button" id="practiceFX">환율 연습</button></div><img src="bunny-blue.webp" alt=""></article>'+
 '<article class="event-tile gourd-event"><div><small>팀 대항전</small><h3>박 터뜨리기</h3><p>정답을 맞혀 콩주머니를 얻고<br>우리 팀 박을 조준해!</p><a href="'+home+'?play=arena">투구해 보기　→</a></div><img src="gourd-red-burst.webp" alt=""></article></div></div></div>';
}
export function teacherBanner(){
 return '<div class="sports-cover teacher-cover"><div class="cover-picture" aria-hidden="true"></div><div class="cover-copy"><span class="cover-tag">교사용 · 물가마을 대운동회</span><h1>운동회 <em>본부</em></h1><p>수업방을 열고 우리 반 경기를 시작해.</p></div></div>';
}
