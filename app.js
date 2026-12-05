// ============================================================
// SUMMITSHOPS V3 — HOME, MARKET, SHOPS, 3D MAP & PROFILE
// ============================================================

const isConfigured =
  APP_CONFIG.SUPABASE_URL &&
  APP_CONFIG.SUPABASE_ANON_KEY &&
  !APP_CONFIG.SUPABASE_URL.includes("YOUR_SUPABASE_URL") &&
  !APP_CONFIG.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY");

const sb = isConfigured
  ? window.supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY)
  : null;

// State
let currentUser = null;
let allShops = [];
let allItems = [];
let activeShopFilterId = null;
let selectedProfileShopId = undefined;

const DEMO_SHOPS = [
  {
    id: "demo-1",
    owner_id: "demo-u1",
    owner_discord: "Steve",
    mc_username: "Steve",
    shop_name: "Spawn Diamond Depot",
    dimension: "Overworld",
    coordinates: "120, -45",
    description: "Bulk blocks, enchanted books, and shulkers near spawn.",
    is_open: true,
    map_x: 0,
    map_y: 10,
    map_z: 0
  }
];

const DEMO_ITEMS = [
  {
    id: "item-1",
    shop_id: "demo-1",
    item_name: "Mending Book",
    category: "Enchanted Books",
    quantity: 1,
    price: 4,
    currency: "raw_gold",
    stock_status: "in_stock",
    notes: "Chest #2 on the left",
    created_at: new Date().toISOString()
  }
];

// DOM
const serverTitleEl = document.getElementById("serverTitle");
const setupBannerEl = document.getElementById("setupBanner");
const authControlsEl = document.getElementById("authControls");
const navProfileLink = document.getElementById("navProfileLink");
const navLinks = document.querySelectorAll(".nav-link");
const pageViews = {
  home: document.getElementById("page-home"),
  browse: document.getElementById("page-browse"),
  shops: document.getElementById("page-shops"),
  map: document.getElementById("page-map"),
  profile: document.getElementById("page-profile")
};

// Home DOM
const heroStatsEl = document.getElementById("heroStats");
const homeSearchForm = document.getElementById("homeSearchForm");
const homeSearchInput = document.getElementById("homeSearchInput");
const homeCategoryPills = document.getElementById("homeCategoryPills");
const homeRecentItemsEl = document.getElementById("homeRecentItems");
const homeOpenShopsEl = document.getElementById("homeOpenShops");

// Browse DOM
const browseCountEl = document.getElementById("browseCount");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const stockFilter = document.getElementById("stockFilter");
const sortFilter = document.getElementById("sortFilter");
const activeShopFilterBar = document.getElementById("activeShopFilterBar");
const activeShopFilterName = document.getElementById("activeShopFilterName");
const clearShopFilterBtn = document.getElementById("clearShopFilterBtn");
const itemsGridEl = document.getElementById("itemsGrid");
const itemsEmptyEl = document.getElementById("itemsEmpty");

// Shops DOM
const shopsCountEl = document.getElementById("shopsCount");
const shopSearchInput = document.getElementById("shopSearchInput");
const shopsGridEl = document.getElementById("shopsGrid");
const shopsEmptyEl = document.getElementById("shopsEmpty");

// Profile DOM
const profileSignedOut = document.getElementById("profileSignedOut");
const profileSignedIn = document.getElementById("profileSignedIn");
const profileLoginBtn = document.getElementById("profileLoginBtn");
const profileSignOutBtn = document.getElementById("profileSignOutBtn");
const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileStats = document.getElementById("profileStats");
const newShopBtn = document.getElementById("newShopBtn");
const myShopsListEl = document.getElementById("myShopsList");

const shopFormTitle = document.getElementById("shopFormTitle");
const deleteShopBtn = document.getElementById("deleteShopBtn");
const shopProfileForm = document.getElementById("shopProfileForm");
const editShopId = document.getElementById("editShopId");
const inputShopName = document.getElementById("inputShopName");
const inputMcUsername = document.getElementById("inputMcUsername");
const inputCoordinates = document.getElementById("inputCoordinates");
const inputDimension = document.getElementById("inputDimension");
const inputDescription = document.getElementById("inputDescription");
const inputIsOpen = document.getElementById("inputIsOpen");

