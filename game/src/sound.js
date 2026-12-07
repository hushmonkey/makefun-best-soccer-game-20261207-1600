
export function createSound(){
 let ctx=null; let muted=false;
 function ensure(){ if(!ctx){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch{} } if(ctx&&ctx.state==='suspended') ctx.resume(); return ctx; }
 function tone(freq,dur,type='square',vol=0.12,when=0){
   if(muted) return; const c=ensure(); if(!c) return;
   const o=c.createOscillator(), g=c.createGain();
   o.type=type; o.frequency.value=freq;
   g.gain.setValueAtTime(vol,c.currentTime+when); g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+when+dur);
   o.connect(g).connect(c.destination); o.start(c.currentTime+when); o.stop(c.currentTime+when+dur);
 }
 return {
   kick(){ tone(180,0.08,'square',0.08); },
   goal(){ [523,659,784,1046].forEach((f,i)=>tone(f,0.16,'triangle',0.14,i*0.09)); },
   whistle(){ tone(2200,0.18,'square',0.06); tone(2200,0.22,'square',0.06,0.22); },
   click(){ tone(880,0.05,'triangle',0.08); },
   toggleMute(){ muted=!muted; return muted; },
   get muted(){return muted;}
 };
}
