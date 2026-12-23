// ============================================================
// SUMMITSHOPS — 3D SPAWN MAP VIEWER (ON-DEMAND WEBGL + GPU PINS)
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
let gltfLoader = null;
let isLoadingModel = false;
let modelLoaded = false;
let isMapActive = false;
let isMiniMode = false;
let rafId = null;

let readyResolve = null;
const readyPromise = new Promise((resolve) => {
  readyResolve = resolve;
});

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
let editableShopIdSet = new Set();
let activeMapViewMode = "orbit";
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
let onShareShopCallback = null;
let onPinClickedCallback = null;

let beaconGroup = null;
let draftBeacon = null;
const pinDomMap = new Map();
const customViewMap = new Map();
const clusterDomPool = [];
let draftPinEl = null;
const CLUSTER_RADIUS_PX = 48;

const raycaster = new THREE.Raycaster();
const downRaycaster = new THREE.Raycaster();
let cachedWalkMeshes = null;

const moveVelocity = new THREE.Vector3(0, 0, 0);
const reusableForwardVec = new THREE.Vector3();
const reusableRightVec = new THREE.Vector3();
const reusableMoveDir = new THREE.Vector3();
const reusableDownOrigin = new THREE.Vector3();
const reusableProjectVec = new THREE.Vector3();
const downDir = new THREE.Vector3(0, -1, 0);
const pointer = new THREE.Vector2();

let downX = 0;
let downY = 0;

let animTargetPos = null;
let animTargetLook = null;

const moveKeys = new Set();
const touchMoveDirs = new Set();
let isShiftHeld = false;
let isCtrlHeld = false;
let lastFrameTime = performance.now();
const EYE_HEIGHT = 1.75;

const mapStageHomeEl = document.getElementById("mapStageHome");
const viewportEl = document.getElementById("mapViewport");
const canvasEl = document.getElementById("mapCanvas");
const pinsLayerEl = document.getElementById("mapPinsLayer");
const loadingOverlayEl = document.getElementById("mapLoadingOverlay");
const loaderBoxEl = document.getElementById("mapLoaderBox");
const loaderTitleEl = document.getElementById("mapLoaderTitle");
const loaderTrackEl = document.getElementById("mapLoaderTrack");
const loaderBarEl = document.getElementById("mapLoaderBar");
const loaderSubEl = document.getElementById("mapLoaderSub");
const loaderActionsEl = document.getElementById("mapLoaderActions");
const retryLoadBtn = document.getElementById("mapRetryLoadBtn");

const mapSearchInput = document.getElementById("mapSearchInput");
const orbitViewBtn = document.getElementById("mapOrbitViewBtn");
const topViewBtn = document.getElementById("mapTopViewBtn");
const streetViewBtn = document.getElementById("mapStreetViewBtn");
const resetViewBtn = document.getElementById("mapResetViewBtn");
const controlsHelpBtn = document.getElementById("mapControlsHelpBtn");
const controlsPopoverEl = document.getElementById("mapControlsPopover");
const zoomInBtn = document.getElementById("mapZoomInBtn");
const zoomOutBtn = document.getElementById("mapZoomOutBtn");
const streetMobilePad = document.getElementById("streetMobilePad");

const pinModeBanner = document.getElementById("pinModeBanner");
const pinModeTitle = document.getElementById("pinModeTitle");
const pinModeHint = document.getElementById("pinModeHint");
const resetViewAngleBtn = document.getElementById("resetViewAngleBtn");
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
const popupShareShopBtn = document.getElementById("popupShareShopBtn");
const popupManageRow = document.getElementById("popupManageRow");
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

function startRenderLoop() {
  if (!initialized || !isMapActive || document.hidden || rafId !== null) return;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(animate);
}

function stopRenderLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearMovement();
    stopRenderLoop();
  } else if (isMapActive) {
    startRenderLoop();
  }
});

