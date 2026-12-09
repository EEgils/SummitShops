// ============================================================
// SUMMITSHOPS V4 — 3D SPAWN MAP VIEWER (SOFT EVEN LIGHTING + STREET WALK)
// ============================================================

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

const MODEL_URL =
  typeof APP_CONFIG !== "undefined" && APP_CONFIG.MAP_MODEL_URL
    ? APP_CONFIG.MAP_MODEL_URL
    : "map.glb";

let initialized = false;
let modelLoaded = false;
let scene, camera, renderer, controls;
let mapRoot = null;
let modelCenter = new THREE.Vector3(0, 0, 0);
let modelSize = new THREE.Vector3(100, 40, 100);
let modelBox = new THREE.Box3();
let defaultCamPos = new THREE.Vector3(120, 100, 120);

let shopsData = [];
let itemsData = [];
let currentUserId = null;
let isAdminUser = false;
let selectedShopId = null;
let filterQuery = "";

let placingShop = null;
let editingViewShop = null;
let draftCoords = null;
let draftCamOffset = null;
let onPinSaveCallback = null;
let onViewSaveCallback = null;
let onPinCancelCallback = null;
let onViewStockCallback = null;
let onCopyCoordsCallback = null;

let beaconGroup = null;
let draftBeacon = null;
const pinDomMap = new Map();
const customViewMap = new Map();
const clusterDomPool = [];
let draftPinEl = null;
const CLUSTER_RADIUS_PX = 48;

const raycaster = new THREE.Raycaster();
const downRaycaster = new THREE.Raycaster();
const wallRaycaster = new THREE.Raycaster();
let cachedWalkMeshes = null;
const walkVelocity = new THREE.Vector3(0, 0, 0);
const reusableForwardVec = new THREE.Vector3();
const reusableRightVec = new THREE.Vector3();
const reusableMoveDir = new THREE.Vector3();
const reusableOrigin = new THREE.Vector3();
const reusableDownOrigin = new THREE.Vector3();
const downDir = new THREE.Vector3(0, -1, 0);
const pointer = new THREE.Vector2();
let downX = 0;
let downY = 0;

let animTargetPos = null;
let animTargetLook = null;

// Street-level / First-person walk state
let isStreetView = false;
let walkYaw = 0;
let walkPitch = 0;
let isLookingDrag = false;
let lookLastX = 0;
let lookLastY = 0;
const walkKeys = new Set();
const touchWalkDirs = new Set();
let lastFrameTime = performance.now();
const EYE_HEIGHT = 1.75;

const viewportEl = document.getElementById("mapViewport");
const canvasEl = document.getElementById("mapCanvas");
const pinsLayerEl = document.getElementById("mapPinsLayer");
const loadingOverlayEl = document.getElementById("mapLoadingOverlay");
const loaderTitleEl = document.getElementById("mapLoaderTitle");
const loaderBarEl = document.getElementById("mapLoaderBar");
const loaderSubEl = document.getElementById("mapLoaderSub");

const mapStatsEl = document.getElementById("mapStats");
const mapSearchInput = document.getElementById("mapSearchInput");
const streetViewBtn = document.getElementById("mapStreetViewBtn");
const topViewBtn = document.getElementById("mapTopViewBtn");
const resetViewBtn = document.getElementById("mapResetViewBtn");

const streetWalkHud = document.getElementById("streetWalkHud");
const streetWalkHint = document.getElementById("streetWalkHint");
const exitStreetViewBtn = document.getElementById("exitStreetViewBtn");
const streetCrosshair = document.getElementById("streetCrosshair");
const streetMobilePad = document.getElementById("streetMobilePad");

const pinModeBanner = document.getElementById("pinModeBanner");
const pinModeTitle = document.getElementById("pinModeTitle");
const pinModeHint = document.getElementById("pinModeHint");
const setViewAngleBtn = document.getElementById("setViewAngleBtn");
const confirmPinBtn = document.getElementById("confirmPinBtn");
const cancelPinBtn = document.getElementById("cancelPinBtn");

const popupEl = document.getElementById("mapShopPopup");
const popupShopImg = document.getElementById("popupShopImg");
const popupShopName = document.getElementById("popupShopName");
const popupShopOwner = document.getElementById("popupShopOwner");
const popupShopDesc = document.getElementById("popupShopDesc");
const popupShopStatus = document.getElementById("popupShopStatus");
const popupShopCoords = document.getElementById("popupShopCoords");
const popupViewStockBtn = document.getElementById("popupViewStockBtn");
const popupEditViewBtn = document.getElementById("popupEditViewBtn");
const popupMovePinBtn = document.getElementById("popupMovePinBtn");
const popupCloseBtn = document.getElementById("popupCloseBtn");

function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry && typeof child.geometry.dispose === "function") {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m && typeof m.dispose === "function") m.dispose();
      });
    }
  });
}

