/**
 * High-Quality Built-in Samples for 1-Click Verification of all 9 Test Scenarios
 */

export function generateSamplePhoto(aspect: 'horizontal' | 'vertical' | 'square', title: string): string {
  const canvas = document.createElement('canvas');
  let w = 1200;
  let h = 800; // 3:2 / horizontal

  if (aspect === 'vertical') {
    w = 800;
    h = 1200;
  } else if (aspect === 'square') {
    w = 1000;
    h = 1000;
  }

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background realistic machinery construction ground / workshop scene
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1c1917');
  grad.addColorStop(0.5, '#292524');
  grad.addColorStop(1, '#0c0a09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Machinery yellow accent shape in background (Excavator / Bulldozer boom silhouette)
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.85);
  ctx.lineTo(w * 0.4, h * 0.35);
  ctx.lineTo(w * 0.7, h * 0.45);
  ctx.lineTo(w * 0.9, h * 0.85);
  ctx.closePath();
  ctx.fill();

  // Machine tracks / base
  ctx.fillStyle = '#171717';
  ctx.fillRect(w * 0.05, h * 0.78, w * 0.9, h * 0.15);

  // Formandos group silhouettes
  const peopleCount = 6;
  const spacing = (w * 0.7) / (peopleCount + 1);
  for (let i = 1; i <= peopleCount; i++) {
    const px = w * 0.15 + i * spacing;
    const py = h * 0.58;

    // Body (Safety vest orange / high-vis)
    ctx.fillStyle = i % 2 === 0 ? '#ea580c' : '#ca8a04';
    ctx.beginPath();
    ctx.ellipse(px, py + 50, 24, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head with Hard Hat / Graduation Cap
    ctx.fillStyle = '#fde047'; // yellow helmet
    ctx.beginPath();
    ctx.arc(px, py, 18, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = '#fbd2a4';
    ctx.beginPath();
    ctx.arc(px, py + 6, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Overlay Badge
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(w * 0.1, h * 0.1, w * 0.8, 90);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  ctx.strokeRect(w * 0.1, h * 0.1, w * 0.8, 90);

  ctx.font = 'bold 36px Montserrat, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`TESTE: ${title.toUpperCase()} (${w}x${h})`, w / 2, h * 0.1 + 45);

  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Generate animated canvas video stream or animated sample video
 */
export function createSampleVideoBlob(aspect: 'horizontal' | 'vertical'): Promise<string> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const w = aspect === 'horizontal' ? 1280 : 720;
    const h = aspect === 'horizontal' ? 720 : 1280;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const stream = canvas.captureStream(25);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported('video/mp4')
        ? 'video/mp4'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '',
    });

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/mp4' });
      resolve(URL.createObjectURL(blob));
    };

    mediaRecorder.start();

    let frame = 0;
    const maxFrames = 75; // 3 seconds at 25 fps

    const drawFrame = () => {
      if (frame >= maxFrames) {
        mediaRecorder.stop();
        return;
      }

      // Draw animated background scene
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Sun & Sky
      const sunY = h * 0.3 + Math.sin(frame * 0.08) * 20;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(w * 0.8, sunY, 60, 0, Math.PI * 2);
      ctx.fill();

      // Earth / Site ground
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, h * 0.6, w, h * 0.4);

      // Animated Excavator Arm
      const armAngle = Math.sin(frame * 0.1) * 0.3;
      ctx.save();
      ctx.translate(w * 0.4, h * 0.65);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-60, -40, 120, 50); // Cab

      ctx.rotate(armAngle);
      ctx.fillRect(0, -120, 25, 120); // Boom
      ctx.restore();

      // Animated celebration particles / confetti
      for (let i = 0; i < 20; i++) {
        const cx = (w * (i * 17 + frame * 8)) % w;
        const cy = (h * 0.2 + (i * 23 + frame * 6)) % (h * 0.6);
        ctx.fillStyle = i % 3 === 0 ? '#d4af37' : i % 2 === 0 ? '#ef4444' : '#3b82f6';
        ctx.fillRect(cx, cy, 10, 10);
      }

      // Title Card
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(w * 0.1, h * 0.08, w * 0.8, 80);
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 3;
      ctx.strokeRect(w * 0.1, h * 0.08, w * 0.8, 80);

      ctx.font = 'bold 30px Montserrat, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(`VÍDEO DE TESTE (${aspect.toUpperCase()})`, w / 2, h * 0.08 + 50);

      frame++;
      setTimeout(drawFrame, 40);
    };

    drawFrame();
  });
}
