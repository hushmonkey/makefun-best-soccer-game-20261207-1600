
import {FIELD,MATCH_SECONDS} from './config.js';
export const EV_GOAL_HOME=1, EV_GOAL_AWAY=2, EV_END=4, EV_KICK=8, EV_WHISTLE=16;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function makePlayer(team,role,x,y,homeX,homeY){
 return {team,role,x,y,vx:0,vy:0,r:16,homeX,homeY,speed: role==='GK'?210: role==='FW'?255:235, kickCd:0};
}
// formations 5v5: GK DF DF MF FW
function formation(sign, gx){
 const p=[];
 p.push(makePlayer(sign==='home'?'home':'away','GK', sign==='home'?gx:1280-gx,360, sign==='home'?gx:1280-gx,360));
 p.push(makePlayer(sign==='home'?'home':'away','DF', sign==='home'?260:1020,220, sign==='home'?260:1020,220));
 p.push(makePlayer(sign==='home'?'home':'away','DF', sign==='home'?260:1020,500, sign==='home'?260:1020,500));
 p.push(makePlayer(sign==='home'?'home':'away','MF', sign==='home'?470:810,360, sign==='home'?470:810,360));
 p.push(makePlayer(sign==='home'?'home':'away','FW', sign==='home'?640:640,360, sign==='home'?700:580,360));
 return p;
}