function initScene() {
  if (initialized) {
    handleResize();
    return;
  }
  initialized = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0c0e);

  const w = viewportEl.clientWidth || 800;
  const h = viewportEl.clientHeight || 520;

  camera = new THREE.PerspectiveCamera(45, w / h, 0.25, 4000);
  camera.position.copy(defaultCamPos);

  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.0;

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xb4b4bc, 1.35);
  hemiLight.position.set(0, 300, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffffff, 0.25);
  sunLight.position.set(140, 240, 110);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.15);
  fillLight.position.set(-140, 120, -160);
  scene.add(fillLight);

  beaconGroup = new THREE.Group();
  scene.add(beaconGroup);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.rotateSpeed = 0.55;
  controls.screenSpacePanning = false;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 8;
  controls.maxDistance = 1200;

  controls.addEventListener("start", () => {
    animTargetPos = null;
    animTargetLook = null;
  });

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/libs/draco/gltf/");

  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  loader.load(
    MODEL_URL,
    (gltf) => {
      mapRoot = gltf.scene;

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      mapRoot.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat.map) {
              mat.map.magFilter = THREE.NearestFilter;
              mat.map.minFilter = THREE.LinearMipmapLinearFilter;
              mat.map.generateMipmaps = true;
              mat.map.anisotropy = maxAniso;
              mat.map.needsUpdate = true;
            }
            const name = (mat.name || "").toLowerCase();
            const isTranslucent =
              name.includes("water") ||
              name.includes("stained_glass") ||
              name.includes("ice") ||
              name.includes("slime") ||
              name.includes("honey") ||
              name.includes("portal");

            if (!isTranslucent) {
              mat.transparent = false;
              mat.depthWrite = true;
              mat.alphaTest = 0.5;
            } else {
              mat.transparent = true;
              mat.depthWrite = false;
            }
            mat.side = THREE.FrontSide;
            mat.needsUpdate = true;
          });
        }
      });

      scene.add(mapRoot);

      modelBox.setFromObject(mapRoot);
      modelBox.getCenter(modelCenter);
      modelBox.getSize(modelSize);

      const maxDim = Math.max(modelSize.x, modelSize.z, 60);
      defaultCamPos.set(
        modelCenter.x + maxDim * 0.65,
        modelCenter.y + maxDim * 0.55,
        modelCenter.z + maxDim * 0.65
      );

      camera.position.copy(defaultCamPos);
      controls.target.copy(modelCenter);
      controls.maxDistance = maxDim * 2.5;
      controls.update();

      modelLoaded = true;
      loadingOverlayEl.classList.add("hidden");
      rebuildPins();
    },
    (xhr) => {
      const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
      if (xhr.lengthComputable && xhr.total > 0 && xhr.loaded <= xhr.total) {
        const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
        loaderBarEl.style.width = `${pct}%`;
        const totalMb = (xhr.total / (1024 * 1024)).toFixed(1);
        loaderSubEl.textContent = `Downloading ${MODEL_URL} (${mb} / ${totalMb} MB)`;
      } else {
        loaderBarEl.style.width = "65%";
        loaderSubEl.textContent = `Loading ${MODEL_URL} (${mb} MB)...`;
      }
    },
    (err) => {
      console.error("Failed to load 3D map:", err);
      loaderTitleEl.textContent = `Could not load ${MODEL_URL}`;
      loaderBarEl.style.width = "0%";
      loaderSubEl.textContent = "Upload your compressed map.glb file to the root of your GitHub repository, then refresh.";
    }
  );

  canvasEl.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;

    if (isStreetView && document.pointerLockElement !== canvasEl) {
      isLookingDrag = true;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
    }
  });

  window.addEventListener("pointermove", (e) => {
    if (!isStreetView) return;
    if (document.pointerLockElement === canvasEl) {
      walkYaw -= e.movementX * 0.0022;
      walkPitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, walkPitch - e.movementY * 0.0022));
      applyStreetCameraRotation();
    } else if (isLookingDrag) {
      const dx = e.clientX - lookLastX;
      const dy = e.clientY - lookLastY;
      lookLastX = e.clientX;
      lookLastY = e.clientY;
      walkYaw -= dx * 0.0032;
      walkPitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, walkPitch - dy * 0.0032));
      applyStreetCameraRotation();
    }
  });

  window.addEventListener("pointerup", () => {
    isLookingDrag = false;
  });

  canvasEl.addEventListener("pointerup", (e) => {
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);

    if (isStreetView) {
      // Quick click in Street View requests mouse pointer lock for smooth FPS look (desktop)
      if (dist <= 5 && e.pointerType === "mouse" && document.pointerLockElement !== canvasEl && canvasEl.requestPointerLock) {
        try {
          canvasEl.requestPointerLock();
        } catch {}
      }
      return;
    }

    if (!placingShop || editingViewShop || !mapRoot) return;
    if (dist > 6) return;

    const rect = canvasEl.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(mapRoot, true);
    if (!hits.length) return;

    const pt = hits[0].point;
    draftCoords = {
      x: Number(pt.x.toFixed(2)),
      y: Number(pt.y.toFixed(2)),
      z: Number(pt.z.toFixed(2))
    };

    updateDraftMarker();
    confirmPinBtn.classList.remove("hidden");
    pinModeHint.textContent = "Pin placed! Click 'Save Pin' to confirm, or click another spot to move it.";
  });

  window.addEventListener("resize", handleResize);
  animate();
}

