// River Cup pitch drawing: crowd stands, ad boards, striped turf,
// painted lines and the two goals. Pure canvas, field coordinates
// (1280x720) with the playable lines at x 40..1240, y 84..636.
export function drawCrowdStands(ctx) {
  ctx.fillStyle = '#101b2e';
  ctx.fillRect(0, 0, 1280, 52);
  ctx.fillRect(0, 668, 1280, 52);
  ctx.fillRect(0, 52, 24, 616);
  ctx.fillRect(1256, 52, 24, 616);
  const heads = ['#ffd23c', '#ffffff', '#ff5a3c', '#2f7bff', '#f2c9a0'];
  for (let i = 0; i < 220; i++) {
    const cx = 14 + (i * 173) % 1252;
    const topRow = 8 + (i * 29) % 36;
    ctx.fillStyle = heads[i % heads.length];
    ctx.fillRect(cx, topRow, 5, 5);
    ctx.fillRect(cx, 676 + (i * 31) % 36, 5, 5);
  }
  for (let i = 0; i < 44; i++) {
    const cy = 66 + (i * 47) % 590;
    ctx.fillStyle = heads[(i * 3) % heads.length];
    ctx.fillRect(8, cy, 5, 5);
    ctx.fillRect(1266, cy, 5, 5);
  }
}

const BOARD_TEXTS = ['RIVER CUP', 'AZURE', 'EMBER', 'STREET SOCCER'];
const BOARD_COLORS = ['#1756c7', '#c22e12', '#0d3b22', '#7a4a00'];
export function drawAdBoards(ctx) {
  for (let band = 0; band < 2; band++) {
    const y = band === 0 ? 52 : 636;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = BOARD_COLORS[(i + band) % BOARD_COLORS.length];
      ctx.fillRect(40 + i * 150, y, 146, 32);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(BOARD_TEXTS[(i + band * 2) % BOARD_TEXTS.length], 40 + i * 150 + 73, y + 17);
    }
  }
}

export function drawStripedTurf(ctx) {
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? '#1f9d4d' : '#23aa55';
    ctx.fillRect(i * 80, 84, 80, 552);
  }
  const sheen = ctx.createLinearGradient(0, 0, 1280, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.07)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.06)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 84, 1280, 552);
}

export function drawPitchLines(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 84, 1200, 552);
  ctx.beginPath(); ctx.moveTo(640, 84); ctx.lineTo(640, 636); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 360, 82, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(40, 214, 170, 292);
  ctx.strokeRect(40, 290, 70, 140);
  ctx.strokeRect(1070, 214, 170, 292);
  ctx.strokeRect(1170, 290, 70, 140);
  // Penalty arcs bowing out of each box.
  ctx.beginPath(); ctx.arc(210, 360, 62, -0.93, 0.93); ctx.stroke();
  ctx.beginPath(); ctx.arc(1070, 360, 62, Math.PI - 0.93, Math.PI + 0.93); ctx.stroke();
  // Corner arcs.
  const corners = [[40, 84, 0], [1240, 84, Math.PI / 2], [1240, 636, Math.PI], [40, 636, -Math.PI / 2]];
  for (const [cx, cy, a0] of corners) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(640, 360, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(140, 360, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1140, 360, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawGoal(ctx, leftSide) {
  const x = leftSide ? 8 : 1240;
  const w = 32;
  const postColor = leftSide ? '#e8f4ff' : '#ffe8e0';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(Math.min(x, x + w), 298, w, 124);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * (w / 4), 298); ctx.lineTo(x + i * (w / 4), 422); ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(x, 298 + i * 25); ctx.lineTo(x + w, 298 + i * 25); ctx.stroke();
  }
  ctx.strokeStyle = postColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(Math.min(x, x + w), 298, w, 124);
  ctx.fillStyle = postColor;
  ctx.beginPath(); ctx.arc(leftSide ? 40 : 1240, 298, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(leftSide ? 40 : 1240, 422, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawPitch(ctx, state) {
  ctx.fillStyle = '#0d3b22';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 84, 1280, 552); ctx.clip();
  drawStripedTurf(ctx);
  ctx.restore();
  drawCrowdStands(ctx);
  drawAdBoards(ctx);
  drawPitchLines(ctx);
  ctx.save();
  ctx.beginPath(); ctx.rect(40, 84, 1200, 552); ctx.clip();
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  ctx.restore();
}
