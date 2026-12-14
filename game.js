import * as THREE from './node_modules/three/build/three.module.js';
import { sound } from './audio.js';
import { drawRobberAvatar } from './robberAvatar.js';

// DOM Elements
const canvas = document.getElementById('gameCanvas');
const robberCanvas = document.getElementById('robberCanvas');
const robberCtx = robberCanvas.getContext('2d');
const robberHud = document.getElementById('robber-hud');
const robberStateTag = document.getElementById('robber-state-tag');

const topLeftHud = document.getElementById('top-left-hud');
const minimapCanvas = document.getElementById('minimapCanvas');
const minimapCtx = minimapCanvas.getContext('2d');
const watchHud = document.getElementById('watch-hud');
const watchBezel = watchHud.querySelector('.watch-bezel');
const watchTimerEl = document.getElementById('watch-timer');
const watchDirectiveEl = document.getElementById('watch-directive');
const fractureCountEl = document.getElementById('fracture-count');
const controlsHud = document.getElementById('controls-hud');
const muteBtn = document.getElementById('mute-btn');

const crosshairHud = document.getElementById('crosshair-hud');
const progressRingFill = document.getElementById('progress-ring-fill');
const interactPromptEl = document.getElementById('interact-prompt');
const dirIndicator = document.getElementById('dir-indicator');
const dirArrow = document.getElementById('dir-arrow');
const dirLabel = document.getElementById('dir-label');

const bagIcons = {
  painting: document.getElementById('bag-painting'),
  vase: document.getElementById('bag-vase'),
  diamond: document.getElementById('bag-diamond'),
};

const dialogueFeed = document.getElementById('dialogue-feed');
const dialogueSpeaker = document.getElementById('dialogue-speaker');
const dialogueText = document.getElementById('dialogue-text');

const suspicionHud = document.getElementById('suspicion-hud');
const suspicionFill = document.getElementById('suspicion-fill');

const screenTitle = document.getElementById('screen-title');
const screenFracture = document.getElementById('screen-fracture');
const screenFail = document.getElementById('screen-fail');
const failEyebrow = document.getElementById('fail-eyebrow');
const failTitle = document.getElementById('fail-title');
const failReason = document.getElementById('fail-reason');
const screenWin = document.getElementById('screen-win');
const statTimeEl = document.getElementById('stat-time');
const statAlertsEl = document.getElementById('stat-alerts');

// Room & Gameplay Constants (in meters, centered at 0,0)
const ROOM_W = 28; // x: -14 .. +14
const ROOM_D = 20; // z: -10 .. +10
const WALL_H = 5.4;
const PLAYER_EYE_H = 1.65;
const PLAYER_R = 0.55;

const SKYLIGHT = { x: -9.5, z: -6.5 };
const DOOR_POS = { x: 0, z: 9.85 };
const CAM_POS = { x: 10.5, y: 3.9, z: -9.4 };

// Sight-blocking & collision exhibits
const EXHIBITS = [
  { x: -0.5, z: -3.5, w: 3.6, d: 2.2, h: 2.5, label: 'GOLDEN BUST' },
  { x: 1.5, z: 2.5, w: 3.6, d: 2.4, h: 2.5, label: 'MARBLE STATUE' },
  { x: -7.5, z: 3.5, w: 3.2, d: 2.2, h: 2.5, label: 'ROYAL ARMOR' },
];

// Laser barriers along x = -0.5 (sealing central north-to-mid shortcut)
const LASERS = [
  { x1: -0.5, z1: -10.0, x2: -0.5, z2: -4.6 },
  { x1: -0.5, z1: -2.4, x2: -0.5, z2: 1.3 },
];

// Ordered Reverse-Heist Steps
const STEPS = [
  {
    id: 'painting',
    directive: 'RETURN PAINTING TO FRAME',
    prompt: 'Hang Painting',
    x: -4.5,
    z: -9.4,
    radius: 2.5,
    holdTime: 0.22,
  },
  {
    id: 'vase',
    directive: 'PLACE VASE ON PEDESTAL',
    prompt: 'Place Vase',
    x: -7.0,
    z: -0.5,
    radius: 2.4,
    holdTime: 0.22,
  },
  {
    id: 'camera',
    directive: 'RECONNECT SECURITY CAMERA',
    prompt: 'Hold to Reconnect Camera',
    x: 10.5,
    z: -9.0,
    radius: 2.5,
    holdTime: 0.85,
  },
  {
    id: 'diamond',
    directive: 'RETURN DIAMOND TO DISPLAY',
    prompt: 'Return Diamond',
    x: 8.5,
    z: 0.0,
    radius: 2.4,
    holdTime: 0.25,
  },
  {
    id: 'lasers',
    directive: 'REACTIVATE LASER GRID',
    prompt: 'Hold to Reactivate Lasers',
    x: 8.5,
    z: 6.0,
    radius: 2.5,
    holdTime: 0.75,
  },
  {
    id: 'door',
    directive: 'CLOSE & RELOCK DOOR',
    prompt: 'Hold to Close & Relock',
    x: 0.0,
    z: 9.0,
    radius: 2.6,
    holdTime: 0.75,
  },
  {
    id: 'escape',
    directive: 'LEAVE THE WAY YOU CAME',
    prompt: 'Climb Escape Rope',
    x: SKYLIGHT.x,
    z: SKYLIGHT.z,
    radius: 2.4,
    holdTime: 0.3,
  },
];

// Three.js Setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a12);
scene.fog = new THREE.FogExp2(0x080c16, 0.022);

const camera = new THREE.PerspectiveCamera(72, 16 / 10, 0.1, 80);
scene.add(camera);

function resizeRenderer() {
  const rect = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resizeRenderer);
resizeRenderer();

// Procedural Textures
function createFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#1b2232';
  g.fillRect(0, 0, 512, 512);
  const tile = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const dark = (x + y) % 2 === 0;
      g.fillStyle = dark ? '#161c2b' : '#222b3e';
      g.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
      g.strokeStyle = 'rgba(212, 175, 55, 0.12)';
      g.lineWidth = 2;
      g.strokeRect(x * tile + 6, y * tile + 6, tile - 12, tile - 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 5);
  return tex;
}

function createStripeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f1f5f9';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#18181b';
  for (let y = 0; y < 128; y += 26) {
    g.fillRect(0, y, 128, 13);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createPaintingTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 192);
  if (variant === 0) {
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.55, '#d97706');
    grad.addColorStop(1, '#14532d');
  } else {
    grad.addColorStop(0, '#4c1d95');
    grad.addColorStop(0.6, '#be185d');
    grad.addColorStop(1, '#0f172a');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 192);
  // Sun / Moon
  g.fillStyle = '#fef08a';
  g.beginPath();
  g.arc(180, 56, 22, 0, Math.PI * 2);
  g.fill();
  // Mountains
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.moveTo(0, 150);
  g.lineTo(75, 85);
  g.lineTo(145, 138);
  g.lineTo(210, 78);
  g.lineTo(256, 145);
  g.lineTo(256, 192);
  g.lineTo(0, 192);
  g.closePath();
  g.fill();
  return new THREE.CanvasTexture(c);
}

function createBagTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c29b61';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#5c4018';
  g.font = 'bold 64px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('$', 64, 68);
  return new THREE.CanvasTexture(c);
}

// Build Museum Environment
const ambientLight = new THREE.AmbientLight(0x8fa8cc, 0.55);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.45);
scene.add(hemiLight);

// Floor & Ceiling
const floorMat = new THREE.MeshStandardMaterial({
  map: createFloorTexture(),
  roughness: 0.35,
  metalness: 0.12,
});
const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
scene.add(floorMesh);

const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x0d1322, roughness: 0.85 });
const ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilingMat);
ceilingMesh.position.y = WALL_H;
ceilingMesh.rotation.x = Math.PI / 2;
scene.add(ceilingMesh);

// Walls
const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a2336, roughness: 0.75 });
const wainscotMat = new THREE.MeshStandardMaterial({ color: 0x111726, roughness: 0.65 });