function handleResize() {
  if (!initialized || !viewportEl) return;
  const w = viewportEl.clientWidth;
  const h = viewportEl.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

// Raycast downward to find floor/walkway height at (x, z)
function getWalkableMeshes() {
  if (cachedWalkMeshes) return cachedWalkMeshes;
  if (!mapRoot) return [];
  const meshes = [];
  mapRoot.traverse((obj) => {
    if (obj.isMesh && obj.visible) {
      meshes.push(obj);
    }
  });
  cachedWalkMeshes = meshes;
  return cachedWalkMeshes;
}

function findStreetGroundY(x, z, referenceY = null) {
  const fallbackY = referenceY !== null ? referenceY : modelBox.min.y + Math.min(4, modelSize.y * 0.12);
  const targets = getWalkableMeshes();
  if (!targets.length) return fallbackY;

  const startY = referenceY !== null ? referenceY + 4 : modelBox.max.y + 10;
  reusableDownOrigin.set(x, startY, z);
  downRaycaster.set(reusableDownOrigin, downDir);
  downRaycaster.far = Math.max(120, modelSize.y + 20);

  const hits = downRaycaster.intersectObjects(targets, false);
  if (!hits.length) return fallbackY;

  if (referenceY !== null) {
    const stepUpMax = referenceY + 1.6;
    const nearbyHit = hits.find((h) => h.point.y <= stepUpMax);
    if (nearbyHit) return nearbyHit.point.y;
  }

  return hits[hits.length - 1].point.y;
}

function applyStreetCameraRotation() {
  if (!camera) return;
  const euler = new THREE.Euler(walkPitch, walkYaw, 0, "YXZ");
  camera.quaternion.setFromEuler(euler);
}

function enterStreetView(customAnchor = null) {
  initScene();
  if (placingShop) exitPinPlacement();

  isStreetView = true;
  animTargetPos = null;
  animTargetLook = null;
  controls.enabled = false;
  camera.fov = 68;
  camera.updateProjectionMatrix();

  // Choose starting spot: custom anchor, selected shopfront, or spawn center street
  let startX = modelCenter.x;
  let startZ = modelCenter.z;
  let hintY = null;
  let lookAtTarget = null;

  const selectedShop = selectedShopId ? shopsData.find((s) => s.id === selectedShopId) : null;
  if (customAnchor) {
    startX = Number(customAnchor.x);
    startZ = Number(customAnchor.z);
    hintY = Number.isFinite(Number(customAnchor.y)) ? Number(customAnchor.y) : null;
    if (customAnchor.lookAt) lookAtTarget = customAnchor.lookAt;
  } else if (selectedShop && selectedShop.map_x !== null && selectedShop.map_x !== undefined) {
    // Stand in front of the selected shop looking toward its storefront
    const sx = Number(selectedShop.map_x);
    const sy = Number(selectedShop.map_y);
    const sz = Number(selectedShop.map_z);
    const dir = new THREE.Vector3(camera.position.x - sx, 0, camera.position.z - sz);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize();
    startX = sx + dir.x * 7;
    startZ = sz + dir.z * 7;
    hintY = sy;
    lookAtTarget = new THREE.Vector3(sx, sy + EYE_HEIGHT, sz);
  } else {
    // Use current camera X/Z if inside the map bounds, otherwise spawn center
    if (
      modelBox &&
      !modelBox.isEmpty() &&
      camera.position.x >= modelBox.min.x &&
      camera.position.x <= modelBox.max.x &&
      camera.position.z >= modelBox.min.z &&
      camera.position.z <= modelBox.max.z
    ) {
      startX = camera.position.x;
      startZ = camera.position.z;
    }
    lookAtTarget = new THREE.Vector3(modelCenter.x, modelCenter.y + EYE_HEIGHT, modelCenter.z);
  }

  const groundY = findStreetGroundY(startX, startZ, hintY);
  camera.position.set(startX, groundY + EYE_HEIGHT, startZ);

  if (lookAtTarget) {
    const dx = lookAtTarget.x - camera.position.x;
    const dy = lookAtTarget.y - camera.position.y;
    const dz = lookAtTarget.z - camera.position.z;
    const horizDist = Math.hypot(dx, dz) || 1;
    walkYaw = Math.atan2(-dx, -dz);
    walkPitch = Math.max(-0.6, Math.min(0.6, Math.atan2(dy, horizDist)));
  } else {
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    walkYaw = euler.y;
    walkPitch = Math.max(-0.5, Math.min(0.5, euler.x));
  }

  applyStreetCameraRotation();

  viewportEl?.classList.add("street-mode");
  streetViewBtn?.classList.add("active");
  streetWalkHud?.classList.remove("hidden");
  streetCrosshair?.classList.remove("hidden");
  streetMobilePad?.classList.remove("hidden");
  if (mapStatsEl) {
    mapStatsEl.textContent = "Street View · WASD / Arrow keys to walk · Shift to sprint · Drag or click to look · Esc to exit";
  }
  rebuildPins();
}

function exitStreetView() {
  if (!isStreetView) return;
  isStreetView = false;
  walkKeys.clear();
  touchWalkDirs.clear();
  isLookingDrag = false;

  if (document.pointerLockElement === canvasEl && document.exitPointerLock) {
    try {
      document.exitPointerLock();
    } catch {}
  }

  if (camera && controls) {
    camera.fov = 45;
    camera.updateProjectionMatrix();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    controls.target.copy(camera.position).addScaledVector(forward, 14);
    controls.enabled = true;
    controls.update();
  }

  viewportEl?.classList.remove("street-mode");
  streetViewBtn?.classList.remove("active");
  streetWalkHud?.classList.add("hidden");
  streetCrosshair?.classList.add("hidden");
  streetMobilePad?.classList.add("hidden");
  if (mapStatsEl) {
    mapStatsEl.textContent = "Drag to orbit · Right-click to pan · Scroll to zoom";
  }
  rebuildPins();
}

let groundCheckAccumulator = 0;

function updateStreetMovement(dt) {
  if (!isStreetView || !camera) return;

  const forwardInput =
    (walkKeys.has("KeyW") || walkKeys.has("ArrowUp") || touchWalkDirs.has("forward") ? 1 : 0) -
    (walkKeys.has("KeyS") || walkKeys.has("ArrowDown") || touchWalkDirs.has("backward") ? 1 : 0);
  const strafeInput =
    (walkKeys.has("KeyD") || walkKeys.has("ArrowRight") || touchWalkDirs.has("right") ? 1 : 0) -
    (walkKeys.has("KeyA") || walkKeys.has("ArrowLeft") || touchWalkDirs.has("left") ? 1 : 0);
  const verticalInput =
    (walkKeys.has("Space") ? 1 : 0) -
    (walkKeys.has("KeyC") || walkKeys.has("ControlLeft") ? 1 : 0);

  const isSprinting = walkKeys.has("ShiftLeft") || walkKeys.has("ShiftRight");
  const maxSpeed = isSprinting ? 24 : 12;

  reusableForwardVec.set(-Math.sin(walkYaw), 0, -Math.cos(walkYaw));
  reusableRightVec.set(Math.cos(walkYaw), 0, -Math.sin(walkYaw));
  reusableMoveDir.set(0, 0, 0);

  if (forwardInput !== 0 || strafeInput !== 0) {
    reusableMoveDir
      .addScaledVector(reusableForwardVec, forwardInput)
      .addScaledVector(reusableRightVec, strafeInput)
      .normalize();
  }

  const desiredVx = reusableMoveDir.x * maxSpeed;
  const desiredVz = reusableMoveDir.z * maxSpeed;
  const accelRate = forwardInput !== 0 || strafeInput !== 0 ? 22 : 18;
  const blend = Math.min(1, dt * accelRate);

  walkVelocity.x += (desiredVx - walkVelocity.x) * blend;
  walkVelocity.z += (desiredVz - walkVelocity.z) * blend;

  const horizSpeed = Math.hypot(walkVelocity.x, walkVelocity.z);
  if (horizSpeed > 0.01) {
    const stepX = walkVelocity.x * dt;
    const stepZ = walkVelocity.z * dt;
    const stepDist = Math.hypot(stepX, stepZ);
    let scaleMove = 1;

    const targets = getWalkableMeshes();
    if (targets.length && stepDist > 0) {
      reusableOrigin.set(camera.position.x, camera.position.y - 0.55, camera.position.z);
      const dirX = walkVelocity.x / horizSpeed;
      const dirZ = walkVelocity.z / horizSpeed;
      wallRaycaster.set(reusableOrigin, reusableMoveDir.set(dirX, 0, dirZ));
      wallRaycaster.far = stepDist + 0.5;
      const wallHits = wallRaycaster.intersectObjects(targets, false);
      if (wallHits.length > 0 && wallHits[0].distance < stepDist + 0.35) {
        const safeDist = Math.max(0, wallHits[0].distance - 0.35);
        scaleMove = stepDist > 0 ? safeDist / stepDist : 0;
        walkVelocity.x *= scaleMove;
        walkVelocity.z *= scaleMove;
      }
    }

    camera.position.x += stepX * scaleMove;
    camera.position.z += stepZ * scaleMove;

    if (modelBox && !modelBox.isEmpty()) {
      camera.position.x = Math.max(modelBox.min.x - 4, Math.min(modelBox.max.x + 4, camera.position.x));
      camera.position.z = Math.max(modelBox.min.z - 4, Math.min(modelBox.max.z + 4, camera.position.z));
    }

    if (verticalInput === 0) {
      groundCheckAccumulator += dt;
      if (groundCheckAccumulator >= 0.05) {
        groundCheckAccumulator = 0;
        const currentFeetY = camera.position.y - EYE_HEIGHT;
        const groundY = findStreetGroundY(camera.position.x, camera.position.z, currentFeetY);
        camera.userData.targetEyeY = groundY + EYE_HEIGHT;
      }
      if (typeof camera.userData.targetEyeY === "number") {
        camera.position.y += (camera.userData.targetEyeY - camera.position.y) * Math.min(1, dt * 16);
      }
    }
  } else {
    groundCheckAccumulator = 0.05;
  }

  if (verticalInput !== 0) {
    camera.userData.targetEyeY = undefined;
    camera.position.y += verticalInput * (maxSpeed * 0.75) * dt;
  }
}

window.addEventListener("keydown", (e) => {
  if (!isStreetView) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (e.code === "Escape") {
    if (document.pointerLockElement !== canvasEl) {
      exitStreetView();
    }
    return;
  }

  if (
    ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space", "KeyC", "ControlLeft"].includes(e.code)
  ) {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    walkKeys.add(e.code);
  }
});

window.addEventListener("keyup", (e) => {
  walkKeys.delete(e.code);
});

window.addEventListener("blur", () => {
  walkKeys.clear();
  touchWalkDirs.clear();
  isLookingDrag = false;
});

document.addEventListener("pointerlockchange", () => {
  if (!isStreetView || !streetWalkHint) return;
  if (document.pointerLockElement === canvasEl) {
    streetWalkHint.textContent = "Mouse locked · Move mouse to look around · WASD to walk · Esc to release mouse";
  } else {
    streetWalkHint.textContent = "Street View · Drag or click canvas to look · WASD / Arrows to walk · Space / Shift to adjust height";
  }
});

if (streetMobilePad) {
  streetMobilePad.querySelectorAll("[data-walk-dir]").forEach((btn) => {
    const dir = btn.dataset.walkDir;
    const startDir = (e) => {
      e.preventDefault();
      e.stopPropagation();
      touchWalkDirs.add(dir);
      btn.classList.add("active");
    };
    const endDir = (e) => {
      if (e) e.stopPropagation();
      touchWalkDirs.delete(dir);
      btn.classList.remove("active");
    };
    btn.addEventListener("pointerdown", startDir);
    btn.addEventListener("pointerup", endDir);
    btn.addEventListener("pointerleave", endDir);
    btn.addEventListener("pointercancel", endDir);
  });
}

function createBeaconMesh(x, y, z, colorHex) {
  const group = new THREE.Group();
  const height = Math.max(8, Math.min(20, modelSize.y * 0.25));

  const stemGeo = new THREE.CylinderGeometry(0.25, 0.25, height, 8);
  const stemMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = height / 2;

  const orbGeo = new THREE.SphereGeometry(0.9, 12, 12);
  const orbMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orb.position.y = height;

  group.add(stem, orb);
  group.position.set(x, y, z);
  group.userData.pinHeight = height;
  return group;
}

function matchesMapFilter(shop) {
  if (!filterQuery) return true;
  const q = filterQuery.toLowerCase();
  const shopText = [shop.shop_name, shop.mc_username, shop.coordinates, shop.plot_number, shop.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (shopText.includes(q)) return true;

  return itemsData.some((item) => {
    if (item.shop_id !== shop.id) return false;
    return [item.item_name, item.category, item.notes]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
}

function formatCompactShopLabel(shop) {
  const name = (shop.shop_name || "").trim();
  const plot = (shop.plot_number || "").trim();
  if (plot && name && plot.toLowerCase() !== name.toLowerCase()) {
    return plot;
  }
  return name || plot || "Shop";
}

function formatFullShopLabel(shop) {
  const name = (shop.shop_name || "").trim();
  const plot = (shop.plot_number || "").trim();
  if (plot && name && plot.toLowerCase() !== name.toLowerCase()) {
    return `${name} (${plot})`;
  }
  return name || plot || "Shop";
}

function getZoomScaleFactor() {
  if (isStreetView) return 0.92;
  if (!camera || !controls) return 1;
  const dist = camera.position.distanceTo(controls.target);
  const maxDim = Math.max(modelSize.x, modelSize.z, 120);
  const ratio = dist / maxDim;
  const clamped = Math.max(0.72, Math.min(1.0, 1.08 - ratio * 0.35));
  return Number(clamped.toFixed(3));
}

function isZoomedOutEnoughToCluster() {
  if (isStreetView) return false;
  if (!camera || !controls) return false;
  const dist = camera.position.distanceTo(controls.target);
  const maxDim = Math.max(modelSize.x, modelSize.z, 120);
  return dist > maxDim * 0.48;
}

function syncPinLabelText(entry) {
  const { el, shop } = entry;
  const labelSpan = el.querySelector(".pin-label");
  if (!labelSpan) return;
  const showFull =
    isStreetView ||
    Boolean(filterQuery) ||
    shop.id === selectedShopId ||
    el.matches(":hover");
  labelSpan.textContent = showFull ? formatFullShopLabel(shop) : formatCompactShopLabel(shop);
}

function rebuildPins() {
  if (!initialized) return;

  while (beaconGroup.children.length > 0) {
    const child = beaconGroup.children[0];
    beaconGroup.remove(child);
    disposeObject3D(child);
  }
  pinDomMap.forEach(({ el }) => el.remove());
  pinDomMap.clear();

  const pinnedShops = shopsData.filter(
    (s) => s.map_x !== null && s.map_x !== undefined && s.map_y !== null && s.map_z !== null && matchesMapFilter(s)
  );

  pinnedShops.forEach((shop) => {
    const color = shop.id === selectedShopId ? 0xeab308 : shop.is_open ? 0x22c55e : 0xef4444;
    const beacon = createBeaconMesh(shop.map_x, shop.map_y, shop.map_z, color);
    beacon.userData.shopId = shop.id;
    beaconGroup.add(beacon);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `map-pin ${shop.id === selectedShopId ? "selected" : ""}`;
    btn.innerHTML = `<span class="pin-dot ${shop.is_open ? "" : "closed"}"></span><span class="pin-label"></span>`;
    btn.querySelector(".pin-label").textContent =
      isStreetView || filterQuery || shop.id === selectedShopId ? formatFullShopLabel(shop) : formatCompactShopLabel(shop);

    const entry = { el: btn, shop, beacon };
    btn.addEventListener("mouseenter", () => syncPinLabelText(entry));
    btn.addEventListener("mouseleave", () => syncPinLabelText(entry));
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (placingShop) return;
      selectShop(shop.id, !isStreetView);
    });

    pinsLayerEl.appendChild(btn);
    pinDomMap.set(shop.id, entry);
  });
}

function hideAllClusterEls() {
  clusterDomPool.forEach((el) => el.classList.add("hidden"));
}

function getClusterEl(idx) {
  if (clusterDomPool[idx]) return clusterDomPool[idx];
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "map-pin map-cluster-pin";
  btn.innerHTML = `<span class="pin-dot draft"></span><span class="pin-label"></span>`;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const cx = Number(btn.dataset.cx);
    const cy = Number(btn.dataset.cy);
    const cz = Number(btn.dataset.cz);
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)) return;
    animTargetLook = new THREE.Vector3(cx, cy + 4, cz);
    animTargetPos = new THREE.Vector3(cx + 24, cy + 22, cz + 24);
  });
  pinsLayerEl.appendChild(btn);
  clusterDomPool.push(btn);
  return btn;
}

