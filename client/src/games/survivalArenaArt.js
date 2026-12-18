export function paintSurvivalSector(context, image, width, height, wave, hue) {
  const lightHue = (hue + 194) % 360;
  context.save();
  context.clearRect(0, 0, width, height);
  context.filter = `hue-rotate(${hue}deg) brightness(.82) saturate(.8)`;
  context.drawImage(image, 0, 0, width, height);
  context.filter = 'none';

  const fromLeft = wave % 2 === 0;
  const light = context.createLinearGradient(fromLeft ? 0 : width, 0, fromLeft ? width : 0, height);
  light.addColorStop(0, `hsla(${lightHue}, 74%, 62%, .55)`);
  light.addColorStop(.46, `hsla(${lightHue}, 56%, 42%, .08)`);
  light.addColorStop(1, `hsla(${hue}, 55%, 13%, .57)`);
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);

  // The projections change the floor layout visually and leave it clear for movement.
  const spacing = 81 + wave % 31;
  context.strokeStyle = `hsla(${lightHue}, 76%, 76%, .24)`;
  context.lineWidth = 1;
  context.setLineDash([16, 13]);
  for (let y = 50 + wave % 41; y < height - 24; y += spacing) {
    context.beginPath();
    context.moveTo(20, y);
    context.lineTo(width - 20, y + (wave % 3 - 1) * 20);
    context.stroke();
  }
  context.setLineDash([]);
  const lamps = 4 + wave % 5;
  for (let i = 0; i < lamps; i++) {
    const x = width * (i + .5) / lamps;
    const y = (i + wave) % 2 ? 20 : height - 20;
    const glow = context.createRadialGradient(x, y, 1, x, y, 84);
    glow.addColorStop(0, `hsla(${lightHue}, 91%, 66%, .46)`);
    glow.addColorStop(1, `hsla(${lightHue}, 79%, 54%, 0)`);
    context.fillStyle = glow;
    context.fillRect(x - 84, y - 84, 168, 168);
    context.fillStyle = `hsla(${lightHue}, 92%, 75%, .85)`;
    context.fillRect(x - 9, y - 2, 18, 4);
  }
  context.restore();
}
