
import {STEP,MATCH_SECONDS} from './config.js';
import {EV_END} from './world.js';
export function stageShot(name, world, input){
  world.reset();
  const st=world.state;
  if(name==='start'){
    st.phase='kickoff'; st.phaseT=0; st.lastScorer=null;
    // pose: controlled FW with ball near centre, teams spread
    st.ball.owner=world.players[4]; st.ball.x=662; st.ball.y=360;
    return {screen:'title', controlled:4};
  }
  if(name==='play'){
    // advance 14s with simple AI-vs-AI (controlled = home FW, no input => AI-ish via world with null?)
    // Use world.step with a fake input that follows ball: simpler: run steps with input=null and controlled -99 so all AI
    world.setControlled(4);
    for(let i=0;i<14*60;i++){ world.step(STEP, null, 4); }
    // ensure action pose: give ball to home FW near opponent box and shoot pose next frames? Keep as-is if no goal yet; if goal happened, still lively.
    // Force a nice mid-play frame: if ball far from centre activity, keep current.
    return {screen:'play', controlled:4};
  }
  // end: run to full time fast (AI only) - simulate remaining
  world.setControlled(4);
  let guard=0;
  while(st.phase!=='ended' && guard<40000){ world.step(STEP,null,4); guard++; }
  return {screen:'over', controlled:4};
}