function updateDraftMarker() {
  if (draftBeacon) {
    scene.remove(draftBeacon);
    disposeObject3D(draftBeacon);
    draftBeacon = null;
  }
  if (draftPinEl) {
    draftPinEl.remove();
    draftPinEl = null;
  }
  if (!draftCoords || !placingShop) return;

  draftBeacon = createBeaconMesh(draftCoords.x, draftCoords.y, draftCoords.z, 0xeab308);
  scene.add(draftBeacon);

  draftPinEl = document.createElement("div");
  draftPinEl.className = "map-pin draft";
  draftPinEl.innerHTML = `<span class="pin-dot draft"></span><span class="pin-label"></span>`;
  draftPinEl.querySelector(".pin-label").textContent = `${placingShop.shop_name} (New Pin)`;
  pinsLayerEl.appendChild(draftPinEl);
}

function projectToScreen(vec3) {
  const v = vec3.clone().project(camera);
  const w = viewportEl.clientWidth;
  const h = viewportEl.clientHeight;
  return {
    visible: v.z < 1,
    x: (v.x * 0.5 + 0.5) * w,
    y: (-v.y * 0.5 + 0.5) * h
  };
}

function updatePinPositions() {
  if (!initialized) return;

  const scale = getZoomScaleFactor();
  const shouldCluster = isZoomedOutEnoughToCluster() && !filterQuery;

  const projectedEntries = [];
  pinDomMap.forEach((entry) => {
    const { el, shop, beacon } = entry;
    syncPinLabelText(entry);
    // In street view, place label at eye/storefront height rather than top of tall roof beacon
    const anchorY = isStreetView
      ? Number(shop.map_y) + 2.8
      : Number(shop.map_y) + (beacon.userData.pinHeight || 12) + 1.5;
    const pos = projectToScreen(new THREE.Vector3(shop.map_x, anchorY, shop.map_z));
    if (!pos.visible) {
      el.classList.add("hidden");
    } else {
      projectedEntries.push({ entry, x: pos.x, y: pos.y });
    }
  });

  hideAllClusterEls();

  if (!shouldCluster) {
    projectedEntries.forEach(({ entry, x, y }) => {
      entry.el.classList.remove("hidden");
      entry.el.style.left = `${x}px`;
      entry.el.style.top = `${y}px`;
      entry.el.style.transform = `translate(-50%, -100%) scale(${scale})`;
    });
  } else {
    const visited = new Set();
    let clusterIdx = 0;

    for (let i = 0; i < projectedEntries.length; i++) {
      if (visited.has(i)) continue;
      const base = projectedEntries[i];
      const group = [base];
      visited.add(i);

      for (let j = i + 1; j < projectedEntries.length; j++) {
        if (visited.has(j)) continue;
        const other = projectedEntries[j];
        if (other.entry.shop.id === selectedShopId) continue;
        const d = Math.hypot(base.x - other.x, base.y - other.y);
        if (d <= CLUSTER_RADIUS_PX) {
          group.push(other);
          visited.add(j);
        }
      }

      if (group.length >= 2 && !group.some((g) => g.entry.shop.id === selectedShopId)) {
        group.forEach((g) => g.entry.el.classList.add("hidden"));
        const avgX = group.reduce((acc, g) => acc + g.x, 0) / group.length;
        const avgY = group.reduce((acc, g) => acc + g.y, 0) / group.length;
        const cx = group.reduce((acc, g) => acc + Number(g.entry.shop.map_x), 0) / group.length;
        const cy = group.reduce((acc, g) => acc + Number(g.entry.shop.map_y), 0) / group.length;
        const cz = group.reduce((acc, g) => acc + Number(g.entry.shop.map_z), 0) / group.length;
        const cEl = getClusterEl(clusterIdx++);
        cEl.classList.remove("hidden");
        cEl.querySelector(".pin-label").textContent = `${group.length} shops here`;
        cEl.style.left = `${avgX}px`;
        cEl.style.top = `${avgY}px`;
        cEl.style.transform = `translate(-50%, -100%) scale(${scale})`;
        cEl.dataset.cx = String(cx);
        cEl.dataset.cy = String(cy);
        cEl.dataset.cz = String(cz);
      } else {
        group.forEach((g) => {
          g.entry.el.classList.remove("hidden");
          g.entry.el.style.left = `${g.x}px`;
          g.entry.el.style.top = `${g.y}px`;
          g.entry.el.style.transform = `translate(-50%, -100%) scale(${scale})`;
        });
      }
    }
  }

  if (draftPinEl && draftCoords && draftBeacon) {
    const h = draftBeacon.userData.pinHeight || 12;
    const pos = projectToScreen(new THREE.Vector3(draftCoords.x, draftCoords.y + h + 1.5, draftCoords.z));
    if (!pos.visible) {
      draftPinEl.classList.add("hidden");
    } else {
      draftPinEl.classList.remove("hidden");
      draftPinEl.style.left = `${pos.x}px`;
      draftPinEl.style.top = `${pos.y}px`;
      draftPinEl.style.transform = `translate(-50%, -100%) scale(${scale})`;
    }
  }
}

