// AR 1.8.6: original 3D cabinet, claw GLB and capsule reveal.
import { createCapsuleReveal } from './capsuleReveal.js?v=186';
import { createFanfare } from './fanfare.js?v=186';
import { createCraneCamera } from './camera.js?v=184';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createARCycle } from './ar-cycle.js';
import { createARLayout } from './ar-layout.js?v=184';
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xedeefa);
scene.fog = new THREE.Fog(0xedeefa, 18, 42);

// カメラ座標・視点切替・補間処理は camera.js に分離。
const cameraSystem = createCraneCamera({ THREE });
const camera = cameraSystem.camera;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.55;
document.getElementById("game-container").appendChild(renderer.domElement);

cameraSystem.bindRenderer(renderer);

scene.add(new THREE.HemisphereLight(0xf7faff, 0xd7c2e1, 2.25));
const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
keyLight.position.set(-5, 14, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 14;
keyLight.shadow.camera.bottom = -9;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);
const fillLight = new THREE.PointLight(0xbbe9ff, 75, 14, 2);
fillLight.position.set(0, 7, 1);
scene.add(fillLight);
const pinkLight = new THREE.PointLight(0xff8bd5, 30, 11, 2);
pinkLight.position.set(-2, 8.6, 3);
scene.add(pinkLight);

const MAT = {
  white: new THREE.MeshStandardMaterial({ color: 0xfcfcff, roughness: 0.42, metalness: 0.07 }),
  warmWhite: new THREE.MeshStandardMaterial({ color: 0xfaf6fd, roughness: 0.56 }),
  floor: new THREE.MeshStandardMaterial({ color: 0xd5ecfa, roughness: 0.75 }),
  pink: new THREE.MeshStandardMaterial({ color: 0xf2a8d2, roughness: 0.40 }),
  hotPink: new THREE.MeshStandardMaterial({ color: 0xf055b1, roughness: 0.28, metalness: 0.1 }),
  aqua: new THREE.MeshStandardMaterial({ color: 0x79dafa, roughness: 0.34, metalness: 0.12 }),
  lilac: new THREE.MeshStandardMaterial({ color: 0xb695f0, roughness: 0.40 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xffc8e8, roughness: 0.25, emissive: 0xc84199, emissiveIntensity: 0.18 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xc1cbd5, metalness: 0.84, roughness: 0.22 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xe0e5ee, metalness: 0.95, roughness: 0.12 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x41465a, metalness: 0.72, roughness: 0.30 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x302d48, roughness: 0.6 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xd5edff, transparent: true, opacity: 0.095, depthWrite: false, metalness: 0.04, roughness: 0.04, side: THREE.DoubleSide }),
  glow: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.6 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x23263c, roughness: 0.9 }),
  guard: new THREE.MeshPhysicalMaterial({
    color: 0xa2e4fb,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    metalness: 0.08,
    roughness: 0.12,
    side: THREE.DoubleSide
  })
};

const machine = new THREE.Group();
// 写真のように幅・奥行きをやや絞った縦長筐体にする。
machine.scale.set(0.84, 1, 0.88);
scene.add(machine);