const profilePinRow = document.getElementById("profilePinRow");
const profilePinText = document.getElementById("profilePinText");
const placePinFromProfileBtn = document.getElementById("placePinFromProfileBtn");
const clearPinFromProfileBtn = document.getElementById("clearPinFromProfileBtn");

const shopItemsPanel = document.getElementById("shopItemsPanel");
const selectedShopItemsTitle = document.getElementById("selectedShopItemsTitle");
const itemForm = document.getElementById("itemForm");
const editItemId = document.getElementById("editItemId");
const itemFormHeading = document.getElementById("itemFormHeading");
const cancelEditItemBtn = document.getElementById("cancelEditItemBtn");
const saveItemBtn = document.getElementById("saveItemBtn");
const inputItemName = document.getElementById("inputItemName");
const inputItemCategory = document.getElementById("inputItemCategory");
const inputItemQty = document.getElementById("inputItemQty");
const inputItemPrice = document.getElementById("inputItemPrice");
const inputItemCurrency = document.getElementById("inputItemCurrency");
const inputItemStock = document.getElementById("inputItemStock");
const inputItemNotes = document.getElementById("inputItemNotes");
const myItemsListEl = document.getElementById("myItemsList");

const toastEl = document.getElementById("toast");

// ============================================================
// UTILITIES
// ============================================================

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3000);
}

function stockLabel(status) {
  if (status === "in_stock") return "In Stock";
  if (status === "low_stock") return "Low Stock";
  return "Out of Stock";
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => showToast(`Copied: ${text}`));
}

function getDiscordInfo() {
  const meta = currentUser?.user_metadata || {};
  return {
    name: meta.full_name || meta.custom_claims?.global_name || meta.name || "Player",
    avatar: meta.avatar_url || "https://cdn.discordapp.com/embed/avatars/0.png"
  };
}

function getMyShops() {
  if (!currentUser) return [];
  return allShops.filter((s) => (s.owner_id || s.id) === currentUser.id);
}

function hasMapPin(shop) {
  return shop && shop.map_x !== null && shop.map_x !== undefined && shop.map_y !== null && shop.map_z !== null;
}

// ============================================================
// ROUTING
// ============================================================

function navigate(route) {
  const valid = ["home", "browse", "shops", "map", "profile"];
  const target = valid.includes(route) ? route : "home";
  if (window.location.hash !== `#${target}`) {
    window.location.hash = `#${target}`;
  }
  renderRoute(target);
}

function renderRoute(route) {
  Object.entries(pageViews).forEach(([key, el]) => {
    el.classList.toggle("hidden", key !== route);
  });
  navLinks.forEach((link) => {
    link.classList.toggle("active", link.dataset.route === route);
  });

  if (route === "profile") {
    renderProfilePage();
  }
  if (route === "map" && window.SummitMap) {
    syncMapData();
    window.SummitMap.open();
  }
  window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("hashchange", () => {
  const route = window.location.hash.replace("#", "") || "home";
  renderRoute(route);
});

// ============================================================
// MAP BRIDGE
// ============================================================

function syncMapData() {
  if (!window.SummitMap) return;
  window.SummitMap.setData({
    shops: allShops,
    items: allItems,
    userId: currentUser?.id || null,
    onViewStock: (shopId) => openShopStock(shopId),
    onCopyCoords: (coords) => copyText(coords),
    onPinSave: async (shopId, coords) => await saveShopPin(shopId, coords)
  });
}

async function saveShopPin(shopId, coords) {
  if (!sb || !currentUser) return;
  const { error } = await sb
    .from("shops")
    .update({
      map_x: coords.x,
      map_y: coords.y,
      map_z: coords.z,
      updated_at: new Date().toISOString()
    })
    .eq("id", shopId);

  if (error) {
    showToast("Failed to save pin: " + error.message);
    return;
  }

  await loadData();
  showToast("3D Map pin saved!");
  if (window.SummitMap) {
    window.SummitMap.focusShop(shopId);
  }
}

async function clearShopPin(shopId) {
  if (!sb || !currentUser) return;
  const { error } = await sb
    .from("shops")
    .update({
      map_x: null,
      map_y: null,
      map_z: null,
      updated_at: new Date().toISOString()
    })
    .eq("id", shopId);

  if (error) return showToast("Failed to remove pin: " + error.message);
  await loadData();
  showToast("Map pin removed.");
}

function openShopStock(shopId) {
  const shop = allShops.find((s) => s.id === shopId);
  if (!shop) return;
  activeShopFilterId = shopId;
  activeShopFilterName.textContent = shop.shop_name;
  activeShopFilterBar.classList.remove("hidden");
  renderBrowsePage();
  navigate("browse");
}

function locateShopOnMap(shopId) {
  navigate("map");
  if (window.SummitMap) {
    syncMapData();
    window.SummitMap.focusShop(shopId);
  }
}

// ============================================================
// INIT & AUTH
// ============================================================

async function init() {
  const title = APP_CONFIG.SERVER_NAME || "SummitShops";
  serverTitleEl.textContent = title;
  document.title = title;
  inputItemCurrency.value = APP_CONFIG.DEFAULT_CURRENCY || "raw_gold";

  const initialRoute = window.location.hash.replace("#", "") || "home";
  renderRoute(initialRoute);

  if (!isConfigured) {
    setupBannerEl.classList.remove("hidden");
    allShops = DEMO_SHOPS;
    allItems = DEMO_ITEMS;
    renderAuthControls();
    renderAll();
    return;
  }

  const { data: { session } } = await sb.auth.getSession();
  currentUser = session?.user || null;

  sb.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    renderAuthControls();
    renderProfilePage();
    syncMapData();
  });

  await loadData();
}

