let enabled=false, inStadium=false, music;
export function stadiumSound(on){
 enabled=!!on;
 if(!enabled){music?.pause();return}
 if(inStadium&&!document.hidden){
  music||=new Audio('audio-theme.mp3');music.loop=true;music.volume=.16;
  music.play().catch(()=>{});
 }
}
export function enterStadium(value){inStadium=value;if(!value)music?.pause();else stadiumSound(enabled)}
export function cue(name){
 if(!enabled||document.hidden)return;
 const track=new Audio('audio-'+name+'.mp3');track.volume=name==='burst'?.54:.4;
 track.play().catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)music?.pause();else stadiumSound(enabled)});
document.addEventListener('pointerdown',()=>{if(inStadium&&enabled&&(!music||music.paused))stadiumSound(true)},{passive:true});

// 마감 5초 전 '띠' 소리. 소리 버튼이 켜져 있을 때만 난다.
let actx;export function blip(last=false){
 if(!enabled||document.hidden)return;
 try{actx||=new AudioContext();actx.resume();const o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.type='square';o.frequency.value=last?1320:880;const t=actx.currentTime,d=last?.5:.12;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d)}catch{}
}

// 경기 화면이 위쪽 메뉴를 덮어도 소리를 켜고 끌 수 있게: [data-soundbtn] 버튼은 메뉴의 #sound를 대신 누른다.
export function syncSoundButtons(){
 const btn=document.querySelector('#sound');if(!btn)return;const off=/켜기/.test(btn.getAttribute('aria-label')||'');
 for(const b of document.querySelectorAll('[data-soundbtn]')){b.textContent=off?'🔇 소리 켜기':'🔊 소리 끄기';b.classList.toggle('muted',off)}
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-soundbtn]');if(!b)return;e.stopPropagation();document.querySelector('#sound')?.click();syncSoundButtons()},true);
