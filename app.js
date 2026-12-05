// ============================================================
// MINECRAFT SHOP DIRECTORY — APPLICATION LOGIC
// ============================================================

const isConfigured =
  APP_CONFIG.SUPABASE_URL &&
  APP_CONFIG.SUPABASE_ANON_KEY &&
  !APP_CONFIG.SUPABASE_URL.includes("YOUR_SUPABASE_URL") &&
  !APP_CONFIG.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY");

const sb = isConfigured
  ? window.supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY)
  : null;

// Application State
let currentUser = null;
let myShop = null;
let allShops = [];
let allItems = [];
let activeShopFilterId = null;

// Sample data shown ONLY before Supabase is configured
const DEMO_SHOPS = [
  {
    id: "demo-1",
    owner_discord: "Steve#0001",
    mc_username: "Steve",
    shop_name: "Spawn Diamond Depot",
    dimension: "Overworld",
    coordinates: "X: 120, Z: -45",
    description: "Bulk building blocks, enchanted books, and shulkers right near spawn.",
    is_open: true
  },
  {
    id: "demo-2",
    owner_discord: "Alex",
    mc_username: "Alex_Builds",
    shop_name: "Redstone & Farms Co.",
    dimension: "Nether",
    coordinates: "Nether Roof X: 30, Z: 15",
    description: "Hoppers, slime blocks, rockets, and industrial farm supplies.",
    is_open: true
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
    currency: "Diamonds",
    stock_status: "in_stock",
    notes: "Fresh villager stock in chest #2",
    created_at: new Date().toISOString()
  },
  {
    id: "item-2",
    shop_id: "demo-1",
    item_name: "Shulker Box (Undyed)",
    category: "Collectibles & Rare",
    quantity: 1,
    price: 2,
    currency: "Diamonds",
    stock_status: "low_stock",
    notes: "Restocking tonight",
    created_at: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: "item-3",
    shop_id: "demo-2",
    item_name: "Firework Rockets (Flight 3)",
    category: "Redstone & Farms",
    quantity: 64,
    price: 1,
    currency: "Diamonds",
    stock_status: "in_stock",
    notes: "Bulk discount available if buying a shulker",
    created_at: new Date(Date.now() - 7200000).toISOString()
  }
];

// DOM Elements
const serverTitleEl = document.getElementById("serverTitle");
const statsSubtitleEl = document.getElementById("statsSubtitle");
const setupBannerEl = document.getElementById("setupBanner");
const authControlsEl = document.getElementById("authControls");

const tabItemsBtn = document.getElementById("tabItems");
const tabShopsBtn = document.getElementById("tabShops");
const itemsControlsEl = document.getElementById("itemsControls");
const itemsViewEl = document.getElementById("itemsView");
const shopsViewEl = document.getElementById("shopsView");
const itemsGridEl = document.getElementById("itemsGrid");
const itemsEmptyEl = document.getElementById("itemsEmpty");
const shopsGridEl = document.getElementById("shopsGrid");
const shopsEmptyEl = document.getElementById("shopsEmpty");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const stockFilter = document.getElementById("stockFilter");
const sortFilter = document.getElementById("sortFilter");
const activeShopFilterBar = document.getElementById("activeShopFilterBar");
const activeShopFilterName = document.getElementById("activeShopFilterName");
const clearShopFilterBtn = document.getElementById("clearShopFilterBtn");

// Modal Elements
const shopModal = document.getElementById("shopModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalTabBtns = document.querySelectorAll(".modal-tab-btn");
const modalTabProfile = document.getElementById("modalTabProfile");
const modalTabListings = document.getElementById("modalTabListings");
const myItemsCountEl = document.getElementById("myItemsCount");
const needShopNotice = document.getElementById("needShopNotice");
const itemManagementArea = document.getElementById("itemManagementArea");

const shopProfileForm = document.getElementById("shopProfileForm");
const inputShopName = document.getElementById("inputShopName");
const inputMcUsername = document.getElementById("inputMcUsername");
const inputCoordinates = document.getElementById("inputCoordinates");
const inputDimension = document.getElementById("inputDimension");
const inputDescription = document.getElementById("inputDescription");
const inputIsOpen = document.getElementById("inputIsOpen");

const itemForm = document.getElementById("itemForm");
const editItemId = document.getElementById("editItemId");
const itemFormHeading = document.getElementById("itemFormHeading");
const cancelEditBtn = document.getElementById("cancelEditBtn");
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
function showToast(message) {
  toastEl.textContent = message;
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
  navigator.clipboard.writeText(text).then(() => {
    showToast(`Copied: ${text}`);
  });
}

// ============================================================
// INITIALIZATION & AUTH
// ============================================================

async function init() {
  serverTitleEl.textContent = APP_CONFIG.SERVER_NAME || "Server Market";
  document.title = `${APP_CONFIG.SERVER_NAME || "Server Market"} — Minecraft Shop Directory`;
  inputItemCurrency.value = APP_CONFIG.DEFAULT_CURRENCY || "Diamonds";

  if (!isConfigured) {
    setupBannerEl.classList.remove("hidden");
    allShops = DEMO_SHOPS;
    allItems = DEMO_ITEMS;
    renderAuthControls();
    renderAll();
    return;
  }

  // Check current session
  const { data: { session } } = await sb.auth.getSession();
  currentUser = session?.user || null;

  // Listen for Discord login/logout changes
  sb.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    syncMyShop();
    renderAuthControls();
  });

  await loadData();
}