async function signInWithDiscord() {
  if (!isConfigured) return showToast("Configure Supabase in config.js first.");
  const redirectUrl = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: "discord",
    options: { redirectTo: redirectUrl }
  });
  if (error) showToast("Discord login failed: " + error.message);
}

async function signOut() {
  if (!sb) return;
  await sb.auth.signOut();
  currentUser = null;
  selectedProfileShopId = null;
  renderAuthControls();
  renderProfilePage();
  syncMapData();
  showToast("Signed out.");
}

function renderAuthControls() {
  if (!currentUser) {
    navProfileLink.classList.add("hidden");
    authControlsEl.innerHTML = `
      <button class="btn btn-discord btn-sm" id="discordLoginBtn">Sign in with Discord</button>
    `;
    document.getElementById("discordLoginBtn").addEventListener("click", signInWithDiscord);
    return;
  }

  navProfileLink.classList.remove("hidden");
  const { name, avatar } = getDiscordInfo();
  authControlsEl.innerHTML = `
    <a href="#profile" class="user-chip" title="Open Profile">
      <img src="${escapeHtml(avatar)}" alt="" />
      <span>${escapeHtml(name)}</span>
    </a>
  `;
}

// ============================================================
// DATA LOADING
// ============================================================

async function loadData() {
  const [shopsRes, itemsRes] = await Promise.all([
    sb.from("shops").select("*").order("updated_at", { ascending: false }),
    sb.from("items").select("*").order("created_at", { ascending: false })
  ]);

  if (shopsRes.error) showToast("Error loading shops: " + shopsRes.error.message);
  else allShops = shopsRes.data || [];

  if (itemsRes.error) showToast("Error loading items: " + itemsRes.error.message);
  else allItems = itemsRes.data || [];

  renderAuthControls();
  renderAll();
  syncMapData();
}

// ============================================================
// CARD TEMPLATES
// ============================================================

