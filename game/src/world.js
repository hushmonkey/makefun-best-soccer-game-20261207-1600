import {FIELD,MATCH_SECONDS} from './config.js';
export const EV_GOAL_HOME=1, EV_GOAL_AWAY=2, EV_END=4, EV_KICK=8, EV_WHISTLE=16;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function makePlayer(team,role,x,y,homeX,homeY,number){
 return {team,role,x,y,vx:0,vy:0,r:16,homeX,homeY,number, speed: role==='GK'?210: role==='FW'?255:235, kickCd:0, stamina:1};
}
// formations 5v5: GK DF DF MF FW. Shirt numbers: GK 1, DF 4/5, MF 8, FW 9.
function formation(sign, gx){
 const team = sign==='home'?'home':'away';
 const p=[];
 p.push(makePlayer(team,'GK', sign==='home'?gx:1280-gx,360, sign==='home'?gx:1280-gx,360, 1));
 p.push(makePlayer(team,'DF', sign==='home'?260:1020,220, sign==='home'?260:1020,220, 4));
 p.push(makePlayer(team,'DF', sign==='home'?260:1020,500, sign==='home'?260:1020,500, 5));
 p.push(makePlayer(team,'MF', sign==='home'?470:810,360, sign==='home'?470:810,360, 8));
 p.push(makePlayer(team,'FW', sign==='home'?700:580,360, sign==='home'?700:580,360, 9));
 return p;
}