function animate(now = performance.now()) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (!initialized) return;

  if (isStreetView) {
    updateStreetMovement(dt);
  } else if (animTargetPos && animTargetLook) {
    const prevMaxPolar = controls.maxPolarAngle;
    controls.maxPolarAngle = Math.PI - 0.01;
    camera.position.lerp(animTargetPos, 0.12);
    controls.target.lerp(animTargetLook, 0.12);
    controls.update();
    controls.maxPolarAngle = prevMaxPolar;
    if (camera.position.distanceTo(animTargetPos) < 0.35 && controls.target.distanceTo(animTargetLook) < 0.35) {
      camera.position.copy(animTargetPos);
      controls.target.copy(animTargetLook);
      controls.update();
      animTargetPos = null;
      animTargetLook = null;
    }
  } else {
    controls.update();
  }

  renderer.render(scene, camera);
  updatePinPositions();
}

function normalizeImgurUrl(url) {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (!/^https?:\/\//i.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === "i.imgur.com") return parsed.href;
    if (host === "imgur.com" || host === "www.imgur.com") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      if (id && !id.startsWith("a/") && !id.startsWith("gallery/")) {
        return `https://i.imgur.com/${id}.jpg`;
      }
    }
    return parsed.href;
  } catch {
    return "";
  }
}

