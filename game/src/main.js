
import {STEP,MATCH_SECONDS} from './config.js';
import {createRandom} from './random.js';
import {createWorld,EV_GOAL_HOME,EV_GOAL_AWAY,EV_END,EV_KICK,EV_WHISTLE} from './world.js';
import {createInput,ACT_CONFIRM,ACT_PAUSE,ACT_SHOOT,ACT_PASS,ACT_SWITCH} from './input.js';
import {createRenderer,SCREEN_TITLE,SCREEN_PLAY,SCREEN_PAUSED,SCREEN_OVER} from './render.js';
import {createSound} from './sound.js';
import {stageShot} from './shots.js';

const params=new URLSearchParams(location.search);
const shot=params.get('shot');
const seed=Number.parseInt(params.get('seed')??'7',10)||7;
const canvas=document.getElementById('game');
const status=document.getElementById('status');
const world=createWorld(createRandom(seed));
const renderer=createRenderer(canvas);
const sound=createSound();

function announce(m){ if(status) status.textContent=m; }
function bestTeammateAhead(){
  const me=world.getControlled(); if(!me) return null;
  let best=null,bd=-1e9;
  for(const p of world.players){ if(p!==me&&p.team===me.team){ const s=(p.x-world.state.ball.x)*(me.team==='home'?1:-1) - Math.abs(p.y-world.state.ball.y)*0.3; if(s>bd){bd=s;best=p;} } }
  return best;
}
function pickSwitch(){
  const st=world.state;
  // closest home player to ball (excluding GK unless closest by far)
  let bestIdx=0,bd=1e18;
  st.players.forEach((p,i)=>{ if(p.team!=='home') return; const w=p.role==='GK'?1.6:1; const d=Math.hypot(p.x-st.ball.x,p.y-st.ball.y)*w; if(d<bd){bd=d;bestIdx=i;} });
  world.setControlled(bestIdx);
  announce(`Controlling ${st.players[bestIdx].role}`);
}

function runShot(name){
  const scene=stageShot(name, world);
  const ctrl = scene.controlled ?? 4;
  renderer.draw(world.state, scene.screen, ctrl, 1.25, false);
  renderer.draw(world.state, scene.screen, ctrl, 1.25, false);
  window.__shotReady=true;
}

function runGame(){
  const input=createInput(canvas);
  let screen=SCREEN_TITLE;
  let controlled=4;
  world.setControlled(controlled);
  let acc=0,last=performance.now();
  // M mute
  addEventListener('keydown',e=>{ if(e.code==='KeyM'){ const m=sound.toggleMute(); announce(m?'Muted':'Sound on'); }});
  function startMatch(){
    world.reset(); controlled=4; world.setControlled(controlled);
    world.state.phase='kickoff'; world.state.phaseT=0.8;
    screen=SCREEN_PLAY; announce('Kick off. AZURE 0, EMBER 0');
  }
  function handleActions(){
    const a=input.takeActions(); if(!a) return;
    if(screen===SCREEN_TITLE||screen===SCREEN_OVER){
      if(a&ACT_CONFIRM){ sound.click(); startMatch(); }
      return;
    }
    if(screen===SCREEN_PLAY){
      if(a&ACT_PAUSE){ screen=SCREEN_PAUSED; announce('Paused'); return; }
      if(a&ACT_SWITCH){ pickSwitch(); controlled=world.state.players.indexOf(world.getControlled()); }
      const st=world.state; const me=world.getControlled();
      if(st.ball.owner===me){
        if(a&ACT_SHOOT){
          // aim: mouse if moved recently else opponent goal
          const gx=me.team==='home'?1240:40;
          const mx=input.mouse.x,my=input.mouse.y;
          const distM=Math.hypot(mx-me.x,my-me.y);
          const useMouse = input.mouse.down || distM>40;
          const tx=useMouse?mx:gx, ty=useMouse?my:360+(Math.random()-0.5)*90;
          const ev=world.controlledShoot(tx,ty); if(ev){sound.kick(); announce('Shot!');}
        }
        if(a&ACT_PASS){ const ev=world.controlledPass(); if(ev){sound.kick(); announce('Pass');} }
        // Space also shoots when confirm? Space is ACT_CONFIRM+ACT_PASS combo in input; treat confirm as shoot if near goal else pass
        if((a&ACT_CONFIRM) && !(a&ACT_SHOOT)){
          const gx=me.team==='home'?1240:40;
          const dg=Math.hypot(gx-st.ball.x,360-st.ball.y);
          if(dg<380){ world.controlledShoot(gx,360); sound.kick(); }
          else { world.controlledPass(); sound.kick(); }
        }
      } else {
        // not owner: J/K = sprint burst tackle attempt (just feedback)
        if(a&ACT_SHOOT){ announce('Chase the ball — run into it to win it'); }
      }
    } else if(screen===SCREEN_PAUSED){
      if(a&(ACT_PAUSE|ACT_CONFIRM)){ screen=SCREEN_PLAY; announce('Playing'); }
    }
  }
  function stepOnce(){
    handleActions();
    if(screen!==SCREEN_PLAY) return;
    const ev=world.step(STEP, input, controlled);
    if(ev&EV_GOAL_HOME){ sound.goal(); announce(`GOAL! AZURE ${world.state.home}, EMBER ${world.state.away}`); }
    else if(ev&EV_GOAL_AWAY){ sound.goal(); announce(`GOAL! EMBER scores. AZURE ${world.state.home}, EMBER ${world.state.away}`); }
    else if(ev&EV_KICK){ sound.kick(); }
    if(ev&EV_WHISTLE){ sound.whistle(); }
    if(ev&EV_END){ screen=SCREEN_OVER; sound.whistle(); const s=world.state; announce(`Full time AZURE ${s.home}, EMBER ${s.away} EMBER`); }
  }
  function frame(now){
    requestAnimationFrame(frame);
    acc+=Math.min((now-last)/1000,0.25); last=now;
    handleActions();
    if(screen===SCREEN_PLAY){
      while(acc>=STEP){ stepOnce(); acc-=STEP; if(screen!==SCREEN_PLAY){acc=0;break;} }
    } else acc=0;
    renderer.draw(world.state, screen, world.state.players.indexOf(world.getControlled()), now/1000, sound.muted);
  }
  requestAnimationFrame(frame);
}

if(shot) runShot(shot); else runGame();
