import { FIELD, TEAMS } from './config.js';
import { drawPitch } from './pitch.js';
export const SCREEN_TITLE = 'title', SCREEN_PLAY = 'play', SCREEN_PAUSED = 'paused', SCREEN_OVER = 'over';

function fmtClock(state) {
  const total = 180;
  const played = state.clock / total * 90 * 60;
  const m = Math.floor(played / 60), s = Math.floor(played % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawPlayerFigure(ctx, p, controlled, time) {
  const t = p.team === 'home' ? TEAMS.home : TEAMS.away;
  const speedNow = Math.hypot(p.vx, p.vy);
  const moving = speedNow > 30;
  const bob = moving ? Math.sin(time * 10 + p.x * 0.05) * 2 : 0;
  const x = p.x, y = p.y + bob;
  const face = p.team === 'home' ? 1 : -1;
  const runSwing = moving ? Math.sin(time * 12 + p.x * 0.08) * 7 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(x, p.y + 17, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = t.dark; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 6); ctx.lineTo(x - 6 + runSwing, y + 16);
  ctx.moveTo(x + 4, y + 6); ctx.lineTo(x + 6 - runSwing, y + 16);
  ctx.stroke();
  const lean = moving ? Math.max(-6, Math.min(6, p.vx * 0.03)) : 0;
  ctx.fillStyle = t.color;
  ctx.beginPath(); ctx.arc(x + lean, y, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = t.light;
  ctx.fillRect(x + lean - 10, y - 4, 20, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + lean - 10, y + 8, 20, 4);
  ctx.strokeStyle = t.color; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + lean - 12, y); ctx.lineTo(x + lean - 16, y + 8 + (moving ? runSwing * 0.5 : 0));
  ctx.moveTo(x + lean + 12, y); ctx.lineTo(x + lean + 16, y + 8 - (moving ? runSwing * 0.5 : 0));
  ctx.stroke();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(x + lean, y - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#221a12';
  ctx.beginPath(); ctx.arc(x + lean, y - 11, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#221a12';
  ctx.beginPath(); ctx.arc(x + lean + face * 3, y - 7, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number ?? 7), x + lean, y + 2);
  if (p.role === 'GK') {
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd23c'; ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillText('GK', x, y - 24);
  }
  if (controlled) {
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.arc(x, y, 23, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x - 6, y - 40); ctx.lineTo(x + 6, y - 40); ctx.closePath(); ctx.fill();
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  for (const pt of state.ball.trail) {
    if (pt.a <= 0) continue;
    ctx.fillStyle = `rgba(255,255,255,${pt.a * 0.5})`;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 8 * pt.a, 0, Math.PI * 2); ctx.fill();
  }
  const ballSpeed = Math.hypot(b.vx, b.vy);
  const lift = ballSpeed > 420 ? Math.min(10, (ballSpeed - 420) * 0.02) : 0;
  const by = b.y - lift;
  if (b.owner) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, by, b.r + 5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, by, b.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#222';
  for (let i = 0; i < 5; i++) {
    const a = b.spin + i * (Math.PI * 2 / 5);
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 6, by + Math.sin(a) * 6, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, by, 3, 0, Math.PI * 2); ctx.fill();
}

function drawConfetti(ctx, state, time) {
  for (const pt of state.particles) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot + time * 4);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.6);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawScoreBug(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,20,0.92)';
  ctx.beginPath(); ctx.roundRect(360, 6, 560, 44, 10); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#2f7bff'; ctx.fillText('AZURE', 458, 29);
  ctx.fillStyle = '#ff5a3c'; ctx.fillText('EMBER', 822, 29);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`${state.home}`, 586, 29);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('—', 640, 29);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`${state.away}`, 694, 29);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('RIVER CUP', 640, 29);
  ctx.fillStyle = state.clock > 150 ? 'rgba(120,20,10,0.95)' : 'rgba(8,12,20,0.9)';
  ctx.beginPath(); ctx.roundRect(548, 54, 184, 32, 8); ctx.fill();
  ctx.fillStyle = state.clock > 150 ? '#ffb3a0' : '#ffd23c';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`${fmtClock(state)}  •  ${state.period === 1 ? '1st' : '2nd'}`, 640, 71);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath(); ctx.roundRect(300, 692, 680, 20, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD move • Shift sprint • J shoot • K pass • Q switch • hold mouse to run there • P pause', 640, 703);
}

function drawPanel(ctx, title, sub, lines, time) {
  ctx.fillStyle = 'rgba(5,10,18,0.84)';
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText(title, 640, 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillText(sub, 640, 288);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((s, i) => { if (s) ctx.fillText(s, 640, 338 + i * 32); });
  const blink = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd23c';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('AZURE • EMBER • RIVER CUP', 640, 516);
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  function resize() {
    const r = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * r);
    canvas.height = Math.round(innerHeight * r);
    view.scale = Math.min(canvas.width / FIELD.w, canvas.height / FIELD.h);
    view.x = (canvas.width - FIELD.w * view.scale) / 2;
    view.y = (canvas.height - FIELD.h * view.scale) / 2;
  }
  addEventListener('resize', resize);
  resize();

  function draw(state, screen, controlledIdx, time, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a2e18';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawPitch(ctx, state);
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      drawPlayerFigure(ctx, p, state.players.indexOf(p) === controlledIdx, time);
    }
    drawBall(ctx, state);
    drawConfetti(ctx, state, time);
    drawScoreBug(ctx, state);
    drawControlsHint(ctx);
    if (muted) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('M', 1270, 24);
    }
    if (screen === SCREEN_TITLE) {
      drawPanel(ctx, 'RIVER CUP — STREET SOCCER', '5v5  •  AZURE vs EMBER', [
        'WASD / Arrows move  •  Shift sprint  •  J shoot (aims at mouse / goal)',
        'K pass to a teammate  •  Q / Tab switch player  •  Hold mouse to run to the cursor',
        'Two 90-second halves scaled to 90:00 — most goals wins. Press SPACE to kick off',
      ], time);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel(ctx, 'PAUSED', 'Take a breath.', ['Press P to resume'], time);
    }
    if (screen === SCREEN_OVER) {
      const res = state.home > state.away
        ? 'AZURE CHAMPIONS'
        : state.away > state.home ? 'EMBER CHAMPIONS' : 'DRAW — HONOURS SHARED';
      drawPanel(ctx, 'FULL TIME', res, [
        `Final: AZURE ${state.home} — ${state.away} EMBER`,
        'Press SPACE for a rematch',
      ], time);
    }
    if (state.phase === 'kickoff' && state.phaseT > 0.45 && screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(255,210,60,0.95)';
      ctx.font = '800 44px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('GOAL!', 640, 150);
    }
    if (state.stamina < 0.25 && screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('TIRED — ease off sprint', 18, 700);
    }
  }
  return { draw, resize };
}
