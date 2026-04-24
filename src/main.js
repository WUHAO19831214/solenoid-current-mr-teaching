import './styles.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="shell">
    <section class="stage">
      <header class="topbar">
        <div>
          <p class="eyebrow">MR 教学原型</p>
          <h1>螺线管电流方向识别</h1>
        </div>
      </header>
      <div class="control-deck">
        <div class="control-row">
          <section class="control-card control-card-wide">
            <div class="section-head">
              <h2>绕向</h2>
              <span id="windingLabel">A：正视 /</span>
            </div>
            <div class="choice-grid two">
              <button data-winding="A" class="active">
                <strong>绕向 A</strong>
              </button>
              <button data-winding="B">
                <strong>绕向 B</strong>
              </button>
            </div>
          </section>
          <section class="control-card control-card-wide">
            <div class="section-head">
              <h2>电流接入</h2>
              <span id="currentLabel">上引线进入</span>
            </div>
            <div class="choice-grid two">
              <button data-current="upperIn" class="active">
                <strong>上引线进入</strong>
              </button>
              <button data-current="upperOut">
                <strong>上引线流出</strong>
              </button>
            </div>
          </section>
        </div>
      </div>
      <div class="viewport-wrap">
        <canvas id="scene"></canvas>
        <div class="scene-label left">实物 3D 建模</div>
        <div id="virtualLabel" class="scene-label right">透视答案已隐藏</div>
        <div id="answerCover" class="answer-cover">
          <strong>右侧透视答案暂不显示</strong>
          <span>先让学生根据实物绕向和接线端判断电流方向</span>
          <button id="revealAnswer">显示透视答案</button>
        </div>
      </div>
      <div class="tool-deck">
        <section class="control-card switch-card">
          <div class="switch-row">
            <span>同步旋转</span>
            <label class="switch">
              <input id="syncRotation" type="checkbox" checked />
              <i></i>
            </label>
          </div>
          <div class="switch-row">
            <span>透视答案</span>
            <label class="switch">
              <input id="showVirtual" type="checkbox" />
              <i></i>
            </label>
          </div>
        </section>
        <section class="control-card opacity-card">
          <label class="range-row">
            <span>透明度</span>
            <input id="opacityRange" type="range" min="20" max="88" value="46" />
          </label>
        </section>
        <section class="control-card view-card">
          <div class="segmented bottom-views" role="group" aria-label="视角切换">
            <button data-view="iso" class="active">立体图</button>
            <button data-view="top">俯视</button>
            <button data-view="front">正视</button>
          </div>
        </section>
      </div>
    </section>

    <aside class="panel">
      <div class="tabs" role="tablist" aria-label="模式">
        <button data-mode="observe" class="active">观察建模</button>
        <button data-mode="teach">教学模式</button>
        <button data-mode="practice">练习模式</button>
      </div>

      <section class="panel-section photo-section">
        <div class="section-head">
          <h2>实物参照</h2>
          <span id="photoName">立体图</span>
        </div>
        <img id="referencePhoto" src="/assets/perspective.jpeg" alt="螺线管实物参照" />
        <div class="thumbs">
          <button data-photo="perspective" class="active">立体</button>
          <button data-photo="top">俯视</button>
          <button data-photo="front">正视</button>
        </div>
      </section>

      <section class="panel-section teaching-only hidden" id="teachingPanel">
        <div class="section-head">
          <h2>四种判别</h2>
          <span>绕向 × 引线</span>
        </div>
        <div class="scenario-grid">
          <button data-scenario="A:upperIn" class="active">A / 上进</button>
          <button data-scenario="A:upperOut">A / 上出</button>
          <button data-scenario="B:upperIn">B \\ 上进</button>
          <button data-scenario="B:upperOut">B \\ 上出</button>
        </div>
        <div class="mini-views">
          <div>
            <span>立体</span>
            <canvas id="miniIso" width="120" height="84"></canvas>
          </div>
          <div>
            <span>俯视</span>
            <canvas id="miniTop" width="120" height="84"></canvas>
          </div>
          <div>
            <span>正视</span>
            <canvas id="miniFront" width="120" height="84"></canvas>
          </div>
        </div>
      </section>

      <section class="panel-section practice-only hidden" id="practicePanel">
        <div class="section-head">
          <h2>学生判断</h2>
          <span id="practiceResult">等待选择</span>
        </div>
        <div class="choice-grid two">
          <button data-answer="clockwise">俯视顺时针</button>
          <button data-answer="counter">俯视逆时针</button>
        </div>
      </section>

    </aside>
  </main>
