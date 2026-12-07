
import {FIELD,TEAMS} from './config.js';
export const SCREEN_TITLE='title',SCREEN_PLAY='play',SCREEN_PAUSED='paused',SCREEN_OVER='over';
export function createRenderer(canvas){
 const ctx=canvas.getContext('2d');
 const view={scale:1,x:0,y:0};
 function resize(){
   const r=window.devicePixelRatio||1;
   canvas.width=Math.round(innerWidth*r); canvas.height=Math.round(innerHeight*r);
   view.scale=Math.min(canvas.width/FIELD.w, canvas.height/FIELD.h);
   view.x=(canvas.width-FIELD.w*view.scale)/2; view.y=(canvas.height-FIELD.h*view.scale)/2;
 }
 addEventListener('resize',resize); resize();
 function fmtClock(state){
   // Map 180s match to 90:00 display
   const total=180; const remain=Math.max(0,total-state.clock);
   const played=state.clock/total*90*60;
   const m=Math.floor(played/60), s=Math.floor(played%60);
   return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
 }
 function stripes(){
   for(let i=0;i<16;i++){ ctx.fillStyle=i%2?'#1f9d4d':'#23aa55'; ctx.fillRect(i*80,52,80,FIELD.h-104); }
 }
 function drawPlayer(p, controlled, time){
   const t=p.team==='home'?TEAMS.home:TEAMS.away;
   const bob = Math.hypot(p.vx,p.vy)>30 ? Math.sin(time*10+p.x*0.05)*2 : 0;
   const x=p.x,y=p.y+bob;
   // shadow
   ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x,y+16,18,6,0,0,Math.PI*2); ctx.fill();
   // legs
   ctx.strokeStyle='#111'; ctx.lineWidth=4;
   const run=Math.sin(time*12+p.x*0.08)* (Math.hypot(p.vx,p.vy)>30?7:0);
   ctx.beginPath(); ctx.moveTo(x-4,y+6); ctx.lineTo(x-6+run,y+16); ctx.moveTo(x+4,y+6); ctx.lineTo(x+6-run,y+16); ctx.stroke();
   // body jersey
   ctx.fillStyle=t.color; ctx.beginPath(); ctx.arc(x,y,15,0,Math.PI*2); ctx.fill();
   ctx.fillStyle=t.light; ctx.fillRect(x-10,y-4,20,5);
   // head
   ctx.fillStyle='#f2c9a0'; ctx.beginPath(); ctx.arc(x,y-8,7,0,Math.PI*2); ctx.fill();
   ctx.fillStyle='#221a12'; ctx.beginPath(); ctx.arc(x,y-11,7,Math.PI,Math.PI*2); ctx.fill();
   if(p.role==='GK'){ ctx.strokeStyle='#ffd23c'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,y,17,0,Math.PI*2); ctx.stroke(); }
   if(controlled){ ctx.strokeStyle='#ffd23c'; ctx.lineWidth=3; ctx.setLineDash([6,4]); ctx.beginPath(); ctx.arc(x,y,22,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle='#ffd23c'; ctx.beginPath(); ctx.moveTo(x,y-30); ctx.lineTo(x-6,y-40); ctx.lineTo(x+6,y-40); ctx.closePath(); ctx.fill(); }
 }
 function draw(state, screen, controlledIdx, time, muted){
   ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='#0a2e18'; ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.setTransform(view.scale,0,0,view.scale,view.x,view.y);
   // stadium backdrop
   ctx.fillStyle='#0d3b22'; ctx.fillRect(0,0,FIELD.w,FIELD.h);
   // crowd top/bottom dotted
   ctx.fillStyle='#123f27'; ctx.fillRect(0,0,FIELD.w,52); ctx.fillRect(0,FIELD.h-52,FIELD.w,52);
   for(let i=0;i<90;i++){ const cx=(i*137)%1280, cy=10+(i*29)%32; ctx.fillStyle=['#ffd23c','#ffffff','#ff5a3c','#2f7bff'][i%4]; ctx.fillRect(cx,cy,4,4); const cy2=FIELD.h-42+(i*31)%32; ctx.fillRect(cx,cy2,4,4); }
   // pitch
   ctx.save(); ctx.beginPath(); ctx.rect(0,52,FIELD.w,FIELD.h-104); ctx.clip(); stripes();
   // mowing highlight sweep
   const grd=ctx.createLinearGradient(0,0,FIELD.w,0); grd.addColorStop(0,'rgba(255,255,255,0.06)'); grd.addColorStop(0.5,'rgba(0,0,0,0)'); grd.addColorStop(1,'rgba(255,255,255,0.05)'); ctx.fillStyle=grd; ctx.fillRect(0,52,FIELD.w,FIELD.h-104);
   ctx.restore();
   // lines
   ctx.strokeStyle='rgba(255,255,255,0.92)'; ctx.lineWidth=4;
   ctx.strokeRect(40,84,1200,552);
   ctx.beginPath(); ctx.moveTo(640,84); ctx.lineTo(640,636); ctx.stroke();
   ctx.beginPath(); ctx.arc(640,360,82,0,Math.PI*2); ctx.stroke();
   ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(640,360,5,0,Math.PI*2); ctx.fill();
   // boxes
   ctx.strokeRect(40,214,170,292); ctx.strokeRect(40,290,70,140);
   ctx.strokeRect(1070,214,170,292); ctx.strokeRect(1170,290,70,140);
   ctx.beginPath(); ctx.arc(140,360,5,0,Math.PI*2); ctx.fill();
   ctx.beginPath(); ctx.arc(1140,360,5,0,Math.PI*2); ctx.fill();
   // goals
   function goal(x,dir,color){
     ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.fillRect(x,298,dir*36,124);
     ctx.strokeStyle=color; ctx.lineWidth=5; ctx.strokeRect(Math.min(x,x+dir*36),298,36,124);
     ctx.strokeStyle='rgba(255,255,255,0.5)'; ctx.lineWidth=1;
     for(let i=1;i<4;i++){ ctx.beginPath(); ctx.moveTo(Math.min(x,x+dir*36)+i*9,298); ctx.lineTo(Math.min(x,x+dir*36)+i*9,422); ctx.stroke(); }
     for(let i=1;i<5;i++){ ctx.beginPath(); ctx.moveTo(Math.min(x,x+dir*36),298+i*25); ctx.lineTo(Math.max(x,x+dir*36),298+i*25); ctx.stroke(); }
   }
   goal(40,1,'#e8f4ff'); goal(1240,-1,'#ffe8e0');
   // ball trail
   for(const t of state.ball.trail){ if(t.a<=0) continue; ctx.fillStyle=`rgba(255,255,255,${t.a*0.5})`; ctx.beginPath(); ctx.arc(t.x,t.y,8*t.a,0,Math.PI*2); ctx.fill(); }
   // players sorted by y
   const sorted=[...state.players].sort((a,b)=>a.y-b.y);
   sorted.forEach(p=>drawPlayer(p, state.players.indexOf(p)===controlledIdx, time));
   // ball
   const b=state.ball;
   ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(b.x,b.y+10,12,4,0,0,Math.PI*2); ctx.fill();
   ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill();
   ctx.strokeStyle='#222'; ctx.lineWidth=1.5; ctx.stroke();
   ctx.fillStyle='#222';
   for(let i=0;i<5;i++){ const a=b.spin+i*(Math.PI*2/5); ctx.beginPath(); ctx.arc(b.x+Math.cos(a)*6,b.y+Math.sin(a)*6,2.6,0,Math.PI*2); ctx.fill(); }
   ctx.beginPath(); ctx.arc(b.x,b.y,3,0,Math.PI*2); ctx.fill();
   // particles
   for(const pt of state.particles){ ctx.save(); ctx.translate(pt.x,pt.y); ctx.rotate(pt.rot+(time*4)); ctx.fillStyle=pt.color; ctx.globalAlpha=Math.max(0,pt.life); ctx.fillRect(-pt.size/2,-pt.size/2,pt.size,pt.size*0.6); ctx.restore(); }
   ctx.globalAlpha=1;
   // HUD scoreboard
   ctx.fillStyle='rgba(8,12,20,0.92)'; const hw=520; ctx.beginPath(); ctx.roundRect(380,8,hw,40,10); ctx.fill();
   ctx.textAlign='center'; ctx.textBaseline='middle';
   ctx.font='700 22px system-ui, sans-serif';
   ctx.fillStyle='#2f7bff'; ctx.fillText('AZURE',470,29);
   ctx.fillStyle='#fff'; ctx.font='800 26px system-ui, sans-serif'; ctx.fillText(`${state.home} — ${state.away}`,640,29);
   ctx.fillStyle='#ff5a3c'; ctx.font='700 22px system-ui, sans-serif'; ctx.fillText('EMBER',810,29);
   // clock pill
   ctx.fillStyle='rgba(8,12,20,0.9)'; ctx.beginPath(); ctx.roundRect(580,52,120,30,8); ctx.fill();
   ctx.fillStyle= state.clock>150?'#ff5a3c':'#ffd23c'; ctx.font='700 18px system-ui, sans-serif';
   ctx.fillText(`${fmtClock(state)}  •  ${state.period===1?'1st':'2nd'}`,640,68);
   if(muted){ ctx.fillStyle='rgba(255,255,255,0.7)'; ctx.font='12px system-ui'; ctx.fillText('M',1245,24); }
   // banner message
   if(state.lastScorer && state.phaseT>0 || screen===SCREEN_OVER){
     // handled by panels below
   }
   if(screen===SCREEN_TITLE) panel('RIVER CUP — STREET SOCCER','5v5  •  AZURE vs EMBER','WASD / Arrows move  •  Shift sprint  •  J shoot (flicks toward goal/mouse)','K pass  •  Q / Tab switch player  •  Mouse hold = run to cursor, click to shoot','Two 90-second halves scaled to 90:00 — most goals wins. Press SPACE to kick off',time);
   if(screen===SCREEN_PAUSED) panel('PAUSED','Take a breath.','Press P to resume', '', '', time);
   if(screen===SCREEN_OVER){
     const res = state.home>state.away?'AZURE CHAMPIONS': state.away>state.home?'EMBER CHAMPIONS':'DRAW — HONOURS SHARED';
     panel('FULL TIME', res, `Final: AZURE ${state.home} — ${state.away} EMBER`, 'Press SPACE for a rematch', '', time);
   }
   // goal flash
   if(state.phase==='kickoff' && state.phaseT>0.45){
     ctx.fillStyle='rgba(255,210,60,0.95)'; ctx.font='800 44px system-ui, sans-serif'; ctx.textAlign='center';
     ctx.fillText('GOAL!',640,150);
   }
   // low hint bottom during play
   if(screen===SCREEN_PLAY){
     ctx.fillStyle='rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.roundRect(340,692,600,20,6); ctx.fill();
     ctx.fillStyle='rgba(255,255,255,0.9)'; ctx.font='12px system-ui'; ctx.textAlign='center';
     ctx.fillText('J shoot • K pass • Q switch • Shift sprint • P pause • hold mouse to run there',640,703);
   }
 }
 function panel(title,sub,l1,l2,l3,time){
   ctx.fillStyle='rgba(5,10,18,0.82)'; ctx.fillRect(0,0,FIELD.w,FIELD.h);
   ctx.textAlign='center';
   ctx.fillStyle='#ffd23c'; ctx.font='800 52px system-ui, sans-serif'; ctx.fillText(title,640,240);
   ctx.fillStyle='#fff'; ctx.font='700 26px system-ui, sans-serif'; ctx.fillText(sub,640,292);
   ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.font='20px system-ui, sans-serif';
   [l1,l2,l3].forEach((s,i)=>{ if(s) ctx.fillText(s,640,340+i*32); });
   const blink=0.6+0.4*Math.sin(time*4);
   ctx.globalAlpha=blink; ctx.fillStyle='#ffd23c'; ctx.font='700 18px system-ui, sans-serif'; ctx.fillText('AZURE • EMBER • RIVER CUP',640,520); ctx.globalAlpha=1;
 }
 return {draw, resize};
}