async function signInWithDiscord() {
  if (!isConfigured) {
    showToast("Configure Supabase in config.js first!");
    return;
  }
  const redirectUrl = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOAuth({
    provider: "discord",
    options: { redirectTo: redirectUrl }
  });
  if (error) {
    showToast("Discord login failed: " + error.message);
  }
}

async function signOut() {
  if (!sb) return;
  await sb.auth.signOut();
  currentUser = null;
  myShop = null;
  closeModal();
  renderAuthControls();
  showToast("Signed out.");
}

function renderAuthControls() {
  if (!currentUser) {
    authControlsEl.innerHTML = `
      <button class="btn btn-discord" id="discordLoginBtn">
        Sign in with Discord
      </button>
    `;
    document.getElementById("discordLoginBtn").addEventListener("click", signInWithDiscord);
    return;
  }

  const meta = currentUser.user_metadata || {};
  const discordName = meta.full_name || meta.custom_claims?.global_name || meta.name || "Player";
  const avatarUrl = meta.avatar_url || "https://cdn.discordapp.com/embed/avatars/0.png";

  authControlsEl.innerHTML = `
    <div class="user-pill">
      <img src="${escapeHtml(avatarUrl)}" alt="" />
      <span>${escapeHtml(discordName)}</span>
    </div>
    <button class="btn btn-primary" id="openMyShopBtn">My Shop</button>
    <button class="btn btn-ghost" id="signOutBtn">Sign Out</button>
  `;

  document.getElementById("openMyShopBtn").addEventListener("click", openModal);
  document.getElementById("signOutBtn").addEventListener("click", signOut);
}

// ============================================================
// DATA LOADING
// ============================================================

async function loadData() {
  const [shopsRes, itemsRes] = await Promise.all([
    sb.from("shops").select("*").order("updated_at", { ascending: false }),
    sb.from("items").select("*").order("created_at", { ascending: false })
  ]);

  if (shopsRes.error) {
    showToast("Error loading shops: " + shopsRes.error.message);
  } else {
    allShops = shopsRes.data || [];
  }

  if (itemsRes.error) {
    showToast("Error loading items: " + itemsRes.error.message);
  } else {
    allItems = itemsRes.data || [];
  }

  syncMyShop();
  renderAuthControls();
  renderAll();
}

function syncMyShop() {
  if (!currentUser) {
    myShop = null;
    return;
  }
  myShop = allShops.find((s) => s.id === currentUser.id) || null;
}

// ============================================================
// RENDERING PUBLIC VIEWS
// ============================================================

function renderAll() {
  const openShopsCount = allShops.filter((s) => s.is_open).length;
  statsSubtitleEl.textContent = `${allItems.length} item${allItems.length === 1 ? "" : "s"} across ${openShopsCount} open shop${openShopsCount === 1 ? "" : "s"}`;

  renderItems();
  renderShops();
}