function loadMapModel() {
  if (!gltfLoader || modelLoaded || isLoadingModel) return;
  isLoadingModel = true;

  loadingOverlayEl?.classList.remove("hidden");
  loaderBoxEl?.classList.remove("is-error");
  loaderTrackEl?.classList.remove("hidden");
  loaderActionsEl?.classList.add("hidden");
  if (loaderTitleEl) loaderTitleEl.textContent = "Loading 3D spawn map...";
  if (loaderBarEl) loaderBarEl.style.width = "12%";
  if (loaderSubEl) loaderSubEl.textContent = `Loading ${MODEL_URL}`;

  gltfLoader.load(
    MODEL_URL,
    (gltf) => {
      isLoadingModel = false;
      mapRoot = gltf.scene;
      cachedWalkMeshes = null;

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
      loadingOverlayEl?.classList.add("hidden");
      rebuildPins();
      if (readyResolve) {
        readyResolve();
        readyResolve = null;
      }
      if (isMapActive) startRenderLoop();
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
      isLoadingModel = false;
      console.error("Failed to load 3D map:", err);
      loaderBoxEl?.classList.add("is-error");
      loaderTrackEl?.classList.add("hidden");
      loaderActionsEl?.classList.remove("hidden");
      loaderTitleEl.textContent = `3D model unavailable (${MODEL_URL})`;
      loaderBarEl.style.width = "0%";
      loaderSubEl.textContent = "Place map.glb alongside index.html to enable the interactive 3D spawn view.";
    }
  );
}

retryLoadBtn?.addEventListener("click", () => {
  loadMapModel();
});

function initScene() {
  if (initialized) {
    handleResize();
    return;
  }
  initialized = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090a0d);

  const w = viewportEl.clientWidth || 800;
  const h = viewportEl.clientHeight || 520;

  camera = new THREE.PerspectiveCamera(48, w / h, 0.25, 4000);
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
  controls.rotateSpeed = 0.6;
  controls.screenSpacePanning = false;
  controls.maxPolarAngle = Math.PI - 0.04;
  controls.minDistance = 2;
  controls.maxDistance = 1200;

  controls.addEventListener("start", () => {
    animTargetPos = null;
    animTargetLook = null;
    if (editingViewShop) {
      draftCamOffset = null;
    }
  });

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/libs/draco/gltf/");

  gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  loadMapModel();

  canvasEl.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  canvasEl.addEventListener("pointerup", (e) => {
    if (!placingShop || editingViewShop || !mapRoot) return;
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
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
    pinModeHint.textContent = "Pin placed! Optional: adjust the camera angle visitors will see, then click Save Pin.";
  });

  window.addEventListener("resize", handleResize);
  if (typeof ResizeObserver !== "undefined" && viewportEl) {
    const ro = new ResizeObserver(() => handleResize());
    ro.observe(viewportEl);
  }
  startRenderLoop();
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
  const targets = getWalkableMeshes();
  if (!targets.length) return null;

  const startY = referenceY !== null ? referenceY + 4 : modelBox.max.y + 10;
  reusableDownOrigin.set(x, startY, z);
  downRaycaster.set(reusableDownOrigin, downDir);
  downRaycaster.far = Math.max(120, modelSize.y + 20);

  const hits = downRaycaster.intersectObjects(targets, false);
  if (!hits.length) return null;

  if (referenceY !== null) {
    const stepUpMax = referenceY + 1.6;
    const nearbyHit = hits.find((h) => h.point.y <= stepUpMax);
    if (nearbyHit) return nearbyHit.point.y;
  }

  return hits[hits.length - 1].point.y;
}

function isNearStreetLevel() {
  if (!camera || !controls) return false;
  return camera.position.distanceTo(controls.target) <= 18;
}

