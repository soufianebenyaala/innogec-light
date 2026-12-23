/*
 * Scène du hero : une lampe éclaire une foule de participants.
 * Le faisceau suit le pointeur ; un clic propage la lumière dans toute la foule.
 */
(() => {
  'use strict';

  const canvas = document.getElementById('hero-scene');
  const hero = canvas.parentElement;
  const pauseButton = document.getElementById('hero-pause');
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const COLORS = {
    dim: [97, 48, 91],
    lit: [255, 201, 40],
    head: [255, 255, 255],
    beam: 'rgba(255, 201, 40, 0.2)',
  };
  const ROWS = 6;
  const BEAM_HALF_ANGLE = 0.2;
  const WAVE_SPEED = 0.9; // pixels par milliseconde
  const WAVE_WIDTH = 150;
  const IDLE_DELAY = 2500;

  let width = 0;
  let height = 0;
  let people = [];
  let lamp = { x: 0, y: 0, radius: 0 };
  let target = { x: 0, y: 0 };
  let aim = { x: 0, y: 0 };
  let wave = null;
  let lastPointerTime = -Infinity;
  let frameId = 0;
  let isVisible = true;
  let isPaused = false;

  const mix = (from, to, amount) => {
    const channels = from.map((value, index) => Math.round(value + (to[index] - value) * amount));
    return `rgb(${channels.join(',')})`;
  };

  /* Rangées de plus en plus grandes vers l'avant, décalées une sur deux. */
  function createPeople() {
    const crowdTop = height - Math.min(225, height * 0.32);
    const list = [];
    for (let row = 0; row < ROWS; row += 1) {
      const depth = row / (ROWS - 1);
      const size = 20 + depth * 34;
      const gap = size * 1.25;
      const y = crowdTop + (height + 14 - crowdTop) * depth ** 1.25;
      const count = Math.ceil(width / gap) + 2;
      const startX = (width - (count - 1) * gap) / 2 + (row % 2 ? gap / 2 : 0);
      for (let index = 0; index < count; index += 1) {
        // Légère irrégularité, stable d'un affichage à l'autre.
        const jitter = Math.sin(row * 12.9 + index * 78.2);
        list.push({ x: startX + index * gap + jitter * gap * 0.12, y: y + jitter * 4, size: size * (1 + jitter * 0.06), light: 0 });
      }
    }
    return list;
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const isNarrow = width < 900;
    lamp = isNarrow
      ? { x: width - 44, y: 52, radius: 15 }
      : { x: width * 0.8, y: height * 0.2, radius: 30 };
    people = createPeople();
    target = { x: width * 0.66, y: height - 90 };
    aim = { ...target };
    if (!isRunning()) drawStill();
  }

  function lightFor(person, time) {
    const beamAngle = Math.atan2(aim.y - lamp.y, aim.x - lamp.x);
    const angle = Math.atan2(person.y - person.size / 2 - lamp.y, person.x - lamp.x);
    if (Math.abs(angle - beamAngle) < BEAM_HALF_ANGLE) return 1;
    if (!wave) return 0;
    const front = (time - wave.start) * WAVE_SPEED;
    const distance = Math.hypot(person.x - wave.x, person.y - wave.y);
    return distance < front && distance > front - WAVE_WIDTH ? 1 : 0;
  }

  function drawBeam() {
    const angle = Math.atan2(aim.y - lamp.y, aim.x - lamp.x);
    const reach = Math.hypot(width, height);
    const start = lamp.radius * 1.7;
    context.fillStyle = COLORS.beam;
    context.beginPath();
    context.arc(lamp.x, lamp.y, reach, angle - BEAM_HALF_ANGLE, angle + BEAM_HALF_ANGLE);
    context.arc(lamp.x, lamp.y, start, angle + BEAM_HALF_ANGLE, angle - BEAM_HALF_ANGLE, true);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(lamp.x, lamp.y, lamp.radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawPerson({ x, y, size, light }) {
    const scale = size * (1 + light * 0.12);
    const bodyWidth = scale * 0.62;
    const bodyHeight = scale * 0.72;
    const headRadius = scale * 0.25;
    // Un liseré sépare les silhouettes qui se chevauchent.
    context.strokeStyle = '#3b1236';
    context.lineWidth = 3;
    context.fillStyle = mix(COLORS.dim, COLORS.lit, light);
    context.beginPath();
    context.roundRect(x - bodyWidth / 2, y - bodyHeight, bodyWidth, bodyHeight + size * 6, [bodyWidth / 2, bodyWidth / 2, 0, 0]);
    context.stroke();
    context.fill();
    context.fillStyle = mix(COLORS.dim, COLORS.head, light);
    context.beginPath();
    context.arc(x, y - bodyHeight - headRadius * 1.15, headRadius, 0, Math.PI * 2);
    context.stroke();
    context.fill();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    drawBeam();
    people.forEach(drawPerson);
  }

  /* Image fixe, sans transition : pause ou mouvement réduit. */
  function drawStill() {
    aim = { ...target };
    wave = null;
    people.forEach((person) => { person.light = lightFor(person, 0); });
    draw();
  }

  function animate(time) {
    if (time - lastPointerTime > IDLE_DELAY) {
      target = { x: width * (0.5 + 0.38 * Math.sin(time / 2600)), y: height - 90 };
    }
    aim.x += (target.x - aim.x) * 0.07;
    aim.y += (target.y - aim.y) * 0.07;
    if (wave && (time - wave.start) * WAVE_SPEED > Math.hypot(width, height) + WAVE_WIDTH) wave = null;
    people.forEach((person) => { person.light += (lightFor(person, time) - person.light) * 0.14; });
    draw();
    frameId = requestAnimationFrame(animate);
  }

  const isRunning = () => frameId !== 0;

  function updatePlayback() {
    const shouldRun = isVisible && !isPaused && !reducedMotion.matches;
    if (shouldRun && !isRunning()) frameId = requestAnimationFrame(animate);
    if (!shouldRun && isRunning()) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    pauseButton.hidden = reducedMotion.matches;
    if (reducedMotion.matches) drawStill();
  }

  function pointerPosition(event) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  hero.addEventListener('pointermove', (event) => {
    if (!isRunning()) return;
    const { x, y } = pointerPosition(event);
    // Le faisceau vise toujours la foule, même quand le pointeur est sur le texte.
    target = { x, y: Math.max(y, height * 0.62) };
    lastPointerTime = performance.now();
  });
  hero.addEventListener('click', (event) => {
    if (!isRunning() || event.target.closest('a, button')) return;
    wave = { ...pointerPosition(event), start: performance.now() };
  });
  pauseButton.addEventListener('click', () => {
    isPaused = !isPaused;
    pauseButton.textContent = isPaused ? 'Relancer l’animation' : 'Arrêter l’animation';
    updatePlayback();
  });

  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    updatePlayback();
  }).observe(hero);
  new ResizeObserver(resize).observe(hero);
  reducedMotion.addEventListener('change', updatePlayback);
  resize();
  updatePlayback();
})();