function itemCardHtml(item, shopMap) {
  const shop = shopMap.get(item.shop_id) || {};
  const coords = shop.coordinates || "Unknown";
  const dim = shop.dimension ? ` · ${shop.dimension}` : "";
  const mapBtn = hasMapPin(shop)
    ? `<button class="locate-btn" data-locate-shop="${escapeHtml(shop.id)}" title="Show on 3D Map">Map</button>`
    : "";

  return `
    <article class="card">
      <div class="card-head">
        <div>
          <div class="card-title">
            ${escapeHtml(item.item_name)}<span class="qty-tag">x${escapeHtml(item.quantity)}</span>
          </div>
          <div class="card-sub">${escapeHtml(item.category)}</div>
        </div>
        <span class="status-tag status-${escapeHtml(item.stock_status)}">${stockLabel(item.stock_status)}</span>
      </div>

      <div class="price-strip">
        <span class="price-val">${escapeHtml(item.price)}</span>
        <span class="price-cur">${escapeHtml(item.currency)}</span>
      </div>

      ${item.notes ? `<div class="card-note">${escapeHtml(item.notes)}</div>` : ""}

      <div class="card-foot">
        <div class="foot-row">
          <button class="shop-link-btn" data-filter-shop="${escapeHtml(item.shop_id)}">
            ${escapeHtml(shop.shop_name || "Unknown Shop")}
          </button>
          ${shop.is_open === false ? `<span class="status-tag status-closed">Closed</span>` : ""}
        </div>
        <div class="foot-row">
          <span>${escapeHtml(shop.mc_username || "Unknown")}</span>
          <div class="foot-btn-group">
            ${mapBtn}
            <button class="coords-btn" data-copy="${escapeHtml(coords)}" title="Copy coordinates">
              ${escapeHtml(coords)}${escapeHtml(dim)}
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function shopCardHtml(shop) {
  const count = allItems.filter((i) => i.shop_id === shop.id).length;
  const mapBtn = hasMapPin(shop)
    ? `<button class="locate-btn" data-locate-shop="${escapeHtml(shop.id)}">3D Map</button>`
    : "";

  return `
    <article class="card">
      <div class="card-head">
        <div>
          <div class="card-title">${escapeHtml(shop.shop_name)}</div>
          <div class="card-sub">${escapeHtml(shop.mc_username)} &middot; ${count} item${count === 1 ? "" : "s"}</div>
        </div>
        <span class="status-tag ${shop.is_open ? "status-open" : "status-closed"}">
          ${shop.is_open ? "Open" : "Closed"}
        </span>
      </div>

      ${shop.description ? `<p class="card-note">${escapeHtml(shop.description)}</p>` : ""}

      <div class="card-foot">
        <div class="foot-row">
          <button class="coords-btn" data-copy="${escapeHtml(shop.coordinates)}">
            ${escapeHtml(shop.coordinates)} · ${escapeHtml(shop.dimension)}
          </button>
          <div class="foot-btn-group">
            ${mapBtn}
            <button class="btn btn-sm btn-ghost" data-filter-shop="${escapeHtml(shop.id)}">Stock</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

// ============================================================
// RENDER PAGES
// ============================================================

function renderAll() {
  renderHomePage();
  renderBrowsePage();
  renderShopsPage();
  renderProfilePage();
}

function renderHomePage() {
  const openShops = allShops.filter((s) => s.is_open);
  heroStatsEl.textContent = `${allItems.length} listings across ${openShops.length} open shop${openShops.length === 1 ? "" : "s"}`;

  const shopMap = new Map(allShops.map((s) => [s.id, s]));
  const recent = allItems.slice(0, 6);
  homeRecentItemsEl.innerHTML = recent.length
    ? recent.map((item) => itemCardHtml(item, shopMap)).join("")
    : `<div class="empty-box" style="grid-column:1/-1;">No items listed yet.</div>`;

  const featuredShops = openShops.slice(0, 6);
  homeOpenShopsEl.innerHTML = featuredShops.length
    ? featuredShops.map(shopCardHtml).join("")
    : `<div class="empty-box" style="grid-column:1/-1;">No open shops yet.</div>`;
}

function renderBrowsePage() {
  const shopMap = new Map(allShops.map((s) => [s.id, s]));
  const query = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;
  const stock = stockFilter.value;
  const sort = sortFilter.value;

  let filtered = allItems.filter((item) => {
    const shop = shopMap.get(item.shop_id);
    if (activeShopFilterId && item.shop_id !== activeShopFilterId) return false;
    if (cat !== "all" && item.category !== cat) return false;
    if (stock !== "all" && item.stock_status !== stock) return false;

    if (query) {
      const text = [
        item.item_name,
        item.category,
        item.notes,
        item.currency,
        shop?.shop_name,
        shop?.mc_username,
        shop?.coordinates,
        shop?.dimension
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!text.includes(query)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === "price_asc") return Number(a.price) - Number(b.price);
    if (sort === "price_desc") return Number(b.price) - Number(a.price);
    if (sort === "name_asc") return a.item_name.localeCompare(b.item_name);
    return new Date(b.created_at) - new Date(a.created_at);
  });

  browseCountEl.textContent = `${filtered.length} item${filtered.length === 1 ? "" : "s"}`;

  if (!filtered.length) {
    itemsGridEl.innerHTML = "";
    itemsEmptyEl.classList.remove("hidden");
    return;
  }

  itemsEmptyEl.classList.add("hidden");
  itemsGridEl.innerHTML = filtered.map((item) => itemCardHtml(item, shopMap)).join("");
}

function renderShopsPage() {
  const q = shopSearchInput.value.trim().toLowerCase();
  const filtered = allShops.filter((s) => {
    if (!q) return true;
    return [s.shop_name, s.mc_username, s.coordinates, s.dimension, s.description]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  shopsCountEl.textContent = `${filtered.length} shop${filtered.length === 1 ? "" : "s"}`;

  if (!filtered.length) {
    shopsGridEl.innerHTML = "";
    shopsEmptyEl.classList.remove("hidden");
    return;
  }

  shopsEmptyEl.classList.add("hidden");
  shopsGridEl.innerHTML = filtered.map(shopCardHtml).join("");
}

// ============================================================
// PROFILE PAGE
// ============================================================

function renderProfilePage() {
  if (!currentUser) {
    profileSignedOut.classList.remove("hidden");
    profileSignedIn.classList.add("hidden");
    return;
  }

  profileSignedOut.classList.add("hidden");
  profileSignedIn.classList.remove("hidden");

  const { name, avatar } = getDiscordInfo();
  const myShops = getMyShops();
  const myShopIds = new Set(myShops.map((s) => s.id));
  const myTotalItems = allItems.filter((i) => myShopIds.has(i.shop_id)).length;

  profileAvatar.src = avatar;
  profileName.textContent = name;
  profileStats.textContent = `${myShops.length} shop${myShops.length === 1 ? "" : "s"} · ${myTotalItems} item${myTotalItems === 1 ? "" : "s"} listed`;

  if (selectedProfileShopId && !myShops.some((s) => s.id === selectedProfileShopId)) {
    selectedProfileShopId = myShops[0]?.id || null;
  } else if (selectedProfileShopId === undefined && myShops.length > 0) {
    selectedProfileShopId = myShops[0].id;
  }

  if (!myShops.length) {
    myShopsListEl.innerHTML = `<p class="muted" style="font-size:0.84rem;">You don't have any shops yet. Fill out the form to create your first one.</p>`;
  } else {
    myShopsListEl.innerHTML = myShops
      .map((s) => {
        const count = allItems.filter((i) => i.shop_id === s.id).length;
        const active = s.id === selectedProfileShopId ? "active" : "";
        const pinTag = hasMapPin(s) ? " · Pinned" : "";
        return `
          <button type="button" class="shop-select-btn ${active}" data-select-shop="${escapeHtml(s.id)}">
            <strong>${escapeHtml(s.shop_name)}</strong>
            <span>${escapeHtml(s.coordinates)} · ${count} item${count === 1 ? "" : "s"}${pinTag}</span>
          </button>
        `;
      })
      .join("");
  }

  populateShopWorkspace(myShops);
}

function populateShopWorkspace(myShops) {
  const shop = myShops.find((s) => s.id === selectedProfileShopId) || null;

  if (!shop) {
    shopFormTitle.textContent = "Create New Shop";
    deleteShopBtn.classList.add("hidden");
    profilePinRow.classList.add("hidden");
    editShopId.value = "";
    shopProfileForm.reset();
    if (myShops[0]?.mc_username) inputMcUsername.value = myShops[0].mc_username;
    inputIsOpen.checked = true;
    shopItemsPanel.classList.add("hidden");
    return;
  }

  shopFormTitle.textContent = `Shop Details — ${shop.shop_name}`;
  deleteShopBtn.classList.remove("hidden");
  editShopId.value = shop.id;
  inputShopName.value = shop.shop_name || "";
  inputMcUsername.value = shop.mc_username || "";
  inputCoordinates.value = shop.coordinates || "";
  inputDimension.value = shop.dimension || "Overworld";
  inputDescription.value = shop.description || "";
  inputIsOpen.checked = shop.is_open !== false;

  // 3D Map Pin Controls
  profilePinRow.classList.remove("hidden");
  if (hasMapPin(shop)) {
    profilePinText.textContent = "Pin is active on the 3D Spawn Map.";
    placePinFromProfileBtn.textContent = "Move Pin on 3D Map";
    clearPinFromProfileBtn.classList.remove("hidden");
  } else {
    profilePinText.textContent = "No pin placed yet — drop one so players can find your shop visually.";
    placePinFromProfileBtn.textContent = "Drop Pin on 3D Map";
    clearPinFromProfileBtn.classList.add("hidden");
  }

  shopItemsPanel.classList.remove("hidden");
  selectedShopItemsTitle.textContent = `Stock — ${shop.shop_name}`;
  renderSelectedShopItems(shop.id);
}

function renderSelectedShopItems(shopId) {
  const items = allItems.filter((i) => i.shop_id === shopId);
  if (!items.length) {
    myItemsListEl.innerHTML = `<p class="muted" style="font-size:0.85rem;">No items in this shop yet.</p>`;
    return;
  }

  myItemsListEl.innerHTML = items
    .map(
      (item) => `
      <div class="manage-item-row">
        <div class="manage-item-info">
          <strong>${escapeHtml(item.item_name)} (x${escapeHtml(item.quantity)}) — ${escapeHtml(item.price)} ${escapeHtml(item.currency)}</strong>
          <span>${escapeHtml(item.category)} &middot; <span class="status-tag status-${escapeHtml(item.stock_status)}">${stockLabel(item.stock_status)}</span></span>
        </div>
        <div class="manage-item-actions">
          <button type="button" class="btn btn-sm btn-ghost" data-cycle-stock="${escapeHtml(item.id)}">Toggle Stock</button>
          <button type="button" class="btn btn-sm btn-ghost" data-edit-item="${escapeHtml(item.id)}">Edit</button>
          <button type="button" class="btn btn-sm btn-danger" data-delete-item="${escapeHtml(item.id)}">Delete</button>
        </div>
      </div>
    `
    )
    .join("");
}

function resetItemForm() {
  itemForm.reset();
  editItemId.value = "";
  inputItemQty.value = 1;
  inputItemCurrency.value = APP_CONFIG.DEFAULT_CURRENCY || "raw_gold";
  itemFormHeading.textContent = "Add Item";
  saveItemBtn.textContent = "Publish Item";
  cancelEditItemBtn.classList.add("hidden");
}

// ============================================================
// FORM SUBMISSIONS & ACTIONS
// ============================================================

newShopBtn.addEventListener("click", () => {
  selectedProfileShopId = null;
  resetItemForm();
  renderProfilePage();
  inputShopName.focus();
});

myShopsListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-select-shop]");
  if (!btn) return;
  selectedProfileShopId = btn.dataset.selectShop;
  resetItemForm();
  renderProfilePage();
});

placePinFromProfileBtn.addEventListener("click", () => {
  const shop = getMyShops().find((s) => s.id === selectedProfileShopId);
  if (!shop) return;
  navigate("map");
  if (window.SummitMap) {
    syncMapData();
    window.SummitMap.startPinPlacement(
      shop,
      async (shopId, coords) => {
        await saveShopPin(shopId, coords);
      },
      () => {
        navigate("profile");
      }
    );
  }
});

clearPinFromProfileBtn.addEventListener("click", async () => {
  if (!selectedProfileShopId) return;
  await clearShopPin(selectedProfileShopId);
});

shopProfileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !sb) return;

  const { name, avatar } = getDiscordInfo();
  const payload = {
    owner_id: currentUser.id,
    owner_discord: name,
    owner_avatar: avatar,
    shop_name: inputShopName.value.trim(),
    mc_username: inputMcUsername.value.trim(),
    coordinates: inputCoordinates.value.trim(),
    dimension: inputDimension.value,
    description: inputDescription.value.trim(),
    is_open: inputIsOpen.checked,
    updated_at: new Date().toISOString()
  };

  let res;
  if (editShopId.value) {
    res = await sb.from("shops").update(payload).eq("id", editShopId.value).select().single();
  } else {
    res = await sb.from("shops").insert(payload).select().single();
  }

  if (res.error) {
    showToast("Failed to save shop: " + res.error.message);
    return;
  }

  selectedProfileShopId = res.data.id;
  await loadData();
  showToast(editShopId.value ? "Shop updated." : "Shop created!");
});