function updateUnifiedMovement(dt) {
  if (!initialized || !camera || !controls) return;

  const forwardInput =
    (moveKeys.has("KeyW") || moveKeys.has("ArrowUp") || touchMoveDirs.has("forward") ? 1 : 0) -
    (moveKeys.has("KeyS") || moveKeys.has("ArrowDown") || touchMoveDirs.has("backward") ? 1 : 0);
  const strafeInput =
    (moveKeys.has("KeyD") || moveKeys.has("ArrowRight") || touchMoveDirs.has("right") ? 1 : 0) -
    (moveKeys.has("KeyA") || moveKeys.has("ArrowLeft") || touchMoveDirs.has("left") ? 1 : 0);
  const shiftHeld = isShiftHeld || moveKeys.has("ShiftLeft") || moveKeys.has("ShiftRight");
  const ctrlHeld = isCtrlHeld || moveKeys.has("ControlLeft") || moveKeys.has("ControlRight");

  const verticalInput = (moveKeys.has("Space") ? 1 : 0) - (shiftHeld || moveKeys.has("KeyC") ? 1 : 0);
  const isSprinting = ctrlHeld;

  const hasInput = forwardInput !== 0 || strafeInput !== 0 || verticalInput !== 0;
  if (hasInput) {
    animTargetPos = null;
    animTargetLook = null;
    if (editingViewShop) {
      draftCamOffset = null;
    }
  }

  const camDist = camera.position.distanceTo(controls.target);
  const altitudeFactor = Math.max(1, Math.min(3.2, camDist / 35));
  const baseSpeed = isSprinting ? 26 : 13;
  const maxSpeed = baseSpeed * altitudeFactor;

  camera.getWorldDirection(reusableForwardVec);
  reusableForwardVec.y = 0;
  if (reusableForwardVec.lengthSq() < 1e-6) {
    reusableForwardVec.set(0, 0, -1);
  } else {
    reusableForwardVec.normalize();
  }
  reusableRightVec.set(-reusableForwardVec.z, 0, reusableForwardVec.x);

  reusableMoveDir.set(0, 0, 0);
  if (forwardInput !== 0 || strafeInput !== 0) {
    reusableMoveDir
      .addScaledVector(reusableForwardVec, forwardInput)
      .addScaledVector(reusableRightVec, strafeInput)
      .normalize();
  }

  const desiredVx = reusableMoveDir.x * maxSpeed;
  const desiredVz = reusableMoveDir.z * maxSpeed;
  const desiredVy = verticalInput * (baseSpeed * 0.85 * altitudeFactor);
  const accelRate = hasInput ? 55 : 42;
  const blend = Math.min(1, dt * accelRate);

  moveVelocity.x += (desiredVx - moveVelocity.x) * blend;
  moveVelocity.y += (desiredVy - moveVelocity.y) * blend;
  moveVelocity.z += (desiredVz - moveVelocity.z) * blend;

  if (moveVelocity.length() < 0.01) return;

  let dx = moveVelocity.x * dt;
  let dy = moveVelocity.y * dt;
  let dz = moveVelocity.z * dt;

  if (modelBox && !modelBox.isEmpty()) {
    const nextX = Math.max(modelBox.min.x - 8, Math.min(modelBox.max.x + 8, camera.position.x + dx));
    const nextZ = Math.max(modelBox.min.z - 8, Math.min(modelBox.max.z + 8, camera.position.z + dz));
    dx = nextX - camera.position.x;
    dz = nextZ - camera.position.z;
  }

  camera.position.x += dx;
  camera.position.y += dy;
  camera.position.z += dz;
  controls.target.x += dx;
  controls.target.y += dy;
  controls.target.z += dz;
}

function clearMovement() {
  moveKeys.clear();
  touchMoveDirs.clear();
  isShiftHeld = false;
  isCtrlHeld = false;
  moveVelocity.set(0, 0, 0);
}

window.addEventListener("keydown", (e) => {
  isShiftHeld = Boolean(e.shiftKey);
  isCtrlHeld = Boolean(e.ctrlKey);
  if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
    moveKeys.add("ShiftLeft");
  }
  if (e.key === "Control" || e.code === "ControlLeft" || e.code === "ControlRight") {
    moveKeys.add("ControlLeft");
  }

  if (!initialized || !isMapActive || isMiniMode) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (document.querySelector("dialog[open]")) return;

  if (
    [
      "KeyW", "KeyA", "KeyS", "KeyD",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
      "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight",
      "Space", "KeyC"
    ].includes(e.code)
  ) {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    moveKeys.add(e.code);
    return;
  }

  if (e.code === "KeyG" && camera && controls) {
    const groundY = findStreetGroundY(camera.position.x, camera.position.z, camera.position.y - EYE_HEIGHT);
    if (groundY !== null) {
      const targetY = groundY + EYE_HEIGHT;
      const deltaY = targetY - camera.position.y;
      camera.position.y = targetY;
      controls.target.y += deltaY;
      controls.update();
    }
  }
}, true);

window.addEventListener("keyup", (e) => {
  isShiftHeld = Boolean(e.shiftKey);
  isCtrlHeld = Boolean(e.ctrlKey);
  if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
    moveKeys.delete("ShiftLeft");
    moveKeys.delete("ShiftRight");
  }
  if (e.key === "Control" || e.code === "ControlLeft" || e.code === "ControlRight") {
    moveKeys.delete("ControlLeft");
    moveKeys.delete("ControlRight");
  }
  moveKeys.delete(e.code);
}, true);

window.addEventListener("blur", () => {
  clearMovement();
});

