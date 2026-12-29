// Independent 2D Canvas character renderers for Ringtime.
// Edit drawPlayer or drawOpponent separately to adjust either fighter.

function drawShadow(ctx, radiusX, radiusY) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, x, y, scale, pose, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const idle = Math.sin(now / 190) * 3.5;
  const sway = Math.sin(now / 380) * 3;
  const isPunching = pose === 1;
  const isBlocking = pose === 2;

  drawShadow(ctx, 56, 11);
  ctx.translate(sway + (isPunching ? 12 : 0), 0);

  // Legs
  ctx.strokeStyle = "#c9cbbd";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-12, -68 + idle);
  ctx.lineTo(-18, -22);
  ctx.lineTo(-24, 0);
  ctx.moveTo(12, -68 + idle);
  ctx.lineTo(19, -23);
  ctx.lineTo(25, 0);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = "#d8fb62";
  ctx.beginPath();
  ctx.roundRect(-33, -7, 22, 9, 4);
  ctx.roundRect(14, -7, 24, 9, 4);
  ctx.fill();

  // Shorts & belt
  ctx.fillStyle = "#34372f";
  ctx.fillRect(-34, -36, 68, 17);
  ctx.fillStyle = "#d8fb62";
  ctx.fillRect(-34, -35, 68, 5);

  // Torso (ivory singlet with center stripe)
  ctx.fillStyle = "#d6d8ca";
  ctx.beginPath();
  ctx.moveTo(-28, -99 + idle);
  ctx.lineTo(28, -99 + idle);
  ctx.lineTo(34, -36);
  ctx.lineTo(-34, -36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#aeb0a2";
  ctx.fillRect(-6, -97 + idle, 12, 36);

  // Arms
  ctx.strokeStyle = "#c8cabd";
  ctx.lineWidth = 12;
  ctx.beginPath();
  // Rear guard arm
  ctx.moveTo(-24, -90 + idle);
  ctx.lineTo(isBlocking ? -14 : -42, isBlocking ? -96 + idle : -72 + idle);
  ctx.lineTo(isBlocking ? 10 : -34, isBlocking ? -108 + idle : -54);
  // Lead punching arm
  ctx.moveTo(24, -90 + idle);
  ctx.lineTo(isBlocking ? 32 : isPunching ? 46 : 43, isBlocking ? -94 + idle : isPunching ? -92 : -71 + idle);
  ctx.lineTo(isBlocking ? 22 : isPunching ? 60 : 34, isBlocking ? -110 + idle : isPunching ? -95 : -54);
  ctx.stroke();

  // Gloves (lime with subtle highlight)
  ctx.fillStyle = "#d8fb62";
  ctx.beginPath();
  ctx.arc(isBlocking ? 10 : -34, isBlocking ? -108 + idle : -54, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(isBlocking ? 24 : isPunching ? 64 : 34, isBlocking ? -110 + idle : isPunching ? -96 : -54, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#eefea6";
  ctx.beginPath();
  ctx.arc(isBlocking ? 27 : isPunching ? 67 : 37, isBlocking ? -113 + idle : isPunching ? -99 : -57, 4, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = "#b98d6d";
  ctx.beginPath();
  ctx.arc(0, -115 + idle, 21, 0, Math.PI * 2);
  ctx.fill();

  // Hair & lime headband
  ctx.fillStyle = "#22251e";
  ctx.beginPath();
  ctx.arc(0, -122 + idle, 21, Math.PI, Math.PI * 2);
  ctx.lineTo(20, -114 + idle);
  ctx.lineTo(-20, -114 + idle);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d8fb62";
  ctx.fillRect(-21, -124 + idle, 42, 4);

  // Eye (facing right)
  ctx.fillStyle = "#201f1a";
  ctx.beginPath();
  ctx.arc(8, -115 + idle, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOpponent(ctx, x, y, scale, pose, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const idle = Math.sin(now / 190 + 1.6) * 3.5;
  const sway = Math.sin(now / 380 + 1.6) * 3;
  const isPrep = pose === 1;
  const isPunching = pose === 2;
  const isRecover = pose === 3;
  const leanX = sway + (isPrep ? 12 : isPunching ? -14 : isRecover ? -4 : 0);

  drawShadow(ctx, 60, 11);
  ctx.translate(leanX, 0);

  // Legs
  ctx.strokeStyle = "#54584e";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-14, -68 + idle);
  ctx.lineTo(-20, -22);
  ctx.lineTo(-25, 0);
  ctx.moveTo(14, -68 + idle);
  ctx.lineTo(19, -23);
  ctx.lineTo(25, 0);
  ctx.stroke();

  // Boots
  ctx.fillStyle = "#ff5d52";
  ctx.beginPath();
  ctx.roundRect(-35, -7, 23, 9, 4);
  ctx.roundRect(14, -7, 23, 9, 4);
  ctx.fill();

  // Shorts & crimson waistband
  ctx.fillStyle = "#22241f";
  ctx.fillRect(-37, -36, 74, 17);
  ctx.fillStyle = "#ff5d52";
  ctx.fillRect(-37, -35, 74, 5);

  // Broader torso (charcoal suit)
  ctx.fillStyle = "#343831";
  ctx.beginPath();
  ctx.moveTo(-33, -101 + idle);
  ctx.lineTo(33, -101 + idle);
  ctx.lineTo(37, -36);
  ctx.lineTo(-37, -36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#4b4f45";
  ctx.fillRect(-8, -99 + idle, 16, 38);

  // Arms (facing left)
  ctx.strokeStyle = "#4a4e44";
  ctx.lineWidth = 13;
  ctx.beginPath();
  // Lead arm (left side, throws punch toward player)
  const leadElbowX = isPrep ? -22 : isPunching ? -48 : isRecover ? -34 : -45;
  const leadElbowY = isPrep ? -82 + idle : isPunching ? -92 : isRecover ? -62 + idle : -72 + idle;
  const leadHandX = isPrep ? -10 : isPunching ? -64 : isRecover ? -26 : -35;
  const leadHandY = isPrep ? -96 + idle : isPunching ? -95 : isRecover ? -46 + idle : -54;
  ctx.moveTo(-29, -91 + idle);
  ctx.lineTo(leadElbowX, leadElbowY);
  ctx.lineTo(leadHandX, leadHandY);
  // Rear guard arm
  ctx.moveTo(29, -91 + idle);
  ctx.lineTo(46, -72 + idle);
  ctx.lineTo(36, -54);
  ctx.stroke();

  // Telegraph glow ring during preparation phase
  if (isPrep) {
    ctx.strokeStyle = "rgba(255, 93, 82, 0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(leadHandX, leadHandY, 20 + Math.sin(now / 70) * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Clear "!" warning badge above opponent's head
    const badgeY = -164 + Math.sin(now / 90) * 2;
    ctx.fillStyle = "#ff5d52";
    ctx.beginPath();
    ctx.roundRect(-14, badgeY - 14, 28, 26, 6);
    ctx.fill();
    ctx.fillStyle = "#10110f";
    ctx.font = "800 18px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, badgeY + 5);
  }

  // Gloves (red with subtle highlight)
  ctx.fillStyle = "#ff5d52";
  ctx.beginPath();
  ctx.arc(leadHandX, leadHandY, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(36, -54, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff9a93";
  ctx.beginPath();
  ctx.arc(leadHandX - 3, leadHandY - 3, 4, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = "#916e59";
  ctx.beginPath();
  ctx.arc(0, -116 + idle, 22, 0, Math.PI * 2);
  ctx.fill();

  // Hair & dark brow band
  ctx.fillStyle = "#292b26";
  ctx.beginPath();
  ctx.arc(0, -123 + idle, 22, Math.PI, Math.PI * 2);
  ctx.lineTo(21, -114 + idle);
  ctx.lineTo(-21, -114 + idle);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff5d52";
  ctx.fillRect(-22, -124 + idle, 44, 4);

  // Eye (facing left)
  ctx.fillStyle = "#201f1a";
  ctx.beginPath();
  ctx.arc(-8, -115 + idle, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
