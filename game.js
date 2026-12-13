
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const STARTING_SNOW = 200000000;
const MELT_RATE = 1800000;
const SNOW_PER_COIN = 5000;

let snow = STARTING_SNOW;
let resetInterval = null;
let resetEnd = 0;
let melting = false;
let messageTimeout;

const gifts = {
  "rose": { name: "Rose", coins: 1, snow: 5000 },
  "finger-heart": { name: "Finger Heart", coins: 5, snow: 25000 },
  "perfume": { name: "Perfume", coins: 20, snow: 100000 },
  "doughnut": { name: "Doughnut", coins: 30, snow: 150000 },
  "hand-heart": { name: "Hand Heart", coins: 100, snow: 500000 },
  "corgi": { name: "Corgi", coins: 299, snow: 1495000 },
  "galaxy": { name: "Galaxy", coins: 1000, snow: 5000000 },
  "fireworks": { name: "Fireworks", coins: 1088, snow: 5440000 },
  "whale-diving": { name: "Whale Diving", coins: 2150, snow: 10750000 },
  "moon-bear": { name: "Moon Bear", coins: 5000, special: "reset" },
  "flying-jets": { name: "Flying Jets", coins: 5000, special: "save" },
  "lion": { name: "Lion", coins: 29999, snow: 149995000 }
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb9ca);
scene.fog = new THREE.Fog(0x9bb9ca, 12, 35);

const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.1, 100
);
camera.position.set(0, 1.7, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById("game").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f5ff, 0x59616a, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
sunlight.position.set(-5, 10, 5);
sunlight.castShadow = true;
scene.add(sunlight);

function material(color, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function block(name, x, y, z, sx, sy, sz, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    material(color)
  );
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// House interior
block("floor", 0, -0.15, 0, 12, 0.3, 12, 0x806d5d);
block("back wall", 0, 2.5, -6, 12, 5, 0.25, 0xe4e8e9);
block("left wall", -6, 2.5, 0, 0.25, 5, 12, 0xd5dce0);
block("right wall", 6, 2.5, 0, 0.25, 5, 12, 0xd5dce0);
block("ceiling", 0, 5.05, 0, 12, 0.2, 12, 0xb8c6cd);

// Window
block("window frame", 0, 2.7, -5.82, 3.2, 2, 0.12, 0x5b7588);
block("window glass", 0, 2.7, -5.73, 2.9, 1.7, 0.05, 0x9ed5ef);

// Furniture
block("sofa base", -2.8, 0.5, -2, 2.4, 0.6, 1, 0x526d7c);
block("sofa back", -2.8, 1.05, -2.45, 2.4, 0.9, 0.3, 0x526d7c);
block("table", 2.5, 0.55, -2.4, 1.8, 0.15, 1.1, 0x6c4730);
block("table leg 1", 1.8, 0.25, -2.0, 0.12, 0.5, 0.12, 0x4a3326);
block("table leg 2", 3.2, 0.25, -2.0, 0.12, 0.5, 0.12, 0x4a3326);
block("cabinet", 4.5, 1, 3, 1.2, 2, 0.8, 0x73523b);

// Snow piles
const snowMaterial = new THREE.MeshStandardMaterial({
  color: 0xf1f8ff,
  roughness: 0.95
});

const snowPiles = [];
const snowGeometry = new THREE.IcosahedronGeometry(1, 1);

for (let i = 0; i < 145; i++) {
  const radius = 0.3 + Math.random() * 0.5;
  const pile = new THREE.Mesh(snowGeometry, snowMaterial);
  pile.position.set(
    -5.2 + Math.random() * 10.4,
    radius * 0.55,
    -5.2 + Math.random() * 10.4
  );
  pile.scale.set(radius * 1.5, radius, radius * 1.3);
  pile.rotation.y = Math.random() * Math.PI;
  pile.castShadow = true;
  pile.receiveShadow = true;
  scene.add(pile);
  snowPiles.push(pile);
}

// Melter model
const melter = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.BoxGeometry(0.22, 0.3, 0.55),
  material(0x1678a9)
);
body.position.z = -0.35;
melter.add(body);

const nozzle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.08, 0.12, 0.45, 16),
  material(0x333e48)
);
nozzle.rotation.x = Math.PI / 2;
nozzle.position.set(0, 0, -0.8);
melter.add(nozzle);
camera.add(melter);
scene.add(camera);