if (streetMobilePad) {
  streetMobilePad.querySelectorAll("[data-walk-dir]").forEach((btn) => {
    const dir = btn.dataset.walkDir;
    const startDir = (e) => {
      e.preventDefault();
      e.stopPropagation();
      touchMoveDirs.add(dir);
      btn.classList.add("active");
    };
    const endDir = (e) => {
      if (e) e.stopPropagation();
      touchMoveDirs.delete(dir);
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

function cleanMapPlotLabel(rawPlot, shopName) {
  const plot = String(rawPlot || "").trim();
  if (!plot || /^(none|null|undefined|n\/a|na|-|—)$/i.test(plot)) return "";
  if (plot.toLowerCase() === String(shopName || "").trim().toLowerCase()) return "";
  // Generic hall designations collide across multiple public halls; keep shop name instead.
  if (/^(trading\s+hall|public\s+hall|spawn\s+hall)$/i.test(plot)) return "";
  return plot;
}

function formatCompactShopLabel(shop) {
  const name = (shop.shop_name || "").trim();
  const plot = cleanMapPlotLabel(shop.plot_number, name);
  if (plot && name) {
    // Strip redundant leading "Plot " prefix on compact pins for consistent labeling (e.g., "D-08").
    const shortPlot = plot.replace(/^plot\s+/i, "").trim();
    if (shortPlot) return shortPlot;
  }
  return name || plot || "Shop";
}

function formatFullShopLabel(shop) {
  const name = (shop.shop_name || "").trim();
  const plot = cleanMapPlotLabel(shop.plot_number, name);
  if (plot && name) {
    const shortPlot = plot.replace(/^plot\s+/i, "").trim();
    return `${name} (${shortPlot})`;
  }
  return name || plot || "Shop";
}

function getZoomScaleFactor() {
  if (!camera || !controls) return 1;
  const dist = camera.position.distanceTo(controls.target);
  const maxDim = Math.max(modelSize.x, modelSize.z, 120);
  const ratio = dist / maxDim;
  const clamped = Math.max(0.74, Math.min(1.0, 1.08 - ratio * 0.35));
  return Number(clamped.toFixed(3));
}

function isZoomedOutEnoughToCluster() {
  if (!camera || !controls) return false;
  const dist = camera.position.distanceTo(controls.target);
  const maxDim = Math.max(modelSize.x, modelSize.z, 120);
  return dist > maxDim * 0.48;
}

function syncPinLabelText(entry, isHovered = false) {
  const { el, shop } = entry;
  const labelSpan = el.querySelector(".pin-label");
  if (!labelSpan) return;
  const showFull = isNearStreetLevel() || Boolean(filterQuery) || shop.id === selectedShopId || isHovered;
  const nextText = showFull ? formatFullShopLabel(shop) : formatCompactShopLabel(shop);
  if (labelSpan.textContent !== nextText) {
    labelSpan.textContent = nextText;
  }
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
    const color = shop.id === selectedShopId ? 0xe4b455 : shop.is_open ? 0x67c98b : 0xeb7675;
    const beacon = createBeaconMesh(shop.map_x, shop.map_y, shop.map_z, color);
    beacon.userData.shopId = shop.id;
    beaconGroup.add(beacon);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `map-pin ${shop.id === selectedShopId ? "selected" : ""}`;
    btn.innerHTML = `<span class="pin-dot ${shop.is_open ? "" : "closed"}"></span><span class="pin-label"></span>`;
    btn.querySelector(".pin-label").textContent =
      filterQuery || shop.id === selectedShopId ? formatFullShopLabel(shop) : formatCompactShopLabel(shop);

    const entry = { el: btn, shop, beacon };
    btn.addEventListener("mouseenter", () => syncPinLabelText(entry, true));
    btn.addEventListener("mouseleave", () => syncPinLabelText(entry, false));
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (placingShop) return;
      if (onPinClickedCallback) onPinClickedCallback(shop.id);
      selectShop(shop.id, true, { showPopup: !isMiniMode });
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

  draftBeacon = createBeaconMesh(draftCoords.x, draftCoords.y, draftCoords.z, 0xe4b455);
  scene.add(draftBeacon);

  draftPinEl = document.createElement("div");
  draftPinEl.className = "map-pin draft";
  draftPinEl.innerHTML = `<span class="pin-dot draft"></span><span class="pin-label"></span>`;
  draftPinEl.querySelector(".pin-label").textContent = `${placingShop.shop_name} (New Pin)`;
  pinsLayerEl.appendChild(draftPinEl);
}

function projectToScreen(x, y, z, outObj) {
  reusableProjectVec.set(x, y, z).project(camera);
  const w = viewportEl.clientWidth;
  const h = viewportEl.clientHeight;
  const px = (reusableProjectVec.x * 0.5 + 0.5) * w;
  const py = (-reusableProjectVec.y * 0.5 + 0.5) * h;
  // Cull pins outside the visible viewport frame so pills never clip/peek along the canvas border.
  const padX = 12;
  const padTop = 26;
  const padBottom = 6;
  const inBounds =
    reusableProjectVec.z < 1 &&
    px >= padX &&
    px <= w - padX &&
    py >= padTop &&
    py <= h - padBottom;
  outObj.visible = inBounds;
  outObj.x = px;
  outObj.y = py;
  return outObj;
}

function positionPinGPU(el, x, y, scale) {
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale})`;
}

const tempProj = { visible: false, x: 0, y: 0 };

function updatePinPositions() {
  if (!initialized) return;

  const scale = getZoomScaleFactor();
  const streetLevel = isNearStreetLevel();
  const shouldCluster = !streetLevel && isZoomedOutEnoughToCluster() && !filterQuery;

  const projectedEntries = [];
  pinDomMap.forEach((entry) => {
    const { el, shop, beacon } = entry;
    const anchorY = streetLevel
      ? Number(shop.map_y) + 2.8
      : Number(shop.map_y) + (beacon.userData.pinHeight || 12) + 1.5;
    projectToScreen(Number(shop.map_x), anchorY, Number(shop.map_z), tempProj);
    if (!tempProj.visible) {
      el.classList.add("hidden");
    } else {
      projectedEntries.push({ entry, x: tempProj.x, y: tempProj.y });
    }
  });

  hideAllClusterEls();

  if (!shouldCluster) {
    projectedEntries.forEach(({ entry, x, y }) => {
      entry.el.classList.remove("hidden");
      positionPinGPU(entry.el, x, y, scale);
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
        if (Math.hypot(base.x - other.x, base.y - other.y) <= CLUSTER_RADIUS_PX) {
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
        cEl.querySelector(".pin-label").textContent = `${group.length} shops`;
        positionPinGPU(cEl, avgX, avgY, scale);
        cEl.dataset.cx = String(cx);
        cEl.dataset.cy = String(cy);
        cEl.dataset.cz = String(cz);
      } else {
        group.forEach((g) => {
          g.entry.el.classList.remove("hidden");
          positionPinGPU(g.entry.el, g.x, g.y, scale);
        });
      }
    }
  }

  if (draftPinEl && draftCoords && draftBeacon) {
    const h = draftBeacon.userData.pinHeight || 12;
    projectToScreen(draftCoords.x, draftCoords.y + h + 1.5, draftCoords.z, tempProj);
    if (!tempProj.visible) {
      draftPinEl.classList.add("hidden");
    } else {
      draftPinEl.classList.remove("hidden");
      positionPinGPU(draftPinEl, tempProj.x, tempProj.y, scale);
    }
  }
}

function animate(now = performance.now()) {
  if (!isMapActive || document.hidden) {
    rafId = null;
    return;
  }
  rafId = requestAnimationFrame(animate);

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (!initialized) return;

  updateUnifiedMovement(dt);

  if (animTargetPos && animTargetLook) {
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

function selectShop(shopId, focusCamera = false, options = {}) {
  const showPopup = options.showPopup !== false;
  selectedShopId = shopId;
  const shop = shopsData.find((s) => String(s.id) === String(shopId));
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

  const itemCount = itemsData.filter((i) => String(i.shop_id) === String(shop.id)).length;
  const rawPlot = String(shop.plot_number || "").trim();
  const cleanPlot =
    !rawPlot || /^(none|null|undefined|n\/a|na|-|—)$/i.test(rawPlot) ||
    rawPlot.toLowerCase() === String(shop.mc_username || "").trim().toLowerCase() ||
    rawPlot.toLowerCase() === String(shop.shop_name || "").trim().toLowerCase()
      ? ""
      : rawPlot;
  const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
  popupShopName.textContent = shop.shop_name;
  popupShopOwner.textContent = `${shop.mc_username}${plotPart} · ${itemCount} item${itemCount === 1 ? "" : "s"}`;
  const rawDesc = String(shop.description || "").trim();
  const cleanDesc =
    !rawDesc || /^(none|null|undefined|n\/a|na|-|—)$/i.test(rawDesc) ||
    rawDesc.toLowerCase() === String(shop.mc_username || "").trim().toLowerCase() ||
    rawDesc.toLowerCase() === String(shop.shop_name || "").trim().toLowerCase() ||
    rawDesc.toLowerCase() === rawPlot.toLowerCase()
      ? ""
      : rawDesc;
  popupShopDesc.textContent = cleanDesc;
  popupShopDesc.classList.toggle("hidden", !cleanDesc);

  popupShopStatus.innerHTML = `<span class="status-dot"></span>${shop.is_open ? "Open" : "Closed"}`;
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
  if (popupShareShopBtn) {
    popupShareShopBtn.onclick = () => onShareShopCallback && onShareShopCallback(shop.id);
  }

  const canManage = Boolean(
    isAdminUser ||
    editableShopIdSet.has(String(shop.id)) ||
    (currentUserId && (shop.owner_id || shop.id) === currentUserId)
  );
  if (popupManageRow) popupManageRow.classList.toggle("hidden", !canManage);
  popupEditViewBtn.classList.toggle("hidden", !canManage);
  popupEditViewBtn.onclick = () => startViewAngleEdit(shop, onViewSaveCallback, null);

  popupMovePinBtn.classList.toggle("hidden", !canManage);
  popupMovePinBtn.onclick = () => startPinPlacement(shop, onPinSaveCallback, null);

  popupEl.classList.toggle("hidden", !showPopup);
  if (showPopup && typeof window !== "undefined" && window.gsap) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.gsap.fromTo(
      popupEl,
      reduced ? { autoAlpha: 0 } : { y: 10, scale: 0.98, autoAlpha: 0 },
      {
        y: 0,
        scale: 1,
        autoAlpha: 1,
        duration: reduced ? 0.12 : 0.18,
        ease: "power3.out",
        overwrite: "auto",
        clearProps: "transform,opacity,visibility"
      }
    );
  }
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
  const { look, pos } = getShopCameraVectors(shop);
  animTargetLook = look;
  animTargetPos = pos;
}

function syncMapViewModeUI(mode) {
  activeMapViewMode = mode === "top" || mode === "street" ? mode : "orbit";
  const pairs = [
    [orbitViewBtn, "orbit"],
    [topViewBtn, "top"],
    [streetViewBtn, "street"]
  ];
  pairs.forEach(([btn, key]) => {
    if (!btn) return;
    const active = activeMapViewMode === key;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function dollyCamera(factor) {
  if (!initialized || !camera || !controls) return;
  animTargetPos = null;
  animTargetLook = null;
  const offset = camera.position.clone().sub(controls.target);
  const currentDist = offset.length();
  const nextDist = Math.max(controls.minDistance + 0.5, Math.min(controls.maxDistance, currentDist * factor));
  if (currentDist > 0.001) {
    offset.multiplyScalar(nextDist / currentDist);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
}

function setControlsPopoverOpen(open) {
  if (!controlsPopoverEl || !controlsHelpBtn) return;
  controlsPopoverEl.classList.toggle("hidden", !open);
  controlsHelpBtn.setAttribute("aria-expanded", String(Boolean(open)));
}

function startPinPlacement(shop, onSave, onCancel) {
  placingShop = shop;
  editingViewShop = null;
  draftCoords = null;
  draftCamOffset = null;
  onPinSaveCallback = onSave;
  onPinCancelCallback = onCancel;

  popupEl.classList.add("hidden");
  setControlsPopoverOpen(false);
  viewportEl.classList.add("placing-pin");
  pinModeBanner.classList.remove("hidden");
  pinModeTitle.textContent = `Placing pin for ${shop.shop_name}`;
  pinModeHint.textContent = "Click directly on the shop building in the 3D map to drop a pin.";
  if (resetViewAngleBtn) resetViewAngleBtn.classList.add("hidden");
  confirmPinBtn.textContent = "Save Pin";
  confirmPinBtn.classList.add("hidden");

  if (shop.map_x !== null && shop.map_x !== undefined) {
    focusOnShop(shop);
  }
  updateDraftMarker();
}

function startViewAngleEdit(shop, onSaveView, onCancel) {
  if (!shop || shop.map_x === null || shop.map_x === undefined) return;
  placingShop = shop;
  editingViewShop = shop;
  draftCoords = null;
  draftCamOffset = null;
  onViewSaveCallback = onSaveView;
  onPinCancelCallback = onCancel;

  popupEl.classList.add("hidden");
  setControlsPopoverOpen(false);
  viewportEl.classList.remove("placing-pin");
  pinModeBanner.classList.remove("hidden");
  pinModeTitle.textContent = `Set shop camera — ${shop.shop_name}`;
  pinModeHint.textContent = "Orbit, zoom, or move with WASD to frame your storefront, then click Save View.";

  const { look, pos } = getShopCameraVectors(shop);
  animTargetPos = null;
  animTargetLook = null;
  const prevMaxPolar = controls.maxPolarAngle;
  controls.maxPolarAngle = Math.PI - 0.01;
  camera.position.copy(pos);
  controls.target.copy(look);
  controls.update();
  controls.maxPolarAngle = prevMaxPolar;

  if (resetViewAngleBtn) resetViewAngleBtn.classList.remove("hidden");
  confirmPinBtn.textContent = "Save View";
  confirmPinBtn.classList.remove("hidden");
  updateDraftMarker();
}

function exitPinPlacement() {
  placingShop = null;
  editingViewShop = null;
  draftCoords = null;
  draftCamOffset = null;
  if (resetViewAngleBtn) resetViewAngleBtn.classList.add("hidden");
  confirmPinBtn.textContent = "Save Pin";
  viewportEl.classList.remove("placing-pin");
  pinModeBanner.classList.add("hidden");
  updateDraftMarker();
}

if (orbitViewBtn) {
  orbitViewBtn.addEventListener("click", () => {
    clearMovement();
    syncMapViewModeUI("orbit");
    const selected = selectedShopId ? shopsData.find((s) => String(s.id) === String(selectedShopId)) : null;
    if (selected && selected.map_x !== null && selected.map_x !== undefined) {
      focusOnShop(selected);
    } else {
      animTargetPos = defaultCamPos.clone();
      animTargetLook = modelCenter.clone();
    }
  });
}

resetViewBtn.addEventListener("click", () => {
  clearMovement();
  selectedShopId = null;
  popupEl.classList.add("hidden");
  syncMapViewModeUI("orbit");
  animTargetPos = defaultCamPos.clone();
  animTargetLook = modelCenter.clone();
  rebuildPins();
});

topViewBtn.addEventListener("click", () => {
  clearMovement();
  syncMapViewModeUI("top");
  const maxDim = Math.max(modelSize.x, modelSize.z, 60);
  animTargetLook = modelCenter.clone();
  animTargetPos = new THREE.Vector3(modelCenter.x, modelCenter.y + maxDim * 1.15, modelCenter.z + 0.1);
});

if (streetViewBtn) {
  streetViewBtn.addEventListener("click", () => {
    clearMovement();
    syncMapViewModeUI("street");
    const selected = selectedShopId ? shopsData.find((s) => String(s.id) === String(selectedShopId)) : null;
    if (selected && selected.map_x !== null && selected.map_x !== undefined) {
      const sx = Number(selected.map_x);
      const sy = Number(selected.map_y);
      const sz = Number(selected.map_z);
      const dirToCenter = new THREE.Vector2(modelCenter.x - sx, modelCenter.z - sz);
      if (dirToCenter.lengthSq() < 1) dirToCenter.set(1, 1);
      dirToCenter.normalize();
      const camX = sx + dirToCenter.x * 11;
      const camZ = sz + dirToCenter.y * 11;
      const groundY = findStreetGroundY(camX, camZ, sy);
      const camY = (groundY !== null ? groundY : sy) + EYE_HEIGHT;
      animTargetPos = new THREE.Vector3(camX, camY, camZ);
      animTargetLook = new THREE.Vector3(sx, sy + 2.2, sz);
    } else {
      const groundY = findStreetGroundY(modelCenter.x, modelCenter.z, null);
      const camY = (groundY !== null ? groundY : modelCenter.y + 4) + EYE_HEIGHT;
      animTargetPos = new THREE.Vector3(modelCenter.x, camY, modelCenter.z + 12);
      animTargetLook = new THREE.Vector3(modelCenter.x, camY - 0.3, modelCenter.z);
    }
  });
}

if (zoomInBtn) zoomInBtn.addEventListener("click", () => dollyCamera(0.76));
if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => dollyCamera(1.32));

if (controlsHelpBtn && controlsPopoverEl) {
  controlsHelpBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setControlsPopoverOpen(controlsPopoverEl.classList.contains("hidden"));
  });
  document.addEventListener("click", (e) => {
    if (controlsPopoverEl.classList.contains("hidden")) return;
    if (!controlsPopoverEl.contains(e.target) && e.target !== controlsHelpBtn && !controlsHelpBtn.contains(e.target)) {
      setControlsPopoverOpen(false);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !controlsPopoverEl.classList.contains("hidden")) {
      setControlsPopoverOpen(false);
    }
  });
}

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

if (resetViewAngleBtn) {
  resetViewAngleBtn.addEventListener("click", () => {
    const targetShop = editingViewShop || placingShop;
    if (!targetShop) return;
    const baseX = Number(targetShop.map_x);
    const baseY = Number(targetShop.map_y);
    const baseZ = Number(targetShop.map_z);
    draftCamOffset = { dx: 42, dy: 38, dz: 42 };
    animTargetLook = new THREE.Vector3(baseX, baseY + 4, baseZ);
    animTargetPos = new THREE.Vector3(baseX + 42, baseY + 38, baseZ + 42);
    pinModeHint.textContent = "Reset to default angle. Adjust if you like, then click Save View.";
  });
}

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
  const camOffset = draftCamOffset ? { ...draftCamOffset } : computeCurrentOffsetForShop(placingShop);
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
  mountInto(targetEl, { miniMode = true } = {}) {
    if (!targetEl || !viewportEl) return;
    isMiniMode = Boolean(miniMode);
    viewportEl.classList.toggle("is-mini-map", isMiniMode);
    if (isMiniMode) {
      popupEl.classList.add("hidden");
    }
    if (viewportEl.parentElement !== targetEl) {
      targetEl.appendChild(viewportEl);
    }
    isMapActive = true;
    initScene();
    requestAnimationFrame(() => {
      handleResize();
      rebuildPins();
      startRenderLoop();
    });
  },
  mountHome() {
    if (!mapStageHomeEl || !viewportEl) return;
    isMiniMode = false;
    viewportEl.classList.remove("is-mini-map");
    if (viewportEl.parentElement !== mapStageHomeEl) {
      mapStageHomeEl.appendChild(viewportEl);
    }
    if (initialized) {
      requestAnimationFrame(() => handleResize());
    }
  },
  open(options = {}) {
    this.mountHome();
    isMapActive = true;
    initScene();
    if (options && options.resetView) {
      selectedShopId = null;
      popupEl?.classList.add("hidden");
      clearMovement();
      syncMapViewModeUI("orbit");
      if (modelLoaded && controls) {
        animTargetPos = null;
        animTargetLook = null;
        camera.position.copy(defaultCamPos);
        controls.target.copy(modelCenter);
        controls.update();
      }
    }
    setTimeout(handleResize, 30);
    rebuildPins();
    startRenderLoop();
  },
  pause() {
    isMapActive = false;
    clearMovement();
    stopRenderLoop();
  },
  whenReady() {
    return modelLoaded ? Promise.resolve() : readyPromise;
  },
  setData({ shops, items, userId, isAdmin, editableShopIds, onViewStock, onCopyCoords, onShareShop, onPinClicked, onPinSave, onViewSave }) {
    shopsData = shops || [];
    itemsData = items || [];
    editableShopIdSet = new Set((editableShopIds || []).map((id) => String(id)));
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
    if (onShareShop) onShareShopCallback = onShareShop;
    if (onPinClicked) onPinClickedCallback = onPinClicked;
    if (onPinSave) onPinSaveCallback = onPinSave;
    if (onViewSave) onViewSaveCallback = onViewSave;
    if (initialized) rebuildPins();
  },
  focusShop(shopId, options = {}) {
    isMapActive = true;
    initScene();
    startRenderLoop();
    const resolvedOpts = { showPopup: !isMiniMode, ...options };
    this.whenReady().then(() => {
      handleResize();
      selectShop(shopId, true, resolvedOpts);
    });
  },
  hidePopup() {
    popupEl.classList.add("hidden");
  },
  startPinPlacement(shop, onSave, onCancel) {
    this.mountHome();
    isMapActive = true;
    initScene();
    startRenderLoop();
    this.whenReady().then(() => {
      handleResize();
      startPinPlacement(shop, onSave, onCancel);
    });
  },
  startViewAngleEdit(shop, onSaveView, onCancel) {
    this.mountHome();
    isMapActive = true;
    initScene();
    startRenderLoop();
    this.whenReady().then(() => {
      handleResize();
      startViewAngleEdit(shop, onSaveView, onCancel);
    });
  },
  exitPinPlacement,
  clearMovement
};