function selectShop(shopId, focusCamera = false) {
  selectedShopId = shopId;
  const shop = shopsData.find((s) => s.id === shopId);
  if (!shop) {
    popupEl.classList.add("hidden");
    rebuildPins();
    return;
  }

  const safeImg = normalizeImgurUrl(shop.image_url);
  if (safeImg) {
    popupShopImg.src = safeImg;
    popupShopImg.alt = shop.shop_name || "Shop preview";
    popupShopImg.classList.remove("hidden");
  } else {
    popupShopImg.src = "";
    popupShopImg.classList.add("hidden");
  }

  const itemCount = itemsData.filter((i) => i.shop_id === shop.id).length;
  const plotPart = shop.plot_number ? ` · ${shop.plot_number}` : "";
  popupShopName.textContent = shop.shop_name;
  popupShopOwner.textContent = `${shop.mc_username}${plotPart} · ${itemCount} item${itemCount === 1 ? "" : "s"}`;
  popupShopDesc.textContent = shop.description || "";
  popupShopDesc.classList.toggle("hidden", !shop.description);

  popupShopStatus.textContent = shop.is_open ? "Open" : "Closed";
  popupShopStatus.className = `status-tag ${shop.is_open ? "status-open" : "status-closed"}`;

  const cParts = String(shop.coordinates || "").trim().split(/[\s,]+/).filter(Boolean);
  popupShopCoords.textContent =
    cParts.length >= 3
      ? `x: ${cParts[0]} y: ${cParts[1]} z: ${cParts[2]}`
      : cParts.length === 2
      ? `x: ${cParts[0]} z: ${cParts[1]}`
      : shop.coordinates;
  popupShopCoords.onclick = () => onCopyCoordsCallback && onCopyCoordsCallback(shop.coordinates);

  popupViewStockBtn.onclick = () => onViewStockCallback && onViewStockCallback(shop.id);

  const canMovePin = Boolean(isAdminUser || (currentUserId && (shop.owner_id || shop.id) === currentUserId));
  popupEditViewBtn.classList.toggle("hidden", !canMovePin);
  popupEditViewBtn.onclick = () => startViewAngleEdit(shop, onViewSaveCallback, null);

  popupMovePinBtn.classList.toggle("hidden", !canMovePin);
  popupMovePinBtn.onclick = () => startPinPlacement(shop, onPinSaveCallback, null);

  popupEl.classList.remove("hidden");
  rebuildPins();

  if (focusCamera && shop.map_x !== null && shop.map_x !== undefined) {
    focusOnShop(shop);
  }
}

