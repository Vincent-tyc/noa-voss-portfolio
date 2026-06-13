import * as THREE from 'three';
import './styles.css';

const canvas = document.querySelector('#fluid-stage');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
const clock = new THREE.Clock();
const pointer = new THREE.Vector2(0, 0);

camera.position.set(0, 0, 7);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight);

const fluidMaterial = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: {
    uTime: { value: 0 },
    uPointer: { value: pointer },
    uColorA: { value: new THREE.Color('#4cf4ff') },
    uColorB: { value: new THREE.Color('#ff426d') },
    uColorC: { value: new THREE.Color('#c8ff47') },
  },
  vertexShader: `
    uniform float uTime;
    uniform vec2 uPointer;
    varying vec2 vUv;
    varying float vPulse;

    float wave(vec3 p) {
      return sin(p.x * 2.4 + uTime * 1.2)
        + sin(p.y * 3.1 - uTime * 0.8)
        + sin((p.x + p.y + p.z) * 1.7 + uTime * 1.6);
    }

    void main() {
      vUv = uv;
      vec3 p = position;
      float w = wave(p);
      float pointerPull = length(uPointer) * 0.16;
      p += normal * (w * 0.18 + pointerPull);
      p.x += sin(uTime * 0.7 + p.y * 2.0) * 0.08;
      p.y += cos(uTime * 0.6 + p.x * 2.4) * 0.08;
      vPulse = w;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorC;
    varying vec2 vUv;
    varying float vPulse;

    void main() {
      vec2 uv = vUv - 0.5;
      float ring = smoothstep(0.52, 0.12, length(uv));
      float flow = sin((uv.x * 7.0) + (uv.y * 4.0) + uTime * 1.7 + vPulse);
      vec3 color = mix(uColorA, uColorB, smoothstep(-0.8, 0.8, flow));
      color = mix(color, uColorC, smoothstep(0.52, 0.95, sin(vPulse + uTime)));
      float alpha = ring * 0.9;
      gl_FragColor = vec4(color, alpha);
    }
  `,
});

const fluid = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 64), fluidMaterial);
fluid.position.set(1.35, -0.15, 0);
scene.add(fluid);

const lineMaterial = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.36,
});
const lineGroup = new THREE.Group();

for (let i = 0; i < 26; i += 1) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.8, -2.2 + i * 0.18, -0.7),
    new THREE.Vector3(-1.2, -1.4 + Math.sin(i) * 0.4, 0.5),
    new THREE.Vector3(1.6, 1.1 + Math.cos(i) * 0.34, -0.2),
    new THREE.Vector3(5.2, 1.8 - i * 0.12, 0.3),
  ]);
  const points = curve.getPoints(70);
  lineGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMaterial));
}
scene.add(lineGroup);

const particleGeometry = new THREE.BufferGeometry();
const particlePositions = [];
for (let i = 0; i < 220; i += 1) {
  const angle = i * 0.42;
  const radius = 0.8 + (i % 31) * 0.045;
  particlePositions.push(
    Math.cos(angle) * radius,
    Math.sin(angle * 0.9) * radius,
    Math.sin(angle) * 0.7
  );
}
particleGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(particlePositions, 3)
);
const particles = new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({
    color: '#4cf4ff',
    transparent: true,
    opacity: 0.72,
    size: 0.035,
    blending: THREE.AdditiveBlending,
  })
);
particles.position.copy(fluid.position);
scene.add(particles);

const kineticItems = [...document.querySelectorAll('.kinetic')];

function setSceneSize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function updateScrollMotion() {
  const scrollY = window.scrollY;
  const maxScroll = Math.max(document.body.scrollHeight - window.innerHeight, 1);
  const progress = scrollY / maxScroll;
  const eased = Math.sin(progress * Math.PI * 1.35);
  const compact = window.innerWidth < 760;
  const fluidBaseX = compact ? 0.1 : 1.35;
  const fluidBaseY = compact ? -0.78 : -0.15;

  fluid.position.x = fluidBaseX - progress * (compact ? 0.8 : 1.9);
  fluid.position.y = fluidBaseY + Math.sin(progress * Math.PI * 2.0) * 0.85;
  particles.position.copy(fluid.position);
  lineGroup.rotation.z = progress * 0.5;
  document.documentElement.style.setProperty('--scroll-shift', eased.toFixed(4));

  kineticItems.forEach((item) => {
    const rect = item.getBoundingClientRect();
    const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
    const depth = Number(item.dataset.depth || 0);
    const movement = Math.sin(centerOffset * Math.PI) * depth * -120;
    item.style.transform = `translate3d(0, ${movement}px, 0)`;
    item.style.opacity = String(Math.max(0.28, 1 - Math.abs(centerOffset) * 0.85));
  });
}

window.addEventListener('resize', setSceneSize);
window.addEventListener('scroll', updateScrollMotion, { passive: true });
window.addEventListener('pointermove', (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
});

function animate() {
  const elapsed = clock.getElapsedTime();
  fluidMaterial.uniforms.uTime.value = elapsed;
  fluid.rotation.x = elapsed * 0.15 + pointer.y * 0.16;
  fluid.rotation.y = elapsed * 0.22 + pointer.x * 0.22;
  particles.rotation.x = -elapsed * 0.08 + pointer.y * 0.12;
  particles.rotation.y = elapsed * 0.18 + pointer.x * 0.16;
  lineGroup.position.x = Math.sin(elapsed * 0.34) * 0.2;
  lineGroup.position.y = Math.cos(elapsed * 0.22) * 0.16;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

updateScrollMotion();
animate();
