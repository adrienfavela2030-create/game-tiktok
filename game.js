
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const STARTING_SNOW = 200_000_000;
const MELT_RATE = 1_800_000;
const RESET_SECONDS = 60;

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
  "lion": { name: "Lion", coins: 29999, special: "reset" }
};

let snowRemaining = STARTING_SNOW;
let melting = false;
let resetInterval = null;
let resetTime = RESET_SECONDS;
let lastFrame = performance.now();

const snowCount = document.getElementById("snowCount");
const houseStatus = document.getElementById("houseStatus");
const resetTimer = document.getElementById("resetTimer");
const timerValue = document.getElementById("timerValue");
const saveReset = document.getElementById("saveReset");
const meltButton = document.getElementById("meltButton");
const message = document.getElementById("message");

function showMessage(text) {
  message.textContent = text;
  message.classList.add("show");
  clearTimeout(showMessage.timeout);
  showMessage.timeout = setTimeout(() => {
    message.classList.remove("show");
  }, 1800);
}

function updateHUD() {
  snowCount.textContent = Math.floor(snowRemaining).toLocaleString("en-US");

  if (snowRemaining <= 0) {
    houseStatus.textContent = "CLEAN";
  } else if (snowRemaining < STARTING_SNOW * 0.25) {
    houseStatus.textContent = "ALMOST CLEAN";
  } else if (snowRemaining < STARTING_SNOW * 0.7) {
    houseStatus.textContent = "CLEARING";
  } else {
    houseStatus.textContent = "BURIED";
  }
}

function addSnow(amount) {
  snowRemaining += amount;
  updateHUD();
  showMessage(`+${amount.toLocaleString("en-US")} snow added`);
}

function startResetCountdown() {
  if (resetInterval) {
    clearInterval(resetInterval);
  }

  resetTime = RESET_SECONDS;
  resetTimer.hidden = false;
  saveReset.hidden = false;
  timerValue.textContent = resetTime;

  showMessage("Lion sent! Reset begins in 60 seconds");

  resetInterval = setInterval(() => {
    resetTime--;
    timerValue.textContent = resetTime;

    if (resetTime <= 0) {
      clearInterval(resetInterval);
      resetInterval = null;
      snowRemaining = STARTING_SNOW;
      updateHUD();
      resetTimer.hidden = true;
      saveReset.hidden = true;
      resetSnowVisuals();
      showMessage("The house has been buried again!");
    }
  }, 1000);
}

function cancelReset() {
  if (!resetInterval) return;

  clearInterval(resetInterval);
  resetInterval = null;
  resetTimer.hidden = true;
  saveReset.hidden = true;
  showMessage("Reset saved! Snow stays in the house.");
}

saveReset.addEventListener("click", cancelReset);

document.querySelectorAll(".gift").forEach(button => {
  button.addEventListener("click", () => {
    const gift = gifts[button.dataset.gift];
    if (!gift) return;

    if (gift.special === "reset") {
      startResetCountdown();
      return;
    }

    addSnow(gift.snow);
  });
});

// THREE-DIMENSIONAL WORLD

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9db8c9);
scene.fog = new THREE.Fog(0x9db8c9, 18, 42);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

camera.position.set(0, 1.65, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById("game").prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe5f5ff, 0x59636c, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2.1);
sunlight.position.set(-5, 10, 7);
sunlight.castShadow = true;
scene.add(sunlight);

const room = new THREE.Group();
scene.add(room);

function makeBox(width, height, depth, x, y, z, color, roughness = 0.9) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness
  });

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  room.add(mesh);
  return mesh;
}

// House structure

makeBox(18, 0.3, 18, 0, -0.15, 0, 0x777d82);
makeBox(18, 6, 0.3, 0, 3, -9, 0xe4e5e2);
makeBox(0.3, 6, 18, -9, 3, 0, 0xd7dce0);
makeBox(0.3, 6, 18, 9, 3, 0, 0xd7dce0);
makeBox(18, 0.3, 18, 0, 6, 0, 0x626a70);

// Window

makeBox(0.08, 2.2, 3.5, -8.8, 3.4, -2.5, 0x79b6d5, 0.2);
makeBox(0.12, 0.12, 3.7, -8.65, 3.4, -2.5, 0xffffff);
makeBox(0.12, 2.3, 0.12, -8.65, 3.4, -2.5, 0xffffff);

// Furniture

makeBox(3.5, 0.5, 1.5, 3, 1, -5, 0x604d40);
makeBox(2.7, 0.7, 0.3, 3, 1.6, -5.5, 0x806c5e);
makeBox(2.8, 0.5, 1.3, -4, 0.7, 3, 0x60483b);
makeBox(1.4, 1.4, 1.1, 5, 0.7, 3, 0x76695f);

// Snow piles

const snowMaterial = new THREE.MeshStandardMaterial({
  color: 0xf1f8ff,
  roughness: 0.95
});