function hasValidOffset(obj) {
  return (
    obj &&
    obj.dx !== null && obj.dx !== undefined && Number.isFinite(Number(obj.dx)) &&
    obj.dy !== null && obj.dy !== undefined && Number.isFinite(Number(obj.dy)) &&
    obj.dz !== null && obj.dz !== undefined && Number.isFinite(Number(obj.dz))
  );
}

function getShopCameraVectors(shop) {
  const x = Number(shop.map_x);
  const y = Number(shop.map_y);
  const z = Number(shop.map_z);

  const hasDbOffset =
    shop.pin_cam_dx !== null && shop.pin_cam_dx !== undefined && Number.isFinite(Number(shop.pin_cam_dx)) &&
    shop.pin_cam_dy !== null && shop.pin_cam_dy !== undefined && Number.isFinite(Number(shop.pin_cam_dy)) &&
    shop.pin_cam_dz !== null && shop.pin_cam_dz !== undefined && Number.isFinite(Number(shop.pin_cam_dz));

  const mapOffset = customViewMap.get(shop.id);
  const offset = hasDbOffset
    ? { dx: Number(shop.pin_cam_dx), dy: Number(shop.pin_cam_dy), dz: Number(shop.pin_cam_dz) }
    : hasValidOffset(mapOffset)
    ? { dx: Number(mapOffset.dx), dy: Number(mapOffset.dy), dz: Number(mapOffset.dz) }
    : null;

  const look = new THREE.Vector3(x, y + 4, z);
  const pos = offset
    ? new THREE.Vector3(x + offset.dx, y + offset.dy, z + offset.dz)
    : new THREE.Vector3(x + 42, y + 38, z + 42);
  return { look, pos };
}

function focusOnShop(shop) {
  if (isStreetView) {
    enterStreetView({
      x: Number(shop.map_x) + 6,
      y: Number(shop.map_y),
      z: Number(shop.map_z) + 6,
      lookAt: new THREE.Vector3(Number(shop.map_x), Number(shop.map_y) + EYE_HEIGHT, Number(shop.map_z))
    });
    return;
  }
  const { look, pos } = getShopCameraVectors(shop);
  animTargetLook = look;
  animTargetPos = pos;
}

function startPinPlacement(shop, onSave, onCancel) {
  if (isStreetView) exitStreetView();
  placingShop = shop;
  editingViewShop = null;
  draftCoords = null;
  draftCamOffset = null;
  onPinSaveCallback = onSave;
  onPinCancelCallback = onCancel;

  popupEl.classList.add("hidden");
  viewportEl.classList.add("placing-pin");
  pinModeBanner.classList.remove("hidden");
  pinModeTitle.textContent = `Placing pin for ${shop.shop_name}`;
  pinModeHint.textContent = "Click directly on the shop building in the 3D map to drop a pin.";
  setViewAngleBtn.classList.add("hidden");
  confirmPinBtn.classList.add("hidden");

  if (shop.map_x !== null && shop.map_x !== undefined) {
    focusOnShop(shop);
  }
  updateDraftMarker();
}

function startViewAngleEdit(shop, onSaveView, onCancel) {
  if (!shop || shop.map_x === null || shop.map_x === undefined) return;
  if (isStreetView) exitStreetView();
  placingShop = shop;
  editingViewShop = shop;
  draftCoords = null;
  draftCamOffset = null;
  onViewSaveCallback = onSaveView;
  onPinCancelCallback = onCancel;

  popupEl.classList.add("hidden");
  viewportEl.classList.remove("placing-pin");
  pinModeBanner.classList.remove("hidden");
  pinModeTitle.textContent = `Editing click camera view for ${shop.shop_name}`;
  pinModeHint.textContent = "Drag/scroll to frame the exact view you want when clicking this pin, then click Save View.";

  const { look, pos } = getShopCameraVectors(shop);
  animTargetPos = null;
  animTargetLook = null;
  const prevMaxPolar = controls.maxPolarAngle;
  controls.maxPolarAngle = Math.PI - 0.01;
  camera.position.copy(pos);
  controls.target.copy(look);
  controls.update();
  controls.maxPolarAngle = prevMaxPolar;

  setViewAngleBtn.textContent = "Capture Angle";
  setViewAngleBtn.classList.remove("hidden");
  confirmPinBtn.textContent = "Save View";
  confirmPinBtn.classList.remove("hidden");
  updateDraftMarker();
}

