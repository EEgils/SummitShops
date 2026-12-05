// ============================================================
// SUMMITSHOPS V4 — 3D SPAWN MAP VIEWER (SOFT EVEN LIGHTING)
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
let defaultCamPos = new THREE.Vector3(120, 100, 120);

let shopsData = [];
let itemsData = [];
let currentUserId = null;
let isAdminUser = false;
let selectedShopId = null;
let filterQuery = "";

let placingShop = null;
let draftCoords = null;
let onPinSaveCallback = null;
let onPinCancelCallback = null;
let onViewStockCallback = null;
let onCopyCoordsCallback = null;

let beaconGroup = null;
let draftBeacon = null;
const pinDomMap = new Map();
let draftPinEl = null;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0;
let downY = 0;

let animTargetPos = null;
let animTargetLook = null;

const viewportEl = document.getElementById("mapViewport");
const canvasEl = document.getElementById("mapCanvas");
const pinsLayerEl = document.getElementById("mapPinsLayer");
const loadingOverlayEl = document.getElementById("mapLoadingOverlay");
const loaderTitleEl = document.getElementById("mapLoaderTitle");
const loaderBarEl = document.getElementById("mapLoaderBar");
const loaderSubEl = document.getElementById("mapLoaderSub");

const mapSearchInput = document.getElementById("mapSearchInput");
const topViewBtn = document.getElementById("mapTopViewBtn");
const resetViewBtn = document.getElementById("mapResetViewBtn");

const pinModeBanner = document.getElementById("pinModeBanner");
const pinModeTitle = document.getElementById("pinModeTitle");
const pinModeHint = document.getElementById("pinModeHint");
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
const popupMovePinBtn = document.getElementById("popupMovePinBtn");
const popupCloseBtn = document.getElementById("popupCloseBtn");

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

  camera = new THREE.PerspectiveCamera(45, w / h, 0.5, 4000);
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
  controls.dampingFactor = 0.08;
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

      const box = new THREE.Box3().setFromObject(mapRoot);
      box.getCenter(modelCenter);
      box.getSize(modelSize);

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
  });

  canvasEl.addEventListener("pointerup", (e) => {
    if (!placingShop || !mapRoot) return;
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

function rebuildPins() {
  if (!initialized) return;

  while (beaconGroup.children.length > 0) {
    beaconGroup.remove(beaconGroup.children[0]);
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
    btn.innerHTML = `<span class="pin-dot ${shop.is_open ? "" : "closed"}"></span><span></span>`;
    const label = shop.plot_number ? `${shop.shop_name} (${shop.plot_number})` : shop.shop_name;
    btn.querySelector("span:last-child").textContent = label;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (placingShop) return;
      selectShop(shop.id, true);
    });

    pinsLayerEl.appendChild(btn);
    pinDomMap.set(shop.id, { el: btn, shop, beacon });
  });
}