const snowPiles = [];
const pileCount = 145;

for (let i = 0; i < pileCount; i++) {
  const x = THREE.MathUtils.randFloat(-8, 8);
  const z = THREE.MathUtils.randFloat(-8, 8);

  const radius = THREE.MathUtils.randFloat(0.35, 1.2);
  const height = THREE.MathUtils.randFloat(0.35, 1.5);

  const geometry = new THREE.SphereGeometry(radius, 12, 10);
  const pile = new THREE.Mesh(geometry, snowMaterial);

  pile.scale.y = height / radius;
  pile.position.set(x, height * 0.35, z);
  pile.castShadow = true;
  pile.receiveShadow = true;

  room.add(pile);
  snowPiles.push(pile);
}

// Melter machine

const melter = new THREE.Group();
scene.add(melter);

const machineBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.45, 0.55, 0.45),
  new THREE.MeshStandardMaterial({ color: 0x176b91, metalness: 0.5 })
);
machineBody.position.set(0, -0.12, -0.55);
melter.add(machineBody);

const machineNozzle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.08, 0.16, 0.5, 12),
  new THREE.MeshStandardMaterial({ color: 0x9caab2, metalness: 0.7 })
);
machineNozzle.rotation.x = Math.PI / 2;
machineNozzle.position.set(0, -0.1, -0.9);
melter.add(machineNozzle);

// Movement and camera

const keys = {};
const movement = {
  forward: false,
  backward: false,
  left: false,
  right: false
};

const player = {
  speed: 3.5,
  yaw: 0,
  pitch: 0
};

window.addEventListener("keydown", event => {
  keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

document.querySelectorAll("[data-move]").forEach(button => {
  const direction = button.dataset.move;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    movement[direction] = true;
    button.setPointerCapture(event.pointerId);
  });

  const stop = () => movement[direction] = false;
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointercancel", stop);
  button.addEventListener("lostpointercapture", stop);
});

// Drag to look around

let lookPointer = null;
let previousX = 0;
let previousY = 0;

renderer.domElement.addEventListener("pointerdown", event => {
  lookPointer = event.pointerId;
  previousX = event.clientX;
  previousY = event.clientY;
});

renderer.domElement.addEventListener("pointermove", event => {
  if (lookPointer !== event.pointerId) return;

  const dx = event.clientX - previousX;
  const dy = event.clientY - previousY;

  player.yaw -= dx * 0.004;
  player.pitch -= dy * 0.003;
  player.pitch = THREE.MathUtils.clamp(player.pitch, -1.1, 1.1);

  previousX = event.clientX;
  previousY = event.clientY;
});

function stopLook(event) {
  if (lookPointer === event.pointerId) lookPointer = null;
}

renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// Melter controls

function startMelting(event) {
  event.preventDefault();
  melting = true;
  meltButton.classList.add("active");
}

function stopMelting() {
  melting = false;
  meltButton.classList.remove("active");
}

meltButton.addEventListener("pointerdown", startMelting);
meltButton.addEventListener("pointerup", stopMelting);
meltButton.addEventListener("pointercancel", stopMelting);
meltButton.addEventListener("lostpointercapture", stopMelting);

// Snow visuals

function updateSnowVisuals() {
  const ratio = THREE.MathUtils.clamp(
    snowRemaining / STARTING_SNOW,
    0,
    1
  );

  snowPiles.forEach((pile, index) => {
    const variation = 0.65 + (index % 7) * 0.055;
    const scale = Math.max(0.001, ratio * variation);
    pile.scale.set(scale, scale, scale);

    pile.visible = ratio > 0.003;
  });
}

function resetSnowVisuals() {
  snowPiles.forEach(pile => {
    pile.visible = true;
    pile.scale.set(1, 1, 1);
  });
}

// Main loop

function animate(now) {
  requestAnimationFrame(animate);

  const delta = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;

  const forward =
    movement.forward || keys["w"] || keys["arrowup"];
  const backward =
    movement.backward || keys["s"] || keys["arrowdown"];
  const left =
    movement.left || keys["a"] || keys["arrowleft"];
  const right =
    movement.right || keys["d"] || keys["arrowright"];

  const direction = new THREE.Vector3();

  if (forward) direction.z -= 1;
  if (backward) direction.z += 1;
  if (left) direction.x -= 1;
  if (right) direction.x += 1;

  if (direction.lengthSq() > 0) {
    direction.normalize();
    direction.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      player.yaw
    );

    camera.position.addScaledVector(
      direction,
      player.speed * delta
    );
  }

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.4, 8.4);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -8.4, 8.4);
  camera.position.y = 1.65;

  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  melter.position.copy(camera.position);
  melter.quaternion.copy(camera.quaternion);

  if (melting && snowRemaining > 0) {
    snowRemaining = Math.max(
      0,
      snowRemaining - MELT_RATE * delta
    );

    updateHUD();
    updateSnowVisuals();
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateHUD();
animate(performance.now());
