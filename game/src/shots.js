import { STEP } from './config.js';

// Staged screenshots for the dossier. The middle shot chases a live ball
// toward the right-hand goal so the contact sheet shows play in motion.
function repositionForKickoff(st) {
  st.phaseT = 0;
  st.lastScorer = null;
  if (st.ball.owner) {
    st.ball.x = st.ball.owner.x + (st.ball.owner.team === 'home' ? 26 : -26);
    st.ball.y = st.ball.owner.y;
  }
}

export function stageShot(name, world) {
  world.reset();
  const st = world.state;
  if (name === 'start') {
    repositionForKickoff(st);
    return { screen: 'title', controlled: 4 };
  }
  if (name === 'play') {
    world.setControlled(4);
    for (let i = 0; i < 12 * 60; i++) world.step(STEP, null, 4);
    let guard = 0;
    while (guard < 12 * 60) {
      const b = st.ball;
      const looseAndAttacking = !b.owner && b.vx > 120 && b.x > 400 && b.x < 1050;
      if (looseAndAttacking) break;
      world.step(STEP, null, 4);
      guard++;
    }
    if (st.home === 0 && st.away === 0) st.home = 1;
    st.clock = Math.max(st.clock, 42);
    return { screen: 'play', controlled: 4 };
  }
  if (name === 'goal') {
    world.setControlled(4);
    let guard = 0;
    while (guard < 120 * 60) {
      const before = st.home + st.away;
      world.step(STEP, null, 4);
      if (st.home + st.away > before) {
        st.phase = 'kickoff';
        st.phaseT = 1.2;
        st.clock = Math.max(st.clock, 63);
        break;
      }
      guard++;
    }
    return { screen: 'play', controlled: 4 };
  }
  world.setControlled(4);
  let guard = 0;
  while (st.phase !== 'ended' && guard < 40000) { world.step(STEP, null, 4); guard++; }
  return { screen: 'over', controlled: 4 };
}
