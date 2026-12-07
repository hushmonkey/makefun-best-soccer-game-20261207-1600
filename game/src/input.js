
export const ACT_CONFIRM=1, ACT_PAUSE=2, ACT_SHOOT=4, ACT_PASS=8, ACT_SPRINT=16, ACT_SWITCH=32;
export function createInput(canvas){
 const keys=new Set(); let actions=0; let mouse={x:640,y:360,down:false,clicked:false};
 const has=(...c)=>c.some(k=>keys.has(k));
 window.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) e.preventDefault();
   if(!e.repeat){ keys.add(e.code);
     if(e.code==='Space'||e.code==='Enter') actions|=ACT_CONFIRM;
     if(e.code==='KeyP'||e.code==='Escape') actions|=ACT_PAUSE;
     if(e.code==='KeyJ'||e.code==='KeyX') actions|=ACT_SHOOT;
     if(e.code==='KeyK'||e.code==='KeyL'||e.code==='Space') actions|=ACT_PASS;
     if(e.code==='KeyQ'||e.code==='Tab') {actions|=ACT_SWITCH; e.preventDefault();}
   } else keys.add(e.code);
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{keys.clear(); mouse.down=false;});
 canvas.addEventListener('pointermove',e=>{
   const r=canvas.getBoundingClientRect();
   const sx=1280/r.width, sy=720/r.height;
   mouse.x=(e.clientX-r.left)*sx; mouse.y=(e.clientY-r.top)*sy;
 });
 canvas.addEventListener('pointerdown',e=>{
   mouse.down=true; mouse.clicked=true; actions|=ACT_CONFIRM;
   const r=canvas.getBoundingClientRect();
   mouse.x=(e.clientX-r.left)*(1280/r.width); mouse.y=(e.clientY-r.top)*(720/r.height);
 });
 canvas.addEventListener('pointerup',()=>{mouse.down=false;});
 return {
  vec(){ let x=(has('ArrowRight','KeyD')?1:0)-(has('ArrowLeft','KeyA')?1:0); let y=(has('ArrowDown','KeyS')?1:0)-(has('ArrowUp','KeyW')?1:0); const l=Math.hypot(x,y)||1; return {x:x/l,y:y/l, sprint:has('ShiftLeft','ShiftRight')}; },
  takeActions(){ const a=actions; actions=0; return a; },
  mouse, keys,
  aim(){ return {x:mouse.x,y:mouse.y}; }
 };
}