function addBox(parent, x, y, z, w, h, d, material, castShadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function addSphere(parent, x, y, z, radius, material, scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function addCylinder(parent, x, y, z, topR, bottomR, height, material, sides = 22) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(topR, bottomR, height, sides), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function addRod(parent, a, b, radius, material) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 10), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function labelTexture(text, { background = "#f6a6d3", color = "#ffffff", size = 62, border = "#fff1fd" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 12;
  ctx.strokeStyle = border;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.fillStyle = color;
  ctx.font = `1000 ${size * 2}px "Yu Gothic", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 5);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function addLabel(parent, text, x, y, z, width, height, settings) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: labelTexture(text, settings), side: THREE.DoubleSide }));
  plane.position.set(x, y, z);
  parent.add(plane);
  return plane;
}

// ====================================================
// 2. 参考写真風：縦長のミニクレーン筐体
// ====================================================
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: 0xe7e5f2, roughness: 0.96 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.04;
ground.receiveShadow = true;
scene.add(ground);

// 底台・操作部
addBox(machine, 0, 1.55, 0, 6.15, 3.05, 4.8, MAT.white);
addBox(machine, 0, 3.07, 0, 6.1, 0.22, 4.8, MAT.warmWhite);
// この床だけフックモード時に非表示（底面すべてが取り出し口）。
const clawFloorMesh = addBox(machine, 0, 3.21, 0, 5.35, 0.07, 4.0, MAT.floor);

// 奥面＋背面のパステル背景
addBox(machine, 0, 5.83, -2.25, 5.85, 5.0, 0.10, MAT.white);
addBox(machine, 0, 5.78, -2.19, 5.15, 4.72, 0.03,
  new THREE.MeshStandardMaterial({ color: 0xddeeff, emissive: 0x6fc9ff, emissiveIntensity: 0.16, roughness: 0.85 }));
// 側板・ガラス
// 側面を全面パネルで塞がず、ガラス越しに爪と景品を見られるようにする。
for (const x of [-3.01, 3.01]) {
  for (const z of [-2.28, 2.28]) {
    addBox(machine, x, 5.75, z, 0.18, 5.35, 0.18, MAT.white);
  }
}
addBox(machine, 0, 8.47, 0, 6.3, 0.28, 5.0, MAT.white);
addBox(machine, 0, 8.29, 2.4, 6.16, 0.13, 0.22, MAT.aqua);
// ガラスは額縁より後ろに配置
addBox(machine, 0, 5.75, 2.36, 5.83, 5.13, 0.025, MAT.glass, false);
addBox(machine, -2.92, 5.75, 0, 0.025, 4.9, 4.50, MAT.glass, false);
addBox(machine, 2.92, 5.75, 0, 0.025, 4.9, 4.50, MAT.glass, false);

// ガラスのフチ
for (const x of [-3.04, 3.04]) {
  addBox(machine, x, 5.74, 2.48, 0.17, 5.25, 0.15, MAT.white);
  addBox(machine, x * 0.94, 5.75, 2.54, 0.05, 4.92, 0.035, MAT.trim, false);
}
addBox(machine, 0, 3.23, 2.47, 6.10, 0.16, 0.17, MAT.white);
addBox(machine, 0, 8.3, 2.48, 6.10, 0.17, 0.18, MAT.white);
// 前面下パネル
addBox(machine, 0, 2.92, 2.46, 6.1, 0.4, 0.12, MAT.white);

// 天面の三角ヘッダー（画像の三角屋根）
function triangleShape(width, height) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(0, height);
  shape.lineTo(width / 2, 0);
  shape.closePath();
  return shape;
}
function addTriangle(width, height, y, z, mat, depth = 0.1) {
  const geo = new THREE.ExtrudeGeometry(triangleShape(width, height), {
    depth, steps: 1, bevelEnabled: true, bevelSegments: 2, bevelThickness: 0.025, bevelSize: 0.025
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, y, z);
  mesh.castShadow = true;
  machine.add(mesh);
  return mesh;
}
addTriangle(5.7, 1.18, 8.66, 2.36, MAT.aqua, 0.18);
addTriangle(5.15, 0.99, 8.77, 2.58, MAT.hotPink, 0.04);
addTriangle(4.73, 0.83, 8.88, 2.68, MAT.lilac, 0.04);
addLabel(machine, "MINI CRANE", 0, 9.11, 2.77, 3.05, 0.39,
  { background: "#b595ea", color: "#ffffff", size: 56, border: "#fbd8fa" });
for (const x of [-2.0, -1.5, 1.5, 2.0]) addSphere(machine, x, 8.96, 2.83, 0.075, MAT.glow);
// LED風のライン
for (const x of [-2.70, 2.70]) {
  addRod(machine, new THREE.Vector3(x, 8.72, 2.8), new THREE.Vector3(0, 9.76, 2.8), 0.045, MAT.trim);
}

// 室内照明
addBox(machine, 0, 8.2, 0.35, 4.9, 0.08, 0.27, MAT.glow, false);
addBox(machine, -2.65, 6.8, -1.75, 0.10, 2.6, 0.10, MAT.glow, false);
addBox(machine, 2.65, 6.8, -1.75, 0.10, 2.6, 0.10, MAT.glow, false);

// 3D操作台（画面下と同じ、①横・②縦の2ボタン風）
addBox(machine, -1.03, 2.48, 2.96, 3.98, 0.38, 1.4, MAT.white);
addBox(machine, -1.03, 2.7, 2.98, 3.8, 0.075, 1.24, MAT.pink);
addBox(machine, -1.03, 2.745, 2.98, 3.48, 0.03, 1.0, MAT.trim);
for (const [x, mat] of [[-1.91, MAT.hotPink], [-0.20, MAT.aqua]]) {
  addCylinder(machine, x, 2.84, 3.0, 0.44, 0.47, 0.15, MAT.chrome);
  addCylinder(machine, x, 2.98, 3.0, 0.34, 0.37, 0.14, mat);
}
// コイン投入パネル
addBox(machine, 1.96, 1.88, 2.50, 1.33, 1.95, 0.12, MAT.silver);
addBox(machine, 1.96, 1.90, 2.58, 1.07, 1.70, 0.03, MAT.chrome);
addCylinder(machine, 1.96, 2.43, 2.68, 0.22, 0.22, 0.05, MAT.darkMetal);
addBox(machine, 1.96, 2.43, 2.719, 0.04, 0.30, 0.04, MAT.dark);
addCylinder(machine, 1.96, 1.74, 2.67, 0.32, 0.32, 0.08, MAT.darkMetal);
addBox(machine, 1.96, 1.73, 2.715, 0.06, 0.42, 0.025, MAT.dark);
// 3本爪だけの取り出し口。HOOKでは底面全体を取り出し口に変更する。
const clawOnlyChuteMeshes = [];
clawOnlyChuteMeshes.push(addBox(machine, -1.43, 0.92, 2.51, 1.76, 0.94, 0.13, MAT.hotPink));
clawOnlyChuteMeshes.push(addBox(machine, -1.43, 1.02, 2.60, 1.48, 0.64, 0.05, MAT.hole));
clawOnlyChuteMeshes.push(addLabel(machine, "PRIZE OUT", -1.43, 0.58, 2.66, 1.55, 0.27,
  { background: "#e766a7", color: "#ffffff", size: 54, border: "#f1a1ca" }));

// 獲得口は上だけ開いた透明アクリルガード付き。
// 見た目の壁と物理判定を同じ GUARD_WALLS から作る。
const CHUTE_X = -2.09;
const CHUTE_Z = 1.32;
const CHUTE_HALF_W = 0.525;
const CHUTE_HALF_D = 0.53;
const GUARD_THICKNESS = 0.075;
const GUARD_HEIGHT = 0.55;
const GUARD_FRONT_HEIGHT = 0.27;
const GUARD_WALLS = [];

clawOnlyChuteMeshes.push(addBox(machine, CHUTE_X, 3.255, CHUTE_Z, 1.05, 0.025, 1.06, MAT.hole, false));

function addGuardWall(x, z, w, d, h) {
  const floor = 3.23;
  const base = floor + 0.04;
  const y = base + h / 2;
  const mesh = addBox(machine, x, y, z, w, h, d, MAT.guard, false);
  clawOnlyChuteMeshes.push(mesh);
  mesh.receiveShadow = false;
  GUARD_WALLS.push({
    minX: x - w / 2, maxX: x + w / 2,
    minZ: z - d / 2, maxZ: z + d / 2,
    top: base + h
  });
}

// 奥・左右の3方向は高いカバー、手前は低くして獲得口を見やすく。
addGuardWall(CHUTE_X, CHUTE_Z - CHUTE_HALF_D, 1.17, GUARD_THICKNESS, GUARD_HEIGHT);
addGuardWall(CHUTE_X - CHUTE_HALF_W, CHUTE_Z, GUARD_THICKNESS, 1.14, GUARD_HEIGHT);
addGuardWall(CHUTE_X + CHUTE_HALF_W, CHUTE_Z, GUARD_THICKNESS, 1.14, GUARD_HEIGHT);
addGuardWall(CHUTE_X, CHUTE_Z + CHUTE_HALF_D, 1.17, GUARD_THICKNESS, GUARD_FRONT_HEIGHT);

// フチはピンクで見やすく。横方向の桟もカプセルより薄い。
for (const [x, z, w, d, h] of [
  [CHUTE_X, CHUTE_Z - CHUTE_HALF_D, 1.17, 0.055, GUARD_HEIGHT],
  [CHUTE_X - CHUTE_HALF_W, CHUTE_Z, 0.055, 1.14, GUARD_HEIGHT],
  [CHUTE_X + CHUTE_HALF_W, CHUTE_Z, 0.055, 1.14, GUARD_HEIGHT],
  [CHUTE_X, CHUTE_Z + CHUTE_HALF_D, 1.17, 0.055, GUARD_FRONT_HEIGHT]
]) {
  clawOnlyChuteMeshes.push(addBox(machine, x, 3.27 + h, z, w, 0.045, d, MAT.hotPink, false));
}

function applyFloorOutletMode(isHook) {
  clawFloorMesh.visible = !isHook;
  for (const mesh of clawOnlyChuteMeshes) mesh.visible = !isHook;
  // HOOK側の白い全面獲得エリアと外周枠は hook.js が描画する。
}

// ====================================================
// 3. 景品（黒い不透明カプセル・中身は1～6等）
// ====================================================
const FLOOR_Y = 3.23;
const CAPSULE_RADIUS = 0.42; // GLBの爪先に合わせて直径を20%大きくする
const CAPSULE_CENTER_Y = FLOOR_Y + CAPSULE_RADIUS + 0.02;
// 景品の安全な移動範囲。獲得口のガードと重ならない位置でばらまく。
// 3本爪用カプセルは専用レイヤーにまとめる。
// HOOKモードでは親グループを非表示にするため、
// 次のプレイヤーへ再配置した景品が誤って表示されることもない。
const clawCapsuleLayer = new THREE.Group();
clawCapsuleLayer.name = 'mini-claw-only-capsules';
machine.add(clawCapsuleLayer);

let prizes = [];
let score = 0;
const scoreEl = document.getElementById("score");

function createCapsule(x, z, rank, index) {
  const group = new THREE.Group();
  // 不透明素材（transparent:false）なので内部の文字は透けない。
  const upperMat = new THREE.MeshStandardMaterial({
    color: 0x191b22, metalness: 0.15, roughness: 0.20
  });
  const lowerMat = new THREE.MeshStandardMaterial({
    color: 0x090a0e, metalness: 0.08, roughness: 0.33
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x484b56, metalness: 0.30, roughness: 0.32
  });

  // 上下半球は両方とも完全に不透明。
  const upper = new THREE.Mesh(
    new THREE.SphereGeometry(CAPSULE_RADIUS, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    upperMat
  );
  upper.position.y = 0.035;
  upper.castShadow = true;
  group.add(upper);

  const lower = new THREE.Mesh(
    new THREE.SphereGeometry(CAPSULE_RADIUS, 32, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    lowerMat
  );
  lower.position.y = -0.035;
  lower.castShadow = true;
  group.add(lower);

  // 上下半球の継ぎ目にも黒い芯を入れ、内部の当たり券が
  // 隙間から見えてしまうのを防ぐ。
  addCylinder(group, 0, 0, 0, CAPSULE_RADIUS * 0.995,
    CAPSULE_RADIUS * 0.995, 0.10, lowerMat, 32);

  const seam = new THREE.Mesh(
    new THREE.TorusGeometry(CAPSULE_RADIUS * 0.95, 0.025, 10, 36),
    seamMat
  );
  seam.rotation.x = Math.PI / 2;
  seam.castShadow = true;
  group.add(seam);

  // 当たり券をカプセル内部に封入（外からは見えない）。
  const ticket = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.17, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xf7e7ad, roughness: 0.9 })
  );
  ticket.add(paper);
  const text = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.11),
    new THREE.MeshBasicMaterial({
      map: labelTexture(rank === 4 ? "ハズレ": `${rank}等`, { background: "#ffe8a0", color: "#15151a", size: 56, border: "#fff1c8" }),
      side: THREE.DoubleSide
    })
  );
  text.position.z = 0.014;
  ticket.add(text);
  ticket.rotation.y = 0.2;
  group.add(ticket);

  group.position.set(x, CAPSULE_CENTER_Y, z);
  group.rotation.y = (index % 2 ? -1 : 1) * (0.08 + index * 0.04);
  clawCapsuleLayer.add(group);
  return {
    group, rank, rankText: rank === 4 ? "ハズレ":  `${rank}等`, state: "floor",
    vx: 0, vy: 0, vz: 0, spin: 0,
    lastFloorX: x, lastFloorZ: z, homeX: x, homeZ: z
  };
}

function clearPrizes() {
  for (const prize of prizes) {
    // 親がmachineではなく専用レイヤーになっても安全に削除する。
    prize.group.removeFromParent();
    const materials = new Set();
    prize.group.traverse(child => {
      if (!child.isMesh) return;
      child.geometry.dispose();
      const list = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of list) materials.add(material);
    });
    for (const material of materials) {
      if (material.map) material.map.dispose();
      material.dispose();
    }
  }
  prizes = [];
}
const query = new URLSearchParams(location.search);
const checkpoint = query.get('checkpoint');
const restoredRank = Number(query.get('rank'));
const restored = ['won','opened'].includes(checkpoint);
const layout = createARLayout({restoredRank: restored ? restoredRank : null});
prizes = layout.map((p,i) => createCapsule(p.x,p.z,p.rank,i));

// ====================================================
// 4. レール・台車・GLB 3本爪（読み込み失敗時は仮アーム）
// ====================================================
const HOME_X = CHUTE_X;
const HOME_Z = CHUTE_Z;
const CRANE_Y = 7.82;
const CLAW_REST_Y = -0.58;
const CLAW_DROP_Y = -3.18;
const MOVE_SPEED = 2.50;
const AUTO_SPEED = 3.55;
const DROP_SPEED = 2.1;
const LIFT_SPEED = 2.4;

// Ver.1.2: 機械らしい加減速（座標の終点や当たり判定は変えない）
const MANUAL_ACCEL = 10.0;        // ①② 長押し開始時の加速
const AUTO_ACCEL = 8.0;          // 排出口へ戻るときの加速
const AUTO_BRAKE = 6.5;          // 排出口直前の減速
const DROP_DURATION = (CLAW_REST_Y - CLAW_DROP_Y) / DROP_SPEED * 1.2;
const LIFT_DURATION = (CLAW_REST_Y - CLAW_DROP_Y) / LIFT_SPEED * 1.2;
const CLAW_CLOSE_DURATION = 0.72;
const CLAW_RELEASE_DURATION = 0.84;

let horizontalVelocity = 0;
let verticalVelocity = 0;
let autoReturnVelocity = 0;
let armSwayTime = 0;

// 0→1を両端で速度0になるように補間
function easeInOutSmooth(t) {
  const p = THREE.MathUtils.clamp(t, 0, 1);
  return p * p * (3 - 2 * p);
}

for (const z of [-1.68, 1.65]) addBox(machine, 0, 7.94, z, 5.22, 0.12, 0.16, MAT.darkMetal);
const travelRail = new THREE.Group();
machine.add(travelRail);
addBox(travelRail, 0, 7.97, 0, 0.23, 0.19, 3.6, MAT.silver);
for (const z of [-1.65, 1.65]) {
  addBox(travelRail, 0, 8.0, z, 0.57, 0.20, 0.42, MAT.darkMetal);
}

const crane = new THREE.Group();
crane.position.set(HOME_X, CRANE_Y, HOME_Z);
machine.add(crane);
addBox(crane, 0, 0.03, 0, 0.91, 0.39, 0.81, MAT.silver);
addBox(crane, 0, -0.15, 0, 0.80, 0.30, 0.80, MAT.darkMetal);
for (const x of [-0.41, 0.41]) addCylinder(crane, x, 0.16, 0, 0.13, 0.13, 0.20, MAT.chrome);
const rope = addCylinder(crane, 0, -0.35, 0, 0.055, 0.055, 1, MAT.chrome, 18);
const clawRig = new THREE.Group();
clawRig.position.y = CLAW_REST_Y;
crane.add(clawRig);

// この1関数だけを将来GLB対応に差し替えられるようにしておく。
// 返り値の setOpen(0=閉, 1=開) を維持するとゲーム側は変更不要。
function buildTemporaryClaw() {
  const root = new THREE.Group();
  // モーター筒、コイル、金属リング
  addCylinder(root, 0, 0.05, 0, 0.21, 0.24, 0.37, MAT.chrome);
  addCylinder(root, 0, -0.25, 0, 0.28, 0.31, 0.33, MAT.darkMetal);
  addCylinder(root, 0, -0.40, 0, 0.28, 0.23, 0.10, MAT.chrome);
  for (let i = 0; i < 5; i++) {
    addCylinder(root, 0, -0.01 - i * 0.06, 0, 0.245, 0.245, 0.013, MAT.silver, 20);
  }
  const pivots = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const pivot = new THREE.Group();
    pivot.position.set(0.22 * Math.cos(angle), -0.28, 0.22 * Math.sin(angle));
    pivot.rotation.y = -angle;
    addSphere(pivot, 0, 0, 0, 0.13, MAT.darkMetal);
    addRod(pivot, new THREE.Vector3(0.02, -0.06, 0), new THREE.Vector3(0.13, -0.57, 0), 0.065, MAT.chrome);
    addSphere(pivot, 0.13, -0.57, 0, 0.087, MAT.silver);
    addRod(pivot, new THREE.Vector3(0.13, -0.57, 0), new THREE.Vector3(0.24, -1.00, 0), 0.056, MAT.chrome);
    addRod(pivot, new THREE.Vector3(0.24, -1.00, 0), new THREE.Vector3(0.11, -1.22, 0), 0.062, MAT.chrome);
    addSphere(pivot, 0.11, -1.22, 0, 0.066, MAT.chrome);
    root.add(pivot);
    pivots.push(pivot);
  }
  return {
    root,
    setOpen(amount) {
      const angle = THREE.MathUtils.lerp(-0.18, 0.43, THREE.MathUtils.clamp(amount, 0, 1));
      for (const pivot of pivots) pivot.rotation.z = angle;
    }
  };
}
// 最初は仮アーム。GLBの読み込み成功時にだけ差し替える。
let clawModel = buildTemporaryClaw();
clawRig.add(clawModel.root);
let clawOpen = 1; // 縦横移動中・待機中は完全に開いた状態
clawModel.setOpen(clawOpen);

function setClawOpen(amount) {
  clawOpen = THREE.MathUtils.clamp(amount, 0, 1);
  clawModel.setOpen(clawOpen);
}

// Blenderでは3本が別々のActionになっている。
// 各Quaternionトラックを直接補間すれば、同じclawOpen値で一斉に開閉できる。
function buildGLBClaw(gltf) {
  const root = gltf.scene;
  const movableNames = ["model_part10", "model_part9", "model_part8"];

  // Blenderで付けた3つの独立した回転アニメーションを読む。
  const controllers = movableNames.map(name => {
    const part = root.getObjectByName(name);
    const track = gltf.animations
      .flatMap(clip => clip.tracks)
      .find(t => t.name === `${name}.quaternion`);

    if (!part?.isMesh || !track || track.times.length < 2) {
      throw new Error(`${name} のメッシュまたは回転アニメーションがありません`);
    }

    // 爪の下端にある頂点から「爪先の代表点」を求める。
    // 各メッシュのローカル座標なので、関節が回転しても追従できる。
    const positions = part.geometry.getAttribute("position");
    if (!positions || positions.count === 0) {
      throw new Error(`${name} に頂点データがありません`);
    }

    let minY = Infinity;
    for (let i = 0; i < positions.count; i++) {
      minY = Math.min(minY, positions.getY(i));
    }

    const tip = new THREE.Vector3();
    let tipVertices = 0;
    const tipBand = minY + 0.035;

    for (let i = 0; i < positions.count; i++) {
      if (positions.getY(i) > tipBand) continue;
      tip.x += positions.getX(i);
      tip.y += positions.getY(i);
      tip.z += positions.getZ(i);
      tipVertices++;
    }

    if (tipVertices === 0) {
      throw new Error(`${name} の爪先を取得できません`);
    }
    tip.divideScalar(tipVertices);

    return {
      part,
      tip,
      interpolant: track.createInterpolant(),
      first: track.times[0],
      last: track.times[track.times.length - 1]
    };
  });

  // 現在のGLB表示サイズと位置を維持する。
  const GLB_SCALE = 1.25;
  root.scale.setScalar(GLB_SCALE);
  root.position.set(0, 0, -0.17 * GLB_SCALE);

  // 固定長シャフトは非表示。天井との接続は既存の伸縮ロッドを使用する。
  const fixedShaft = root.getObjectByName("model_part1");
  if (fixedShaft) fixedShaft.visible = false;

  root.traverse(obj => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,

    // カプセルと同じ machine ローカル座標で3本の爪先位置を返す。
    getFingertips() {
      machine.updateMatrixWorld(true);
      return controllers.map(({ part, tip }) => {
        const worldTip = tip.clone().applyMatrix4(part.matrixWorld);
        return machine.worldToLocal(worldTip);
      });
    },

    setOpen(amount) {
      const t = THREE.MathUtils.clamp(amount, 0, 1);
      for (const controller of controllers) {
        const time = THREE.MathUtils.lerp(
          controller.first, controller.last, t
        );
        const quaternion = controller.interpolant.evaluate(time);
        controller.part.quaternion.fromArray(quaternion).normalize();
      }
    }
  };
}

function updateRope() {
  const top = -0.15;
  const end = clawRig.position.y + 0.17;
  rope.position.y = (top + end) / 2;
  rope.scale.y = Math.max(0.1, top - end);
  travelRail.position.x = crane.position.x;
}
updateRope();


const statusEl = document.getElementById('status');
const grab = document.getElementById('grab-button');
// Standalone test defaults to sound on; embedded AR inherits the flyer setting.
const fanfare = createFanfare({enabled:new URLSearchParams(location.search).get('sound')!=='0'});
const left = document.getElementById('step-one');
const back = document.getElementById('step-two');
const modelStatusEl = document.getElementById('model-status');
// Always take the central capsule. Its rank is guaranteed to be 1–3 on new plays.
const target = prizes[0];
let phase = 'loading';
let opened = false;
let modelSettled = false;
let modelTimer = null;
let modelAttempt = 0;
const modelActions = document.getElementById('model-actions');
const modelHint = document.querySelector('.control-hint');
let cycle;
function emit(type, extra={}) {
  if (window.parent !== window && location.origin !== 'null') {
    window.parent.postMessage({game:'crane',type,...extra},location.origin);
  }
}
function progress(phase) { emit('gorakujou:crane-progress',{phase,rank:target.rank}); }
function setStatus(text) { statusEl.textContent=text; }
function setStep(el,text) { el.querySelector('small').textContent=text; }
const reveal = createCapsuleReveal({
  getMaxPlays:()=>1, getNextMaxPlays:()=>1,
  onOpened:()=>{ opened=true; progress('opened'); },
  onNextPlayer:()=>{
    if (!opened) return;
    if(window.parent!==window && location.origin!=='null') emit('gorakujou:crane-complete',{success:true,rank:target.rank});
    else location.href=location.pathname+location.search.replace(/([?&])(checkpoint|rank)=[^&]*/g,'').replace(/^&/,'?');
  }
});
function win(alreadyOpened=false, restoredWin=false) {
  if (phase==='won') return;
  phase='won';
  target.state='won'; target.group.visible=false;
  scoreEl.textContent='1';
  grab.disabled=true;
  setStatus('おめでとう！ 黒カプセル獲得！');
  if (!restoredWin) fanfare.play();
  opened=alreadyOpened;
  progress(alreadyOpened?'opened':'won');
  reveal.show([target.rank],alreadyOpened);
}
function startCycle() {
  if (modelSettled) return;
  modelSettled=true; clearTimeout(modelTimer); modelActions.hidden=true;
  if (restored) { win(checkpoint==='opened', true); return; }
  let dropY=CLAW_DROP_Y;
  // Match the original animated claw tip height where available. The capsule remains directly below the arm.
  if (typeof clawModel.getFingertips==='function') {
    setClawOpen(.02); const tips=clawModel.getFingertips();
    const mean=tips.reduce((a,p)=>a+p.y,0)/tips.length;
    if(Number.isFinite(mean)) dropY=THREE.MathUtils.clamp(CLAW_REST_Y+CAPSULE_CENTER_Y-.10-mean,-4,-2.5);
    setClawOpen(1);
  }
  cycle=createARCycle({homeX:HOME_X,homeZ:HOME_Z,restY:CLAW_REST_Y,dropY,
    targetX:target.group.position.x,targetZ:target.group.position.z,targetY:target.group.position.y,
    floorY:FLOOR_Y,craneY:CRANE_Y,onPhase(next){
      phase=next;
      const messages={horizontal:'① 横方向へ自動移動中…',depth:'② 奥行き方向へ自動移動中…',ready:'準備完了！ 「掴め！」を押そう',descending:'アーム下降中…',closing:'3本の爪でカプセルを掴む！',ascending:'黒カプセルを掴めた！',returning:'獲得口へ運んでいます…',releasing:'獲得口へ落としています…',falling:'獲得口に落下中…'};
      if(messages[next])setStatus(messages[next]);
      if(next==='horizontal'){setStep(left,'移動中');}
      if(next==='depth'){setStep(left,'完了 ✓');setStep(back,'移動中');}
      if(next==='ready'){setStep(back,'完了 ✓');grab.disabled=false;}
      if(next==='descending'){grab.disabled=true;}
      if(next==='done')win();
    }});
}
grab.addEventListener('click',()=>{
  if (cycle?.phase !== 'ready') return;
  fanfare.unlock(); // user gesture: required by mobile browsers
  cycle.grab();
});
window.addEventListener('pagehide',()=>fanfare.stop());
// 2.0.3: keep waiting for the original GLB, even on slower mobile connections.
// Never silently switch to the temporary arm on a timeout or loader error.
function modelWaiting(message) {
  setStatus(message);
  modelStatusEl.textContent=message;
  modelActions.hidden=false;
}
function loadOriginalClaw() {
  if(modelSettled)return;
  const attempt=++modelAttempt;
  clearTimeout(modelTimer);
  modelActions.hidden=true;
  modelStatusEl.textContent='本家3本爪を読み込み中';
  setStatus('本家3本爪の3Dモデルを読み込み中…');
  modelTimer=setTimeout(()=>{
    if(modelSettled||attempt!==modelAttempt)return;
    modelWaiting('アームの読み込みに時間がかかっています。待機または再試行できます。');
  },12000);
  const url=new URL('./models/1arm.glb',import.meta.url);
  url.searchParams.set('v','203');
  if(attempt>1)url.searchParams.set('retry',String(attempt));
  const failed=err=>{
    if(modelSettled||attempt!==modelAttempt)return;
    clearTimeout(modelTimer);
    console.warn('GLB load/setup:',err);
    modelWaiting('本家アームを読み込めませんでした。再試行するか簡易アームを選んでください。');
  };
  new GLTFLoader().load(url.href,gltf=>{
    if(modelSettled||attempt!==modelAttempt)return;
    try {
      const imported=buildGLBClaw(gltf);
      imported.setOpen(clawOpen);
      clawRig.add(imported.root);
      clawRig.remove(clawModel.root);
      clawModel=imported;
      modelStatusEl.textContent='本家3本爪GLB';
      modelHint.textContent='本家3本爪・読込完了｜①②は自動移動。準備ができたら押してね。';
      startCycle();
    } catch(e) { failed(e); }
  },event=>{
    if(modelSettled||attempt!==modelAttempt||!modelActions.hidden)return;
    const loaded=Number(event.loaded)||0;
    if(event.lengthComputable&&event.total>0){
      const percent=Math.min(100,Math.floor(loaded/event.total*100));
      setStatus(percent===100?'3Dモデルを展開中…':`本家3本爪を読み込み中… ${percent}%`);
    }else if(loaded>0){setStatus(`本家3本爪を読み込み中… ${(loaded/1048576).toFixed(1)} MB`);}
  },failed);
}
document.getElementById('model-retry').addEventListener('click',loadOriginalClaw);
document.getElementById('model-fallback').addEventListener('click',()=>{
  if(modelSettled)return;
  ++modelAttempt;
  modelStatusEl.textContent='簡易3本爪（手動選択）';
  modelHint.textContent='簡易アームで体験中｜①②は自動移動。準備ができたら押してね。';
  startCycle();
});
if(restored){modelStatusEl.textContent='獲得状態を復元';startCycle();}
else loadOriginalClaw();
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  if(document.hidden)return;
  if(cycle && phase!=='won'){
    const f=cycle.tick(dt);
    crane.position.x=f.x;crane.position.z=f.z;clawRig.position.y=f.y;setClawOpen(f.open);
    if(f.held||f.falling){target.group.position.set(f.px,f.py,f.pz);}
    updateRope();
  }
  cameraSystem.update(dt);renderer.render(scene,camera);
}
window.__craneARStarted=true;
animate();