function addWall(w, h, x, y, z, rotY) {
  const group = new THREE.Group();
  const main = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
  main.receiveShadow = true;
  group.add(main);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, 0.14), wainscotMat);
  trim.position.y = -h / 2 + 0.55;
  trim.position.z = 0.05;
  group.add(trim);
  group.position.set(x, y, z);
  group.rotation.y = rotY;
  scene.add(group);
}

addWall(ROOM_W, WALL_H, 0, WALL_H / 2, -ROOM_D / 2, 0); // North
addWall(ROOM_D, WALL_H, -ROOM_W / 2, WALL_H / 2, 0, Math.PI / 2); // West
addWall(ROOM_D, WALL_H, ROOM_W / 2, WALL_H / 2, 0, -Math.PI / 2); // East
// South wall split around doorway (door width 2.8m)
addWall(12.6, WALL_H, -7.7, WALL_H / 2, ROOM_D / 2, Math.PI);
addWall(12.6, WALL_H, 7.7, WALL_H / 2, ROOM_D / 2, Math.PI);
addWall(2.8, 1.8, 0, WALL_H - 0.9, ROOM_D / 2, Math.PI);

// Decorative Gallery Paintings on West & East walls
function addGalleryDecor(x, y, z, rotY, variant) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.8, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 })
  );
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 1.45),
    new THREE.MeshStandardMaterial({ map: createPaintingTexture(variant) })
  );
  art.position.z = 0.07;
  g.add(frame, art);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  scene.add(g);
}
addGalleryDecor(-13.9, 2.5, -3.5, Math.PI / 2, 1);
addGalleryDecor(-13.9, 2.5, 4.0, Math.PI / 2, 0);
addGalleryDecor(13.9, 2.5, -3.0, -Math.PI / 2, 0);
addGalleryDecor(13.9, 2.5, 4.5, -Math.PI / 2, 1);

// Skylight & Escape Rope
const skylightGroup = new THREE.Group();
skylightGroup.position.set(SKYLIGHT.x, 0, SKYLIGHT.z);
const skyGlass = new THREE.Mesh(
  new THREE.BoxGeometry(2.8, 0.15, 2.8),
  new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.5,
  })
);
skyGlass.position.y = WALL_H - 0.05;
skylightGroup.add(skyGlass);

const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
const escapeRope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.2, 10), ropeMat);
escapeRope.position.y = WALL_H - 2.1;
skylightGroup.add(escapeRope);
// Knots on rope
for (let ky = 1.6; ky <= 4.4; ky += 0.7) {
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), ropeMat);
  knot.position.y = ky;
  skylightGroup.add(knot);
}

const moonSpot = new THREE.SpotLight(0x7dd3fc, 18, 12, Math.PI / 5, 0.5, 1);
moonSpot.position.set(SKYLIGHT.x, WALL_H - 0.2, SKYLIGHT.z);
moonSpot.target.position.set(SKYLIGHT.x, 0, SKYLIGHT.z);
scene.add(moonSpot, moonSpot.target);

const moonCone = new THREE.Mesh(
  new THREE.ConeGeometry(2.1, WALL_H, 24, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
moonCone.position.set(SKYLIGHT.x, WALL_H / 2, SKYLIGHT.z);
scene.add(moonCone);
scene.add(skylightGroup);

// 3D Museum Rooftop & Stylized 3D Robber (for the Escape Outro)
const rooftopGroup = new THREE.Group();
const roofY = WALL_H + 0.08;
const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
// Rooftop slabs framing the skylight opening at (SKYLIGHT.x, SKYLIGHT.z)
const roofNorth = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.2, 2.2), roofMat);
roofNorth.position.set(0, roofY, -8.9);
const roofSouth = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.2, 14.9), roofMat);
roofSouth.position.set(0, roofY, 2.55);
const roofWest = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.2, 3.0), roofMat);
roofWest.position.set(-12.45, roofY, SKYLIGHT.z);
const roofEast = new THREE.Mesh(new THREE.BoxGeometry(22.1, 0.2, 3.0), roofMat);
roofEast.position.set(2.95, roofY, SKYLIGHT.z);
// Skylight curb on roof
const curbMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.3 });
const curbN = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.25, 0.14), curbMat);
curbN.position.set(SKYLIGHT.x, roofY + 0.12, SKYLIGHT.z - 1.45);
const curbS = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.25, 0.14), curbMat);
curbS.position.set(SKYLIGHT.x, roofY + 0.12, SKYLIGHT.z + 1.45);
// Moonlit sky light on rooftop
const roofMoon = new THREE.DirectionalLight(0x93c5fd, 1.8);
roofMoon.position.set(-12, 16, -12);
rooftopGroup.add(roofNorth, roofSouth, roofWest, roofEast, curbN, curbS, roofMoon);
// Starry sky dots above rooftop
const starGeo = new THREE.BufferGeometry();
const starPts = [];
for (let i = 0; i < 160; i++) {
  starPts.push((Math.random() - 0.5) * 60, 12 + Math.random() * 14, (Math.random() - 0.5) * 60);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.16 }));
rooftopGroup.add(stars);
scene.add(rooftopGroup);

// Stylized 3D Robber (Beanie, Domino Mask, Striped Sweater, Empty "$" Bag)
const rooftopRobber = new THREE.Group();
const rStripeMat = new THREE.MeshStandardMaterial({ map: createStripeTexture(), roughness: 0.7 });
const rDarkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
const rSkinMat = new THREE.MeshStandardMaterial({ color: 0xf3c6a5, roughness: 0.6 });
const rBagMat = new THREE.MeshStandardMaterial({ map: createBagTexture(), roughness: 0.85 });

const rTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.65, 14), rStripeMat);
rTorso.position.y = 0.95;
const rHeadGroup = new THREE.Group();
rHeadGroup.position.y = 1.48;
const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), rSkinMat);
const rBeanie = new THREE.Mesh(
  new THREE.SphereGeometry(0.23, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
  rDarkMat
);
rBeanie.position.y = 0.03;
const rMask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.16), rDarkMat);
rMask.position.set(0, 0.02, 0.14);
const rEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
rEyeL.position.set(-0.075, 0.02, 0.22);
const rEyeR = rEyeL.clone();
rEyeR.position.x = 0.075;
rHeadGroup.add(rHead, rBeanie, rMask, rEyeL, rEyeR);

const rArmL = new THREE.Group();
rArmL.position.set(-0.29, 1.22, 0);
const rArmLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.52, 10), rStripeMat);
rArmLMesh.position.y = -0.22;
rArmL.add(rArmLMesh);

const rArmR = new THREE.Group();
rArmR.position.set(0.29, 1.22, 0);
const rArmRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.52, 10), rStripeMat);
rArmRMesh.position.y = -0.22;
rArmR.add(rArmRMesh);

const rLegL = new THREE.Group();
rLegL.position.set(-0.11, 0.62, 0);
const rLegLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.58, 10), rDarkMat);
rLegLMesh.position.y = -0.29;
rLegL.add(rLegLMesh);

const rLegR = new THREE.Group();
rLegR.position.set(0.11, 0.62, 0);
const rLegRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.58, 10), rDarkMat);
rLegRMesh.position.y = -0.29;
rLegR.add(rLegRMesh);

const rEmptyBag = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), rBagMat);
rEmptyBag.scale.set(0.75, 1.15, 0.45);
rEmptyBag.position.set(-0.22, 0.95, -0.2);

rooftopRobber.add(rTorso, rHeadGroup, rArmL, rArmR, rLegL, rLegR, rEmptyBag);
rooftopRobber.visible = false;
scene.add(rooftopRobber);

// Tall Sight-Blocking Exhibits + Velvet Stanchions
const marbleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.1 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x93c5fd,
  transparent: true,
  opacity: 0.24,
  roughness: 0.1,
  metalness: 0.1,
});
const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });

EXHIBITS.forEach((ex, idx) => {
  const g = new THREE.Group();
  g.position.set(ex.x, 0, ex.z);

  const base = new THREE.Mesh(new THREE.BoxGeometry(ex.w, 1.15, ex.d), marbleMat);
  base.position.y = 0.575;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(ex.w - 0.2, 1.35, ex.d - 0.2), glassMat);
  glass.position.y = 1.825;
  g.add(glass);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(ex.w - 0.1, 0.12, ex.d - 0.1), marbleMat);
  cap.position.y = 2.55;
  g.add(cap);

  // Artifact inside each exhibit
  let artifact;
  if (idx === 0) {
    artifact = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), goldMat);
  } else if (idx === 1) {
    artifact = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.38, 1.0, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
    );
  } else {
    artifact = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.95, 6),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
    );
  }
  artifact.position.y = 1.7;
  g.add(artifact);

  // Warm exhibit spotlight
  const spot = new THREE.SpotLight(0xfef3c7, 10, 8, Math.PI / 4, 0.6, 1.2);
  spot.position.set(ex.x, WALL_H - 0.2, ex.z);
  spot.target.position.set(ex.x, 1.5, ex.z);
  scene.add(spot, spot.target);

  scene.add(g);
});

// Objective 1: Stolen Painting Frame (North Wall)
const paintingFrameGroup = new THREE.Group();
paintingFrameGroup.position.set(-4.5, 2.2, -9.9);
const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.65, 0.14), goldMat);
const emptyBacking = new THREE.Mesh(
  new THREE.PlaneGeometry(1.85, 1.3),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
);
emptyBacking.position.z = 0.08;
const returnedPaintingMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.85, 1.3),
  new THREE.MeshStandardMaterial({ map: createPaintingTexture(0) })
);
returnedPaintingMesh.position.z = 0.09;
returnedPaintingMesh.visible = false;
paintingFrameGroup.add(outerFrame, emptyBacking, returnedPaintingMesh);
scene.add(paintingFrameGroup);

// Objective 2: Vase Pedestal
const vasePedestalGroup = new THREE.Group();
vasePedestalGroup.position.set(-7.0, 0, -0.5);
const vasePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.15, 16), marbleMat);
vasePillar.position.y = 0.575;
vasePedestalGroup.add(vasePillar);

// Sculpted Porcelain Amphora Vase (LatheGeometry)
const vasePts = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(0.18, 0.0),
  new THREE.Vector2(0.14, 0.12),
  new THREE.Vector2(0.30, 0.35),
  new THREE.Vector2(0.28, 0.55),
  new THREE.Vector2(0.13, 0.72),
  new THREE.Vector2(0.18, 0.85),
  new THREE.Vector2(0.15, 0.85),
];
const vaseGeo = new THREE.LatheGeometry(vasePts, 20);
const vaseMat = new THREE.MeshPhysicalMaterial({
  color: 0x0284c7,
  roughness: 0.15,
  metalness: 0.15,
  clearcoat: 1.0,
});
const returnedVaseMesh = new THREE.Mesh(vaseGeo, vaseMat);
returnedVaseMesh.position.y = 1.15;
returnedVaseMesh.visible = false;
vasePedestalGroup.add(returnedVaseMesh);
scene.add(vasePedestalGroup);

// Objective 3: Security Camera & Junction Box
const camJunction = new THREE.Mesh(
  new THREE.BoxGeometry(0.55, 0.7, 0.18),
  new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
);
camJunction.position.set(10.5, 1.5, -9.9);
scene.add(camJunction);

const camLed = new THREE.Mesh(
  new THREE.SphereGeometry(0.06, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0x475569 })
);
camLed.position.set(10.5, 1.65, -9.79);
scene.add(camLed);

const cctvPivot = new THREE.Group();
cctvPivot.position.set(CAM_POS.x, CAM_POS.y, CAM_POS.z);
const cctvBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.32, 0.28, 0.65),
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.3 })
);
const cctvLens = new THREE.Mesh(
  new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14),
  new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.9, roughness: 0.1 })
);
cctvLens.rotation.x = Math.PI / 2;
cctvLens.position.z = 0.34;
const cctvStatusLed = new THREE.Mesh(
  new THREE.SphereGeometry(0.04, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0x334155 })
);
cctvStatusLed.position.set(0.1, 0.12, 0.28);
cctvPivot.add(cctvBody, cctvLens, cctvStatusLed);
scene.add(cctvPivot);

// Camera Red Detection Cone + Floor Spotlight
const camConeMesh = new THREE.Mesh(
  new THREE.ConeGeometry(4.8, 16, 24, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
camConeMesh.rotation.x = -Math.PI / 2;
camConeMesh.position.z = 8.0;
camConeMesh.visible = false;
cctvPivot.add(camConeMesh);

const camSpot = new THREE.SpotLight(0xf43f5e, 0, 20, 0.36, 0.45, 1);
camSpot.position.set(0, 0, 0.3);
camSpot.target.position.set(0, -3.9, 12);
cctvPivot.add(camSpot, camSpot.target);

// Objective 4: Natural Sparkling Diamond Display
const diamondPedestalGroup = new THREE.Group();
diamondPedestalGroup.position.set(8.5, 0, 0.0);
const dBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 1.1), marbleMat);
dBase.position.y = 0.625;
const dCushion = new THREE.Mesh(
  new THREE.BoxGeometry(0.65, 0.12, 0.65),
  new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 })
);
dCushion.position.y = 1.3;
const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), glassMat);
dGlass.position.y = 1.75;
diamondPedestalGroup.add(dBase, dCushion, dGlass);

// Faceted Brilliant-Cut Diamond Mesh
const diamondGroup = new THREE.Group();
diamondGroup.position.y = 1.58;
const dCrown = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.26, 0.12, 8),
  new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.02,
    metalness: 0.1,
    transmission: 0.6,
    clearcoat: 1.0,
    flatShading: true,
  })
);
const dPavilion = new THREE.Mesh(
  new THREE.ConeGeometry(0.26, 0.28, 8),
  dCrown.material
);
dPavilion.rotation.x = Math.PI;
dPavilion.position.y = -0.20;
const dLight = new THREE.PointLight(0x7dd3fc, 3.5, 4.5);
diamondGroup.add(dCrown, dPavilion, dLight);
diamondGroup.visible = false;
diamondPedestalGroup.add(diamondGroup);
scene.add(diamondPedestalGroup);

// Objective 5: Laser Control Panel & Laser Grid
const laserPanelGroup = new THREE.Group();
laserPanelGroup.position.set(8.5, 0, 6.0);
const lpStand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.25, 0.6), marbleMat);
lpStand.position.y = 0.625;
const lpBtn = new THREE.Mesh(
  new THREE.BoxGeometry(0.35, 0.12, 0.25),
  new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.6 })
);
lpBtn.position.set(0, 1.28, 0);
laserPanelGroup.add(lpStand, lpBtn);
scene.add(laserPanelGroup);

const laserBeamGroup = new THREE.Group();
const laserMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
const laserGlowMat = new THREE.MeshBasicMaterial({
  color: 0xf43f5e,
  transparent: true,
  opacity: 0.35,
});
LASERS.forEach((l) => {
  const len = Math.hypot(l.x2 - l.x1, l.z2 - l.z1);
  const cx = (l.x1 + l.x2) / 2;
  const cz = (l.z1 + l.z2) / 2;
  for (const ly of [0.65, 1.25, 1.85, 2.45]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 8), laserMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(cx, ly, cz);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, len, 8), laserGlowMat);
    glow.rotation.x = Math.PI / 2;
    glow.position.set(cx, ly, cz);
    laserBeamGroup.add(beam, glow);
  }
});
laserBeamGroup.visible = false;
scene.add(laserBeamGroup);

// Objective 6: Museum Double Door & Guard
const doorGroup = new THREE.Group();
doorGroup.position.set(0, 0, ROOM_D / 2);
const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.55 });
const leftDoorPivot = new THREE.Group();
leftDoorPivot.position.set(-1.4, 0, 0);
const leftDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.38, 3.6, 0.16), doorWoodMat);
leftDoorMesh.position.set(0.69, 1.8, 0);
const leftHandle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), goldMat);
leftHandle.position.set(1.22, 1.5, -0.12);
leftDoorPivot.add(leftDoorMesh, leftHandle);