`;

const state = {
  mode: 'observe',
  view: 'iso',
  winding: 'A',
  current: 'upperIn',
  syncRotation: true,
  showVirtual: false,
  opacity: 0.46,
  rotation: { x: 0, y: 0, z: 0 },
  time: 0,
};

const MODEL_X = {
  physical: -2.1,
  virtual: 2.3,
};

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0xf6f8fb, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf6f8fb, 8, 18);

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
camera.position.set(4.6, 3.4, 11.8);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 0.1, 0);
controls.minDistance = 4.5;
controls.maxDistance = 12;

const hemi = new THREE.HemisphereLight(0xffffff, 0xc9d4e0, 2.2);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 3.4);
key.position.set(3, 5, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0x95bfff, 1.25);
fill.position.set(-4, 2, -2);
scene.add(fill);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 9),
  new THREE.MeshStandardMaterial({ color: 0xe9edf4, roughness: 0.85 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.04;
scene.add(floor);

const world = new THREE.Group();
scene.add(world);

let physicalModel;
let virtualModel;
let arrowGroup;
let coilPath = [];

const materials = {
  black: new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.46, metalness: 0.15 }),
  brass: new THREE.MeshStandardMaterial({ color: 0x9b7b3f, roughness: 0.28, metalness: 0.7 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xc77917, roughness: 0.18, metalness: 0.8 }),
  wire: new THREE.MeshStandardMaterial({ color: 0xff9aa5, roughness: 0.35, metalness: 0.2 }),
  guide: new THREE.MeshStandardMaterial({
    color: 0x53a6ff,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.38,
  }),
  arrow: new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x8a4b00, emissiveIntensity: 0.55 }),
};

function makeCylinderShell({ transparent = false } = {}) {
  const group = new THREE.Group();
  const coreMat = transparent
    ? new THREE.MeshStandardMaterial({
        color: 0xd9a441,
        transparent: true,
        opacity: state.opacity,
        roughness: 0.22,
        metalness: 0.55,
      })
    : materials.copper;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 3.2, 96, 1, false), coreMat);
  group.add(body);

  const capMaterial = materials.black.clone();
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.26, 96), capMaterial);
  topCap.userData.isEndCap = true;
  topCap.position.y = 1.74;
  group.add(topCap);
  const bottomCap = topCap.clone();
  bottomCap.userData.isEndCap = true;
  bottomCap.position.y = -1.74;
  group.add(bottomCap);

  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.31, 64),
    new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: 0.55, metalness: 0.1 })
  );
  bore.userData.isEndCap = true;
  bore.position.y = 1.9;
  group.add(bore);

  const terminalMat = materials.brass;
  [
    [1.32, 1.58],
    [1.32, -1.58],
  ].forEach(([x, y]) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 24), terminalMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(x + 0.38, y, 0);
    group.add(rod);

    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 6), terminalMat);
    nut.rotation.z = Math.PI / 2;
    nut.position.set(x + 0.04, y, 0);
    group.add(nut);

    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 24), materials.black);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(x + 0.78, y, 0);
    group.add(knob);
  });

  return group;
}

function helixPoint(t, direction) {
  const turns = 2.35;
  const height = 3.15;
  const radius = 1.075;
  const theta = direction * (t * Math.PI * 2 * turns) + Math.PI * 0.08;
  return new THREE.Vector3(radius * Math.cos(theta), -height / 2 + t * height, radius * Math.sin(theta));
}

function makeTube(points, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 240, radius, 14, false);
  return new THREE.Mesh(geometry, mat);
}

function makeLeadPath(from, to, midOffset = 0.18) {
  return [
    from.clone(),
    new THREE.Vector3(1.18, from.y, from.z + midOffset),
    new THREE.Vector3(1.45, to.y, 0),
    to.clone(),
  ];
}

function buildSolenoidModel({ transparent = false, mirror = 1 } = {}) {
  const group = makeCylinderShell({ transparent });
  const direction = state.winding === 'A' ? -1 : 1;
  const points = Array.from({ length: 220 }, (_, index) => helixPoint(index / 219, direction));
  const wire = makeTube(points, transparent ? 0.024 : 0.032, transparent ? materials.guide : materials.wire);
  group.add(wire);

  const topTerminal = new THREE.Vector3(1.72, 1.58, 0);
  const bottomTerminal = new THREE.Vector3(1.72, -1.58, 0);
  group.add(makeTube(makeLeadPath(points.at(-1), topTerminal, 0.05), transparent ? 0.018 : 0.028, transparent ? materials.guide : materials.wire));
  group.add(makeTube(makeLeadPath(points[0], bottomTerminal, -0.05), transparent ? 0.018 : 0.028, transparent ? materials.guide : materials.wire));

  group.scale.x = mirror;
  group.userData.coreMaterial = group.children[0].material;
  return { group, path: points };
}

function rebuildModels() {
  world.clear();
  const physical = buildSolenoidModel({ transparent: false });
  physicalModel = physical.group;
  physicalModel.position.x = MODEL_X.physical;
  world.add(physicalModel);

  const virtual = buildSolenoidModel({ transparent: true });
  virtualModel = virtual.group;
  virtualModel.position.x = MODEL_X.virtual;
  world.add(virtualModel);

  coilPath = virtual.path.map((point) => point.clone());
  arrowGroup = new THREE.Group();
  virtualModel.add(arrowGroup);
  updateTransparentMaterial();
  setVirtualVisibility(state.showVirtual);
  updateCapTransparency();
  drawMiniViews();
}

function pointOnPath(u) {
  const clamped = THREE.MathUtils.euclideanModulo(u, 1);
  const scaled = clamped * (coilPath.length - 1);
  const index = Math.floor(scaled);
  const next = Math.min(index + 1, coilPath.length - 1);
  const alpha = scaled - index;
  return coilPath[index].clone().lerp(coilPath[next], alpha);
}

function tangentOnPath(u, reverse) {
  const p1 = pointOnPath(u);
  const p2 = pointOnPath(u + (reverse ? -0.01 : 0.01));
  return p2.sub(p1).normalize();
}

function updateArrows() {
  if (!arrowGroup) return;
  arrowGroup.clear();
  const reverse = state.current === 'upperIn';
  for (let i = 0; i < 11; i += 1) {
    const phase = state.time * 0.13 + i / 11;
    const u = reverse ? 1 - phase : phase;
    const pos = pointOnPath(u);
    const tangent = tangentOnPath(u, reverse);
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 12), materials.arrow);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 18), materials.arrow);
    cone.position.y = 0.16;
    arrow.add(shaft, cone);
    arrow.position.copy(pos);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    arrowGroup.add(arrow);
  }
}

function updateTransparentMaterial() {
  if (!virtualModel) return;
  virtualModel.traverse((node) => {
    if (node.isMesh && node.material.transparent && node.material !== materials.guide) {
      node.material.opacity = state.opacity;
      node.material.needsUpdate = true;
    }
  });
}

function updateCapTransparency() {
  const transparentCaps = state.view === 'top';
  [physicalModel, virtualModel].forEach((model) => {
    if (!model) return;
    model.traverse((node) => {
      if (!node.isMesh || !node.userData.isEndCap) return;
      node.material.transparent = transparentCaps;
      node.material.opacity = transparentCaps ? 0.22 : 1;
      node.material.depthWrite = !transparentCaps;
      node.material.needsUpdate = true;
    });
  });
}

function applyManualRotation() {
  const x = THREE.MathUtils.degToRad(state.rotation.x);
  const y = THREE.MathUtils.degToRad(state.rotation.y);
  const z = THREE.MathUtils.degToRad(state.rotation.z);
  if (state.syncRotation) {
    physicalModel.rotation.set(x, y, z);
    virtualModel.rotation.set(x, y, z);
  } else {
    physicalModel.rotation.set(0, 0, 0);
    virtualModel.rotation.set(x, y, z);
  }
}

function setView(view) {
  state.view = view;
  const presets = {
    iso: { position: [4.6, 3.6, 12.6], up: [0, 1, 0] },
    top: { position: [0.001, 15.5, 0.001], up: [0, 0, -1] },
    front: { position: [0, 0.3, 12.2], up: [0, 1, 0] },
  };
  const preset = presets[view];
  camera.position.set(...preset.position);
  camera.up.set(...preset.up);
  controls.target.set(0, 0.05, 0);
  controls.update();
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === view);
  });
  const photoByView = { iso: 'perspective', top: 'top', front: 'front' };
  setPhoto(photoByView[view], false);
  updateCapTransparency();
}

function resize() {
  const { width, height } = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
}

function setWinding(winding) {
  state.winding = winding;
  document.querySelector('#windingLabel').textContent = winding === 'A' ? 'A：正视 /' : 'B：正视 \\';
  document.querySelectorAll('[data-winding]').forEach((button) => {
    button.classList.toggle('active', button.dataset.winding === winding);
  });
  rebuildModels();
  applyManualRotation();
  syncScenarioButtons();
}

function setCurrent(current) {
  state.current = current;
  document.querySelector('#currentLabel').textContent = current === 'upperIn' ? '上引线进入' : '上引线流出';
  document.querySelectorAll('[data-current]').forEach((button) => {
    button.classList.toggle('active', button.dataset.current === current);
  });
  syncScenarioButtons();
  drawMiniViews();
}

function syncScenarioButtons() {
  document.querySelectorAll('[data-scenario]').forEach((button) => {
    button.classList.toggle('active', button.dataset.scenario === `${state.winding}:${state.current}`);
  });
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.classList.toggle('active', button.dataset.mode === mode);
  });
  document.querySelector('#teachingPanel').classList.toggle('hidden', mode !== 'teach');
  document.querySelector('#practicePanel').classList.toggle('hidden', mode !== 'practice');
  renderer.setClearColor(mode === 'practice' ? 0xf3f7f0 : 0xf6f8fb, 1);
  if (mode === 'practice') {
    setVirtualVisibility(false);
  }
}

function setVirtualVisibility(show) {
  state.showVirtual = show;
  if (virtualModel) {
    virtualModel.visible = show;
  }
  if (arrowGroup) {
    arrowGroup.visible = show;
  }
  const cover = document.querySelector('#answerCover');
  const label = document.querySelector('#virtualLabel');
  const toggle = document.querySelector('#showVirtual');
  if (cover) cover.classList.toggle('hidden', show);
  if (label) label.textContent = show ? '虚拟透视导线' : '透视答案已隐藏';
  if (toggle) toggle.checked = show;
}

function topDirectionText() {
  const windingSign = state.winding === 'A' ? -1 : 1;
  const flowSign = state.current === 'upperIn' ? -1 : 1;
  return windingSign * flowSign > 0 ? 'clockwise' : 'counter';
}

function drawMini(canvasId, view) {
  const mini = document.querySelector(canvasId);
  if (!mini) return;
  const ctx = mini.getContext('2d');
  ctx.clearRect(0, 0, mini.width, mini.height);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#33516f';
  ctx.fillStyle = '#0f1720';
  ctx.beginPath();
  ctx.ellipse(60, view === 'top' ? 42 : 17, 38, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (view !== 'top') {
    ctx.beginPath();
    ctx.moveTo(26, 17);
    ctx.lineTo(26, 67);
    ctx.moveTo(94, 17);
    ctx.lineTo(94, 67);
    ctx.ellipse(60, 67, 38, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const slashA = state.winding === 'A';
  const reverse = state.current === 'upperIn';
  ctx.strokeStyle = '#e46f84';
  ctx.fillStyle = '#ffbd4a';
  ctx.lineWidth = 3;
  if (view === 'top') {
    ctx.beginPath();
    ctx.arc(60, 42, 29, 0.4, Math.PI * 1.75, topDirectionText() === 'clockwise');
    ctx.stroke();
    drawArrow2d(ctx, topDirectionText() === 'clockwise' ? 79 : 42, topDirectionText() === 'clockwise' ? 20 : 17, topDirectionText() === 'clockwise' ? 0.85 : 2.4);
    return;
  }
  for (let i = 0; i < 2; i += 1) {
    const y = 31 + i * 21;
    ctx.beginPath();
    if (slashA) {
      ctx.moveTo(28, y + 13);
      ctx.lineTo(92, y - 9);
      drawArrow2d(ctx, 68, y - 1, -0.33 + (reverse ? Math.PI : 0));
    } else {
      ctx.moveTo(28, y - 9);
      ctx.lineTo(92, y + 13);
      drawArrow2d(ctx, 68, y + 4, 0.33 + (reverse ? Math.PI : 0));
    }
    ctx.stroke();
  }
}

function drawArrow2d(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMiniViews() {
  drawMini('#miniIso', 'iso');
  drawMini('#miniTop', 'top');
  drawMini('#miniFront', 'front');
}

function setPhoto(photo, syncMainView) {
  const map = {
    perspective: ['/assets/perspective.jpeg', '立体图', 'iso'],
    top: ['/assets/top-view.jpeg', '俯视', 'top'],
    front: ['/assets/front-view.jpeg', '正视', 'front'],
  };
  const [src, label, linkedView] = map[photo];
  document.querySelector('#referencePhoto').src = src;
  document.querySelector('#photoName').textContent = label;
  document.querySelectorAll('[data-photo]').forEach((item) => {
    item.classList.toggle('active', item.dataset.photo === photo);
  });
  if (syncMainView && state.view !== linkedView) {
    setView(linkedView);
  }
}

function animate() {
  state.time += 0.016;
  updateArrows();
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

document.querySelectorAll('[data-mode]').forEach((button) => {
  button.addEventListener('click', () => setMode(button.dataset.mode));
});

document.querySelectorAll('[data-winding]').forEach((button) => {
  button.addEventListener('click', () => setWinding(button.dataset.winding));
});

document.querySelectorAll('[data-current]').forEach((button) => {
  button.addEventListener('click', () => setCurrent(button.dataset.current));
});

document.querySelectorAll('[data-scenario]').forEach((button) => {
  button.addEventListener('click', () => {
    const [winding, current] = button.dataset.scenario.split(':');
    setWinding(winding);
    setCurrent(current);
  });
});

document.querySelectorAll('[data-photo]').forEach((button) => {
  button.addEventListener('click', () => setPhoto(button.dataset.photo, true));
});

document.querySelectorAll('[data-answer]').forEach((button) => {
  button.addEventListener('click', () => {
    const ok = button.dataset.answer === topDirectionText();
    document.querySelector('#practiceResult').textContent = ok ? '判断正确' : '再观察绕向';
    document.querySelector('#practiceResult').className = ok ? 'ok' : 'warn';
  });
});

document.querySelector('#syncRotation').addEventListener('change', (event) => {
  state.syncRotation = event.target.checked;
  applyManualRotation();
});

document.querySelector('#showVirtual').addEventListener('change', (event) => {
  setVirtualVisibility(event.target.checked);
});

document.querySelector('#revealAnswer').addEventListener('click', () => {
  setVirtualVisibility(true);
});

document.querySelector('#opacityRange').addEventListener('input', (event) => {
  state.opacity = Number(event.target.value) / 100;
  updateTransparentMaterial();
});

window.addEventListener('resize', resize);
rebuildModels();
resize();
setView('iso');
animate();
