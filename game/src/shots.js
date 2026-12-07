import {STEP} from './config.js';
export function stageShot(name, world){
  world.reset();
  const st=world.state;
  if(name==='start'){
    st.phase='kickoff'; st.phaseT=0; st.lastScorer=null;
    st.ball.owner=world.players[4]; st.ball.x=722; st.ball.y=360;
    return {screen:'title', controlled:4};
  }
  if(name==='play'){
    world.setControlled(4);
    for(let i=0;i<14*60;i++){ world.step(STEP, null, 4); }
    return {screen:'play', controlled:4};
  }
  world.setControlled(4);
  let guard=0;
  while(st.phase!=='ended' && guard<40000){ world.step(STEP,null,4); guard++; }
  return {screen:'over', controlled:4};
}