const rightDoorPivot = new THREE.Group();
rightDoorPivot.position.set(1.4, 0, 0);
const rightDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.38, 3.6, 0.16), doorWoodMat);
rightDoorMesh.position.set(-0.69, 1.8, 0);
const rightHandle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), goldMat);
rightHandle.position.set(-1.22, 1.5, -0.12);
rightDoorPivot.add(rightDoorMesh, rightHandle);

doorGroup.add(leftDoorPivot, rightDoorPivot);
scene.add(doorGroup);

// Guard & Flashlight outside doorway
const guardGroup = new THREE.Group();
guardGroup.position.set(0, 0, 12.2);
const guardBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.32, 0.38, 1.5, 12),
  new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 })
);
guardBody.position.y = 0.85;
const guardHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 12, 12),
  new THREE.MeshStandardMaterial({ color: 0xf3c6a5 })
);
guardHead.position.y = 1.78;
guardGroup.add(guardBody, guardHead);

const guardSpot = new THREE.SpotLight(0xfef08a, 24, 16, 0.3, 0.5, 1);
guardSpot.position.set(0, 1.35, -0.35);
guardSpot.target.position.set(0, 0.2, -10);
const guardBeam = new THREE.Mesh(
  new THREE.ConeGeometry(2.2, 10, 20, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
guardBeam.rotation.x = Math.PI / 2;
guardBeam.position.set(0, 1.25, -5.2);
guardGroup.add(guardSpot, guardSpot.target, guardBeam);
guardGroup.visible = false;
scene.add(guardGroup);

// First-Person Robber Viewmodel (Hands + "$" Loot Bag + Held Item)
const viewModel = new THREE.Group();
camera.add(viewModel);

const stripeMat = new THREE.MeshStandardMaterial({ map: createStripeTexture(), roughness: 0.7 });
const gloveMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });

// Left Arm + "$" Loot Bag
const leftArm = new THREE.Group();
leftArm.position.set(-0.38, -0.32, -0.52);
const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.42, 12), stripeMat);
lSleeve.rotation.x = Math.PI / 2.6;
const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), gloveMat);
lGlove.position.set(0.02, 0.05, -0.18);
const lootBagMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 14, 14),
  new THREE.MeshStandardMaterial({ map: createBagTexture(), roughness: 0.85 })
);
lootBagMesh.scale.set(0.95, 1.15, 0.9);
lootBagMesh.position.set(-0.08, -0.04, -0.22);
leftArm.add(lSleeve, lGlove, lootBagMesh);
viewModel.add(leftArm);

// Right Arm + Held Treasure
const rightArm = new THREE.Group();
rightArm.position.set(0.38, -0.32, -0.52);
const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.42, 12), stripeMat);
rSleeve.rotation.x = Math.PI / 2.6;
const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), gloveMat);
rGlove.position.set(-0.02, 0.05, -0.18);
rightArm.add(rSleeve, rGlove);

// Held items in right hand
const heldPainting = new THREE.Mesh(
  new THREE.BoxGeometry(0.22, 0.16, 0.02),
  new THREE.MeshStandardMaterial({ map: createPaintingTexture(0) })
);
heldPainting.position.set(-0.04, 0.12, -0.26);

const heldVase = new THREE.Mesh(vaseGeo, vaseMat);
heldVase.scale.set(0.32, 0.32, 0.32);
heldVase.position.set(-0.03, 0.04, -0.24);

const heldDiamond = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.085, 0),
  dCrown.material
);
heldDiamond.position.set(-0.03, 0.10, -0.24);

rightArm.add(heldPainting, heldVase, heldDiamond);
viewModel.add(rightArm);

// Glowing 3D Directional Floor Arrows + Target Beacon
const arrowGroup = new THREE.Group();
scene.add(arrowGroup);
const floorArrows = [];
const arrowShape = new THREE.Shape();
arrowShape.moveTo(0, 0.42);
arrowShape.lineTo(0.34, -0.18);
arrowShape.lineTo(0.14, -0.18);
arrowShape.lineTo(0, 0.08);
arrowShape.lineTo(-0.14, -0.18);
arrowShape.lineTo(-0.34, -0.18);
arrowShape.closePath();

const arrowGeo = new THREE.ShapeGeometry(arrowShape);
for (let i = 0; i < 12; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(arrowGeo, mat);
  mesh.rotation.x = -Math.PI / 2;
  arrowGroup.add(mesh);
  floorArrows.push(mesh);
}

// Floating Objective Beacon Arrow above target
const targetBeacon = new THREE.Mesh(
  new THREE.ConeGeometry(0.32, 0.65, 4),
  new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: false })
);
targetBeacon.rotation.x = Math.PI;
scene.add(targetBeacon);

