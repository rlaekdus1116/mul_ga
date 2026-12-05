let enabled=false, inStadium=false, music=null, buffer=null, loading=null, actx;
// 배경음은 Web Audio로 끊김 없이 반복한다(<audio loop>는 28초마다 이음매에서 잠깐 끊김).
function ctx(){actx||=new (window.AudioContext||window.webkitAudioContext)();return actx}
function stopMusic(){try{music?.stop()}catch{}music=null}
async function startMusic(){
 if(music)return;const c=ctx();c.resume().catch(()=>{});
 loading||=fetch('audio-theme.mp3').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).then(b=>buffer=b).catch(()=>{loading=null});
 await loading;if(!buffer||music||!enabled||!inStadium||document.hidden)return;
 const src=c.createBufferSource(),g=c.createGain();src.buffer=buffer;src.loop=true;g.gain.value=.16;src.connect(g);g.connect(c.destination);src.start();music=src;
}
export function stadiumSound(on){
 enabled=!!on;
 if(!enabled){stopMusic();return}
 if(inStadium&&!document.hidden)startMusic();
}
export function enterStadium(value){inStadium=value;if(!value)stopMusic();else stadiumSound(enabled)}
export function cue(name){
 if(!enabled||document.hidden)return;
 const track=new Audio('audio-'+name+'.mp3');track.volume=name==='burst'?.54:.4;
 track.play().catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();else stadiumSound(enabled)});
// 카메라를 켜거나 다른 소리 때문에 오디오가 멈추면, 다음 터치 때 다시 이어 튼다.
document.addEventListener('pointerdown',()=>{if(!inStadium||!enabled)return;if(actx?.state!=='running')actx?.resume().catch(()=>{});if(!music)startMusic()},{passive:true});

// 마감 5초 전 '띠' 소리. 소리 버튼이 켜져 있을 때만 난다.
export function blip(last=false){
 if(!enabled||document.hidden)return;
 try{ctx();actx.resume();const o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.type='square';o.frequency.value=last?1320:880;const t=actx.currentTime,d=last?.5:.12;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.start(t);o.stop(t+d)}catch{}
}

// 경기 화면이 위쪽 메뉴를 덮어도 소리를 켜고 끌 수 있게: [data-soundbtn] 버튼은 메뉴의 #sound를 대신 누른다.
export function syncSoundButtons(){
 const btn=document.querySelector('#sound');if(!btn)return;const off=/켜기/.test(btn.getAttribute('aria-label')||'');
 for(const b of document.querySelectorAll('[data-soundbtn]')){b.textContent=off?'🔇 소리 켜기':'🔊 소리 끄기';b.classList.toggle('muted',off)}
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-soundbtn]');if(!b)return;e.stopPropagation();document.querySelector('#sound')?.click();syncSoundButtons()},true);