export function createWorld(rand){
 let controlledIdxRef=4;
 const players=[...formation('home',70),...formation('away',70)];
 const ball={x:640,y:360,vx:0,vy:0,r:11,owner:null,spin:0,trail:[]};
 const state={players,ball,home:0,away:0,clock:0,period:1,phase:'kickoff',phaseT:1.2,lastScorer:null,msg:'KICKOFF',particles:[],crowd:0, stamina:1};
 function spawnConfetti(st,x,y,color){
   for(let i=0;i<70;i++){ st.particles.push({x,y,vx:(Math.random()-0.5)*620,vy:-Math.random()*520-60,color: i%3?'#ffffff':color,life:1+Math.random()*0.8,size:3+Math.random()*5,rot:Math.random()*6}); }
 }
 function resetKickoff(scoringTeam){
   for(const p of players){ p.x=p.homeX; p.y=p.homeY; p.vx=0;p.vy=0; }
   ball.x=640; ball.y=360; ball.vx=0; ball.vy=0; ball.owner=null;
   const owner = scoringTeam==='away'? players[4] : scoringTeam==='home'? players[9] : players[4];
   ball.owner=owner; ball.x=owner.x+(owner.team==='home'?18:-18); ball.y=owner.y;
   state.phase='kickoff'; state.phaseT=0.9; state.msg='KICKOFF';
 }
 function reset(){
   state.home=0; state.away=0; state.clock=0; state.period=1; state.particles.length=0;
   resetKickoff(null);
 }
 reset();
 function nearestToBall(team){
   let best=null,bd=1e9;
   for(const p of players){ if(p.team!==team) continue; const d=dist(p,ball); if(d<bd){bd=d;best=p;} }
   return best;
 }
 function aiTarget(p, dt){
   const b=ball;
   const isOwner = b.owner===p;
   const myGoalX = p.team==='home'? 40:1240;
   const oppGoalX = p.team==='home'?1240:40;
   if(p.role==='GK'){
     // Anticipate: stand slightly toward the incoming ball's vertical velocity.
     const aheadY = clamp(b.y + b.vy*0.25, 255, 465);
     return {x:myGoalX + (p.team==='home'?28:-28), y: aheadY};
   }
   if(isOwner){
     return {x:oppGoalX, y:360 + Math.sin(state.clock*0.7+p.homeX)*60};
   }
   if(b.owner && b.owner.team===p.team){
     return {x: clamp(p.homeX + (b.x-640)*0.25,80,1200), y: clamp(p.homeY + (b.y-360)*0.3,90,630)};
   }
   const chaser = nearestToBall(p.team)===p;
   if(chaser && (!b.owner || b.owner.team!==p.team)){
     return {x:b.x, y:b.y};
   }
   return {x: clamp(p.homeX+(b.x-p.homeX)*0.35,80,1200), y: clamp(p.homeY+(b.y-p.homeY)*0.35,90,630)};
 }
 function sprintFactor(p, sprint){
  if(p.role==='GK') return sprint ? 1.35 : 1;
  const draining = sprint || Math.hypot(p.vx,p.vy) > 200;
  if(draining) p.stamina = Math.max(0, p.stamina - 0.18/60);
  else p.stamina = Math.min(1, p.stamina + 0.10/60);
  const tired = p.stamina < 0.25;
  if(sprint && !tired) return 1.4;
  if(tired) return 0.82;
  return 1;
 }
 function movePlayer(p, tx,ty, dt, sprint){
   const dx=tx-p.x, dy=ty-p.y; const d=Math.hypot(dx,dy);
   if(d<4){ p.vx*=0.8; p.vy*=0.8; return; }
   let sp=p.speed*sprintFactor(p, sprint);
   if(p.role==='GK') sp*=1.25;
   const wantVx=dx/d*sp, wantVy=dy/d*sp;
   p.vx += (wantVx-p.vx)*Math.min(1,dt*8);
   p.vy += (wantVy-p.vy)*Math.min(1,dt*8);
   p.x=clamp(p.x+p.vx*dt,24,1256); p.y=clamp(p.y+p.vy*dt,24,696);
 }
 function kickBall(p, tx,ty, power){
   const dx=tx-ball.x, dy=ty-ball.y; const d=Math.hypot(dx,dy)||1;
   ball.vx=dx/d*power; ball.vy=dy/d*power;
   ball.owner=null; p.kickCd=0.35;
   ball.trail.length=0;
 }
 return {
  state, reset,
  step(dt, input, controlledIdx){
    let ev=0;
    if(state.phase==='ended') return ev;
    state.clock+=dt;
    if(state.period===1 && state.clock>=MATCH_SECONDS/2){
      state.period=2; state.msg='HALF TIME';
      resetKickoff('home');
      state.phase='half'; state.phaseT=2.0;
      ev|=EV_WHISTLE; return ev;
    }
    if(state.clock>=MATCH_SECONDS){
      state.phase='ended'; ev|=EV_END|EV_WHISTLE; state.msg = state.home===state.away?'FULL TIME — DRAW': state.home>state.away?'FULL TIME — AZURE WIN':'FULL TIME — EMBER WIN';
      return ev;
    }
    if(state.phaseT>0) state.phaseT-=dt;
    const controlled = players[controlledIdx];
    for(let i=0;i<players.length;i++){
      const p=players[i];
      if(p.kickCd>0) p.kickCd-=dt;
      if(i===controlledIdx && input){
        const v=input.vec();
        const pRefUnused = p;
        // Keep the controlled player's own stamina in step with the input.
        const sprintWanted = v.sprint;
        const draining = sprintWanted || Math.hypot(p.vx,p.vy) > 200;
        if(p.role!=='GK'){
          if(draining) p.stamina = Math.max(0, p.stamina - 0.18*dt);
          else p.stamina = Math.min(1, p.stamina + 0.10*dt);
        }
        const tired = p.role!=='GK' && p.stamina < 0.25;
        const sp=p.speed*(tired ? 0.82 : (v.sprint ? 1.4 : 1));
        p.vx=v.x*sp; p.vy=v.y*sp;
        if(input.mouse.down){
          const dx=input.mouse.x-p.x, dy=input.mouse.y-p.y; const d=Math.hypot(dx,dy)||1;
          p.vx=dx/d*sp*1.05; p.vy=dy/d*sp*1.05;
        }
        p.x=clamp(p.x+p.vx*dt,24,1256); p.y=clamp(p.y+p.vy*dt,24,696);
      } else {
        const t=aiTarget(p,dt);
        movePlayer(p,t.x,t.y,dt,false);
      }
    }
    if(!ball.owner){
      ball.vx*=Math.pow(0.35,dt);
      ball.vy*=Math.pow(0.35,dt);
      if(Math.hypot(ball.vx,ball.vy)<8){ ball.vx=0; ball.vy=0; }
      ball.x+=ball.vx*dt; ball.y+=ball.vy*dt;
      ball.spin+=ball.vx*dt*0.02;
      if(Math.hypot(ball.vx,ball.vy)<210){
        for(const p of players){
          if(p.kickCd>0) continue;
          if(dist(p,ball) < p.r+ball.r+(p.role==='GK'?10:4)){
            ball.owner=p; ball.vx=0; ball.vy=0; break;
          }
        }
      }
    } else {
      const o=ball.owner;
      const dirx = Math.abs(o.vx)>20? Math.sign(o.vx) : (o.team==='home'?1:-1);
      const diry = Math.abs(o.vy)>20? Math.sign(o.vy)*0.4 : 0;
      ball.x=o.x+dirx*22; ball.y=o.y+diry*10;
      if(o!==controlled){
        const oppGoalX=o.team==='home'?1240:40;
        const dGoal=Math.hypot(oppGoalX-ball.x,360-ball.y);
        const r=rand();
        const shootP = o.team==='home'?0.035:0.013;
        if(dGoal<340 && r<shootP){ kickBall(o, oppGoalX+(rand()-0.5)*70, 360+(rand()-0.5)*130, o.team==='home'?780+rand()*140:720+rand()*120); ev|=EV_KICK; }
        else if(r<0.006){
          let mate=o; let bd=-1e9;
          for(const q of players){ if(q.team!==o.team||q===o) continue; const s=(q.x-ball.x)*(o.team==='home'?1:-1); if(s>bd){bd=s;mate=q;} }
          if(mate!==o){ kickBall(o,mate.x+mate.vx*0.35,mate.y+mate.vy*0.35,500); ev|=EV_KICK; }
        }
      }
      ball.x=clamp(ball.x,58,1222); ball.y=clamp(ball.y,12,708);
    }
    ball.trail.push({x:ball.x,y:ball.y,a:1});
    if(ball.trail.length>14) ball.trail.shift();
    for(const t of ball.trail) t.a-=dt*4;
    for(let i=state.particles.length-1;i>=0;i--){ const pt=state.particles[i]; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vy+=300*dt; pt.life-=dt; if(pt.life<=0) state.particles.splice(i,1); }
    state.crowd+=dt;
    const inMouth = ball.y>298 && ball.y<422;
    if(inMouth && ball.x<=42 && !ball.owner){
      state.away++; state.lastScorer='away'; ev|=EV_GOAL_AWAY;
      spawnConfetti(state, 60,360,'#ff5a3c');
      resetKickoff('away'); return ev;
    }
    if(inMouth && ball.x>=1238 && !ball.owner){
      state.home++; state.lastScorer='home'; ev|=EV_GOAL_HOME;
      spawnConfetti(state,1220,360,'#2f7bff');
      resetKickoff('home'); return ev;
    }
    if(ball.x<22){ ball.x=22; ball.vx=Math.abs(ball.vx)*0.7; }
    if(ball.x>1258){ ball.x=1258; ball.vx=-Math.abs(ball.vx)*0.7; }
    if(ball.y<22){ ball.y=22; ball.vy=Math.abs(ball.vy)*0.7; }
    if(ball.y>698){ ball.y=698; ball.vy=-Math.abs(ball.vy)*0.7; }
    for(let i=0;i<players.length;i++) for(let j=i+1;j<players.length;j++){
      const a=players[i],b=players[j]; const dx=b.x-a.x, dy=b.y-a.y; const d=Math.hypot(dx,dy);
      if(d>0 && d<30){ const push=(30-d)/2; const ux=dx/d, uy=dy/d; a.x-=ux*push; a.y-=uy*push; b.x+=ux*push; b.y+=uy*push; }
    }
    if(ball.owner && ball.owner.role!=='GK'){ const gk=players.find(q=>q.role==='GK'&&q.team!==ball.owner.team); if(gk && dist(gk,ball)<20){ const ex=ball.owner; ex.kickCd=0.6; ball.owner=gk; ball.vx=0; ball.vy=0; } }
    if(input && ball.owner && ball.owner.team!==controlled.team){
      if(dist(controlled,ball)<26){
        const ex=ball.owner; ex.kickCd=0.5; ball.owner=controlled; ev|=EV_KICK;
      }
    }
    return ev;
  },
  controlledShoot(aimX,aimY){
    const p=players[controlledIdxRef]; if(!p||ball.owner!==p) return 0;
    kickBall(p,aimX,aimY,860); return EV_KICK;
  },
  controlledPass(){
    const p=players[controlledIdxRef]; if(!p||ball.owner!==p) return 0;
    let mate=p,bd=-1e9;
    for(const q of players){ if(q!==p&&q.team===p.team){ const s=(q.x-ball.x); if(s>bd){bd=s;mate=q;} } }
    if(mate===p) return 0;
    kickBall(p,mate.x,mate.y,520); return EV_KICK;
  },
  setControlled(i){ controlledIdxRef=i; },
  getControlled(){ return players[controlledIdxRef]; },
  players,
 };
}