// 3D Reality Fracture Cracks in the air (7 rifts that heal one by one)
const fractureRifts = [];
const riftCoords = [
  [-6.5, 2.6, -7.5],
  [-5.2, 2.2, -3.5],
  [5.0, 2.7, -6.5],
  [6.5, 2.3, -1.0],
  [5.5, 2.4, 4.5],
  [0.5, 2.5, 6.5],
  [-8.0, 2.8, -5.0],
];
riftCoords.forEach(([rx, ry, rz]) => {
  const pts = [
    new THREE.Vector3(-0.4, -0.7, 0),
    new THREE.Vector3(0.15, -0.2, 0.1),
    new THREE.Vector3(-0.1, 0.3, -0.1),
    new THREE.Vector3(0.35, 0.85, 0.05),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(
    geo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
  );
  line.position.set(rx, ry, rz);
  scene.add(line);
  fractureRifts.push(line);
});

// Input & Pointer Lock
const keys = {};
let isPointerLocked = false;

canvas.addEventListener('click', () => {
  if (game.state === 'playing' && document.pointerLockElement !== canvas) {
    try {
      const p = canvas.requestPointerLock?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }
});

document.addEventListener('pointerlockchange', () => {
  isPointerLocked = document.pointerLockElement === canvas;
});

window.addEventListener('mousemove', (e) => {
  if (!isPointerLocked || game.state !== 'playing') return;
  game.yaw -= e.movementX * 0.0024;
  game.pitch = Math.max(-0.55, Math.min(0.65, game.pitch - e.movementY * 0.002));
});

let mouseDown = false;
window.addEventListener('mousedown', (e) => {
  if (e.button === 0 && game.state === 'playing') mouseDown = true;
});
window.addEventListener('mouseup', () => {
  mouseDown = false;
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR' && (game.state === 'playing' || game.state === 'fail' || game.state === 'win')) {
    startSequence();
  }
  if (e.code === 'KeyM') {
    const muted = sound.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
  }
  if ((e.code === 'Enter' || e.code === 'Space') && game.state === 'title') {
    e.preventDefault();
    startSequence();
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

document.getElementById('btn-start').addEventListener('click', startSequence);
document.getElementById('btn-retry').addEventListener('click', startSequence);
document.getElementById('btn-play-again').addEventListener('click', startSequence);
muteBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

// Game State
const game = {
  state: 'title',
  timeLeft: 60.0,
  elapsed: 0,
  stepIndex: 0,
  holdProgress: 0,
  suspicion: 0,
  nearMisses: 0,
  wasInDanger: false,
  cameraOn: false,
  cameraAngle: Math.PI * 0.72,
  lasersOn: false,
  guardActive: false,
  guardCloser: false,
  guardZ: 12.2,
  guardAngle: -Math.PI / 2,
  doorLocked: false,
  doorRattleTimer: 0,
  fractureTimer: 2.4,
  lastTickSec: 60,
  stepSoundTimer: 0,
  dialogueTimer: 0,
  dialogueQueue: [],
  x: SKYLIGHT.x,
  z: SKYLIGHT.z + 1.0,
  yaw: -Math.PI * 0.72, // Facing toward painting/room
  pitch: -0.05,
  bobPhase: 0,
  robberAnimState: 'idle',
  escapeTimer: 0,
};

function resetGameState() {
  game.timeLeft = 60.0;
  game.elapsed = 0;
  game.stepIndex = 0;
  game.holdProgress = 0;
  game.suspicion = 0;
  game.nearMisses = 0;
  game.wasInDanger = false;
  game.cameraOn = false;
  game.lasersOn = false;
  game.guardActive = false;
  game.guardCloser = false;
  game.guardZ = 12.2;
  game.doorLocked = false;
  game.doorRattleTimer = 0;
  game.fractureTimer = 2.4;
  game.lastTickSec = 60;
  game.stepSoundTimer = 0;
  game.dialogueTimer = 0;
  game.dialogueQueue = [];
  game.x = SKYLIGHT.x;
  game.z = SKYLIGHT.z + 1.0;
  game.yaw = -Math.PI * 0.75;
  game.pitch = -0.05;
  game.bobPhase = 0;

  // Reset 3D prop states
  returnedPaintingMesh.visible = false;
  returnedVaseMesh.visible = false;
  diamondGroup.visible = false;
  camConeMesh.visible = false;
  camSpot.intensity = 0;
  camLed.material.color.setHex(0x475569);
  cctvStatusLed.material.color.setHex(0x334155);
  laserBeamGroup.visible = false;
  guardGroup.visible = false;
  leftDoorPivot.rotation.y = 0.28;
  rightDoorPivot.rotation.y = -0.28;
  fractureRifts.forEach((r) => (r.visible = true));
  rooftopRobber.visible = false;
  rArmL.rotation.set(0, 0, 0);
  rArmR.rotation.set(0, 0, 0);
  rLegL.rotation.set(0, 0, 0);
  rLegR.rotation.set(0, 0, 0);
  rHeadGroup.rotation.set(0, 0, 0);
  viewModel.visible = true;
  game.escapeTimer = 0;

  Object.values(bagIcons).forEach((el) => el.classList.remove('returned'));
  watchBezel.classList.remove('urgent');
  watchTimerEl.classList.remove('critical');
  suspicionHud.classList.add('hidden');
  dialogueFeed.classList.add('hidden');
  updateWatchHud();
}

const debugErrorEl = document.getElementById('debug-error');
function reportError(msg) {
  if (debugErrorEl) {
    debugErrorEl.style.display = 'block';
    debugErrorEl.textContent = String(msg);
  }
  console.error(msg);
}
window.addEventListener('error', (e) => reportError(e.message || e.error));
window.addEventListener('unhandledrejection', (e) => reportError(e.reason));

function startSequence() {
  try {
    try { sound.init(); } catch (_) {}
    resetGameState();
    screenTitle.classList.add('hidden');
    screenFail.classList.add('hidden');
    screenWin.classList.add('hidden');

    game.state = 'fracture';
    screenFracture.classList.remove('hidden');
    topLeftHud.classList.remove('hidden');
    controlsHud.classList.remove('hidden');
    robberHud.classList.remove('hidden');
    crosshairHud.classList.remove('hidden');
    try { sound.playFracture(); } catch (_) {}
  } catch (err) {
    reportError(err?.stack || err?.message || err);
  }
}

function queueDialogue(speaker, text, duration = 3.0, delay = 0) {
  game.dialogueQueue.push({ speaker, text, duration, delay });
}

function showDialogueNow(speaker, text, duration = 3.0) {
  dialogueFeed.classList.remove('hidden', 'speaker-partner', 'speaker-watch', 'speaker-guard');
  if (speaker === 'EARPIECE') dialogueFeed.classList.add('speaker-partner');
  else if (speaker === 'CHRONO-WATCH') dialogueFeed.classList.add('speaker-watch');
  else if (speaker === 'GUARD') dialogueFeed.classList.add('speaker-guard');
  dialogueSpeaker.textContent = speaker;
  dialogueText.textContent = text;
  game.dialogueTimer = duration;
}

function updateWatchHud() {
  const step = STEPS[Math.min(game.stepIndex, STEPS.length - 1)];
  watchDirectiveEl.textContent = step.directive;
  const remainingFractures = Math.max(0, STEPS.length - game.stepIndex);
  fractureCountEl.textContent = `FRACTURES: ${remainingFractures}`;
  watchTimerEl.textContent = game.timeLeft.toFixed(1).padStart(4, '0');
}

function triggerFail(eyebrow, title, reason) {
  game.state = 'fail';
  document.exitPointerLock?.();
  sound.playBusted();
  suspicionHud.classList.add('hidden');
  crosshairHud.classList.add('hidden');
  dirIndicator.classList.add('hidden');
  failEyebrow.textContent = eyebrow;
  failTitle.textContent = title;
  failReason.textContent = reason;
  screenFail.classList.remove('hidden');
}

function triggerWin() {
  game.state = 'win';
  document.exitPointerLock?.();
  sound.playWin();
  suspicionHud.classList.add('hidden');
  crosshairHud.classList.add('hidden');
  dirIndicator.classList.add('hidden');
  dialogueFeed.classList.add('hidden');
  statTimeEl.textContent = `${game.timeLeft.toFixed(1)}s`;
  statAlertsEl.textContent = `${game.nearMisses}`;
  screenWin.classList.remove('hidden');
}

// 2D XZ Collision & Raycasting Helpers
function resolveCircleRectXZ(cx, cz, cr, rx, rz, rw, rd) {
  const halfW = rw / 2;
  const halfD = rd / 2;
  const closestX = Math.max(rx - halfW, Math.min(cx, rx + halfW));
  const closestZ = Math.max(rz - halfD, Math.min(cz, rz + halfD));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const d2 = dx * dx + dz * dz;
  if (d2 < cr * cr) {
    const d = Math.sqrt(d2) || 0.001;
    const overlap = cr - d;
    return [cx + (dx / d) * overlap, cz + (dz / d) * overlap];
  }
  return [cx, cz];
}

function pointToSegmentDistXZ(px, pz, x1, z1, x2, z2) {
  const l2 = (x2 - x1) ** 2 + (z2 - z1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, pz - z1);
  let t = ((px - x1) * (x2 - x1) + (pz - z1) * (z2 - z1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), pz - (z1 + t * (z2 - z1)));
}

function raySegmentIntersectXZ(ox, oz, dx, dz, x1, z1, x2, z2) {
  const rxs = dx * (z2 - z1) - dz * (x2 - x1);
  if (Math.abs(rxs) < 1e-8) return null;
  const qpx = x1 - ox;
  const qpz = z1 - oz;
  const t = (qpx * (z2 - z1) - qpz * (x2 - x1)) / rxs;
  const u = (qpx * dz - qpz * dx) / rxs;
  if (t >= 0 && u >= 0 && u <= 1) return t;
  return null;
}

function getSightOccludersXZ() {
  const segs = [];
  for (const ex of EXHIBITS) {
    const hw = ex.w / 2;
    const hd = ex.d / 2;
    segs.push([ex.x - hw, ex.z - hd, ex.x + hw, ex.z - hd]);
    segs.push([ex.x + hw, ex.z - hd, ex.x + hw, ex.z + hd]);
    segs.push([ex.x + hw, ex.z + hd, ex.x - hw, ex.z + hd]);
    segs.push([ex.x - hw, ex.z + hd, ex.x - hw, ex.z - hd]);
  }
  if (game.doorLocked) {
    segs.push([-1.4, ROOM_D / 2, 1.4, ROOM_D / 2]);
  }
  return segs;
}

function isPointInConeXZ(px, pz, ox, oz, centerAngle, halfAngle, maxDist, segs) {
  const d = Math.hypot(px - ox, pz - oz);
  if (d > maxDist) return false;
  const angToP = Math.atan2(pz - oz, px - ox);
  let diff = angToP - centerAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > halfAngle) return false;
  const dx = Math.cos(angToP);
  const dz = Math.sin(angToP);
  for (const s of segs) {
    const t = raySegmentIntersectXZ(ox, oz, dx, dz, s[0], s[1], s[2], s[3]);
    if (t !== null && t < d - 0.25) return false;
  }
  return true;
}

// Compute smart waypoint path around central exhibits & lasers for 3D arrows
function getPathWaypoints(px, pz, tx, tz) {
  const pts = [{ x: px, z: pz }];
  // If lasers are on and player is on one side of x=-0.5 and target on the other, route south around Exhibit B (z > 4.6)
  if (game.lasersOn && ((px > -0.2 && tx < -0.8) || (px < -0.8 && tx > -0.2))) {
    if (pz < 4.8 || tz < 4.8) {
      pts.push({ x: px > 0 ? 4.5 : -4.5, z: 5.5 });
      pts.push({ x: tx > 0 ? 4.5 : -4.5, z: 5.5 });
    }
  }
  pts.push({ x: tx, z: tz });
  return pts;
}

function updateDirectionalArrows(dt) {
  const step = STEPS[game.stepIndex];
  if (!step || game.state !== 'playing') {
    arrowGroup.visible = false;
    targetBeacon.visible = false;
    dirIndicator.classList.add('hidden');
    return;
  }
  arrowGroup.visible = true;
  targetBeacon.visible = true;

  // Bobbing target beacon
  targetBeacon.position.set(step.x, 2.3 + Math.sin(game.elapsed * 5) * 0.22, step.z);
  targetBeacon.rotation.y += dt * 2.5;

  // Floor chevron arrows along path
  const waypoints = getPathWaypoints(game.x, game.z, step.x, step.z);
  const sampled = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    const count = Math.max(1, Math.floor(segLen / 1.65));
    const ang = Math.atan2(b.x - a.x, b.z - a.z);
    for (let k = 1; k <= count; k++) {
      const f = (k - ((game.elapsed * 1.8) % 1) * 0.5) / count;
      if (f > 0.08 && f < 0.96) {
        sampled.push({
          x: a.x + (b.x - a.x) * f,
          z: a.z + (b.z - a.z) * f,
          ang,
        });
      }
    }
  }

  for (let i = 0; i < floorArrows.length; i++) {
    const m = floorArrows[i];
    if (i < sampled.length) {
      m.visible = true;
      m.position.set(sampled[i].x, 0.06, sampled[i].z);
      m.rotation.z = -sampled[i].ang + Math.PI;
      const pulse = 0.45 + 0.45 * Math.sin(game.elapsed * 6 - i * 0.6);
      m.material.opacity = pulse;
      m.material.color.setHex(step.id === 'escape' ? 0x34d399 : 0x38bdf8);
    } else {
      m.visible = false;
    }
  }

  // Off-screen HUD directional arrow
  const nextWp = waypoints[1] || waypoints[0];
  const fwdX = -Math.sin(game.yaw);
  const fwdZ = -Math.cos(game.yaw);
  const rightX = Math.cos(game.yaw);
  const rightZ = -Math.sin(game.yaw);
  const toX = nextWp.x - game.x;
  const toZ = nextWp.z - game.z;
  const dotFwd = toX * fwdX + toZ * fwdZ;
  const dotRight = toX * rightX + toZ * rightZ;

  if (dotFwd < 0.35 * Math.hypot(toX, toZ)) {
    dirIndicator.classList.remove('hidden', 'left', 'right');
    if (dotRight >= 0) {
      dirIndicator.classList.add('right');
      dirArrow.textContent = '▶';
      dirLabel.textContent = 'TURN RIGHT';
    } else {
      dirIndicator.classList.add('left');
      dirArrow.textContent = '◀';
      dirLabel.textContent = 'TURN LEFT';
    }
  } else {
    dirIndicator.classList.add('hidden');
  }
}

function completeCurrentStep() {
  const step = STEPS[game.stepIndex];
  game.holdProgress = 0;

  if (game.stepIndex < fractureRifts.length) {
    fractureRifts[game.stepIndex].visible = false;
  }

  if (step.id === 'painting') {
    returnedPaintingMesh.visible = true;
    bagIcons.painting.classList.add('returned');
    sound.playItemReturn();
  } else if (step.id === 'vase') {
    returnedVaseMesh.visible = true;
    bagIcons.vase.classList.add('returned');
    sound.playItemReturn();
    showDialogueNow('CHRONO-WATCH', '“Two corrections complete.”', 2.6);
  } else if (step.id === 'camera') {
    game.cameraOn = true;
    camConeMesh.visible = true;
    camSpot.intensity = 32;
    camLed.material.color.setHex(0xf43f5e);
    cctvStatusLed.material.color.setHex(0xf43f5e);
    sound.playCameraOn();
    showDialogueNow('EARPIECE', '“Why are you turning the cameras BACK ON?”', 3.4);
  } else if (step.id === 'diamond') {
    diamondGroup.visible = true;
    bagIcons.diamond.classList.add('returned');
    sound.playItemReturn();
    game.guardActive = true;
    guardGroup.visible = true;
    showDialogueNow('CHRONO-WATCH', '“THEFT REVERSED. ENTRY DAMAGE REMAINS.”', 3.2);
  } else if (step.id === 'lasers') {
    game.lasersOn = true;
    laserBeamGroup.visible = true;
    game.guardCloser = true;
    sound.playLasersOn();
    showDialogueNow('EARPIECE', '“You’re rebuilding your own trap!”', 3.0);
  } else if (step.id === 'door') {
    game.doorLocked = true;
    leftDoorPivot.rotation.y = 0;
    rightDoorPivot.rotation.y = 0;
    guardSpot.intensity = 0;
    guardBeam.visible = false;
    game.doorRattleTimer = 1.6;
    sound.playDoorLock();
    showDialogueNow('GUARD', '“Who’s in there?”', 2.2);
    queueDialogue('CHRONO-WATCH', '“LEAVE THE WAY YOU CAME.”', 3.5, 2.2);
  } else if (step.id === 'escape') {
    game.stepIndex++;
    updateWatchHud();
    startEscapeOutro();
    return;
  }

  game.stepIndex++;
  if (game.stepIndex === 3) {
    game.guardActive = true;
    guardGroup.visible = true;
  }
  updateWatchHud();
}

function updateViewModel(dt, moving, sprinting) {
  const stepId = STEPS[game.stepIndex]?.id;
  heldPainting.visible = stepId === 'painting';
  heldVase.visible = stepId === 'vase';
  heldDiamond.visible = stepId === 'diamond';
  lootBagMesh.visible = game.stepIndex < 4;

  if (moving) {
    game.bobPhase += dt * (sprinting ? 13 : 8.5);
  } else {
    game.bobPhase += dt * 2.0;
  }
  const bobY = moving ? Math.sin(game.bobPhase * 2) * 0.025 : Math.sin(game.bobPhase) * 0.008;
  const bobX = moving ? Math.cos(game.bobPhase) * 0.02 : 0;

  leftArm.position.set(-0.38 + bobX, -0.32 + bobY, -0.52);
  const reachZ = game.holdProgress > 0 ? -0.14 : 0;
  rightArm.position.set(0.38 - bobX, -0.32 + bobY, -0.52 + reachZ);
  heldDiamond.rotation.y += dt * 2.2;
}

function startEscapeOutro() {
  game.state = 'escaping';
  game.escapeTimer = 0;
  document.exitPointerLock?.();
  viewModel.visible = false;
  arrowGroup.visible = false;
  targetBeacon.visible = false;
  crosshairHud.classList.add('hidden');
  dirIndicator.classList.add('hidden');
  suspicionHud.classList.add('hidden');
  topLeftHud.classList.add('hidden');
  controlsHud.classList.add('hidden');
  robberHud.classList.add('hidden');

  rooftopRobber.visible = true;
  rooftopRobber.position.set(SKYLIGHT.x, 1.8, SKYLIGHT.z);
  rooftopRobber.rotation.set(0, 0.4, 0);

  showDialogueNow('CHRONO-WATCH', '“NOTHING STOLEN. NOTHING LOST.”', 4.0);
}

function drawMinimap() {
  const mw = minimapCanvas.width;
  const mh = minimapCanvas.height;
  minimapCtx.clearRect(0, 0, mw, mh);

  const sx = mw / ROOM_W;
  const sz = mh / ROOM_D;
  const toMX = (x) => (x + ROOM_W / 2) * sx;
  const toMZ = (z) => (z + ROOM_D / 2) * sz;

  // Floor & border
  minimapCtx.fillStyle = '#0f172a';
  minimapCtx.fillRect(0, 0, mw, mh);

  // Skylight
  minimapCtx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  minimapCtx.fillRect(toMX(SKYLIGHT.x - 1.4), toMZ(SKYLIGHT.z - 1.4), 2.8 * sx, 2.8 * sz);

  // Doorway
  minimapCtx.fillStyle = game.doorLocked ? '#34d399' : '#fbbf24';
  minimapCtx.fillRect(toMX(-1.4), mh - 4, 2.8 * sx, 4);

  // Exhibits
  minimapCtx.fillStyle = '#334155';
  minimapCtx.strokeStyle = '#64748b';
  minimapCtx.lineWidth = 1;
  for (const ex of EXHIBITS) {
    const rx = toMX(ex.x - ex.w / 2);
    const rz = toMZ(ex.z - ex.d / 2);
    minimapCtx.fillRect(rx, rz, ex.w * sx, ex.d * sz);
    minimapCtx.strokeRect(rx, rz, ex.w * sx, ex.d * sz);
  }

  // Lasers
  if (game.lasersOn) {
    minimapCtx.strokeStyle = '#f43f5e';
    minimapCtx.lineWidth = 2;
    for (const l of LASERS) {
      minimapCtx.beginPath();
      minimapCtx.moveTo(toMX(l.x1), toMZ(l.z1));
      minimapCtx.lineTo(toMX(l.x2), toMZ(l.z2));
      minimapCtx.stroke();
    }
  }

  // Camera Cone
  if (game.cameraOn) {
    minimapCtx.fillStyle = 'rgba(244, 63, 94, 0.28)';
    minimapCtx.beginPath();
    minimapCtx.moveTo(toMX(CAM_POS.x), toMZ(CAM_POS.z));
    minimapCtx.arc(
      toMX(CAM_POS.x),
      toMZ(CAM_POS.z),
      15.5 * sx,
      game.cameraAngle - 0.32,
      game.cameraAngle + 0.32
    );
    minimapCtx.closePath();
    minimapCtx.fill();
  }

  // Guard Flashlight Cone
  if (game.guardActive && !game.doorLocked) {
    minimapCtx.fillStyle = 'rgba(253, 224, 71, 0.32)';
    minimapCtx.beginPath();
    minimapCtx.moveTo(toMX(0), toMZ(game.guardZ));
    minimapCtx.arc(
      toMX(0),
      toMZ(game.guardZ),
      9.5 * sx,
      game.guardAngle - 0.28,
      game.guardAngle + 0.28
    );
    minimapCtx.closePath();
    minimapCtx.fill();
  }

  // Active Objective Pulse
  const step = STEPS[game.stepIndex];
  if (step) {
    const pulse = 4 + Math.sin(game.elapsed * 7) * 1.5;
    minimapCtx.fillStyle = '#fbbf24';
    minimapCtx.beginPath();
    minimapCtx.arc(toMX(step.x), toMZ(step.z), pulse, 0, Math.PI * 2);
    minimapCtx.fill();
  }

  // Player Arrow (triangle pointing in yaw direction)
  const px = toMX(game.x);
  const pz = toMZ(game.z);
  const fwdX = -Math.sin(game.yaw);
  const fwdZ = -Math.cos(game.yaw);
  const ang = Math.atan2(fwdZ, fwdX);

  minimapCtx.save();
  minimapCtx.translate(px, pz);
  minimapCtx.rotate(ang);
  minimapCtx.fillStyle = '#38bdf8';
  minimapCtx.beginPath();
  minimapCtx.moveTo(6, 0);
  minimapCtx.lineTo(-4.5, -4);
  minimapCtx.lineTo(-2.5, 0);
  minimapCtx.lineTo(-4.5, 4);
  minimapCtx.closePath();
  minimapCtx.fill();
  minimapCtx.restore();
}

// Main Update
let lastTime = performance.now();

function update(dt) {
  if (game.state === 'fracture') {
    game.fractureTimer -= dt;
    if (game.fractureTimer <= 0) {
      screenFracture.classList.add('hidden');
      game.state = 'playing';
      showDialogueNow('EARPIECE', '“You’re out. What are you waiting for?”', 2.8);
      queueDialogue('CHRONO-WATCH', '“You were never supposed to take these.”', 3.0, 3.0);
    }
    return;
  }

  if (game.state === 'escaping') {
    game.escapeTimer += dt;
    const t = game.escapeTimer;

    if (t < 1.9) {
      // Phase 1: Climb up the rope through the skylight
      const p = t / 1.9;
      const climbY = 1.9 + p * (roofY + 0.1 - 1.9);
      rooftopRobber.position.set(SKYLIGHT.x, climbY, SKYLIGHT.z);
      const climbSwing = Math.sin(t * 14);
      rArmL.rotation.x = -2.4 + climbSwing * 0.55;
      rArmR.rotation.x = -2.4 - climbSwing * 0.55;
      rLegL.rotation.x = climbSwing * 0.45;
      rLegR.rotation.x = -climbSwing * 0.45;
      rHeadGroup.rotation.x = -0.25;

      camera.position.set(SKYLIGHT.x + 3.6, roofY + 2.2, SKYLIGHT.z + 4.0);
      camera.lookAt(SKYLIGHT.x, climbY + 0.9, SKYLIGHT.z);
    } else if (t < 4.3) {
      // Phase 2: Step onto roof & show huge relief!
      const p = Math.min(1, (t - 1.9) / 0.7);
      const stepZ = SKYLIGHT.z + p * 1.9;
      rooftopRobber.position.set(SKYLIGHT.x + p * 0.6, roofY + 0.1, stepZ);
      rooftopRobber.rotation.y = 0.4 * (1 - p);

      if (t < 2.6) {
        // Stepping onto rooftop
        const s = Math.sin((t - 1.9) * 10);
        rLegL.rotation.x = s * 0.4;
        rLegR.rotation.x = -s * 0.4;
        rArmL.rotation.x = -s * 0.3;
        rArmR.rotation.x = s * 0.3;
      } else {
        // Relief pose: arms raised / sighing up at the starry sky
        const relief = Math.min(1, (t - 2.6) / 0.5);
        const breathe = Math.sin((t - 2.6) * 4.5) * 0.08;
        rLegL.rotation.x = 0;
        rLegR.rotation.x = 0;
        rArmL.rotation.x = -0.35 * relief;
        rArmL.rotation.z = 1.9 * relief + breathe;
        rArmR.rotation.x = -0.35 * relief;
        rArmR.rotation.z = -1.9 * relief - breathe;
        rHeadGroup.rotation.x = -0.35 * relief + breathe * 0.5;
      }

      camera.position.set(SKYLIGHT.x + 2.6, roofY + 1.9, SKYLIGHT.z + 5.2);
      camera.lookAt(rooftopRobber.position.x, roofY + 1.3, rooftopRobber.position.z);
    } else {
      triggerWin();
    }
    return;
  }

  if (game.state !== 'playing') {
    // Gentle camera orbit on title/win screens
    if (game.state === 'title') {
      camera.position.set(Math.sin(performance.now() * 0.0002) * 6, 2.8, 5.5);
      camera.lookAt(0, 1.4, -3);
    }
    return;
  }

  game.elapsed += dt;
  game.timeLeft -= dt;

  // Diamond gentle spin when placed
  if (diamondGroup.visible) {
    diamondGroup.rotation.y += dt * 1.4;
  }

  // Timer ticks
  const secCeil = Math.ceil(game.timeLeft);
  if (secCeil < game.lastTickSec && secCeil > 0) {
    game.lastTickSec = secCeil;
    sound.playTick(secCeil <= 10);
  }
  if (game.timeLeft <= 10) {
    watchBezel.classList.add('urgent');
    watchTimerEl.classList.add('critical');
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    updateWatchHud();
    triggerFail('TIMELINE COLLAPSE', 'ERASED', 'The 60-second window closed before you could undo the heist.');
    return;
  }

  // Dialogue timers
  if (game.dialogueTimer > 0) {
    game.dialogueTimer -= dt;
    if (game.dialogueTimer <= 0) dialogueFeed.classList.add('hidden');
  }
  for (let i = game.dialogueQueue.length - 1; i >= 0; i--) {
    game.dialogueQueue[i].delay -= dt;
    if (game.dialogueQueue[i].delay <= 0) {
      const item = game.dialogueQueue.splice(i, 1)[0];
      showDialogueNow(item.speaker, item.text, item.duration);
    }
  }

  // Arrow-key turning fallback
  if (keys['ArrowLeft']) game.yaw += 2.2 * dt;
  if (keys['ArrowRight']) game.yaw -= 2.2 * dt;

  // Movement relative to yaw
  let fwd = 0;
  let strafe = 0;
  if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
  if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
  if (keys['KeyA']) strafe -= 1;
  if (keys['KeyD']) strafe += 1;

  const moving = fwd !== 0 || strafe !== 0;
  const sprinting = keys['ShiftLeft'] || keys['ShiftRight'];
  const speed = sprinting ? 7.6 : 5.2;

  if (moving) {
    const len = Math.hypot(fwd, strafe);
    fwd /= len;
    strafe /= len;
    const sinY = Math.sin(game.yaw);
    const cosY = Math.cos(game.yaw);
    const vx = (-sinY * fwd + cosY * strafe) * speed;
    const vz = (-cosY * fwd - sinY * strafe) * speed;
    game.x += vx * dt;
    game.z += vz * dt;

    game.stepSoundTimer -= dt;
    if (game.stepSoundTimer <= 0) {
      sound.playStep();
      game.stepSoundTimer = sprinting ? 0.22 : 0.34;
    }
  }

  // Room & Exhibit Collisions
  game.x = Math.max(-ROOM_W / 2 + PLAYER_R, Math.min(ROOM_W / 2 - PLAYER_R, game.x));
  game.z = Math.max(-ROOM_D / 2 + PLAYER_R, Math.min(ROOM_D / 2 - PLAYER_R, game.z));
  for (const ex of EXHIBITS) {
    [game.x, game.z] = resolveCircleRectXZ(game.x, game.z, PLAYER_R, ex.x, ex.z, ex.w, ex.d);
  }

  // Update Camera Transform
  const eyeBob = moving ? Math.sin(game.bobPhase * 2) * 0.045 : 0;
  camera.position.set(game.x, PLAYER_EYE_H + eyeBob, game.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = game.yaw;
  camera.rotation.x = game.pitch;

  // Security Camera Sweep
  if (game.cameraOn) {
    const t = Math.sin(game.elapsed * 0.9);
    const sweepDeg = 148 + t * 26; // Sweeps across upper & center room
    game.cameraAngle = sweepDeg * (Math.PI / 180);
    // Align 3D pivot (pivot +Z points along angle)
    cctvPivot.rotation.y = Math.atan2(Math.cos(game.cameraAngle), Math.sin(game.cameraAngle));
  }

  // Guard Flashlight Sweep
  if (game.guardActive) {
    const targetZ = game.guardCloser ? 10.75 : 12.2;
    game.guardZ += (targetZ - game.guardZ) * Math.min(1, dt * 1.4);
    game.guardAngle = -Math.PI / 2 + Math.sin(game.elapsed * 1.2) * 0.42;
    guardGroup.position.z = game.guardZ;
    guardGroup.rotation.y = -(game.guardAngle + Math.PI / 2);
  }

  if (game.doorRattleTimer > 0) {
    game.doorRattleTimer -= dt;
    const r = Math.sin(game.elapsed * 55) * 0.03;
    leftHandle.position.y = 1.5 + r;
    rightHandle.position.y = 1.5 - r;
  }

  // Laser Grid Collision
  if (game.lasersOn) {
    for (const l of LASERS) {
      if (pointToSegmentDistXZ(game.x, game.z, l.x1, l.z1, l.x2, l.z2) < PLAYER_R - 0.1) {
        triggerFail('SECURITY TRIPPED', 'LASER BREACH', 'You crossed the reactivated laser grid.');
        return;
      }
    }
  }

  // Detection Check
  const segs = getSightOccludersXZ();
  let spottedBy = null;
  if (game.cameraOn) {
    if (isPointInConeXZ(game.x, game.z, CAM_POS.x, CAM_POS.z, game.cameraAngle, 0.32, 16.5, segs)) {
      spottedBy = 'SECURITY CAMERA';
    }
  }
  if (game.guardActive && !game.doorLocked) {
    if (isPointInConeXZ(game.x, game.z, 0, game.guardZ, game.guardAngle, 0.28, 10.0, segs)) {
      spottedBy = 'MUSEUM GUARD';
    }
  }

  if (spottedBy) {
    game.wasInDanger = true;
    game.suspicion += dt * 2.1;
    suspicionHud.classList.remove('hidden');
    suspicionFill.style.width = `${Math.min(100, game.suspicion * 100)}%`;
    if (Math.random() < 0.25) sound.playAlertTick();
    if (game.suspicion >= 1) {
      triggerFail('COVER BLOWN', 'SPOTTED!', `Caught by the ${spottedBy.toLowerCase()}.`);
      return;
    }
  } else {
    if (game.wasInDanger && game.suspicion > 0.25) game.nearMisses++;
    game.wasInDanger = false;
    game.suspicion = Math.max(0, game.suspicion - dt * 1.6);
    if (game.suspicion <= 0.01) suspicionHud.classList.add('hidden');
    else suspicionFill.style.width = `${Math.min(100, game.suspicion * 100)}%`;
  }

  // Objective Interaction
  const currentStep = STEPS[game.stepIndex];
  if (currentStep) {
    const d = Math.hypot(game.x - currentStep.x, game.z - currentStep.z);
    const acting = keys['KeyE'] || keys['Space'] || mouseDown;
    if (d <= currentStep.radius) {
      interactPromptEl.classList.remove('hidden');
      interactPromptEl.textContent = `[E] ${currentStep.prompt}`;
      if (acting) {
        game.holdProgress += dt / currentStep.holdTime;
        if (game.holdProgress >= 1) completeCurrentStep();
      } else {
        game.holdProgress = Math.max(0, game.holdProgress - dt * 2.5);
      }
    } else {
      interactPromptEl.classList.add('hidden');
      game.holdProgress = Math.max(0, game.holdProgress - dt * 2.5);
    }
    progressRingFill.style.strokeDashoffset = `${138.23 * (1 - Math.min(1, game.holdProgress))}`;
  }

  // Update Viewmodel, Floor Arrows, and Robber Portrait
  updateViewModel(dt, moving, sprinting);
  updateDirectionalArrows(dt);
  updateWatchHud();
  drawMinimap();

  if (spottedBy) {
    game.robberAnimState = 'hurt';
    robberStateTag.textContent = 'SPOTTED!';
    robberStateTag.style.color = '#f43f5e';
  } else if (game.holdProgress > 0.05) {
    game.robberAnimState = 'act';
    robberStateTag.textContent = 'RESTORING';
    robberStateTag.style.color = '#fbbf24';
  } else if (moving && sprinting) {
    game.robberAnimState = 'run';
    robberStateTag.textContent = 'SPRINT';
    robberStateTag.style.color = '#38bdf8';
  } else if (moving) {
    game.robberAnimState = 'walk';
    robberStateTag.textContent = 'SNEAKING';
    robberStateTag.style.color = '#38bdf8';
  } else {
    game.robberAnimState = 'idle';
    robberStateTag.textContent = 'STEALTH';
    robberStateTag.style.color = '#94a3b8';
  }
  drawRobberAvatar(robberCtx, game.elapsed, game.robberAnimState);
}

function animate(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// Initial draw of robber portrait & start loop
drawRobberAvatar(robberCtx, 0, 'idle');
requestAnimationFrame(animate);