function renderItems() {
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
      const haystack = [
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

      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    if (sort === "price_asc") return Number(a.price) - Number(b.price);
    if (sort === "price_desc") return Number(b.price) - Number(a.price);
    if (sort === "name_asc") return a.item_name.localeCompare(b.item_name);
    return new Date(b.created_at) - new Date(a.created_at);
  });

  if (filtered.length === 0) {
    itemsGridEl.innerHTML = "";
    itemsEmptyEl.classList.remove("hidden");
    return;
  }

  itemsEmptyEl.classList.add("hidden");
  itemsGridEl.innerHTML = filtered
    .map((item) => {
      const shop = shopMap.get(item.shop_id) || {};
      const coordsText = shop.coordinates || "Unknown";
      const dimText = shop.dimension ? `(${shop.dimension})` : "";
      const closedTag = shop.is_open === false ? `<span class="badge badge-closed">Shop Closed</span>` : "";

      return `
        <article class="card">
          <div class="card-top">
            <div>
              <div class="item-title">
                ${escapeHtml(item.item_name)}
                <span class="item-qty">x${escapeHtml(item.quantity)}</span>
              </div>
              <div class="category-tag">${escapeHtml(item.category)}</div>
            </div>
            <span class="badge badge-${escapeHtml(item.stock_status)}">${stockLabel(item.stock_status)}</span>
          </div>

          <div class="price-box">
            <span class="price-amount">${escapeHtml(item.price)}</span>
            <span class="price-currency">${escapeHtml(item.currency)}</span>
          </div>

          ${item.notes ? `<div class="item-notes">${escapeHtml(item.notes)}</div>` : ""}

          <div class="card-meta">
            <div class="meta-row">
              <button class="meta-shop-link" data-filter-shop="${escapeHtml(item.shop_id)}">
                🏪 ${escapeHtml(shop.shop_name || "Unknown Shop")}
              </button>
              ${closedTag}
            </div>
            <div class="meta-row">
              <span>Owner: <strong>${escapeHtml(shop.mc_username || "Unknown")}</strong></span>
              <button class="copy-coords-btn" data-copy="${escapeHtml(coordsText)}" title="Click to copy coordinates">
                📍 ${escapeHtml(coordsText)} ${escapeHtml(dimText)}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderShops() {
  if (allShops.length === 0) {
    shopsGridEl.innerHTML = "";
    shopsEmptyEl.classList.remove("hidden");
    return;
  }

  shopsEmptyEl.classList.add("hidden");
  shopsGridEl.innerHTML = allShops
    .map((shop) => {
      const count = allItems.filter((i) => i.shop_id === shop.id).length;
      return `
        <article class="card">
          <div class="card-top">
            <div>
              <div class="item-title">${escapeHtml(shop.shop_name)}</div>
              <div class="category-tag">Owner: ${escapeHtml(shop.mc_username)} • Discord: ${escapeHtml(shop.owner_discord)}</div>
            </div>
            <span class="badge ${shop.is_open ? "badge-open" : "badge-closed"}">
              ${shop.is_open ? "Open" : "Closed"}
            </span>
          </div>

          ${shop.description ? `<p class="item-notes">${escapeHtml(shop.description)}</p>` : ""}

          <div class="card-meta">
            <div class="meta-row">
              <span>${count} item${count === 1 ? "" : "s"} listed</span>
              <button class="copy-coords-btn" data-copy="${escapeHtml(shop.coordinates)}">
                📍 ${escapeHtml(shop.coordinates)} (${escapeHtml(shop.dimension)})
              </button>
            </div>
            <button class="btn btn-sm btn-ghost" data-filter-shop="${escapeHtml(shop.id)}">
              View Shop Stock →
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

// ============================================================
// MODAL: MANAGE SHOP & ITEMS
// ============================================================

function openModal() {
  if (!currentUser) return;
  syncMyShop();

  // Populate profile form
  if (myShop) {
    inputShopName.value = myShop.shop_name || "";
    inputMcUsername.value = myShop.mc_username || "";
    inputCoordinates.value = myShop.coordinates || "";
    inputDimension.value = myShop.dimension || "Overworld";
    inputDescription.value = myShop.description || "";
    inputIsOpen.checked = myShop.is_open !== false;
  } else {
    shopProfileForm.reset();
    inputIsOpen.checked = true;
  }

  resetItemForm();
  renderMyItems();
  switchModalTab(myShop ? "listings" : "profile");
  shopModal.classList.remove("hidden");
}

function closeModal() {
  shopModal.classList.add("hidden");
}

function switchModalTab(tabName) {
  modalTabBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.modalTab === tabName);
  });

  if (tabName === "profile") {
    modalTabProfile.classList.remove("hidden");
    modalTabListings.classList.add("hidden");
  } else {
    modalTabProfile.classList.add("hidden");
    modalTabListings.classList.remove("hidden");
    if (!myShop) {
      needShopNotice.classList.remove("hidden");
      itemManagementArea.classList.add("hidden");
    } else {
      needShopNotice.classList.add("hidden");
      itemManagementArea.classList.remove("hidden");
    }
  }
}