export function createWorld(rand){
 let controlledIdxRef=4;
 const players=[...formation('home',70),...formation('away',70)];
 // shift away FW home
 players[9].homeX=580; players[9].homeY=360;
 const ball={x:640,y:360,vx:0,vy:0,r:11,owner:null,spin:0,trail:[]};
 const state={players,ball,home:0,away:0,clock:0,period:1,phase:'kickoff',phaseT:1.2,lastScorer:null,msg:'KICKOFF',particles:[],crowd:0, stamina:1};
 let kickoffTimer=1.0;
 function resetKickoff(scoringTeam){
   for(const p of players){ p.x=p.homeX; p.y=p.homeY; p.vx=0;p.vy=0; }
   ball.x=640; ball.y=360; ball.vx=0; ball.vy=0; ball.owner=null;
   // give ball to conceding team MF/FW near centre: home FW index4, away FW index9 alternate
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
   // GK stays on line, tracks ball y
   if(p.role==='GK'){
     return {x:myGoalX + (p.team==='home'?28:-28), y: clamp(b.y,260,460)};
   }
   if(isOwner){
     return {x:oppGoalX, y:360 + Math.sin(state.clock*0.7+p.homeX)*60};
   }
   if(b.owner && b.owner.team===p.team){
     // support: move to home shifted toward ball
     return {x: clamp(p.homeX + (b.x-640)*0.25,80,1200), y: clamp(p.homeY + (b.y-360)*0.3,90,630)};
   }
   // defend / chase
   const chaser = nearestToBall(p.team)===p;
   if(chaser && (!b.owner || b.owner.team!==p.team)){
     return {x:b.x, y:b.y};
   }
   // mark: stay between home and ball
   return {x: clamp(p.homeX+(b.x-p.homeX)*0.35,80,1200), y: clamp(p.homeY+(b.y-p.homeY)*0.35,90,630)};
 }
 function movePlayer(p, tx,ty, dt, sprint){
   const dx=tx-p.x, dy=ty-p.y; const d=Math.hypot(dx,dy);
   if(d<4){ p.vx*=0.8; p.vy*=0.8; return; }
   let sp=p.speed*(sprint?1.35:1);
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
    // periods: 90s per half for game length, display as 45:00 scaled
    if(state.period===1 && state.clock>=MATCH_SECONDS/2){
      state.period=2; state.msg='HALF TIME'; state.phase='half'; state.phaseT=2.0;
      // swap: reset sides via kickoff (keep simple: reset positions, owner away)
      resetKickoff('home');
      state.phase='half'; state.phaseT=2.0;
      ev|=EV_WHISTLE; return ev;
    }
    if(state.clock>=MATCH_SECONDS){
      state.phase='ended'; ev|=EV_END|EV_WHISTLE; state.msg = state.home===state.away?'FULL TIME — DRAW': state.home>state.away?'FULL TIME — AZURE WIN':'FULL TIME — EMBER WIN';
      return ev;
    }
    if(state.phaseT>0){
      state.phaseT-=dt;
      // idle drift during kickoff countdown but allow controlled move
      if(state.phaseT>0 && state.phase==='kickoff'){
        // still step players toward homes lightly
      }
    }
    const controlled = players[controlledIdx];
    // --- AI for all non-controlled
    for(let i=0;i<players.length;i++){
      const p=players[i];
      if(p.kickCd>0) p.kickCd-=dt;
      if(i===controlledIdx && input){
        const v=input.vec();
        const sprint=v.sprint;
        const sp=p.speed*(sprint?1.4:1);
        p.vx=v.x*sp; p.vy=v.y*sp;
        // mouse steer assist: if mouse down, move toward mouse
        if(input.mouse.down){
          const dx=input.mouse.x-p.x, dy=input.mouse.y-p.y; const d=Math.hypot(dx,dy)||1;
          p.vx=dx/d*sp*1.05; p.vy=dy/d*sp*1.05;
        }
        p.x=clamp(p.x+p.vx*dt,24,1256); p.y=clamp(p.y+p.vy*dt,24,696);
        // actions handled in main via input actions queue — world exposes helpers below
      } else {
        const t=aiTarget(p,dt);
        // away slightly slower reaction on easy? keep fair
        movePlayer(p,t.x,t.y,dt,false);
      }
    }
    // --- Ball ownership / pickup
    if(!ball.owner){
      // friction
      ball.vx*=Math.pow(0.35,dt);
      ball.vy*=Math.pow(0.35,dt);
      if(Math.hypot(ball.vx,ball.vy)<8){ ball.vx=0; ball.vy=0; }
      ball.x+=ball.vx*dt; ball.y+=ball.vy*dt;
      ball.spin+=ball.vx*dt*0.02;
      // post bounces handled in goal check
      // pickup nearest within radius and slow ball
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
      ball.x=o.x + (o.team==='home'?20:-20)*(Math.abs(o.vx)>10?Math.sign(o.vx): (o.team==='home'?1:-1));
      // simpler: ball in front toward facing (vx sign or team dir)
      const dirx = Math.abs(o.vx)>20? Math.sign(o.vx) : (o.team==='home'?1:-1);
      const diry = Math.abs(o.vy)>20? Math.sign(o.vy)*0.4 : 0;
      ball.x=o.x+dirx*22; ball.y=o.y+diry*10;
      // AI decisions: owner AI shoots/passes
      if(o!==controlled){
        const oppGoalX=o.team==='home'?1240:40;
        const dGoal=Math.hypot(oppGoalX-ball.x,360-ball.y);
        const r=rand();
        const shootP = o.team==='home'?0.035:0.016; if(dGoal<340 && r<shootP){ kickBall(o, oppGoalX+(rand()-0.5)*70, 360+(rand()-0.5)*130, o.team==='home'?780+rand()*140:720+rand()*120); ev|=EV_KICK; }
        else if(r<0.006){
          // pass to teammate ahead
          let mate=o; let bd=-1e9;
          for(const q of players){ if(q.team!==o.team||q===o) continue; const s=(q.x-ball.x)*(o.team==='home'?1:-1); if(s>bd){bd=s;mate=q;} }
          if(mate!==o){ kickBall(o,mate.x,mate.y,480); ev|=EV_KICK; }
        }
      }
      ball.x=clamp(ball.x,58,1222); ball.y=clamp(ball.y,12,708);
    }
    // trail
    ball.trail.push({x:ball.x,y:ball.y,a:1});
    if(ball.trail.length>14) ball.trail.shift();
    for(const t of ball.trail) t.a-=dt*4;
    // particles
    for(let i=state.particles.length-1;i>=0;i--){ const pt=state.particles[i]; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vy+=300*dt; pt.life-=dt; if(pt.life<=0) state.particles.splice(i,1); }
    state.crowd+=dt;
    // --- Goals: goal mouth y 300..420 at x<40 / x>1240 with posts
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
    // goal frame / walls bounce (except mouth opening handled above: bounce off posts area)
    if(ball.x<22){ ball.x=22; ball.vx=Math.abs(ball.vx)*0.7; }
    if(ball.x>1258){ ball.x=1258; ball.vx=-Math.abs(ball.vx)*0.7; }
    if(ball.y<22){ ball.y=22; ball.vy=Math.abs(ball.vy)*0.7; }
    if(ball.y>698){ ball.y=698; ball.vy=-Math.abs(ball.vy)*0.7; }
    // player-player soft separation
    for(let i=0;i<players.length;i++) for(let j=i+1;j<players.length;j++){
      const a=players[i],b=players[j]; const dx=b.x-a.x, dy=b.y-a.y; const d=Math.hypot(dx,dy);
      if(d>0 && d<30){ const push=(30-d)/2; const ux=dx/d, uy=dy/d; a.x-=ux*push; a.y-=uy*push; b.x+=ux*push; b.y+=uy*push; }
    }
    // tackle: if opponent close to owner, chance steal (controlled player pressing shoot near ball steals)
    if(ball.owner && (ball.owner.team!==controlled.team || ball.owner.role!=='GK')){ /* steal check below uses dist to controlled; GK steal handled next */ }
    if(ball.owner && ball.owner.role!=='GK'){ const gk=players.find(q=>q.role==='GK'&&q.team!==ball.owner.team); if(gk && dist(gk,ball)<20){ const ex=ball.owner; ex.kickCd=0.6; ball.owner=gk; ball.vx=0; ball.vy=0; } }
    if(ball.owner && ball.owner.team!==controlled.team){
      // handled by pickup radius when owner moves away — steal if controlled very close and slow
      if(input && controlled && dist(controlled,ball)<26){
        // steal cooldown via kickCd of ex-owner
        const ex=ball.owner; ex.kickCd=0.5; ball.owner=controlled; ev|=EV_KICK;
      }
    }
    return ev;
  },
  // called from main for controlled actions
  controlledShoot(aimX,aimY){
    const p=players[controlledIdxRef]; if(!p||ball.owner!==p) return 0;
    kickBall(p,aimX,aimY,860); return EV_KICK;
  },
  controlledPass(){
    const p=players[controlledIdxRef]; if(!p||ball.owner!==p) return 0;
    // best mate ahead
    let mate=p,bd=-1e9;
    for(const q of players){ if(q!==p&&q.team===p.team){ const s=(q.x-ball.x); if(s>bd){bd=s;mate=q;} } }
    if(mate===p) return 0;
    kickBall(p,mate.x,mate.y,520); return EV_KICK;
  },
  controlledKickToward(tx,ty,power){
    const p=players[controlledIdxRef]; if(!p||ball.owner!==p) return 0;
    kickBall(p,tx,ty,power); return EV_KICK;
  },
  setControlled(i){ controlledIdxRef=i; },
  getControlled(){ return players[controlledIdxRef]; },
  players,
 };
 function spawnConfetti(st,x,y,color){
   for(let i=0;i<70;i++){ st.particles.push({x,y,vx:(Math.random()-0.5)*620,vy:-Math.random()*520-60,color: i%3?'#ffffff':color,life:1+Math.random()*0.8,size:3+Math.random()*5,rot:Math.random()*6}); }
 }
}