let yaw = 0;
let pitch = 0;
let lastFrame = performance.now();

function updateHUD() {
  document.getElementById("snowCount").textContent =
    Math.max(0, Math.floor(snow)).toLocaleString();

  document.getElementById("houseStatus").textContent =
    snow <= 0 ? "CLEAN HOUSE" : "Snowed In";

  const ratio = Math.max(0, snow / STARTING_SNOW);
  snowPiles.forEach((pile, i) => {
    const threshold = (i + 1) / snowPiles.length;
    const size = ratio > threshold * 0.85 ? 1 : Math.max(0.02, ratio * 1.15);
    pile.scale.set(
      (0.3 + (i % 5) * 0.07) * size,
      (0.25 + (i % 4) * 0.06) * size,
      (0.3 + (i % 3) * 0.08) * size
    );
    pile.visible = size > 0.03;
  });
}

function showMessage(text) {
  const message = document.getElementById("message");
  message.textContent = text;
  message.classList.add("show");
  clearTimeout(messageTimeout);
  messageTimeout = setTimeout(() => message.classList.remove("show"), 2200);
}

function addSnow(amount) {
  snow += amount;
  updateHUD();
  showMessage(`+${amount.toLocaleString()} snow added`);
}

function startResetCountdown() {
  clearInterval(resetInterval);
  resetEnd = Date.now() + 60000;

  document.getElementById("timerBox").hidden = false;
  showMessage("MOON BEAR! Reset countdown started");

  function tick() {
    const remaining = Math.max(0, Math.ceil((resetEnd - Date.now()) / 1000));
    document.getElementById("timerValue").textContent = remaining;

    if (remaining <= 0) {
      clearInterval(resetInterval);
      resetInterval = null;
      snow = STARTING_SNOW;
      updateHUD();
      document.getElementById("timerBox").hidden = true;
      showMessage("RESET! The house is snowed in again");
    }
  }

  tick();
  resetInterval = setInterval(tick, 200);
}

function cancelReset() {
  if (!resetInterval) {
    showMessage("No reset is active");
    return;
  }

  clearInterval(resetInterval);
  resetInterval = null;
  document.getElementById("timerBox").hidden = true;
  showMessage("FLYING JETS! House saved");
}

function handleGift(giftId) {
  const gift = gifts[giftId];
  if (!gift) return;

  if (gift.special === "reset") {
    startResetCountdown();
    return;
  }

  if (gift.special === "save") {
    cancelReset();
    return;
  }

  addSnow(gift.snow);
}

document.querySelectorAll(".gift").forEach(button => {
  button.addEventListener("click", () => handleGift(button.dataset.gift));
});

document.getElementById("saveReset").addEventListener("click", cancelReset);

// Melting
function meltSnow(delta) {
  if (!melting || snow <= 0) return;

  snow = Math.max(0, snow - MELT_RATE * delta);
  updateHUD();
}

const meltButton = document.getElementById("meltButton");
meltButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  melting = true;
});
["pointerup", "pointerleave", "pointercancel"].forEach(type => {
  meltButton.addEventListener(type, () => melting = false);
});

// Movement
const keys = {};
const movementButtons = document.querySelectorAll("[data-move]");

movementButtons.forEach(button => {
  const key = button.dataset.move;
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    keys[key] = true;
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
    button.addEventListener(type, () => keys[key] = false);
  });
});

window.addEventListener("keydown", event => {
  keys[event.key.toLowerCase()] = true;
});
window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

// Drag to look
let dragging = false;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener("pointerdown", event => {
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
});

window.addEventListener("pointerup", () => dragging = false);

window.addEventListener("pointermove", event => {
  if (!dragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  lastX = event.clientX;
  lastY = event.clientY;

  yaw -= dx * 0.004;
  pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.2, 1.2);
  camera.rotation.order = "YXZ";
  camera.rotation.set(pitch, yaw, 0);
});

function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;

  const speed = 3.5 * delta;
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

  if (keys.forward || keys.w) camera.position.addScaledVector(forward, speed);
  if (keys.backward || keys.s) camera.position.addScaledVector(forward, -speed);
  if (keys.left || keys.a) camera.position.addScaledVector(right, -speed);
  if (keys.right || keys.d) camera.position.addScaledVector(right, speed);

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -5.5, 5.5);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -5.5, 5.5);
  camera.position.y = 1.7;

  meltSnow(delta);
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateHUD();
requestAnimationFrame(animate);