deleteShopBtn.addEventListener("click", async () => {
  if (!selectedProfileShopId || !sb) return;
  if (!confirm("Delete this shop and all of its listed items?")) return;

  const { error } = await sb.from("shops").delete().eq("id", selectedProfileShopId);
  if (error) return showToast("Failed to delete shop: " + error.message);

  selectedProfileShopId = null;
  await loadData();
  showToast("Shop deleted.");
});

itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !selectedProfileShopId || !sb) return;

  const payload = {
    shop_id: selectedProfileShopId,
    item_name: inputItemName.value.trim(),
    category: inputItemCategory.value,
    quantity: Math.max(1, parseInt(inputItemQty.value, 10) || 1),
    price: Number(inputItemPrice.value),
    currency: inputItemCurrency.value.trim(),
    stock_status: inputItemStock.value,
    notes: inputItemNotes.value.trim(),
    updated_at: new Date().toISOString()
  };

  let error;
  if (editItemId.value) {
    ({ error } = await sb.from("items").update(payload).eq("id", editItemId.value));
  } else {
    ({ error } = await sb.from("items").insert(payload));
  }

  if (error) return showToast("Failed to save item: " + error.message);

  resetItemForm();
  await loadData();
  showToast("Item saved.");
});

myItemsListEl.addEventListener("click", async (e) => {
  const cycleId = e.target.dataset.cycleStock;
  const editId = e.target.dataset.editItem;
  const deleteId = e.target.dataset.deleteItem;

  if (cycleId) {
    const item = allItems.find((i) => i.id === cycleId);
    if (!item) return;
    const order = ["in_stock", "low_stock", "out_of_stock"];
    const nextStatus = order[(order.indexOf(item.stock_status) + 1) % order.length];
    const { error } = await sb.from("items").update({ stock_status: nextStatus }).eq("id", cycleId);
    if (error) return showToast("Error: " + error.message);
    await loadData();
    showToast(`Marked as ${stockLabel(nextStatus)}.`);
  }

  if (editId) {
    const item = allItems.find((i) => i.id === editId);
    if (!item) return;
    editItemId.value = item.id;
    inputItemName.value = item.item_name;
    inputItemCategory.value = item.category;
    inputItemQty.value = item.quantity;
    inputItemPrice.value = item.price;
    inputItemCurrency.value = item.currency;
    inputItemStock.value = item.stock_status;
    inputItemNotes.value = item.notes || "";
    itemFormHeading.textContent = "Edit Item";
    saveItemBtn.textContent = "Update Item";
    cancelEditItemBtn.classList.remove("hidden");
    itemForm.scrollIntoView({ behavior: "smooth" });
  }

  if (deleteId) {
    if (!confirm("Delete this item?")) return;
    const { error } = await sb.from("items").delete().eq("id", deleteId);
    if (error) return showToast("Error: " + error.message);
    await loadData();
    showToast("Item deleted.");
  }
});