function renderMyItems() {
  const mine = currentUser ? allItems.filter((i) => i.shop_id === currentUser.id) : [];
  myItemsCountEl.textContent = mine.length;

  if (mine.length === 0) {
    myItemsListEl.innerHTML = `<p style="color: var(--text-muted); font-size: 0.88rem;">You haven't listed any items yet.</p>`;
    return;
  }

  myItemsListEl.innerHTML = mine
    .map(
      (item) => `
      <div class="my-item-row">
        <div class="my-item-info">
          <strong>${escapeHtml(item.item_name)} (x${escapeHtml(item.quantity)}) — ${escapeHtml(item.price)} ${escapeHtml(item.currency)}</strong>
          <span>${escapeHtml(item.category)} • <span class="badge badge-${escapeHtml(item.stock_status)}">${stockLabel(item.stock_status)}</span></span>
        </div>
        <div class="my-item-actions">
          <button class="btn btn-sm btn-ghost" data-cycle-stock="${escapeHtml(item.id)}" title="Cycle stock status">Toggle Stock</button>
          <button class="btn btn-sm btn-ghost" data-edit-item="${escapeHtml(item.id)}">Edit</button>
          <button class="btn btn-sm btn-danger" data-delete-item="${escapeHtml(item.id)}">Delete</button>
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
  inputItemCurrency.value = APP_CONFIG.DEFAULT_CURRENCY || "Diamonds";
  itemFormHeading.textContent = "Add New Item";
  saveItemBtn.textContent = "Publish Item";
  cancelEditBtn.classList.add("hidden");
}

// Save Shop Profile
shopProfileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !sb) return;

  const meta = currentUser.user_metadata || {};
  const discordName = meta.full_name || meta.custom_claims?.global_name || meta.name || "DiscordUser";

  const payload = {
    id: currentUser.id,
    owner_discord: discordName,
    owner_avatar: meta.avatar_url || null,
    shop_name: inputShopName.value.trim(),
    mc_username: inputMcUsername.value.trim(),
    coordinates: inputCoordinates.value.trim(),
    dimension: inputDimension.value,
    description: inputDescription.value.trim(),
    is_open: inputIsOpen.checked,
    updated_at: new Date().toISOString()
  };

  const { error } = await sb.from("shops").upsert(payload);
  if (error) {
    showToast("Failed to save shop: " + error.message);
    return;
  }

  await loadData();
  renderMyItems();
  showToast("Shop profile saved!");
  switchModalTab("listings");
});

// Save or Update Item
itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !myShop || !sb) return;

  const payload = {
    shop_id: currentUser.id,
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

  if (error) {
    showToast("Failed to save item: " + error.message);
    return;
  }

  resetItemForm();
  await loadData();
  renderMyItems();
  showToast("Item saved!");
});

// Handle My Items Row Buttons (Toggle Stock / Edit / Delete)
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
    renderMyItems();
    showToast(`Marked as ${stockLabel(nextStatus)}`);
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
    cancelEditBtn.classList.remove("hidden");
    itemForm.scrollIntoView({ behavior: "smooth" });
  }

  if (deleteId) {
    if (!confirm("Delete this item listing?")) return;
    const { error } = await sb.from("items").delete().eq("id", deleteId);
    if (error) return showToast("Error: " + error.message);
    await loadData();
    renderMyItems();
    showToast("Item deleted.");
  }
});

// ============================================================
// EVENT LISTENERS
// ============================================================

tabItemsBtn.addEventListener("click", () => {
  tabItemsBtn.classList.add("active");
  tabShopsBtn.classList.remove("active");
  itemsViewEl.classList.remove("hidden");
  itemsControlsEl.classList.remove("hidden");
  shopsViewEl.classList.add("hidden");
});

tabShopsBtn.addEventListener("click", () => {
  tabShopsBtn.classList.add("active");
  tabItemsBtn.classList.remove("active");
  shopsViewEl.classList.remove("hidden");
  itemsViewEl.classList.add("hidden");
  itemsControlsEl.classList.add("hidden");
});

[searchInput, categoryFilter, stockFilter, sortFilter].forEach((el) => {
  el.addEventListener("input", renderItems);
  el.addEventListener("change", renderItems);
});

clearShopFilterBtn.addEventListener("click", () => {
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  renderItems();
});

// Delegated clicks for Copy Coordinates & Filter by Shop
document.addEventListener("click", (e) => {
  const copyBtn = e.target.closest("[data-copy]");
  if (copyBtn) {
    copyText(copyBtn.dataset.copy);
    return;
  }

  const filterShopBtn = e.target.closest("[data-filter-shop]");
  if (filterShopBtn) {
    const shopId = filterShopBtn.dataset.filterShop;
    const shop = allShops.find((s) => s.id === shopId);
    if (!shop) return;
    activeShopFilterId = shopId;
    activeShopFilterName.textContent = shop.shop_name;
    activeShopFilterBar.classList.remove("hidden");
    tabItemsBtn.click();
    renderItems();
  }
});

modalTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchModalTab(btn.dataset.modalTab));
});

closeModalBtn.addEventListener("click", closeModal);
cancelEditBtn.addEventListener("click", resetItemForm);
shopModal.addEventListener("click", (e) => {
  if (e.target === shopModal) closeModal();
});

init();
