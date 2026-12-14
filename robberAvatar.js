// Stylized animated Robber portrait (inspired by classic cartoon heist character)

export function drawRobberAvatar(ctx, t, state) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h - 14, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const speed = state === 'run' ? 14 : state === 'walk' ? 8 : 3;
  const bob = state === 'idle' ? Math.sin(t * 3) * 1.5 : Math.abs(Math.sin(t * speed)) * -4;
  const lean = state === 'run' ? 0.14 : state === 'walk' ? 0.06 : state === 'hurt' ? -0.18 : 0;
  const legSwing = state === 'idle' ? 0 : Math.sin(t * speed) * (state === 'run' ? 10 : 6);
  const armSwing = state === 'act' ? -0.9 : state === 'idle' ? 0.05 : Math.sin(t * speed) * 0.45;

  ctx.save();
  ctx.translate(w / 2, h - 20 + bob);
  ctx.rotate(lean);

  // Tan "$" Loot Sack behind/over shoulder (shrinks slightly as items are returned!)
  ctx.save();
  ctx.translate(-14, -36);
  ctx.rotate(-0.25 + Math.sin(t * speed) * 0.06);
  ctx.fillStyle = '#c29b61';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // "$" symbol
  ctx.fillStyle = '#5c4018';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', 0, 1);
  ctx.restore();

  // Legs & Boots
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#0f172a';
  // Back leg
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-8 - legSwing * 0.5, -22, 8, 18, 3);
  ctx.fill();
  ctx.stroke();
  // Front leg
  ctx.beginPath();
  ctx.roundRect(1 + legSwing * 0.5, -22, 8, 18, 3);
  ctx.fill();
  ctx.stroke();

  // Torso (Black & White Striped Sweater)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-12, -48, 24, 28, 6);
  ctx.clip();
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(-14, -50, 28, 32);
  ctx.fillStyle = '#18181b';
  for (let y = -48; y < -18; y += 7) {
    ctx.fillRect(-14, y, 28, 3.5);
  }
  ctx.restore();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-12, -48, 24, 28, 6);
  ctx.stroke();

  // Front Arm (striped sleeve + black glove)
  ctx.save();
  ctx.translate(6, -42);
  ctx.rotate(armSwing);
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-3, 0, 7, 14, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-3, 5, 7, 3);
  // Glove
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(0.5, 16, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Head
  ctx.save();
  ctx.translate(0, -60);

  // Face
  ctx.fillStyle = '#f3c6a5';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brown hair bangs peeking under beanie
  ctx.fillStyle = '#5c3a21';
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.quadraticCurveTo(-4, -10, 4, -4);
  ctx.quadraticCurveTo(10, -9, 13, -4);
  ctx.lineTo(13, -10);
  ctx.lineTo(-13, -10);
  ctx.closePath();
  ctx.fill();

  // Black Domino Mask
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(-13, -5, 26, 10, 5);
  ctx.fill();

  // Expressive Eyes
  ctx.fillStyle = '#ffffff';
  const eyeH = state === 'hurt' ? 4.5 : 3.4;
  ctx.beginPath();
  ctx.ellipse(-4.5, 0, 3.2, eyeH, 0, 0, Math.PI * 2);
  ctx.ellipse(5.5, 0, 3.2, eyeH, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(-4, 0, 1.5, 0, Math.PI * 2);
  ctx.arc(6, 0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Smirk / Expression
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (state === 'hurt') {
    ctx.arc(1, 8, 2.5, 0, Math.PI * 2);
  } else {
    ctx.arc(1, 6, 4.5, 0.15, Math.PI * 0.75);
  }
  ctx.stroke();

  // Black Ribbed Beanie
  ctx.fillStyle = '#27272a';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -6, 15.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Beanie cuff
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(-16, -9, 32, 6, 3);
  ctx.fill();
  ctx.stroke();

  // Alert "!" if spotted/hurt
  if (state === 'hurt') {
    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('!', 18, -14);
  }

  ctx.restore();
  ctx.restore();
}