// ============================================================
// GLOBAL LISTENERS
// ============================================================

homeSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  searchInput.value = homeSearchInput.value.trim();
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  categoryFilter.value = "all";
  renderBrowsePage();
  navigate("browse");
});

homeCategoryPills.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-cat]");
  if (!pill) return;
  searchInput.value = "";
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  categoryFilter.value = pill.dataset.cat;
  renderBrowsePage();
  navigate("browse");
});

[searchInput, categoryFilter, stockFilter, sortFilter].forEach((el) => {
  el.addEventListener("input", renderBrowsePage);
  el.addEventListener("change", renderBrowsePage);
});

shopSearchInput.addEventListener("input", renderShopsPage);

clearShopFilterBtn.addEventListener("click", () => {
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  renderBrowsePage();
});

document.addEventListener("click", (e) => {
  const copyBtn = e.target.closest("[data-copy]");
  if (copyBtn) {
    copyText(copyBtn.dataset.copy);
    return;
  }

  const locateBtn = e.target.closest("[data-locate-shop]");
  if (locateBtn) {
    locateShopOnMap(locateBtn.dataset.locateShop);
    return;
  }

  const filterBtn = e.target.closest("[data-filter-shop]");
  if (filterBtn) {
    openShopStock(filterBtn.dataset.filterShop);
  }
});

profileLoginBtn.addEventListener("click", signInWithDiscord);
profileSignOutBtn.addEventListener("click", signOut);
cancelEditItemBtn.addEventListener("click", resetItemForm);

init();