function updateDraftMarker() {
  if (draftBeacon) {
    scene.remove(draftBeacon);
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
  draftPinEl.innerHTML = `<span class="pin-dot draft"></span><span></span>`;
  draftPinEl.querySelector("span:last-child").textContent = `${placingShop.shop_name} (New Pin)`;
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

  pinDomMap.forEach(({ el, shop, beacon }) => {
    const h = beacon.userData.pinHeight || 12;
    const pos = projectToScreen(new THREE.Vector3(shop.map_x, shop.map_y + h + 1.5, shop.map_z));
    if (!pos.visible) {
      el.classList.add("hidden");
    } else {
      el.classList.remove("hidden");
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
    }
  });

  if (draftPinEl && draftCoords && draftBeacon) {
    const h = draftBeacon.userData.pinHeight || 12;
    const pos = projectToScreen(new THREE.Vector3(draftCoords.x, draftCoords.y + h + 1.5, draftCoords.z));
    if (!pos.visible) {
      draftPinEl.classList.add("hidden");
    } else {
      draftPinEl.classList.remove("hidden");
      draftPinEl.style.left = `${pos.x}px`;
      draftPinEl.style.top = `${pos.y}px`;
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  if (!initialized) return;

  if (animTargetPos && animTargetLook) {
    camera.position.lerp(animTargetPos, 0.08);
    controls.target.lerp(animTargetLook, 0.08);
    if (camera.position.distanceTo(animTargetPos) < 0.4) {
      animTargetPos = null;
      animTargetLook = null;
    }
  }

  controls.update();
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
    if (host === "i.imgur.com") {
      return parsed.href;
    }
    if (host === "imgur.com" || host === "www.imgur.com") {
      const parts = parsed.pathname.replace(/^\/+/, "").split("/").filter(Boolean);
      if (!parts.length) return "";
      if (parts[0] === "a" || parts[0] === "gallery") {
        return "";
      }
      const id = parts[0].split(".")[0];
      if (id) {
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
    popupShopImg.onerror = () => {
      popupShopImg.src = "";
      popupShopImg.classList.add("hidden");
    };
    popupShopImg.src = safeImg;
    popupShopImg.alt = shop.shop_name || "Shop preview";
    popupShopImg.classList.remove("hidden");
  } else {
    popupShopImg.onerror = null;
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

  popupShopCoords.textContent = shop.coordinates;
  popupShopCoords.onclick = () => onCopyCoordsCallback && onCopyCoordsCallback(shop.coordinates);

  popupViewStockBtn.onclick = () => onViewStockCallback && onViewStockCallback(shop.id);

  const canMovePin = Boolean(isAdminUser || (currentUserId && (shop.owner_id || shop.id) === currentUserId));
  popupMovePinBtn.classList.toggle("hidden", !canMovePin);
  popupMovePinBtn.onclick = () => startPinPlacement(shop, onPinSaveCallback, null);

  popupEl.classList.remove("hidden");
  rebuildPins();

  if (focusCamera && shop.map_x !== null && shop.map_x !== undefined) {
    focusOnPoint(shop.map_x, shop.map_y, shop.map_z);
  }
}

function focusOnPoint(x, y, z) {
  animTargetLook = new THREE.Vector3(x, y + 4, z);
  animTargetPos = new THREE.Vector3(x + 42, y + 38, z + 42);
}

function startPinPlacement(shop, onSave, onCancel) {
  placingShop = shop;
  draftCoords = null;
  onPinSaveCallback = onSave;
  onPinCancelCallback = onCancel;

  popupEl.classList.add("hidden");
  viewportEl.classList.add("placing-pin");
  pinModeBanner.classList.remove("hidden");
  pinModeTitle.textContent = `Placing pin for ${shop.shop_name}`;
  pinModeHint.textContent = "Click directly on the shop building in the 3D map to drop a pin.";
  confirmPinBtn.classList.add("hidden");

  if (shop.map_x !== null && shop.map_x !== undefined) {
    focusOnPoint(shop.map_x, shop.map_y, shop.map_z);
  }
  updateDraftMarker();
}

function exitPinPlacement() {
  placingShop = null;
  draftCoords = null;
  viewportEl.classList.remove("placing-pin");
  pinModeBanner.classList.add("hidden");
  updateDraftMarker();
}

resetViewBtn.addEventListener("click", () => {
  animTargetPos = defaultCamPos.clone();
  animTargetLook = modelCenter.clone();
});

topViewBtn.addEventListener("click", () => {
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

confirmPinBtn.addEventListener("click", async () => {
  if (!placingShop || !draftCoords) return;
  const shopId = placingShop.id;
  const coords = { ...draftCoords };
  const cb = onPinSaveCallback;
  exitPinPlacement();
  if (cb) await cb(shopId, coords);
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
  setData({ shops, items, userId, isAdmin, onViewStock, onCopyCoords, onPinSave }) {
    shopsData = shops || [];
    itemsData = items || [];
    currentUserId = userId || null;
    isAdminUser = Boolean(isAdmin);
    if (onViewStock) onViewStockCallback = onViewStock;
    if (onCopyCoords) onCopyCoordsCallback = onCopyCoords;
    if (onPinSave) onPinSaveCallback = onPinSave;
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
  exitPinPlacement
};