function exitPinPlacement() {
  placingShop = null;
  editingViewShop = null;
  draftCoords = null;
  draftCamOffset = null;
  setViewAngleBtn.classList.add("hidden");
  confirmPinBtn.textContent = "Save Pin";
  viewportEl.classList.remove("placing-pin");
  pinModeBanner.classList.add("hidden");
  updateDraftMarker();
}

if (streetViewBtn) {
  streetViewBtn.addEventListener("click", () => {
    if (isStreetView) {
      exitStreetView();
    } else {
      enterStreetView();
    }
  });
}

if (exitStreetViewBtn) {
  exitStreetViewBtn.addEventListener("click", () => {
    exitStreetView();
  });
}

resetViewBtn.addEventListener("click", () => {
  if (isStreetView) exitStreetView();
  animTargetPos = defaultCamPos.clone();
  animTargetLook = modelCenter.clone();
});

topViewBtn.addEventListener("click", () => {
  if (isStreetView) exitStreetView();
  const maxDim = Math.max(modelSize.x, modelSize.z, 60);
  animTargetLook = modelCenter.clone();
  animTargetPos = new THREE.Vector3(modelCenter.x, modelCenter.y + maxDim * 1.15, modelCenter.z + 0.1);
});

mapSearchInput.addEventListener("input", () => {
  filterQuery = mapSearchInput.value.trim();
  rebuildPins();
});

popupCloseBtn.addEventListener("click", () => {
  selectedShopId = null;
  popupEl.classList.add("hidden");
  rebuildPins();
});

function computeCurrentOffsetForShop(shop) {
  const baseX = draftCoords ? Number(draftCoords.x) : Number(shop.map_x);
  const baseY = draftCoords ? Number(draftCoords.y) : Number(shop.map_y);
  const baseZ = draftCoords ? Number(draftCoords.z) : Number(shop.map_z);
  return {
    dx: Number((camera.position.x - baseX).toFixed(4)),
    dy: Number((camera.position.y - baseY).toFixed(4)),
    dz: Number((camera.position.z - baseZ).toFixed(4))
  };
}

setViewAngleBtn.addEventListener("click", () => {
  const targetShop = editingViewShop || placingShop;
  if (!targetShop) return;
  draftCamOffset = computeCurrentOffsetForShop(targetShop);
  pinModeHint.textContent = `Captured angle (${draftCamOffset.dx}, ${draftCamOffset.dy}, ${draftCamOffset.dz}). Click Save View to apply.`;
});

confirmPinBtn.addEventListener("click", async () => {
  if (editingViewShop) {
    const targetShop = editingViewShop;
    const offset = draftCamOffset || computeCurrentOffsetForShop(targetShop);
    customViewMap.set(targetShop.id, offset);
    const sObj = shopsData.find((x) => x.id === targetShop.id);
    if (sObj) {
      sObj.pin_cam_dx = offset.dx;
      sObj.pin_cam_dy = offset.dy;
      sObj.pin_cam_dz = offset.dz;
    }
    const cb = onViewSaveCallback;
    exitPinPlacement();
    if (cb) await cb(targetShop.id, offset);
    selectShop(targetShop.id, true);
    return;
  }

  if (!placingShop || !draftCoords) return;
  const shopId = placingShop.id;
  const coords = { ...draftCoords };
  const camOffset = draftCamOffset ? { ...draftCamOffset } : null;
  const cb = onPinSaveCallback;
  exitPinPlacement();
  if (cb) await cb(shopId, coords, camOffset);
});

cancelPinBtn.addEventListener("click", () => {
  const cb = onPinCancelCallback;
  exitPinPlacement();
  if (cb) cb();
});

window.SummitMap = {
  open() {
    initScene();
    setTimeout(handleResize, 30);
    rebuildPins();
  },
  setData({ shops, items, userId, isAdmin, onViewStock, onCopyCoords, onPinSave, onViewSave }) {
    shopsData = shops || [];
    itemsData = items || [];
    customViewMap.clear();
    shopsData.forEach((s) => {
      if (
        s.pin_cam_dx !== null && s.pin_cam_dx !== undefined && Number.isFinite(Number(s.pin_cam_dx)) &&
        s.pin_cam_dy !== null && s.pin_cam_dy !== undefined && Number.isFinite(Number(s.pin_cam_dy)) &&
        s.pin_cam_dz !== null && s.pin_cam_dz !== undefined && Number.isFinite(Number(s.pin_cam_dz))
      ) {
        customViewMap.set(s.id, {
          dx: Number(s.pin_cam_dx),
          dy: Number(s.pin_cam_dy),
          dz: Number(s.pin_cam_dz)
        });
      }
    });
    currentUserId = userId || null;
    isAdminUser = Boolean(isAdmin);
    if (onViewStock) onViewStockCallback = onViewStock;
    if (onCopyCoords) onCopyCoordsCallback = onCopyCoords;
    if (onPinSave) onPinSaveCallback = onPinSave;
    if (onViewSave) onViewSaveCallback = onViewSave;
    if (initialized) rebuildPins();
  },
  focusShop(shopId) {
    initScene();
    setTimeout(() => {
      handleResize();
      selectShop(shopId, true);
    }, 60);
  },
  startPinPlacement(shop, onSave, onCancel) {
    initScene();
    setTimeout(() => {
      handleResize();
      startPinPlacement(shop, onSave, onCancel);
    }, 60);
  },
  exitPinPlacement,
  enterStreetView,
  exitStreetView
};
