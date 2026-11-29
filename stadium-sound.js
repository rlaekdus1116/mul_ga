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
