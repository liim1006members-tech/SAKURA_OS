(function initThreeBackground() {
  const canvas = document.getElementById('three-bg');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const w = window.innerWidth, h = window.innerHeight;
  const camera = new THREE.OrthographicCamera(-w/2, w/2, h/2, -h/2, 0.1, 1000);
  camera.position.z = 100;

  // 花びらテクスチャ生成
  const petalCanvas = document.createElement('canvas');
  petalCanvas.width = 64; petalCanvas.height = 64;
  const ctx = petalCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 183, 197, 0.7)');
  grad.addColorStop(0.6, 'rgba(255, 220, 230, 0.3)');
  grad.addColorStop(1, 'rgba(255, 240, 245, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(32, 32, 32, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(petalCanvas);
  const COUNT = 500;
  const positions = new Float32Array(COUNT * 3);
  const velocities = new Float32Array(COUNT * 3);

  for (let i = 0; i < COUNT; i++) {
    positions[i*3]     = (Math.random() - 0.5) * w * 1.5;
    positions[i*3 + 1] = (Math.random() - 0.5) * h * 1.5;
    positions[i*3 + 2] = (Math.random() - 0.5) * 50;
    velocities[i*3]     = -0.2 - Math.random() * 0.5;
    velocities[i*3 + 1] = -0.3 - Math.random() * 0.4;
    velocities[i*3 + 2] = 0;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    map: texture, size: 16, sizeAttenuation: true,
    transparent: true, opacity: 0.4, color: 0xFFB7C5, depthWrite: false
  });
  scene.add(new THREE.Points(geometry, material));

  let time = 0;
  function animate() {
    requestAnimationFrame(animate);
    time += 0.008;
    const pos = geometry.attributes.position.array;
    for (let i = 0; i < COUNT; i++) {
      pos[i*3]     += velocities[i*3];
      pos[i*3 + 1] += velocities[i*3 + 1];
      if (pos[i*3] < -w) pos[i*3] = w * 0.75;
      if (pos[i*3 + 1] < -h) pos[i*3 + 1] = h * 0.75;
    }
    geometry.attributes.position.needsUpdate = true;
    camera.position.x = Math.sin(time * 0.3) * 15;
    camera.position.y = Math.cos(time * 0.2) * 10;
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    const nw = window.innerWidth, nh = window.innerHeight;
    camera.left = -nw/2; camera.right = nw/2;
    camera.top = nh/2; camera.bottom = -nh/2;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });
})();