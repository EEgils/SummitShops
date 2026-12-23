// ============================================================
// SUMMITSHOPS V4 — HOME, MARKET, SHOPS, 3D MAP, PROFILE & ADMIN
// ============================================================

const ADMIN_DISCORD_USERNAME = "the.acidic";

const isConfigured =
  APP_CONFIG.SUPABASE_URL &&
  APP_CONFIG.SUPABASE_ANON_KEY &&
  !APP_CONFIG.SUPABASE_URL.includes("YOUR_SUPABASE_URL") &&
  !APP_CONFIG.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY");

const sb = isConfigured
  ? window.supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY)
  : null;

function normalizeCurrencyAlias(val) {
  const trimmed = String(val || "").trim();
  if (!trimmed || /^raw[_\s-]?gold$/i.test(trimmed)) return "au";
  return trimmed;
}

const DEFAULT_CURRENCY = normalizeCurrencyAlias(
  typeof APP_CONFIG !== "undefined" ? APP_CONFIG.DEFAULT_CURRENCY : "au"
);
const MARKET_PAGE_SIZE = 72;
let browseVisibleLimit = MARKET_PAGE_SIZE;
let marketViewMode = "grid";

let currentUser = null;
let allShops = [];
let allItems = [];
let allProfiles = [];
let blockedUsers = [];
let activeShopFilterId = null;
let selectedProfileShopId = undefined;
let selectedAdminShopId = null;

const DEMO_SHOPS = [
  {
    id: "demo-1",
    owner_id: "demo-u1",
    owner_discord: "qAcidic",
    mc_username: "qAcidic",
    shop_name: "Essentials",
    coordinates: "162 78",
    plot_number: "Plot D-02",
    image_url: "",
    description: "Shop",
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
    currency: "au",
    stock_status: "in_stock",
    notes: "Chest #2 on the left",
    created_at: new Date().toISOString()
  }
];

const KNOWN_ENCHANTMENTS = new Set([
  "aqua affinity",
  "bane of arthropods",
  "blast protection",
  "breach",
  "channeling",
  "cleaving",
  "curse of binding",
  "curse of vanishing",
  "density",
  "depth strider",
  "efficiency",
  "feather falling",
  "fire aspect",
  "fire protection",
  "flame",
  "fortune",
  "frost walker",
  "impaling",
  "infinity",
  "knockback",
  "looting",
  "loyalty",
  "luck of the sea",
  "lure",
  "mending",
  "multishot",
  "piercing",
  "power",
  "projectile protection",
  "protection",
  "punch",
  "quick charge",
  "respiration",
  "riptide",
  "sharpness",
  "silk touch",
  "smite",
  "soul speed",
  "sweeping edge",
  "swift sneak",
  "thorns",
  "unbreaking",
  "wind burst"
]);

const serverTitleEl = document.getElementById("serverTitle");
const setupBannerEl = document.getElementById("setupBanner");
const authControlsEl = document.getElementById("authControls");
const navProfileLink = document.getElementById("navProfileLink");
const navAdminLink = document.getElementById("navAdminLink");
const navLinks = document.querySelectorAll(".nav-link");
const pageViews = {
  home: document.getElementById("page-home"),
  browse: document.getElementById("page-browse"),
  shops: document.getElementById("page-shops"),
  item: document.getElementById("page-item"),
  map: document.getElementById("page-map"),
  profile: document.getElementById("page-profile"),
  admin: document.getElementById("page-admin")
};

let hasLoadedInitialData = false;
let spotlightIndex = 0;

const heroStatsEl = document.getElementById("heroStats");
const homeSearchForm = document.getElementById("homeSearchForm");
const homeSearchInput = document.getElementById("homeSearchInput");
const homeCategoryPills = document.getElementById("homeCategoryPills");
const homeFeaturedItemsEl = document.getElementById("homeFeaturedItems");
const homeRecentItemsEl = document.getElementById("homeRecentItems");
const homeOpenShopsEl = document.getElementById("homeOpenShops");

const browseCountEl = document.getElementById("browseCount");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const stockFilter = document.getElementById("stockFilter");
const sortFilter = document.getElementById("sortFilter");
const activeShopFilterBar = document.getElementById("activeShopFilterBar");
const activeShopBannerImg = document.getElementById("activeShopBannerImg");
const activeShopFilterName = document.getElementById("activeShopFilterName");
const activeShopStatusTag = document.getElementById("activeShopStatusTag");
const activeShopMetaLine = document.getElementById("activeShopMetaLine");
const activeShopDescLine = document.getElementById("activeShopDescLine");
const activeShopFullCoordsBtn = document.getElementById("activeShopFullCoordsBtn");
const activeShopMapBtn = document.getElementById("activeShopMapBtn");
const clearShopFilterBtn = document.getElementById("clearShopFilterBtn");
const itemsTableWrapEl = document.getElementById("itemsTableWrap");
const itemsTableBodyEl = document.getElementById("itemsTableBody");
const itemsGridEl = document.getElementById("itemsGrid");
const itemsEmptyEl = document.getElementById("itemsEmpty");
const activeShopShareBtn = document.getElementById("activeShopShareBtn");

const shopsCountEl = document.getElementById("shopsCount");
const shopSearchInput = document.getElementById("shopSearchInput");
const shopTypeFilter = document.getElementById("shopTypeFilter");
const shopSortFilter = document.getElementById("shopSortFilter");
const resetShopFiltersBtn = document.getElementById("resetShopFiltersBtn");
const shopsGridEl = document.getElementById("shopsGrid");
const shopsEmptyEl = document.getElementById("shopsEmpty");

const marketPaginationBarEl = document.getElementById("marketPaginationBar");
const marketPaginationInfoEl = document.getElementById("marketPaginationInfo");
const marketLoadMoreBtn = document.getElementById("marketLoadMoreBtn");
const marketShowAllBtn = document.getElementById("marketShowAllBtn");

const profileSignedOut = document.getElementById("profileSignedOut");
const profileSignedIn = document.getElementById("profileSignedIn");
const blockedUserBanner = document.getElementById("blockedUserBanner");
const profileLoginBtn = document.getElementById("profileLoginBtn");
const profileSignOutBtn = document.getElementById("profileSignOutBtn");
const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileStats = document.getElementById("profileStats");
const profileIgnForm = document.getElementById("profileIgnForm");
const profileMcIgnInput = document.getElementById("profileMcIgnInput");
const saveProfileIgnBtn = document.getElementById("saveProfileIgnBtn");
const newShopBtn = document.getElementById("newShopBtn");
const myShopsListEl = document.getElementById("myShopsList");

const shopFormTitle = document.getElementById("shopFormTitle");
const deleteShopBtn = document.getElementById("deleteShopBtn");
const shopProfileForm = document.getElementById("shopProfileForm");
const saveShopBtn = document.getElementById("saveShopBtn");
const editShopId = document.getElementById("editShopId");
const inputShopName = document.getElementById("inputShopName");
const inputMcUsername = document.getElementById("inputMcUsername");
const inputCoordX = document.getElementById("inputCoordX");
const inputCoordY = document.getElementById("inputCoordY");
const inputCoordZ = document.getElementById("inputCoordZ");
const inputPlotNumber = document.getElementById("inputPlotNumber");
const inputImageUrl = document.getElementById("inputImageUrl");
const inputDescription = document.getElementById("inputDescription");
const inputIsOpen = document.getElementById("inputIsOpen");
const inputIsPublicHall = document.getElementById("inputIsPublicHall");
const publicHallsListEl = document.getElementById("publicHallsList");
const shopEditorPanel = document.getElementById("shopEditorPanel");
const publicHallMemberBanner = document.getElementById("publicHallMemberBanner");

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
const inputItemCurrencyType = document.getElementById("inputItemCurrencyType");
const customCurrencyRow = document.getElementById("customCurrencyRow");
const inputItemCurrencyCustom = document.getElementById("inputItemCurrencyCustom");
const inputItemStock = document.getElementById("inputItemStock");
const inputItemNotes = document.getElementById("inputItemNotes");
const inputItemCustomIcon = document.getElementById("inputItemCustomIcon");
const inputItemIconPreview = document.getElementById("inputItemIconPreview");
const myItemsListEl = document.getElementById("myItemsList");

const adminDeniedBox = document.getElementById("adminDeniedBox");
const adminGrantForm = document.getElementById("adminGrantForm");
const adminGrantUserSelect = document.getElementById("adminGrantUserSelect");
const adminGrantUserIdInput = document.getElementById("adminGrantUserIdInput");
const adminGrantLabelInput = document.getElementById("adminGrantLabelInput");
const adminUsersList = document.getElementById("adminUsersList");
const adminProfilesCount = document.getElementById("adminProfilesCount");
const adminUserSearch = document.getElementById("adminUserSearch");
const adminAllUsersList = document.getElementById("adminAllUsersList");
const shopLivePreviewEl = document.getElementById("shopLivePreview");
const adminPanelContent = document.getElementById("adminPanelContent");
const adminBlockForm = document.getElementById("adminBlockForm");
const adminBlockUserSelect = document.getElementById("adminBlockUserSelect");
const adminBlockUserIdInput = document.getElementById("adminBlockUserIdInput");
const adminBlockReasonInput = document.getElementById("adminBlockReasonInput");
const adminBlockedList = document.getElementById("adminBlockedList");
const adminShopsCount = document.getElementById("adminShopsCount");
const adminEditorDialog = document.getElementById("adminEditorDialog");
const loginDialog = document.getElementById("loginDialog");
const adminEditShopHeading = document.getElementById("adminEditShopHeading");
const adminCloseEditorBtn = document.getElementById("adminCloseEditorBtn");
const adminShopEditForm = document.getElementById("adminShopEditForm");
const adminEditShopId = document.getElementById("adminEditShopId");
const adminInputShopName = document.getElementById("adminInputShopName");
const adminInputMcUsername = document.getElementById("adminInputMcUsername");
const adminInputCoordX = document.getElementById("adminInputCoordX");
const adminInputCoordY = document.getElementById("adminInputCoordY");
const adminInputCoordZ = document.getElementById("adminInputCoordZ");
const adminInputPlotNumber = document.getElementById("adminInputPlotNumber");
const adminInputImageUrl = document.getElementById("adminInputImageUrl");
const adminInputDescription = document.getElementById("adminInputDescription");
const adminInputIsOpen = document.getElementById("adminInputIsOpen");
const adminMovePinBtn = document.getElementById("adminMovePinBtn");
const adminShopItemsList = document.getElementById("adminShopItemsList");

const toastEl = document.getElementById("toast");

function parseCoordsXYZ(rawStr) {
  if (!rawStr) return { x: "", y: "", z: "" };
  const parts = String(rawStr).trim().split(/[\s,]+/).filter(Boolean);
  return {
    x: parts[0] ?? "",
    y: parts[1] ?? "",
    z: parts[2] ?? ""
  };
}

function formatCoordsXYZ(xVal, yVal, zVal) {
  const x = String(xVal ?? "").trim();
  const y = String(yVal ?? "").trim();
  const z = String(zVal ?? "").trim();
  return [x, y, z].filter((v) => v.length > 0).join(" ");
}

function formatDisplayCoords(rawStr, includeY = false) {
  const { x, y, z } = parseCoordsXYZ(rawStr);
  if (!x && !y && !z) return "Unknown";
  if (z !== "") {
    if (includeY && y !== "") {
      return `x: ${x} y: ${y} z: ${z}`;
    }
    return `x: ${x} z: ${z}`;
  }
  if (y !== "") {
    return `x: ${x} z: ${y}`;
  }
  return `x: ${x}`;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function cleanOptionalText(val) {
  if (val === null || val === undefined) return "";
  const s = String(val).trim();
  if (!s || /^(none|null|undefined|n\/a|na|-|—)$/i.test(s)) return "";
  return s;
}

function cleanPlotNumber(shop, ownerOverride = "") {
  const plot = cleanOptionalText(shop?.plot_number);
  if (!plot) return "";
  const plotLow = plot.toLowerCase();
  const ownerLow = String(ownerOverride || shop?.mc_username || "").trim().toLowerCase();
  const nameLow = String(shop?.shop_name || "").trim().toLowerCase();
  if (plotLow === ownerLow || plotLow === nameLow) return "";
  return plot;
}

function cleanShopDescription(shop) {
  const desc = cleanOptionalText(shop?.description);
  if (!desc) return "";
  const descLow = desc.toLowerCase();
  const nameLow = String(shop?.shop_name || "").trim().toLowerCase();
  const ownerLow = String(shop?.mc_username || "").trim().toLowerCase();
  const plotLow = cleanOptionalText(shop?.plot_number).toLowerCase();
  if (descLow === nameLow || descLow === ownerLow || descLow === plotLow) return "";
  return desc;
}

function normalizeEnchantmentKey(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\benchanted\s+book\b/gi, "")
    .replace(/\bbook\b/gi, "")
    .replace(/\b(i|ii|iii|iv|v|vi|vii|viii|ix|x|\d+)\s*$/i, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isEnchantedBookItem(itemName = "", category = "") {
  const catLower = String(category || "").trim().toLowerCase();
  if (catLower === "enchanted books" || catLower === "enchanted_books") {
    return true;
  }
  const lower = String(itemName || "").trim().toLowerCase();
  if (!lower) return false;
  if (/\benchanted\s+book\b/.test(lower) || /\bbook\b/.test(lower)) {
    return true;
  }
  const norm = normalizeEnchantmentKey(lower);
  return KNOWN_ENCHANTMENTS.has(norm);
}

let grantedAdmins = [];

function getDiscordHandles() {
  const meta = currentUser?.user_metadata || {};
  const candidates = [
    meta.user_name,
    meta.preferred_username,
    meta.username,
    meta.slug,
    meta.name,
    meta.full_name,
    meta.custom_claims?.global_name
  ];
  return candidates
    .filter((v) => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());
}

function isAdmin() {
  if (!currentUser) return false;
  if (getDiscordHandles().includes(ADMIN_DISCORD_USERNAME)) return true;
  const uid = String(currentUser.id || "").trim().toLowerCase();
  if (!uid) return false;
  return grantedAdmins.some(
    (a) => String(a.user_id || "").trim().toLowerCase() === uid
  );
}

function isUserGrantedAdminById(userId) {
  const uid = String(userId || "").trim().toLowerCase();
  if (!uid) return false;
  return grantedAdmins.some(
    (a) => String(a.user_id || "").trim().toLowerCase() === uid
  );
}

function isCurrentUserBlocked() {
  if (!currentUser || isAdmin()) return false;
  return blockedUsers.some((b) => b.user_id === currentUser.id);
}

function isUserBlockedById(userId) {
  if (!userId) return false;
  return blockedUsers.some((b) => b.user_id === userId);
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

function configureCurrencySelectForDefault(selectEl) {
  if (!selectEl) return;
  const auOpt = selectEl.querySelector('option[value="au"]');
  if (auOpt && DEFAULT_CURRENCY.toLowerCase() !== "au") {
    auOpt.value = DEFAULT_CURRENCY;
    auOpt.textContent = DEFAULT_CURRENCY;
  }
}

function updateCurrencyUI() {
  const isOther = inputItemCurrencyType.value === "other";
  customCurrencyRow.classList.toggle("hidden", !isOther);
  inputItemCurrencyCustom.required = isOther;
  if (!isOther) {
    inputItemCurrencyCustom.value = "";
  }
}

function setCurrencyFormValue(currencyStr) {
  const val = normalizeCurrencyAlias(currencyStr || DEFAULT_CURRENCY);
  if (!val || val.toLowerCase() === DEFAULT_CURRENCY.toLowerCase() || val.toLowerCase() === "au") {
    inputItemCurrencyType.value = DEFAULT_CURRENCY.toLowerCase() === "au" ? "au" : DEFAULT_CURRENCY;
    if (!inputItemCurrencyType.value) inputItemCurrencyType.value = "other";
    if (inputItemCurrencyType.value === "other") {
      inputItemCurrencyCustom.value = val;
    } else {
      inputItemCurrencyCustom.value = "";
    }
  } else {
    inputItemCurrencyType.value = "other";
    inputItemCurrencyCustom.value = val;
  }
  updateCurrencyUI();
}

function getSelectedCurrency() {
  if (inputItemCurrencyType.value === "other") {
    return inputItemCurrencyCustom.value.trim() || DEFAULT_CURRENCY;
  }
  return inputItemCurrencyType.value || DEFAULT_CURRENCY;
}

function setAdminCurrencyFormValue(currencyStr) {
  const curTypeEl = document.getElementById("adminInputItemCurrencyType");
  const curCustomEl = document.getElementById("adminInputItemCurrencyCustom");
  const customRowEl = document.getElementById("adminCustomCurrencyRow");
  if (!curTypeEl) return;
  const val = normalizeCurrencyAlias(currencyStr || DEFAULT_CURRENCY);
  if (!val || val.toLowerCase() === DEFAULT_CURRENCY.toLowerCase() || val.toLowerCase() === "au") {
    curTypeEl.value = DEFAULT_CURRENCY.toLowerCase() === "au" ? "au" : DEFAULT_CURRENCY;
    if (!curTypeEl.value) curTypeEl.value = "other";
    if (curCustomEl) curCustomEl.value = curTypeEl.value === "other" ? val : "";
  } else {
    curTypeEl.value = "other";
    if (curCustomEl) curCustomEl.value = val;
  }
  const isOther = curTypeEl.value === "other";
  if (customRowEl) customRowEl.classList.toggle("hidden", !isOther);
  if (curCustomEl) curCustomEl.required = isOther;
}

let toastTimer = null;
const SummitMotion = (() => {
  const prefersReduced = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = () => typeof window !== "undefined" && Boolean(window.gsap);
  let hasAnimatedHomeHero = false;
  let hasCountedTelemetry = false;

  return {
    animateHomeInitial() {
      if (hasAnimatedHomeHero || !hasGsap() || prefersReduced()) return;
      const heroItems = document.querySelectorAll("#page-home .home-hero-copy > *");
      const spotlightEl = document.querySelector("#page-home #homeSpotlightCard");
      const stripItems = document.querySelectorAll("#homeCategoryPills .cat-tab");
      if (!heroItems.length && !spotlightEl) return;
      hasAnimatedHomeHero = true;
      const tl = window.gsap.timeline({ defaults: { ease: "power3.out" } });
      if (heroItems.length) {
        tl.addLabel("hero", 0).fromTo(
          heroItems,
          { y: 10, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.26, stagger: 0.04, clearProps: "transform,opacity,visibility" },
          "hero"
        );
      }
      if (spotlightEl) {
        tl.addLabel("spotlight", 0.06).fromTo(
          spotlightEl,
          { y: 12, scale: 0.985, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.3, clearProps: "transform,opacity,visibility" },
          "spotlight"
        );
      }
      if (stripItems.length) {
        tl.addLabel("strip", 0.14).fromTo(
          stripItems,
          { y: 6, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.2, stagger: 0.015, clearProps: "transform,opacity,visibility" },
          "strip"
        );
      }
    },
    animateRouteView(viewEl) {
      if (!viewEl || !hasGsap() || prefersReduced()) return;
      window.gsap.fromTo(
        viewEl,
        { y: 6, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.18,
          ease: "power2.out",
          overwrite: "auto",
          clearProps: "transform,opacity,visibility"
        }
      );
    },
    pulseChip(el) {
      if (!el || !hasGsap() || prefersReduced()) return;
      window.gsap.fromTo(
        el,
        { scale: 0.94 },
        { scale: 1, duration: 0.24, ease: "back.out(2.2)", overwrite: "auto", clearProps: "transform" }
      );
    },
    countUpTelemetry(pairs) {
      if (!hasGsap() || prefersReduced() || hasCountedTelemetry) {
        pairs.forEach(([el, val]) => {
          if (el) el.textContent = String(val);
        });
        return;
      }
      hasCountedTelemetry = true;
      pairs.forEach(([el, target]) => {
        if (!el) return;
        const num = Number(target) || 0;
        if (num <= 0) {
          el.textContent = "0";
          return;
        }
        const state = { v: 0 };
        window.gsap.to(state, {
          v: num,
          duration: 0.42,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = String(Math.round(state.v));
          },
          onComplete: () => {
            el.textContent = String(num);
          }
        });
      });
    },
    animateSpotlight(dir = 1) {
      if (!hasGsap()) return;
      const bodyEl = document.getElementById("homeSpotlightBody");
      if (!bodyEl) return;
      if (prefersReduced()) {
        window.gsap.fromTo(bodyEl, { autoAlpha: 0.7 }, { autoAlpha: 1, duration: 0.14, overwrite: "auto" });
        return;
      }
      window.gsap.fromTo(
        bodyEl,
        { x: dir * 16, autoAlpha: 0 },
        {
          x: 0,
          autoAlpha: 1,
          duration: 0.2,
          ease: "power2.out",
          overwrite: "auto",
          clearProps: "transform,opacity,visibility"
        }
      );
    },
    animateDialog(dlg) {
      if (!dlg || !hasGsap()) return;
      if (prefersReduced()) {
        window.gsap.fromTo(dlg, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14, overwrite: "auto" });
        return;
      }
      window.gsap.fromTo(
        dlg,
        { scale: 0.97, y: 6, autoAlpha: 0 },
        {
          scale: 1,
          y: 0,
          autoAlpha: 1,
          duration: 0.18,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform,opacity,visibility"
        }
      );
    },
    animateToast(el) {
      if (!el || !hasGsap()) return;
      if (prefersReduced()) {
        window.gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, overwrite: "auto" });
        return;
      }
      window.gsap.fromTo(
        el,
        { y: 10, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.18,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform,opacity,visibility"
        }
      );
    }
  };
})();

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  SummitMotion.animateToast(toastEl);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3000);
}

function stockLabel(status) {
  if (status === "in_stock") return "In Stock";
  if (status === "low_stock") return "Low Stock";
  return "Out of Stock";
}

const copiedChipTimers = new WeakMap();
function flashCopiedChip(btn) {
  if (!btn || !(btn instanceof HTMLElement)) return;
  if (!btn.dataset.origLabel) {
    btn.dataset.origLabel = btn.textContent;
  }
  const prevTimer = copiedChipTimers.get(btn);
  if (prevTimer) clearTimeout(prevTimer);
  btn.textContent = "Copied ✓";
  btn.classList.add("is-copied");
  SummitMotion.pulseChip(btn);
  const timer = setTimeout(() => {
    if (btn.dataset.origLabel !== undefined) {
      btn.textContent = btn.dataset.origLabel;
    }
    btn.classList.remove("is-copied");
    copiedChipTimers.delete(btn);
  }, 1100);
  copiedChipTimers.set(btn, timer);
}

function copyText(text, sourceEl = null) {
  if (sourceEl) flashCopiedChip(sourceEl);
  navigator.clipboard.writeText(text).then(
    () => showToast(`Copied: ${text}`),
    () => showToast("Could not copy to clipboard.")
  );
}

function confirmAction({ title = "Confirm action", description = "", confirmLabel = "Confirm", destructive = true } = {}) {
  const dlg = document.getElementById("confirmDialog");
  const titleEl = document.getElementById("confirmDialogTitle");
  const descEl = document.getElementById("confirmDialogDesc");
  const cancelBtn = document.getElementById("confirmDialogCancelBtn");
  const okBtn = document.getElementById("confirmDialogOkBtn");
  if (!dlg || !cancelBtn || !okBtn) return Promise.resolve(false);

  titleEl.textContent = title;
  descEl.textContent = description;
  okBtn.textContent = confirmLabel;
  okBtn.className = `btn btn-sm ${destructive ? "btn-danger" : "btn-primary"}`;

  return new Promise((resolve) => {
    const finish = (val) => {
      dlg.removeEventListener("cancel", onCancel);
      dlg.removeEventListener("mousedown", onBackdrop);
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancelBtn);
      if (dlg.open) dlg.close();
      resolve(val);
    };
    const onOk = () => finish(true);
    const onCancelBtn = () => finish(false);
    const onCancel = (e) => {
      e.preventDefault();
      finish(false);
    };
    const onBackdrop = (e) => {
      if (e.target === dlg) finish(false);
    };

    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancelBtn);
    dlg.addEventListener("cancel", onCancel);
    dlg.addEventListener("mousedown", onBackdrop);

    dlg.showModal();
    SummitMotion.animateDialog(dlg);
    (destructive ? cancelBtn : okBtn).focus();
  });
}

function parseHashRoute() {
  const raw = (window.location.hash || "#home").replace(/^#/, "");
  const [routePart, queryPart = ""] = raw.split("?");
  const params = new URLSearchParams(queryPart);
  // Backwards compatibility: map #map?item=<id> to dedicated #item?id=<id>
  if (routePart === "map" && params.has("item")) {
    const mapped = new URLSearchParams();
    mapped.set("id", params.get("item"));
    return { route: "item", params: mapped };
  }
  const valid = ["home", "browse", "shops", "item", "map", "profile", "admin"];
  const route = valid.includes(routePart) ? routePart : "home";
  return { route, params };
}

function buildHashUrl(route, params = null) {
  const qs = params ? params.toString() : "";
  return qs ? `#${route}?${qs}` : `#${route}`;
}

let browseUrlTimer = null;
function syncBrowseUrl(mode = "replace") {
  const { route } = parseHashRoute();
  if (route !== "browse") return;
  const params = new URLSearchParams();
  const q = searchInput.value.trim();
  if (q) params.set("q", q);
  if (categoryFilter.value && categoryFilter.value !== "all") params.set("cat", categoryFilter.value);
  if (stockFilter.value && stockFilter.value !== "all") params.set("stock", stockFilter.value);
  if (sortFilter.value && sortFilter.value !== "newest") params.set("sort", sortFilter.value);
  if (activeShopFilterId) params.set("shop", activeShopFilterId);
  if (marketViewMode === "table") params.set("view", "table");

  const nextHash = buildHashUrl("browse", params);
  if (window.location.hash === nextHash) return;
  if (mode === "push") {
    history.pushState(null, "", nextHash);
  } else {
    history.replaceState(null, "", nextHash);
  }
}

function shareShopLink(shopId, targetRoute = "browse") {
  const params = new URLSearchParams();
  params.set("shop", String(shopId));
  const fullUrl = `${window.location.origin}${window.location.pathname}${buildHashUrl(targetRoute, params)}`;
  copyText(fullUrl);
}

let activeItemPageId = null;

function buildItemShareUrl(itemId) {
  const params = new URLSearchParams();
  params.set("id", String(itemId));
  return `${window.location.origin}${window.location.pathname}${buildHashUrl("item", params)}`;
}

function shareItemLink(itemId) {
  if (!itemId) return;
  const fullUrl = buildItemShareUrl(itemId);
  navigator.clipboard.writeText(fullUrl).then(
    () => showToast("Item link copied — ready to paste in Discord!"),
    () => showToast("Could not copy item link.")
  );
}

function openItemShowcase(itemId) {
  if (!itemId) return;
  const params = new URLSearchParams();
  params.set("id", String(itemId));
  navigate("item", params);
}

function formatRelativeDate(isoStr) {
  if (!isoStr) return "Recently listed";
  const ts = Date.parse(isoStr);
  if (!Number.isFinite(ts)) return "Recently listed";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Listed just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Listed ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Listed ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `Listed ${days}d ago`;
  return `Listed ${new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

function formatCompactUnitPrice(price, qty, currency) {
  const p = Number(price);
  const q = Number(qty);
  if (!Number.isFinite(p) || !Number.isFinite(q) || q <= 1) return "";
  const unit = p / q;
  const formatted = unit >= 1 ? Number(unit.toFixed(2)) : Number(unit.toPrecision(2));
  return `≈ ${formatted} ${currency} / each`;
}

function getGridColumnCount(gridEl) {
  const gap = 12;
  const minCardW = 292;
  const measuredW =
    gridEl && gridEl.clientWidth > 0
      ? gridEl.clientWidth
      : Math.max(280, Math.min(window.innerWidth, 1280) - (window.innerWidth <= 768 ? 24 : 40));
  return Math.max(1, Math.floor((measuredW + gap) / (minCardW + gap)));
}

function getBalancedGridLimit(gridEl, minCount = 4) {
  const cols = getGridColumnCount(gridEl);
  if (cols === 1) return Math.min(minCount, 6);
  return Math.ceil(minCount / cols) * cols;
}

function escapeRegExp(str) {
  return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getSearchRelevanceScore(primaryText, rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return 0;
  const name = String(primaryText || "").trim().toLowerCase();
  if (!name) return 10;

  // 0: Exact item/shop name match ("stone" === "stone")
  if (name === q) return 0;
  // 1: Exact singular/plural match ("stones" <-> "stone")
  if (name === `${q}s` || `${name}s` === q || name === `${q}es` || `${name}es` === q) return 1;
  // 2: Starts with exact word/phrase ("stone slab", "stone bricks")
  if (name.startsWith(`${q} `)) return 2;
  // 3: Contains exact whole word/phrase ("smooth stone", "end stone")
  const wholeWordRe = new RegExp(`(^|[^a-z0-9])${escapeRegExp(q)}([^a-z0-9]|$)`, "i");
  if (wholeWordRe.test(name)) return 3;
  // 4: Starts with query as prefix ("stonecutter")
  if (name.startsWith(q)) return 4;
  // 5: Any word in name starts with query
  const wordPrefixRe = new RegExp(`(^|[^a-z0-9])${escapeRegExp(q)}`, "i");
  if (wordPrefixRe.test(name)) return 5;
  // 6: Substring inside another word ("cobblestone", "redstone", "glowstone", "blackstone")
  if (name.includes(q)) return 6;
  // 7: Multi-word out-of-order match inside name
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => name.includes(t))) return 7;
  // 8: Matched only in secondary fields (notes, category, shop name, owner, plot, coords)
  return 8;
}

function matchesSearchTokens(haystack, rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return true;
  if (haystack.includes(q)) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.length > 1 && tokens.every((t) => haystack.includes(t));
}

function pickFeaturedItems(excludeItemId = null, limit = 6) {
  const shopMap = new Map(allShops.map((s) => [String(s.id), s]));
  const priorityCats = new Set(["Collectibles & Rare", "Enchanted Books", "Tools & Armor"]);

  const candidates = allItems.filter((it) => {
    if (excludeItemId && String(it.id) === String(excludeItemId)) return false;
    if (it.stock_status === "out_of_stock") return false;
    const sh = shopMap.get(String(it.shop_id));
    if (sh && sh.is_open === false) return false;
    return true;
  });

  const scored = candidates.map((it) => {
    const sh = shopMap.get(String(it.shop_id)) || {};
    let score = 0;
    if (priorityCats.has(it.category)) score += 3;
    if (it.stock_status === "in_stock") score += 2;
    if (hasMapPin(sh)) score += 2;
    if (normalizeImgurUrl(sh.image_url)) score += 1;
    if (cleanOptionalText(it.notes)) score += 1;
    const recency = Date.parse(it.created_at || "") || 0;
    return { it, score, recency };
  });

  scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : b.recency - a.recency));

  // Diversify across shops so featured listings showcase multiple sellers when available
  const chosen = [];
  const usedShops = new Set();
  for (const row of scored) {
    if (chosen.length >= limit) break;
    const sid = String(row.it.shop_id);
    if (!usedShops.has(sid)) {
      chosen.push(row.it);
      usedShops.add(sid);
    }
  }
  for (const row of scored) {
    if (chosen.length >= limit) break;
    if (!chosen.some((c) => String(c.id) === String(row.it.id))) {
      chosen.push(row.it);
    }
  }
  return chosen;
}

function renderItemDetailPage(itemId) {
  const loadingEl = document.getElementById("itemPageLoading");
  const notFoundEl = document.getElementById("itemPageNotFound");
  const contentEl = document.getElementById("itemPageContent");
  if (!loadingEl || !notFoundEl || !contentEl) return;

  activeItemPageId = itemId || null;

  if (!hasLoadedInitialData && allItems.length === 0) {
    loadingEl.classList.remove("hidden");
    notFoundEl.classList.add("hidden");
    contentEl.classList.add("hidden");
    return;
  }

  loadingEl.classList.add("hidden");
  const item = itemId ? allItems.find((i) => String(i.id) === String(itemId)) : null;

  if (!item) {
    notFoundEl.classList.remove("hidden");
    contentEl.classList.add("hidden");
    document.title = `Item Not Found — ${APP_CONFIG.SERVER_NAME || "SummitShops"}`;
    if (window.SummitMap) {
      window.SummitMap.mountHome();
      window.SummitMap.pause();
    }
    return;
  }

  notFoundEl.classList.add("hidden");
  contentEl.classList.remove("hidden");

  const shopMap = new Map(allShops.map((s) => [s.id, s]));
  const shop = allShops.find((s) => String(s.id) === String(item.shop_id)) || {};
  const isEnchBook = isEnchantedBookItem(item.item_name, item.category);
  const currencyStr = item.currency || DEFAULT_CURRENCY;

  // Breadcrumb & Page Title
  const bcCat = document.getElementById("itemBreadcrumbCat");
  const bcName = document.getElementById("itemBreadcrumbName");
  const copyLinkBtn = document.getElementById("itemPageCopyLinkBtn");
  if (bcCat) {
    bcCat.textContent = item.category || "Other";
    bcCat.onclick = () => {
      searchInput.value = "";
      activeShopFilterId = null;
      activeShopFilterBar.classList.add("hidden");
      categoryFilter.value = item.category || "all";
      const p = new URLSearchParams();
      if (item.category) p.set("cat", item.category);
      navigate("browse", p);
    };
  }
  if (bcName) bcName.textContent = item.item_name;
  if (copyLinkBtn) copyLinkBtn.onclick = () => shareItemLink(item.id);
  document.title = `${item.item_name} (${item.price} ${currencyStr}) — ${APP_CONFIG.SERVER_NAME || "SummitShops"}`;

  // Main Item Focus Panel
  const focusPanel = document.getElementById("itemFocusPanel");
  if (focusPanel) focusPanel.classList.toggle("is-enchanted-book", isEnchBook);

  const spriteBox = document.getElementById("itemFocusSprite");
  if (spriteBox) {
    spriteBox.innerHTML = externalItemIconHtml(item.item_name, "item-hero-icon", item.category, getItemCustomIcon(item));
  }

  const catTag = document.getElementById("itemFocusCategory");
  const stockTag = document.getElementById("itemFocusStock");
  const nameEl = document.getElementById("itemFocusName");
  const qtyEl = document.getElementById("itemFocusQty");
  const updatedEl = document.getElementById("itemFocusUpdated");
  const priceEl = document.getElementById("itemFocusPrice");
  const curEl = document.getElementById("itemFocusCurrency");
  const unitEl = document.getElementById("itemFocusUnitPrice");
  const notesBox = document.getElementById("itemFocusNotesBox");
  const notesEl = document.getElementById("itemFocusNotes");

  if (catTag) catTag.textContent = item.category || "Other";
  if (stockTag) {
    stockTag.className = `status-tag status-${item.stock_status}`;
    stockTag.innerHTML = `<span class="status-dot"></span>${stockLabel(item.stock_status)}`;
  }
  if (nameEl) nameEl.textContent = item.item_name;
  if (qtyEl) qtyEl.textContent = `x${item.quantity}`;
  if (updatedEl) updatedEl.textContent = formatRelativeDate(item.updated_at || item.created_at);
  if (priceEl) priceEl.textContent = String(item.price);
  if (curEl) curEl.textContent = currencyStr;

  const unitLabel = formatCompactUnitPrice(item.price, item.quantity, currencyStr);
  if (unitEl) {
    unitEl.textContent = unitLabel;
    unitEl.classList.toggle("hidden", !unitLabel);
  }

  const cleanNotes = cleanOptionalText(item.notes);
  if (notesBox && notesEl) {
    notesEl.textContent = cleanNotes;
    notesBox.classList.toggle("hidden", !cleanNotes);
  }

  // Embedded Shop Card
  const shopImg = document.getElementById("itemShopImg");
  const safeImg = normalizeImgurUrl(shop.image_url);
  if (shopImg) {
    if (safeImg) {
      shopImg.onerror = () => {
        shopImg.src = "";
        shopImg.classList.add("hidden");
      };
      shopImg.src = safeImg;
      shopImg.alt = shop.shop_name || "Shop image";
      shopImg.classList.remove("hidden");
    } else {
      shopImg.onerror = null;
      shopImg.src = "";
      shopImg.classList.add("hidden");
    }
  }

  const shopNameBtn = document.getElementById("itemShopNameBtn");
  const shopStatus = document.getElementById("itemShopStatus");
  const shopHallTag = document.getElementById("itemShopHallTag");
  const shopOwnerLine = document.getElementById("itemShopOwnerLine");
  const shopDesc = document.getElementById("itemShopDesc");
  const shopCoordsBtn = document.getElementById("itemShopCoordsBtn");
  const shopOpenBtn = document.getElementById("itemShopOpenBtn");

  const sellerName = (isPublicHall(shop) && item.seller_name) ? item.seller_name : (shop.mc_username || "Unknown");
  const cleanPlot = cleanPlotNumber(shop, sellerName);
  const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
  const shopItemCount = allItems.filter((i) => String(i.shop_id) === String(shop.id)).length;

  if (shopNameBtn) {
    shopNameBtn.textContent = shop.shop_name || "Unknown Shop";
    shopNameBtn.onclick = () => shop.id && openShopStock(shop.id);
  }
  if (shopStatus) {
    shopStatus.className = `status-tag ${shop.is_open === false ? "status-closed" : "status-open"}`;
    shopStatus.innerHTML = `<span class="status-dot"></span>${shop.is_open === false ? "Closed" : "Open"}`;
  }
  if (shopHallTag) shopHallTag.classList.toggle("hidden", !isPublicHall(shop));
  if (shopOwnerLine) {
    shopOwnerLine.textContent = `${sellerName}${plotPart} · ${shopItemCount} item${shopItemCount === 1 ? "" : "s"}`;
  }
  const cleanDesc = cleanShopDescription(shop);
  if (shopDesc) {
    shopDesc.textContent = cleanDesc;
    shopDesc.classList.toggle("hidden", !cleanDesc);
  }

  const fullCoords = formatDisplayCoords(shop.coordinates, true);
  if (shopCoordsBtn) {
    shopCoordsBtn.textContent = fullCoords;
    delete shopCoordsBtn.dataset.origLabel;
    shopCoordsBtn.onclick = () => copyText(shop.coordinates || fullCoords, shopCoordsBtn);
  }
  if (shopOpenBtn) {
    shopOpenBtn.onclick = () => shop.id && openShopStock(shop.id);
  }

  const itemAdminEditBtn = document.getElementById("itemFocusAdminEditBtn");
  if (itemAdminEditBtn) {
    const canEdit = isAdmin();
    itemAdminEditBtn.classList.toggle("hidden", !canEdit);
    itemAdminEditBtn.onclick = canEdit ? () => openAdminItemEditor(item.id) : null;
  }
  const shopAdminEditBtn = document.getElementById("itemShopAdminEditBtn");
  if (shopAdminEditBtn) {
    const canEditShop = isAdmin() && Boolean(shop.id);
    shopAdminEditBtn.classList.toggle("hidden", !canEditShop);
    shopAdminEditBtn.onclick = canEditShop ? () => openAdminShopEditor(shop.id, { tab: "settings" }) : null;
  }

  // Bonus Square 3D Mini-Map (Right Column)
  const miniMount = document.getElementById("itemMiniMapMount");
  const miniEmpty = document.getElementById("itemMiniMapEmpty");
  const miniPlot = document.getElementById("itemMiniMapPlot");
  const miniCenterBtn = document.getElementById("itemMiniMapCenterBtn");
  const miniExpandBtn = document.getElementById("itemMiniMapExpandBtn");
  const miniFallbackCoords = document.getElementById("itemMiniMapFallbackCoords");
  const pinned = hasMapPin(shop);

  if (miniPlot) {
    const miniCleanPlot = cleanPlotNumber(shop);
    miniPlot.textContent = pinned
      ? (miniCleanPlot ? `${miniCleanPlot} · Drag to orbit` : "Drag to orbit · Scroll to zoom")
      : "Coordinates only";
  }
  if (miniExpandBtn) {
    miniExpandBtn.onclick = () => {
      if (pinned && shop.id) locateShopOnMap(shop.id);
      else navigate("map");
    };
  }
  if (miniCenterBtn) {
    miniCenterBtn.classList.toggle("hidden", !pinned);
    miniCenterBtn.onclick = () => {
      if (pinned && window.SummitMap) {
        syncMapData();
        window.SummitMap.focusShop(shop.id, { showPopup: false });
      }
    };
  }
  if (miniFallbackCoords) {
    miniFallbackCoords.textContent = fullCoords;
    delete miniFallbackCoords.dataset.origLabel;
    miniFallbackCoords.onclick = () => copyText(shop.coordinates || fullCoords, miniFallbackCoords);
  }

  if (pinned && miniMount && window.SummitMap) {
    miniMount.classList.remove("hidden");
    miniEmpty?.classList.add("hidden");
    syncMapData();
    window.SummitMap.mountInto(miniMount, { miniMode: true });
    window.SummitMap.focusShop(shop.id, { showPopup: false });
  } else {
    miniMount?.classList.add("hidden");
    miniEmpty?.classList.remove("hidden");
    if (window.SummitMap) {
      window.SummitMap.mountHome();
      window.SummitMap.pause();
    }
  }

  // Section 1: Compare Same / Similar Item at Other Shops
  const compareSec = document.getElementById("itemCompareSection");
  const compareGrid = document.getElementById("itemCompareGrid");
  const targetName = String(item.item_name || "").trim().toLowerCase();
  const sameItemElsewhere = allItems
    .filter((other) => {
      if (String(other.id) === String(item.id)) return false;
      if (String(other.shop_id) === String(item.shop_id)) return false;
      const n = String(other.item_name || "").trim().toLowerCase();
      return n === targetName || (targetName.length >= 4 && (n.includes(targetName) || targetName.includes(n)));
    })
    .sort((a, b) => Number(a.price) - Number(b.price))
    .slice(0, getBalancedGridLimit(compareGrid, 4));

  if (compareSec && compareGrid) {
    if (sameItemElsewhere.length) {
      compareSec.classList.remove("hidden");
      compareGrid.innerHTML = sameItemElsewhere.map((it) => itemCardHtml(it, shopMap)).join("");
    } else {
      compareSec.classList.add("hidden");
      compareGrid.innerHTML = "";
    }
  }

  // Section 2: More from This Shop
  const moreSec = document.getElementById("itemMoreFromShopSection");
  const moreTitle = document.getElementById("itemMoreFromShopTitle");
  const moreLink = document.getElementById("itemMoreFromShopLink");
  const moreGrid = document.getElementById("itemMoreFromShopGrid");
  const moreFromShop = allItems
    .filter((other) => String(other.shop_id) === String(item.shop_id) && String(other.id) !== String(item.id))
    .slice(0, getBalancedGridLimit(moreGrid, 4));

  if (moreSec && moreGrid) {
    if (moreFromShop.length) {
      moreSec.classList.remove("hidden");
      if (moreTitle) moreTitle.textContent = `More from ${shop.shop_name || "this shop"}`;
      if (moreLink) moreLink.onclick = () => shop.id && openShopStock(shop.id);
      moreGrid.innerHTML = moreFromShop.map((it) => itemCardHtml(it, shopMap)).join("");
    } else {
      moreSec.classList.add("hidden");
      moreGrid.innerHTML = "";
    }
  }

  // Section 3: Featured Listings Across Server
  const featSec = document.getElementById("itemFeaturedSection");
  const featGrid = document.getElementById("itemFeaturedGrid");
  const featured = pickFeaturedItems(item.id, getBalancedGridLimit(featGrid, 4));
  if (featSec && featGrid) {
    if (featured.length) {
      featSec.classList.remove("hidden");
      featGrid.innerHTML = featured.map((it) => itemCardHtml(it, shopMap)).join("");
    } else {
      featSec.classList.add("hidden");
      featGrid.innerHTML = "";
    }
  }
}

// Capture-phase image load/error delegation (zero inline JS on <img> tags)
document.addEventListener(
  "load",
  (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.dataset.mcIcon === "1") {
      if (img.naturalWidth > 0 && img.naturalHeight > img.naturalWidth * 1.5) {
        img.classList.add("is-spritesheet");
      }
    }
  },
  true
);

document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.coverFallback === "1") {
      img.classList.add("hidden");
      if (img.nextElementSibling) img.nextElementSibling.classList.remove("hidden");
      return;
    }
    if (img.dataset.removeOnError === "1") {
      img.remove();
      return;
    }
    if (img.dataset.mcIcon !== "1") return;
    try {
      const fb = JSON.parse(img.dataset.fallbacks || "[]");
      if (fb.length > 0) {
        img.src = fb.shift();
        img.dataset.fallbacks = JSON.stringify(fb);
        return;
      }
    } catch {}
    img.style.display = "none";
    if (img.nextElementSibling) img.nextElementSibling.style.display = "inline-flex";
    if (img.dataset.revealSetIcon === "1") {
      img.closest(".manage-item-row")?.querySelector(".set-icon-badge-btn")?.classList.remove("hidden");
    }
  },
  true
);


function getDiscordInfo() {
  const meta = currentUser?.user_metadata || {};
  return {
    name: meta.full_name || meta.custom_claims?.global_name || meta.name || "Player",
    avatar: meta.avatar_url || "https://cdn.discordapp.com/embed/avatars/0.png"
  };
}

function isPublicHall(shop) {
  return Boolean(shop && shop.is_public_hall);
}

const SHOP_CO_OWNERS_LOCAL_KEY = "summitshops_shop_co_owners_v1";

function getLocalShopCoOwnersMap() {
  try {
    return JSON.parse(localStorage.getItem(SHOP_CO_OWNERS_LOCAL_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function setLocalShopCoOwners(shopId, list) {
  if (!shopId) return;
  try {
    const map = getLocalShopCoOwnersMap();
    map[shopId] = Array.isArray(list) ? list : [];
    localStorage.setItem(SHOP_CO_OWNERS_LOCAL_KEY, JSON.stringify(map));
  } catch {}
}

function getShopCoOwners(shop) {
  if (!shop) return [];
  const raw = Array.isArray(shop.co_owners) ? shop.co_owners : getLocalShopCoOwnersMap()[shop.id];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (typeof entry === "string") {
        return { user_id: entry, label: resolvePlayerMcName(entry, null) || entry };
      }
      if (entry && entry.user_id) {
        return {
          user_id: String(entry.user_id),
          label: String(entry.label || resolvePlayerMcName(entry.user_id, null) || entry.user_id)
        };
      }
      return null;
    })
    .filter(Boolean);
}

function isPrimaryShopOwner(shop) {
  if (!currentUser || !shop) return false;
  return (shop.owner_id || shop.id) === currentUser.id;
}

function isShopCoOwner(shop) {
  if (!currentUser || !shop) return false;
  return getShopCoOwners(shop).some((c) => c.user_id === currentUser.id);
}

function getMyShops() {
  if (!currentUser) return [];
  return allShops.filter((s) => isPrimaryShopOwner(s) || isShopCoOwner(s));
}

function getPublicHalls() {
  return allShops.filter((s) => isPublicHall(s));
}

function isShopOwner(shop) {
  if (!currentUser || !shop) return false;
  return isPrimaryShopOwner(shop) || isShopCoOwner(shop);
}

function canManageShopSettings(shop) {
  if (!currentUser || !shop) return false;
  return isPrimaryShopOwner(shop) || isShopCoOwner(shop) || isAdmin();
}

function canPostToShop(shop) {
  if (!currentUser || !shop || isCurrentUserBlocked()) return false;
  return isPrimaryShopOwner(shop) || isShopCoOwner(shop) || isPublicHall(shop) || isAdmin();
}

function canManageItem(item, shop = null) {
  if (!currentUser || !item || isCurrentUserBlocked()) return false;
  if (isAdmin()) return true;
  const parentShop = shop || allShops.find((s) => String(s.id) === String(item.shop_id)) || null;
  if (parentShop && (isPrimaryShopOwner(parentShop) || isShopCoOwner(parentShop))) {
    if (isPublicHall(parentShop)) {
      return item.seller_id ? item.seller_id === currentUser.id : true;
    }
    return true;
  }
  if (parentShop && isPublicHall(parentShop)) {
    return item.seller_id === currentUser.id;
  }
  return false;
}

function getSavedProfileIgn() {
  if (!currentUser) return "";
  const prof = allProfiles.find((p) => String(p.id) === String(currentUser.id));
  const dbIgn = String(prof?.mc_username || "").trim();
  if (dbIgn) return dbIgn;
  try {
    const localIgn = String(localStorage.getItem(`summitshops_mc_ign_${currentUser.id}`) || "").trim();
    if (localIgn) return localIgn;
  } catch {
    // Ignore storage errors
  }
  const ownedShop = getMyShops()[0];
  return String(ownedShop?.mc_username || "").trim();
}

function getCurrentSellerPayload() {
  if (!currentUser) return {};
  const { name } = getDiscordInfo();
  const ign =
    getSavedProfileIgn() ||
    (inputMcUsername?.value || "").trim() ||
    name;
  return {
    seller_id: currentUser.id,
    seller_name: ign
  };
}

function hasMapPin(shop) {
  return shop && shop.map_x !== null && shop.map_x !== undefined && shop.map_y !== null && shop.map_z !== null;
}

function hasDuplicateItemInShop(shopId, itemName, excludeItemId = null) {
  const target = String(itemName || "").trim().toLowerCase();
  if (!shopId || !target) return false;
  return allItems.some(
    (it) =>
      String(it.shop_id) === String(shopId) &&
      it.id !== excludeItemId &&
      String(it.item_name || "").trim().toLowerCase() === target
  );
}

function navigate(route, params = null) {
  const valid = ["home", "browse", "shops", "item", "map", "profile", "admin"];
  const target = valid.includes(route) ? route : "home";
  const nextHash = buildHashUrl(target, params);
  if (window.location.hash !== nextHash) {
    history.pushState(null, "", nextHash);
  }
  renderRoute(target, params || new URLSearchParams());
}

function applyShopDetailBanner(shop) {
  if (!shop) {
    activeShopFilterBar.classList.add("hidden");
    return;
  }
  activeShopFilterName.textContent = shop.shop_name;
  activeShopStatusTag.innerHTML = `<span class="status-dot"></span>${shop.is_open ? "Open" : "Closed"}`;
  activeShopStatusTag.className = `status-tag ${shop.is_open ? "status-open" : "status-closed"}`;

  const count = allItems.filter((i) => String(i.shop_id) === String(shop.id)).length;
  const cleanBannerPlot = cleanPlotNumber(shop);
  const plotPart = cleanBannerPlot ? ` · ${cleanBannerPlot}` : "";
  activeShopMetaLine.textContent = `${shop.mc_username}${plotPart} · ${count} item${count === 1 ? "" : "s"}`;

  const cleanBannerDesc = cleanShopDescription(shop);
  activeShopDescLine.textContent = cleanBannerDesc;
  activeShopDescLine.classList.toggle("hidden", !cleanBannerDesc);

  const safeImg = normalizeImgurUrl(shop.image_url);
  if (safeImg) {
    activeShopBannerImg.onerror = () => {
      activeShopBannerImg.src = "";
      activeShopBannerImg.classList.add("hidden");
    };
    activeShopBannerImg.src = safeImg;
    activeShopBannerImg.alt = shop.shop_name;
    activeShopBannerImg.classList.remove("hidden");
  } else {
    activeShopBannerImg.onerror = null;
    activeShopBannerImg.src = "";
    activeShopBannerImg.classList.add("hidden");
  }

  const fullCoordsLabel = formatDisplayCoords(shop.coordinates, true);
  activeShopFullCoordsBtn.textContent = fullCoordsLabel;
  delete activeShopFullCoordsBtn.dataset.origLabel;
  activeShopFullCoordsBtn.onclick = () => copyText(shop.coordinates || fullCoordsLabel, activeShopFullCoordsBtn);

  if (hasMapPin(shop)) {
    activeShopMapBtn.classList.remove("hidden");
    activeShopMapBtn.onclick = () => locateShopOnMap(shop.id);
  } else {
    activeShopMapBtn.classList.add("hidden");
  }

  if (activeShopShareBtn) {
    activeShopShareBtn.onclick = () => shareShopLink(shop.id, "browse");
  }

  const activeShopAdminEditBtn = document.getElementById("activeShopAdminEditBtn");
  if (activeShopAdminEditBtn) {
    const canEdit = isAdmin();
    activeShopAdminEditBtn.classList.toggle("hidden", !canEdit);
    activeShopAdminEditBtn.onclick = canEdit ? () => openAdminShopEditor(shop.id, { tab: "settings" }) : null;
  }

  activeShopFilterBar.classList.remove("hidden");
}

function applyRouteParams(route, params) {
  if (!params) return;
  if (route === "browse") {
    if (params.has("q")) searchInput.value = params.get("q") || "";
    if (params.has("cat")) categoryFilter.value = params.get("cat") || "all";
    if (params.has("stock")) stockFilter.value = params.get("stock") || "all";
    if (params.has("sort")) sortFilter.value = params.get("sort") || "newest";
    const viewParam = params.get("view");
    marketViewMode = viewParam === "table" ? "table" : "grid";
    syncMarketViewToggleButtons();
    const shopParam = params.get("shop");
    if (shopParam) {
      activeShopFilterId = shopParam;
      const matched = allShops.find((s) => String(s.id) === String(shopParam));
      if (matched) applyShopDetailBanner(matched);
    } else if (!params.has("shop") && activeShopFilterId && !window.location.hash.includes("shop=")) {
      activeShopFilterId = null;
      activeShopFilterBar.classList.add("hidden");
    }
    browseVisibleLimit = MARKET_PAGE_SIZE;
    renderBrowsePage();
  } else if (route === "shops") {
    if (params.has("q") && shopSearchInput) shopSearchInput.value = params.get("q") || "";
    if (params.has("filter") && shopTypeFilter) shopTypeFilter.value = params.get("filter") || "all";
    if (params.has("sort") && shopSortFilter) shopSortFilter.value = params.get("sort") || "items_desc";
    renderShopsPage();
  }
}

function renderRoute(route, params = null) {
  Object.entries(pageViews).forEach(([key, el]) => {
    if (el) el.classList.toggle("hidden", key !== route);
  });
  navLinks.forEach((link) => {
    const activeTarget = route === "item" ? "browse" : route;
    link.classList.toggle("active", link.dataset.route === activeTarget);
  });
  if (route !== "home" && pageViews[route]) {
    SummitMotion.animateRouteView(pageViews[route]);
  }

  if (route !== "item") {
    activeItemPageId = null;
    document.title = APP_CONFIG.SERVER_NAME || "SummitShops";
    if (window.SummitMap && typeof window.SummitMap.mountHome === "function") {
      window.SummitMap.mountHome();
    }
  }

  if (params) {
    applyRouteParams(route, params);
  }

  if (route === "item") {
    const targetItemId = params?.get("id") || params?.get("item") || activeItemPageId;
    renderItemDetailPage(targetItemId);
  } else if (route === "profile") {
    renderProfilePage();
  } else if (route === "admin") {
    renderAdminPage();
  }

  if (route === "map" && window.SummitMap) {
    syncMapData();
    const mapShopId = params?.get("shop");
    const hasValidShop = Boolean(mapShopId && allShops.some((s) => String(s.id) === String(mapShopId)));
    window.SummitMap.open({ resetView: !hasValidShop });
    if (hasValidShop) {
      window.SummitMap.focusShop(mapShopId);
    }
  } else if (route !== "item" && window.SummitMap) {
    if (typeof window.SummitMap.pause === "function") {
      window.SummitMap.pause();
    } else if (typeof window.SummitMap.clearMovement === "function") {
      window.SummitMap.clearMovement();
    }
  }
  window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("pagehide", () => {
  if (!sb || !currentUser || pendingSessionUploadedUrls.size === 0) return;
  for (const url of Array.from(pendingSessionUploadedUrls)) {
    if (isUrlSavedInAnyShop(url)) continue;
    const storagePath = extractSupabaseStoragePath(url);
    if (!storagePath) continue;
    pendingSessionUploadedUrls.delete(url);
    deleteShopImageFromStorage(url);
  }
});

function handleLocationSync() {
  cleanupUnusedSessionUploads();
  const { route, params } = parseHashRoute();
  renderRoute(route, params);
}

window.addEventListener("hashchange", handleLocationSync);
window.addEventListener("popstate", handleLocationSync);

function syncMapData() {
  if (!window.SummitMap) return;
  window.SummitMap.setData({
    shops: allShops,
    items: allItems,
    userId: currentUser?.id || null,
    isAdmin: isAdmin(),
    editableShopIds: allShops.filter((s) => canManageShopSettings(s)).map((s) => s.id),
    onViewStock: (shopId) => openShopStock(shopId),
    onCopyCoords: (coords) => copyText(coords),
    onShareShop: (shopId) => shareShopLink(shopId, "map"),
    onPinSave: async (shopId, coords, camOffset) => await saveShopPin(shopId, coords, camOffset),
    onViewSave: async (shopId, camOffset) => await saveShopCameraView(shopId, camOffset)
  });
}

async function saveShopPin(shopId, coords, camOffset = null) {
  if (!sb || !currentUser) return;
  const updatePayload = {
    map_x: coords.x,
    map_y: coords.y,
    map_z: coords.z,
    updated_at: new Date().toISOString()
  };
  if (camOffset) {
    updatePayload.pin_cam_dx = camOffset.dx;
    updatePayload.pin_cam_dy = camOffset.dy;
    updatePayload.pin_cam_dz = camOffset.dz;
  }
  const { error } = await sb
    .from("shops")
    .update(updatePayload)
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

async function saveShopCameraView(shopId, camOffset) {
  if (!camOffset) return;

  if (!sb || !currentUser) {
    return showToast("Sign in to save camera views to the server.");
  }

  const dx = Number(camOffset.dx);
  const dy = Number(camOffset.dy);
  const dz = Number(camOffset.dz);

  const { data, error } = await sb
    .from("shops")
    .update({
      pin_cam_dx: dx,
      pin_cam_dy: dy,
      pin_cam_dz: dz,
      updated_at: new Date().toISOString()
    })
    .eq("id", shopId)
    .select("id, pin_cam_dx, pin_cam_dy, pin_cam_dz")
    .single();

  if (error) {
    console.error("Camera view save failed:", error);
    showToast("Could not save camera angle. Check your connection or contact server staff.");
    return;
  }

  allShops = allShops.map((s) =>
    s.id === shopId
      ? {
          ...s,
          pin_cam_dx: data?.pin_cam_dx ?? dx,
          pin_cam_dy: data?.pin_cam_dy ?? dy,
          pin_cam_dz: data?.pin_cam_dz ?? dz
        }
      : s
  );
  syncMapData();
  showToast("Camera angle saved for all visitors!");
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
  const shop = allShops.find((s) => String(s.id) === String(shopId));
  if (!shop) return;
  activeShopFilterId = shop.id;
  applyShopDetailBanner(shop);
  const params = new URLSearchParams();
  params.set("shop", String(shop.id));
  if (marketViewMode === "table") params.set("view", "table");
  navigate("browse", params);
}

function locateShopOnMap(shopId) {
  if (!shopId) return;
  const params = new URLSearchParams();
  params.set("shop", String(shopId));
  navigate("map", params);
  if (window.SummitMap) {
    syncMapData();
    window.SummitMap.focusShop(shopId);
  }
}

async function syncCurrentUserProfile() {
  if (!sb || !currentUser) return;
  const meta = currentUser.user_metadata || {};
  const handle =
    meta.user_name ||
    meta.preferred_username ||
    meta.username ||
    meta.slug ||
    meta.name ||
    null;
  const display =
    meta.full_name ||
    meta.custom_claims?.global_name ||
    handle ||
    "Player";
  const avatar = meta.avatar_url || null;

  await sb.from("profiles").upsert(
    {
      id: currentUser.id,
      discord_username: handle,
      display_name: display,
      avatar_url: avatar,
      last_seen_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );
}

async function init() {
  const title = APP_CONFIG.SERVER_NAME || "SummitShops";
  serverTitleEl.textContent = title;
  document.title = title;
  try {
    localStorage.removeItem("summitshops_market_view");
    localStorage.removeItem("summitshops_market_view_v2");
  } catch {}
  configureCurrencySelectForDefault(inputItemCurrencyType);
  configureCurrencySelectForDefault(document.getElementById("adminInputItemCurrencyType"));
  const bulkCurEl = document.getElementById("bulkDefaultCurrency");
  const adminBulkCurEl = document.getElementById("adminBulkDefaultCurrency");
  if (bulkCurEl) {
    bulkCurEl.value = DEFAULT_CURRENCY;
    bulkCurEl.placeholder = DEFAULT_CURRENCY;
  }
  if (adminBulkCurEl) {
    adminBulkCurEl.value = DEFAULT_CURRENCY;
    adminBulkCurEl.placeholder = DEFAULT_CURRENCY;
  }
  setCurrencyFormValue(DEFAULT_CURRENCY);
  setMarketViewMode(marketViewMode, false);
  ensureVanillaIconCatalog();

  const { route: initialRoute, params: initialParams } = parseHashRoute();
  renderRoute(initialRoute, initialParams);

  if (!isConfigured) {
    setupBannerEl.classList.remove("hidden");
    allShops = DEMO_SHOPS;
    allItems = DEMO_ITEMS;
    hasLoadedInitialData = true;
    renderAuthControls();
    renderAll();
    const { route: demoRoute, params: demoParams } = parseHashRoute();
    if (demoRoute === "item" || (demoParams && Array.from(demoParams.keys()).length > 0)) {
      renderRoute(demoRoute, demoParams);
    }
    return;
  }

  const { data: { session } } = await sb.auth.getSession();
  currentUser = session?.user || getSavedExceptionSession() || null;
  if (currentUser && !currentUser.is_exception_account) {
    await syncCurrentUserProfile();
  }

  sb.auth.onAuthStateChange(async (_event, session) => {
    const prevUserId = currentUser?.id || null;
    const nextUser = session?.user || getSavedExceptionSession() || null;
    const nextUserId = nextUser?.id || null;
    currentUser = nextUser;

    if (prevUserId === nextUserId) {
      syncMapData();
      return;
    }

    if (currentUser) {
      await syncCurrentUserProfile();
    }
    renderAuthControls();
    renderProfilePage();
    renderAdminPage();
    syncMapData();
  });

  await loadData();
  const { route: postLoadRoute, params: postLoadParams } = parseHashRoute();
  if (postLoadParams && Array.from(postLoadParams.keys()).length > 0) {
    renderRoute(postLoadRoute, postLoadParams);
  }
}


const EXCEPTION_SESSION_STORAGE_KEY = "summitshops_exception_session_v1";
const EXCEPTION_ACCOUNTS_LOCAL_KEY = "summitshops_exception_accounts_v1";
let exceptionAccounts = [];

// NOTE: For production security, migrate exception-account login verification to a
// Supabase Edge Function issuing signed JWTs enforced via Postgres RLS policies.
async function hashExceptionPassword(rawPassword) {
  const text = String(rawPassword || "");
  if (window.crypto && window.crypto.subtle && typeof TextEncoder !== "undefined") {
    const data = new TextEncoder().encode("summitshops_exc_v1:" + text);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "plain:" + text;
}

function loadLocalExceptionAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(EXCEPTION_ACCOUNTS_LOCAL_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveLocalExceptionAccounts(list) {
  try {
    localStorage.setItem(EXCEPTION_ACCOUNTS_LOCAL_KEY, JSON.stringify(list));
  } catch {}
}

function getAllExceptionAccountsMerged() {
  const byUser = new Map();
  for (const row of loadLocalExceptionAccounts()) {
    if (row && row.username) {
      byUser.set(row.username.toLowerCase(), row);
    }
  }
  for (const row of exceptionAccounts) {
    if (row && row.username) {
      byUser.set(row.username.toLowerCase(), row);
    }
  }
  return Array.from(byUser.values());
}

function getSavedExceptionSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(EXCEPTION_SESSION_STORAGE_KEY) || "null");
    if (raw && raw.id && raw.is_exception_account) return raw;
  } catch {}
  return null;
}

function openLoginScreen(expandException = false) {
  const dlg = document.getElementById("loginDialog");
  const errEl = document.getElementById("excLoginErrorMsg");
  if (!dlg) return;
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }
  if (!dlg.open) {
    dlg.showModal();
    SummitMotion.animateDialog(dlg);
  }
  if (expandException) {
    setLoginExceptionExpanded(true);
    setTimeout(() => document.getElementById("excLoginUsername")?.focus(), 40);
  }
}

function closeLoginScreen() {
  const dlg = document.getElementById("loginDialog");
  if (dlg?.open) dlg.close();
}

function setLoginExceptionExpanded(expanded) {
  const toggleBtn = document.getElementById("toggleLoginExceptionBtn");
  const panel = document.getElementById("loginExceptionPanel");
  if (!toggleBtn || !panel) return;
  toggleBtn.setAttribute("aria-expanded", String(Boolean(expanded)));
  panel.classList.toggle("hidden", !expanded);
}

async function loginWithExceptionAccount(rawUsername, rawPassword) {
  const cleanUser = String(rawUsername || "").trim();
  const cleanPass = String(rawPassword || "");
  if (!cleanUser || !cleanPass) {
    throw new Error("Enter both username and password.");
  }

  const passHash = await hashExceptionPassword(cleanPass);
  let matched = null;

  if (sb) {
    try {
      const { data, error } = await sb
        .from("exception_accounts")
        .select("*")
        .ilike("username", cleanUser)
        .limit(1);
      if (!error && Array.isArray(data) && data.length > 0) {
        if (data[0].password_hash === passHash) {
          matched = data[0];
        } else {
          throw new Error("Invalid username or password.");
        }
      }
    } catch (err) {
      if (err && err.message === "Invalid username or password.") throw err;
    }
  }

  if (!matched) {
    const localMatch = getAllExceptionAccountsMerged().find(
      (a) => String(a.username || "").toLowerCase() === cleanUser.toLowerCase()
    );
    if (!localMatch || localMatch.password_hash !== passHash) {
      throw new Error("Invalid username or password.");
    }
    matched = localMatch;
  }

  const uHex = Array.from(new TextEncoder().encode(cleanUser.toLowerCase())).map((b) => b.toString(16).padStart(2, "0")).join("").padEnd(24, "0").slice(0, 24);
  const stableId = (matched.id && matched.id.length === 36) ? matched.id : `00000000-0000-4000-8000-${uHex.slice(0, 12)}`;
  const displayName = String(matched.mc_username || matched.username || cleanUser).trim();

  const sessionUser = {
    id: stableId,
    is_exception_account: true,
    exception_username: matched.username || cleanUser,
    mc_username: displayName,
    user_metadata: {
      full_name: displayName,
      name: displayName,
      user_name: matched.username || cleanUser,
      avatar_url: "https://cdn.discordapp.com/embed/avatars/2.png"
    }
  };

  try {
    localStorage.setItem(EXCEPTION_SESSION_STORAGE_KEY, JSON.stringify(sessionUser));
    if (matched.mc_username) {
      localStorage.setItem(`summitshops_mc_ign_${stableId}`, matched.mc_username);
    }
  } catch {}

  currentUser = sessionUser;
  closeLoginScreen();
  if (sb) {
    await loadData();
  } else {
    renderAuthControls();
    renderProfilePage();
    renderAdminPage();
    syncMapData();
  }
  showToast(`Signed in as ${displayName}`);
}

async function createAdminExceptionAccount(rawUsername, rawPassword, rawMcIgn = "") {
  if (!isAdmin()) return;
  const cleanUser = String(rawUsername || "").trim();
  const cleanPass = String(rawPassword || "");
  const cleanIgn = String(rawMcIgn || "").trim();

  if (!cleanUser) return showToast("Enter a username for the exception account.");
  if (cleanPass.length < 4) return showToast("Password must be at least 4 characters.");

  const existing = getAllExceptionAccountsMerged().some(
    (a) => String(a.username || "").toLowerCase() === cleanUser.toLowerCase()
  );
  if (existing) {
    return showToast(`Username "${cleanUser}" already exists.`);
  }

  const passHash = await hashExceptionPassword(cleanPass);
  // Deterministic UUID format so Postgres `uuid` columns (like `shops.owner_id`) accept it cleanly
  const userHex = Array.from(new TextEncoder().encode(cleanUser.toLowerCase()))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .padEnd(24, "0")
    .slice(0, 24);
  const stableId = `00000000-0000-4000-8000-${userHex.slice(0, 12)}`;
  const record = {
    id: stableId,
    username: cleanUser,
    password_hash: passHash,
    mc_username: cleanIgn || cleanUser,
    created_by: getDiscordHandles()[0] || currentUser?.id || "admin",
    created_at: new Date().toISOString()
  };

  let dbSaved = false;
  let dbErrorMsg = "";
  if (sb) {
    const { data, error } = await sb
      .from("exception_accounts")
      .insert({
        id: record.id,
        username: record.username,
        password_hash: record.password_hash,
        mc_username: record.mc_username,
        created_by: record.created_by
      })
      .select()
      .single();
    if (!error && data) {
      dbSaved = true;
      exceptionAccounts = [data, ...exceptionAccounts.filter((x) => x.id !== data.id)];
    } else if (error) {
      dbErrorMsg = error.message || "Supabase insert failed";
    }
  }

  const nextLocal = [record, ...loadLocalExceptionAccounts().filter((x) => x.username.toLowerCase() !== cleanUser.toLowerCase())];
  saveLocalExceptionAccounts(nextLocal);

  renderAdminPage();
  if (dbSaved) {
    showToast(`Created exception account "${cleanUser}" in database.`);
  } else {
    showToast(`Saved locally only — Supabase error: ${dbErrorMsg || "Run migration-exception-accounts.sql"}`);
  }
}

function openResetExceptionPasswordDrawer(accountId, usernameLabel) {
  if (!isAdmin() || !accountId) return;
  const drawer = document.getElementById("adminExcResetDrawer");
  const titleEl = document.getElementById("adminExcResetTitle");
  const idEl = document.getElementById("adminExcResetTargetId");
  const userEl = document.getElementById("adminExcResetTargetUser");
  const inputEl = document.getElementById("adminExcResetNewPassInput");
  if (!drawer || !idEl || !inputEl) return;

  idEl.value = accountId;
  if (userEl) userEl.value = usernameLabel || "";
  if (titleEl) titleEl.textContent = `Change Password — ${usernameLabel}`;
  inputEl.value = "";
  drawer.classList.remove("hidden");
  inputEl.focus();
}

function closeResetExceptionPasswordDrawer() {
  document.getElementById("adminExcResetDrawer")?.classList.add("hidden");
}

async function commitResetExceptionPassword(accountId, usernameLabel, rawNewPass) {
  if (!isAdmin() || !accountId) return;
  const cleanPass = String(rawNewPass || "").trim();
  if (cleanPass.length < 4) {
    return showToast("Password must be at least 4 characters.");
  }

  const passHash = await hashExceptionPassword(cleanPass);
  let dbErr = "";
  if (sb) {
    const { error } = await sb.from("exception_accounts").update({ password_hash: passHash }).eq("id", accountId);
    if (error) dbErr = error.message;
  }

  exceptionAccounts = exceptionAccounts.map((a) =>
    a.id === accountId ? { ...a, password_hash: passHash } : a
  );
  const nextLocal = loadLocalExceptionAccounts().map((a) =>
    a.id === accountId || a.username.toLowerCase() === String(usernameLabel).toLowerCase()
      ? { ...a, password_hash: passHash }
      : a
  );
  saveLocalExceptionAccounts(nextLocal);
  closeResetExceptionPasswordDrawer();
  showToast(dbErr ? `Updated locally (Supabase: ${dbErr})` : `Updated password for "${usernameLabel}".`);
}

async function deleteAdminExceptionAccount(accountId, usernameLabel) {
  if (!isAdmin() || !accountId) return;
  if (!(await confirmAction({ title: "Delete exception account?", description: `"${usernameLabel}" will no longer be able to sign in.`, confirmLabel: "Delete Account" }))) return;

  if (sb) {
    try {
      await sb.from("exception_accounts").delete().eq("id", accountId);
    } catch {}
  }

  exceptionAccounts = exceptionAccounts.filter((a) => a.id !== accountId);
  const nextLocal = loadLocalExceptionAccounts().filter(
    (a) => a.id !== accountId && a.username.toLowerCase() !== String(usernameLabel).toLowerCase()
  );
  saveLocalExceptionAccounts(nextLocal);
  renderAdminPage();
  showToast(`Deleted exception account "${usernameLabel}".`);
}

document.getElementById("closeLoginScreenBtn")?.addEventListener("click", closeLoginScreen);
document.getElementById("loginDialog")?.addEventListener("mousedown", (e) => {
  if (e.target.id === "loginDialog") closeLoginScreen();
});
document.getElementById("loginModalDiscordBtn")?.addEventListener("click", () => {
  closeLoginScreen();
  signInWithDiscord();
});
document.getElementById("toggleLoginExceptionBtn")?.addEventListener("click", () => {
  const toggleBtn = document.getElementById("toggleLoginExceptionBtn");
  const isExpanded = toggleBtn?.getAttribute("aria-expanded") === "true";
  setLoginExceptionExpanded(!isExpanded);
  if (!isExpanded) {
    setTimeout(() => document.getElementById("excLoginUsername")?.focus(), 40);
  }
});
document.getElementById("exceptionLoginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("excLoginErrorMsg");
  const submitBtn = document.getElementById("excLoginSubmitBtn");
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }
  if (submitBtn) submitBtn.disabled = true;
  try {
    await loginWithExceptionAccount(
      document.getElementById("excLoginUsername")?.value,
      document.getElementById("excLoginPassword")?.value
    );
    const passInput = document.getElementById("excLoginPassword");
    if (passInput) passInput.value = "";
  } catch (err) {
    if (errEl) {
      errEl.textContent = err?.message || "Invalid credentials.";
      errEl.classList.remove("hidden");
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});


function generateExceptionPassword(wordCount = 3) {
  const words = [
    "amber", "anvil", "apple", "arrow", "atlas", "badge", "bailey", "baker", "balsa", "banjo",
    "barge", "basalt", "beacon", "beech", "berry", "birch", "blade", "bluff", "boar", "boulder",
    "bramble", "brass", "breeze", "brick", "brook", "brush", "buckle", "cabin", "cairn", "camel",
    "candle", "canyon", "cape", "caravan", "cargo", "cedar", "chalk", "chimney", "cinder", "citadel",
    "cliff", "clover", "cobalt", "cobble", "coin", "compass", "copper", "coral", "cottage", "crag",
    "crane", "creek", "crest", "crimson", "crow", "crystal", "dagger", "dawn", "delta", "dew",
    "dusk", "eagle", "ember", "falcon", "fern", "finch", "flint", "fjord", "flame", "flax",
    "forge", "fox", "frost", "garnet", "gate", "glacier", "glen", "gold", "granite", "grove",
    "harbor", "harvest", "hawk", "hazel", "hearth", "heather", "helm", "heron", "hill", "hollow",
    "honey", "horizon", "horn", "hound", "iron", "island", "ivory", "jade", "jasper", "kelp",
    "kettle", "king", "kite", "knoll", "lantern", "larch", "lark", " laurel", "ledge", "lichen",
    "lighthouse", "lilac", "linen", "lynx", "maple", "marble", "marsh", "meadow", "mesa", "mill",
    "mist", "monolith", "moon", "moss", "moth", "mount", "needle", "nest", "night", "oak",
    "obsidian", "ochre", "olive", "onyx", "opal", "orchard", "ore", "osprey", "otter", "owl",
    "oxbow", "palisade", "palm", "pebble", "pelican", "pendant", "pine", "plaza", "plum", "pond",
    "poplar", "port", "prairie", "prism", "quartz", "quest", "quill", "quiver", "raven", "reed",
    "reef", "ridge", "river", "robin", "rock", "rowan", "ruby", "ruin", "rust", "sage",
    "sail", "salt", "sand", "sapphire", "scale", "scarp", "scout", "scroll", "sea", "seed",
    "shade", "shale", "shard", "sheaf", "shell", "shield", "shore", "silver", "slate", "sleet",
    "smoke", "snow", "solar", "sparrow", "spire", "spruce", "stag", "star", "steel", "steppe",
    "stone", "storm", "stream", "summit", "sun", "swallow", "swan", "swift", "talon", "tamarack",
    "terrace", "thistle", "thorn", "thrush", "tide", "timber", "torch", "torrent", "tower", "trail",
    "tundra", "turret", "vale", "valley", "vault", "velvet", "vine", "viper", "walnut", "watch",
    "water", "wave", "weir", "wheat", "wharf", "willow", "wind", "wolf", "wood", "wren",
    "yard", "zenith", "zephyr", "zinc"
  ].map((w) => w.trim()).filter(Boolean);

  const count = Math.max(2, Math.min(5, Number(wordCount) || 3));
  const bytes = new Uint32Array(count + 1);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 0xffffffff);
    }
  }

  const picked = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    let idx = bytes[i] % words.length;
    let guard = 0;
    while (used.has(idx) && guard < words.length) {
      idx = (idx + 1) % words.length;
      guard += 1;
    }
    used.add(idx);
    picked.push(words[idx]);
  }

  const numSuffix = (bytes[count] % 90) + 10;
  return `${picked.join("-")}-${numSuffix}`;
}

document.addEventListener("click", (e) => {
  const genBtn = e.target.closest("#adminExcGenPassBtn");
  if (genBtn) {
    e.preventDefault();
    const passEl = document.getElementById("adminExcPasswordInput");
    if (!passEl) return;
    const generated = generateExceptionPassword(3);
    passEl.value = generated;
    passEl.dispatchEvent(new Event("input", { bubbles: true }));
    passEl.focus();
    passEl.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(generated).then(
        () => showToast(`Generated & copied password: ${generated}`),
        () => showToast(`Generated password: ${generated}`)
      );
    } else {
      showToast(`Generated password: ${generated}`);
    }
    return;
  }

  const copyPassBtn = e.target.closest("#adminExcCopyPassBtn");
  if (copyPassBtn) {
    e.preventDefault();
    const passEl = document.getElementById("adminExcPasswordInput");
    const val = String(passEl?.value || "").trim();
    if (!val) return showToast("Nothing to copy — enter or generate a password first.");
    copyText(val);
  }
});

document.getElementById("adminExceptionCreateForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userEl = document.getElementById("adminExcUsernameInput");
  const ignEl = document.getElementById("adminExcMcIgnInput");
  const passEl = document.getElementById("adminExcPasswordInput");
  const btnEl = document.getElementById("adminExcCreateBtn");
  if (btnEl) btnEl.disabled = true;
  await createAdminExceptionAccount(userEl?.value, passEl?.value, ignEl?.value);
  if (btnEl) btnEl.disabled = false;
  if (userEl) userEl.value = "";
  if (ignEl) ignEl.value = "";
  if (passEl) passEl.value = "";
});


document.getElementById("toggleExcLoginPassBtn")?.addEventListener("click", () => {
  const passInput = document.getElementById("excLoginPassword");
  const btn = document.getElementById("toggleExcLoginPassBtn");
  if (!passInput || !btn) return;
  const isHidden = passInput.type === "password";
  passInput.type = isHidden ? "text" : "password";
  btn.textContent = isHidden ? "Hide" : "Show";
  btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

document.getElementById("adminExcResetCancelBtn")?.addEventListener("click", closeResetExceptionPasswordDrawer);

document.getElementById("adminExcResetGenBtn")?.addEventListener("click", () => {
  const inputEl = document.getElementById("adminExcResetNewPassInput");
  if (!inputEl) return;
  const generated = generateExceptionPassword(3);
  inputEl.value = generated;
  inputEl.focus();
  inputEl.select();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(generated).then(
      () => showToast(`Generated & copied: ${generated}`),
      () => showToast(`Generated: ${generated}`)
    );
  } else {
    showToast(`Generated: ${generated}`);
  }
});

document.getElementById("adminExcResetCopyBtn")?.addEventListener("click", () => {
  const val = String(document.getElementById("adminExcResetNewPassInput")?.value || "").trim();
  if (!val) return showToast("Enter or generate a password first.");
  copyText(val);
});

document.getElementById("adminExcResetSaveBtn")?.addEventListener("click", async () => {
  const idVal = document.getElementById("adminExcResetTargetId")?.value || "";
  const userVal = document.getElementById("adminExcResetTargetUser")?.value || "";
  const passVal = document.getElementById("adminExcResetNewPassInput")?.value || "";
  const btn = document.getElementById("adminExcResetSaveBtn");
  if (btn) btn.disabled = true;
  await commitResetExceptionPassword(idVal, userVal, passVal);
  if (btn) btn.disabled = false;
});

document.getElementById("adminExceptionAccountsList")?.addEventListener("click", async (e) => {
  const resetBtn = e.target.closest("[data-reset-exc-id]");
  if (resetBtn) {
    openResetExceptionPasswordDrawer(resetBtn.dataset.resetExcId, resetBtn.dataset.resetExcUser || "");
    return;
  }
  const delBtn = e.target.closest("[data-delete-exc-id]");
  if (delBtn) {
    await deleteAdminExceptionAccount(delBtn.dataset.deleteExcId, delBtn.dataset.deleteExcUser || "");
  }
});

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
  try { localStorage.removeItem(EXCEPTION_SESSION_STORAGE_KEY); } catch {}
  if (sb && currentUser && !currentUser.is_exception_account) {
    await sb.auth.signOut();
  }
  currentUser = null;
  selectedProfileShopId = null;
  selectedAdminShopId = null;
  renderAuthControls();
  renderProfilePage();
  renderAdminPage();
  syncMapData();
  showToast("Signed out.");
}

function renderAuthControls() {
  if (!currentUser) {
    navProfileLink.classList.add("hidden");
    navAdminLink.classList.add("hidden");
    authControlsEl.innerHTML = `
      <button class="btn btn-primary btn-sm" id="openLoginScreenBtn">Sign In</button>
    `;
    document.getElementById("openLoginScreenBtn").addEventListener("click", () => openLoginScreen(false));
    return;
  }

  navProfileLink.classList.remove("hidden");
  navAdminLink.classList.toggle("hidden", !isAdmin());

  const { name, avatar } = getDiscordInfo();
  const badge = isAdmin() ? " · Admin" : "";
  authControlsEl.innerHTML = `
    <a href="#profile" class="user-chip" title="Open Profile">
      <img src="${escapeHtml(avatar)}" alt="" />
      <span>${escapeHtml(name)}${escapeHtml(badge)}</span>
    </a>
  `;
}

async function loadData() {
  const queries = [
    sb.from("shops").select("*").order("updated_at", { ascending: false }),
    sb.from("items").select("*").order("created_at", { ascending: false })
  ];

  if (currentUser) {
    queries.push(sb.from("blocked_users").select("*").order("created_at", { ascending: false }));
    queries.push(sb.from("admin_users").select("*").order("created_at", { ascending: false }));
    queries.push(sb.from("profiles").select("*").order("last_seen_at", { ascending: false }));
    queries.push(sb.from("exception_accounts").select("*").order("created_at", { ascending: false }));
  }

  const [shopsRes, itemsRes, blockedRes, adminsRes, profilesRes, excRes] = await Promise.all(queries);

  if (shopsRes.error) showToast("Error loading shops: " + shopsRes.error.message);
  else allShops = shopsRes.data || [];

  if (itemsRes.error) showToast("Error loading items: " + itemsRes.error.message);
  else allItems = itemsRes.data || [];

  if (blockedRes && !blockedRes.error) {
    blockedUsers = blockedRes.data || [];
  } else if (!currentUser) {
    blockedUsers = [];
  }

  if (adminsRes && !adminsRes.error) {
    grantedAdmins = adminsRes.data || [];
  } else if (!currentUser) {
    grantedAdmins = [];
  }

  if (profilesRes && !profilesRes.error) {
    allProfiles = profilesRes.data || [];
  } else if (!currentUser) {
    allProfiles = [];
  }

  if (excRes && !excRes.error) {
    exceptionAccounts = excRes.data || [];
  } else if (!currentUser) {
    exceptionAccounts = [];
  }

  hasLoadedInitialData = true;
  renderAuthControls();
  renderAll();
  syncMapData();
  const { route: activeRoute, params: activeParams } = parseHashRoute();
  if (activeRoute === "item") {
    renderItemDetailPage(activeParams.get("id") || activeParams.get("item") || activeItemPageId);
  }
}

function itemCardHtml(item, shopMap) {
  const shop = shopMap.get(item.shop_id) || {};
  const coords = shop.coordinates || "Unknown";
  const sellerName = (isPublicHall(shop) && item.seller_name) ? item.seller_name : (shop.mc_username || "Unknown");
  const cleanPlot = cleanPlotNumber(shop, sellerName);
  const plotLabel = cleanPlot ? ` · ${cleanPlot}` : "";
  const mapBtn = hasMapPin(shop)
    ? `<button type="button" class="locate-btn" data-locate-shop="${escapeHtml(shop.id || item.shop_id)}" title="Show on 3D Map">Map</button>`
    : `<span class="tbl-map-spacer" aria-hidden="true"></span>`;
  const isEnchBook = isEnchantedBookItem(item.item_name, item.category);
  const cardClass = isEnchBook ? "card is-enchanted-book" : "card";
  const currencyStr = item.currency || DEFAULT_CURRENCY;
  const unitLabel = formatCompactUnitPrice(item.price, item.quantity, currencyStr);
  const cleanNotes = cleanOptionalText(item.notes);

  return `
    <article class="${cardClass}">
      <div class="card-head">
        <div class="card-title-group">
          ${externalItemIconHtml(item.item_name, "item-card-icon", item.category, getItemCustomIcon(item))}
          <div>
            <div class="card-title">
              <button type="button" class="item-link-btn" data-open-item="${escapeHtml(item.id)}" title="Open item card &amp; 3D map location">${escapeHtml(item.item_name)}</button><span class="qty-tag">x${escapeHtml(item.quantity)}</span>
            </div>
            <div class="card-sub">${escapeHtml(item.category)}</div>
          </div>
        </div>
        <span class="status-tag status-${escapeHtml(item.stock_status)}"><span class="status-dot"></span>${stockLabel(item.stock_status)}</span>
      </div>

      <div class="price-strip">
        <span class="price-main">
          <span class="price-val">${escapeHtml(item.price)}</span>
          <span class="price-cur">${escapeHtml(currencyStr)}</span>
        </span>
        ${unitLabel ? `<span class="price-unit">${escapeHtml(unitLabel)}</span>` : ""}
      </div>

      ${cleanNotes ? `<div class="card-note" title="${escapeHtml(cleanNotes)}">${escapeHtml(cleanNotes)}</div>` : ""}

      <div class="card-foot">
        <div class="foot-row">
          <button type="button" class="shop-link-btn" data-filter-shop="${escapeHtml(item.shop_id)}" title="${escapeHtml(shop.shop_name || "Unknown Shop")}${escapeHtml(plotLabel)}">
            ${escapeHtml(shop.shop_name || "Unknown Shop")}${escapeHtml(plotLabel)}
          </button>
          ${shop.is_open === false ? `<span class="status-tag status-closed">Closed</span>` : ""}
        </div>
        <div class="foot-row">
          <span class="foot-seller" title="${escapeHtml(sellerName)}">${escapeHtml(sellerName)}</span>
          <div class="foot-btn-group">
            <button type="button" class="share-item-btn" data-share-item="${escapeHtml(item.id)}" title="Share item link (Discord)" aria-label="Share ${escapeHtml(item.item_name)}">
              <svg class="ui-ico" aria-hidden="true"><use href="#ico-link" /></svg>
            </button>
            ${mapBtn}
            <button type="button" class="coords-btn" data-copy="${escapeHtml(coords)}" title="Copy coordinates">
              ${escapeHtml(formatDisplayCoords(coords, false))}
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function shopCardHtml(shop, includeY = false, isPreview = false) {
  const count = allItems.filter((i) => i.shop_id === shop.id).length;
  const safeImg = normalizeImgurUrl(shop.image_url);
  const cleanPlot = cleanPlotNumber(shop);
  const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
  const displayCoords = formatDisplayCoords(shop.coordinates, includeY);
  const placeholderMeta = cleanPlot || displayCoords;
  const placeholderHtml = `<div class="shop-cover-placeholder${safeImg ? " hidden" : ""}" aria-hidden="true">
    <svg class="ui-ico"><use href="#ico-store" /></svg>
    <span class="shop-cover-placeholder-meta">${escapeHtml(placeholderMeta)}</span>
  </div>`;
  const coverHtml = safeImg
    ? `<img class="shop-cover-img" src="${escapeHtml(safeImg)}" alt="${escapeHtml(shop.shop_name)}" loading="lazy" referrerpolicy="no-referrer" data-cover-fallback="1" />${placeholderHtml}`
    : placeholderHtml;
  const mapBtn = hasMapPin(shop)
    ? `<button type="button" class="locate-btn" data-locate-shop="${escapeHtml(shop.id)}">3D Map</button>`
    : "";
  const adminEditBtn = (isAdmin() && !isPreview)
    ? `<button type="button" class="shop-cover-admin-edit" data-global-admin-edit-shop="${escapeHtml(shop.id)}" title="Admin: Edit shop &amp; stock"><svg class="ui-ico" aria-hidden="true"><use href="#ico-edit" /></svg><span>Edit</span></button>`
    : "";
  const cleanDesc = cleanShopDescription(shop);

  const statusTagHtml = `<span class="status-tag ${shop.is_open ? "status-open" : "status-closed"}"><span class="status-dot"></span>${shop.is_open ? "Open" : "Closed"}</span>`;
  const hallTagHtml = isPublicHall(shop) ? `<span class="status-tag status-hall">Public Hall</span>` : "";

  return `
    <article class="card">
      <div class="shop-cover-frame">
        ${coverHtml}
        ${adminEditBtn}
        <div class="shop-cover-badges">${hallTagHtml}${statusTagHtml}</div>
      </div>
      <div class="card-head">
        <div>
          <div class="card-title">
            <button type="button" class="shop-link-btn" data-filter-shop="${escapeHtml(shop.id)}">${escapeHtml(shop.shop_name)}</button>
          </div>
          <div class="card-sub">${escapeHtml(shop.mc_username)}${escapeHtml(plotPart)} &middot; <span class="nowrap">${count} item${count === 1 ? "" : "s"}</span></div>
        </div>
      </div>

      ${cleanDesc ? `<p class="card-note" title="${escapeHtml(cleanDesc)}">${escapeHtml(cleanDesc)}</p>` : ""}

      <div class="card-foot">
        <div class="foot-row">
          <button type="button" class="coords-btn" data-copy="${escapeHtml(shop.coordinates)}" title="Copy coordinates">
            ${escapeHtml(displayCoords)}
          </button>
          <div class="foot-btn-group">
            ${mapBtn}
            <button type="button" class="btn btn-sm btn-ghost" data-filter-shop="${escapeHtml(shop.id)}">Open Shop</button>
          </div>
        </div>
      </div>
    </article>
  `;
}


function itemTableRowHtml(item, shopMap) {
  const shop = shopMap.get(item.shop_id) || {};
  const coords = shop.coordinates || "Unknown";
  const sellerName = isPublicHall(shop) && item.seller_name ? item.seller_name : (shop.mc_username || "Unknown");
  const cleanPlot = cleanPlotNumber(shop, sellerName);
  const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
  const mapBtn = hasMapPin(shop)
    ? `<button type="button" class="locate-btn" data-locate-shop="${escapeHtml(shop.id || item.shop_id)}" title="Show on 3D Map">Map</button>`
    : `<span class="tbl-map-spacer" aria-hidden="true"></span>`;
  const isEnchBook = isEnchantedBookItem(item.item_name, item.category);
  const rowClass = isEnchBook ? "is-enchanted-book" : "";
  const cleanNotes = cleanOptionalText(item.notes);
  const notePreview = cleanNotes ? ` · ${cleanNotes}` : "";
  const currencyStr = item.currency || DEFAULT_CURRENCY;
  const unitLabel = formatCompactUnitPrice(item.price, item.quantity, currencyStr);

  return `
    <tr class="${rowClass}">
      <td class="col-item">
        <div class="tbl-item-cell">
          ${externalItemIconHtml(item.item_name, "item-tbl-icon", item.category, getItemCustomIcon(item))}
          <div class="tbl-item-meta">
            <button type="button" class="item-link-btn tbl-item-name" data-open-item="${escapeHtml(item.id)}" title="${escapeHtml(item.item_name)}">${escapeHtml(item.item_name)}</button>
            <span class="tbl-item-sub" title="${escapeHtml(cleanNotes || item.category)}">${escapeHtml(item.category)}${escapeHtml(notePreview)}</span>
          </div>
        </div>
      </td>
      <td class="col-num">x${escapeHtml(item.quantity)}</td>
      <td class="col-num">
        <div class="tbl-price-stack">
          <span class="tbl-price-line">
            <span class="tbl-price-val">${escapeHtml(item.price)}</span><span class="tbl-price-cur">${escapeHtml(currencyStr)}</span>
          </span>
          ${unitLabel ? `<span class="tbl-unit-sub">${escapeHtml(unitLabel.replace(" / each", "/ea"))}</span>` : ""}
        </div>
      </td>
      <td class="col-status">
        <span class="status-tag status-${escapeHtml(item.stock_status)}"><span class="status-dot"></span>${stockLabel(item.stock_status)}</span>
      </td>
      <td class="col-shop">
        <div class="tbl-shop-cell">
          <button type="button" class="shop-link-btn" data-filter-shop="${escapeHtml(item.shop_id)}" title="${escapeHtml(shop.shop_name || "Unknown Shop")}${escapeHtml(plotPart)}">
            ${escapeHtml(shop.shop_name || "Unknown Shop")}${escapeHtml(plotPart)}
          </button>
          <span class="tbl-shop-sub" title="${escapeHtml(sellerName)}">${escapeHtml(sellerName)}${shop.is_open === false ? " (Closed)" : ""}</span>
        </div>
      </td>
      <td class="col-loc">
        <div class="tbl-loc-actions">
          <button type="button" class="coords-btn" data-copy="${escapeHtml(coords)}" title="Copy coordinates">
            ${escapeHtml(formatDisplayCoords(coords, false))}
          </button>
          ${mapBtn}
          <button type="button" class="share-item-btn" data-share-item="${escapeHtml(item.id)}" title="Share item link (Discord)" aria-label="Share ${escapeHtml(item.item_name)}">
            <svg class="ui-ico" aria-hidden="true"><use href="#ico-link" /></svg>
          </button>
        </div>
      </td>
    </tr>
  `;
}

function syncMarketViewToggleButtons() {
  const tableBtn = document.getElementById("marketViewTableBtn");
  const gridBtn = document.getElementById("marketViewGridBtn");
  if (tableBtn) {
    tableBtn.classList.toggle("is-active", marketViewMode === "table");
    tableBtn.setAttribute("aria-pressed", String(marketViewMode === "table"));
  }
  if (gridBtn) {
    gridBtn.classList.toggle("is-active", marketViewMode === "grid");
    gridBtn.setAttribute("aria-pressed", String(marketViewMode === "grid"));
  }
}

function setMarketViewMode(mode, syncUrl = true) {
  marketViewMode = mode === "table" ? "table" : "grid";
  syncMarketViewToggleButtons();
  renderBrowsePage();
  if (syncUrl) syncBrowseUrl("replace");
}

function renderAll() {
  renderHomePage();
  renderBrowsePage();
  renderShopsPage();
  renderProfilePage();
  renderAdminPage();
}

function getSpotlightShops() {
  const open = allShops.filter((s) => s.is_open !== false);
  const pool = open.length ? open : allShops;
  const stockCounts = new Map();
  for (const it of allItems) {
    if (it.stock_status === "out_of_stock") continue;
    const sid = String(it.shop_id);
    stockCounts.set(sid, (stockCounts.get(sid) || 0) + 1);
  }
  const withImage = pool.filter((s) => Boolean(normalizeImgurUrl(s.image_url)));
  const candidates = (withImage.length ? withImage : pool).slice();
  candidates.sort((a, b) => {
    const aCount = Math.min(3, stockCounts.get(String(a.id)) || 0);
    const bCount = Math.min(3, stockCounts.get(String(b.id)) || 0);
    if (bCount !== aCount) return bCount - aCount;
    return (stockCounts.get(String(b.id)) || 0) - (stockCounts.get(String(a.id)) || 0);
  });
  return candidates.slice(0, 8);
}

function renderHomeSpotlight() {
  const bodyEl = document.getElementById("homeSpotlightBody");
  const counterEl = document.getElementById("spotlightCounter");
  const prevBtn = document.getElementById("spotlightPrevBtn");
  const nextBtn = document.getElementById("spotlightNextBtn");
  if (!bodyEl) return;

  const list = getSpotlightShops();
  if (!list.length) {
    if (counterEl) counterEl.textContent = "0 / 0";
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    bodyEl.innerHTML = `
      <div class="spotlight-stage">
        <div class="spotlight-stage-fallback">
          <svg class="ui-ico" style="width:26px;height:26px;" aria-hidden="true"><use href="#ico-map" /></svg>
          <span>No open shops listed yet</span>
        </div>
      </div>
      <div class="spotlight-lower">
        <p class="field-hint">Sign in to list your shop, upload a screenshot, and pin it on the 3D spawn map.</p>
        <div class="spotlight-actions">
          <a href="#map" class="btn btn-sm btn-primary">Explore 3D Map</a>
          <a href="#profile" class="btn btn-sm btn-ghost">Create Shop</a>
        </div>
      </div>
    `;
    return;
  }

  spotlightIndex = ((spotlightIndex % list.length) + list.length) % list.length;
  const shop = list[spotlightIndex];
  const safeImg = normalizeImgurUrl(shop.image_url);
  const shopItems = allItems.filter((i) => String(i.shop_id) === String(shop.id));
  const topItems = shopItems.filter((i) => i.stock_status !== "out_of_stock").slice(0, 3);
  const displayItems = topItems.length ? topItems : shopItems.slice(0, 3);
  const cleanSpotPlot = cleanPlotNumber(shop);
  const plotPart = cleanSpotPlot ? ` · ${cleanSpotPlot}` : "";
  const pinned = hasMapPin(shop);

  if (counterEl) counterEl.textContent = `${spotlightIndex + 1} / ${list.length}`;
  const progressFillEl = document.getElementById("spotlightProgressFill");
  if (progressFillEl) {
    progressFillEl.style.width = `${((spotlightIndex + 1) / list.length) * 100}%`;
  }
  if (prevBtn) prevBtn.disabled = list.length <= 1;
  if (nextBtn) nextBtn.disabled = list.length <= 1;

  const stageFallbackHtml = `<div class="spotlight-stage-fallback${safeImg ? " hidden" : ""}">
         <svg class="ui-ico" style="width:26px;height:26px;" aria-hidden="true"><use href="#ico-store" /></svg>
         <span>${escapeHtml(shop.shop_name)}</span>
       </div>`;
  const stageMediaHtml = safeImg
    ? `<img class="spotlight-stage-img" src="${escapeHtml(safeImg)}" alt="${escapeHtml(shop.shop_name)}" referrerpolicy="no-referrer" data-cover-fallback="1" />${stageFallbackHtml}`
    : stageFallbackHtml;

  const cleanSpotDesc = cleanShopDescription(shop);
  const stockRowsHtml = displayItems.length
    ? `<div class="spotlight-stock-strip">
        ${displayItems
          .map(
            (it) => `
          <button type="button" class="spotlight-stock-item" data-open-item="${escapeHtml(it.id)}" title="Open ${escapeHtml(it.item_name)}">
            <span class="spotlight-stock-left">
              ${externalItemIconHtml(it.item_name, "item-tbl-icon", it.category, getItemCustomIcon(it))}
              <span class="spotlight-stock-name">${escapeHtml(it.item_name)} <span class="qty-tag">x${escapeHtml(it.quantity)}</span></span>
            </span>
            <span class="spotlight-stock-price">${escapeHtml(it.price)} ${escapeHtml(it.currency || DEFAULT_CURRENCY)}</span>
          </button>`
          )
          .join("")}
      </div>`
    : `<div class="spotlight-stock-strip"><p class="field-hint spotlight-desc">${escapeHtml(cleanSpotDesc || "Open for trade at spawn.")}</p></div>`;

  bodyEl.innerHTML = `
    <div class="spotlight-stage">
      ${stageMediaHtml}
      <div class="spotlight-stage-scrim">
        <div class="spotlight-title-row">
          <button type="button" class="shop-link-btn spotlight-shop-name" data-filter-shop="${escapeHtml(shop.id)}">${escapeHtml(shop.shop_name)}</button>
          <span class="status-tag ${shop.is_open ? "status-open" : "status-closed"}"><span class="status-dot"></span>${shop.is_open ? "Open" : "Closed"}</span>
        </div>
        <div class="spotlight-shop-meta">${escapeHtml(shop.mc_username)}${escapeHtml(plotPart)} · ${shopItems.length} item${shopItems.length === 1 ? "" : "s"}</div>
      </div>
    </div>
    <div class="spotlight-lower">
      ${stockRowsHtml}
      <div class="spotlight-actions">
        <button type="button" class="coords-btn" data-copy="${escapeHtml(shop.coordinates || "")}" title="Copy coordinates">${escapeHtml(formatDisplayCoords(shop.coordinates, false))}</button>
        <div class="foot-btn-group">
          ${pinned ? `<button type="button" class="locate-btn" data-locate-shop="${escapeHtml(shop.id)}">3D Map</button>` : ""}
          <button type="button" class="btn btn-sm btn-primary" data-filter-shop="${escapeHtml(shop.id)}">Open Shop</button>
        </div>
      </div>
    </div>
  `;
}

document.getElementById("spotlightPrevBtn")?.addEventListener("click", () => {
  spotlightIndex -= 1;
  renderHomeSpotlight();
  SummitMotion.animateSpotlight(-1);
});
document.getElementById("spotlightNextBtn")?.addEventListener("click", () => {
  spotlightIndex += 1;
  renderHomeSpotlight();
  SummitMotion.animateSpotlight(1);
});

function renderHomePage() {
  const openShops = allShops.filter((s) => s.is_open);
  const pinnedShops = allShops.filter((s) => hasMapPin(s));
  const kpiItemsEl = document.getElementById("homeKpiItems");
  const kpiOpenEl = document.getElementById("homeKpiOpenShops");
  const kpiPinnedEl = document.getElementById("homeKpiPinnedShops");
  const summaryEl = document.getElementById("heroLiveSummary");
  SummitMotion.countUpTelemetry([
    [kpiItemsEl, allItems.length],
    [kpiOpenEl, openShops.length],
    [kpiPinnedEl, pinnedShops.length]
  ]);
  SummitMotion.animateHomeInitial();
  if (summaryEl) {
    summaryEl.textContent = `${openShops.length} open shop${openShops.length === 1 ? "" : "s"} · ${allItems.length} live listing${allItems.length === 1 ? "" : "s"}`;
  }

  // Live category counts in quick-filter strip
  const catCounts = new Map();
  for (const it of allItems) {
    const c = it.category || "Other";
    catCounts.set(c, (catCounts.get(c) || 0) + 1);
  }
  document.querySelectorAll("[data-cat-count]").forEach((el) => {
    const c = el.dataset.catCount;
    const n = catCounts.get(c) || 0;
    el.textContent = n > 0 ? String(n) : "";
  });

  renderHomeSpotlight();

  const shopMap = new Map(allShops.map((s) => [s.id, s]));

  // Featured Listings Section (row-balanced: 6 on 3-col screens, 4 on 4-col desktop)
  const featuredSec = document.getElementById("homeFeaturedSection");
  if (homeFeaturedItemsEl) {
    const featuredLimit = getBalancedGridLimit(homeFeaturedItemsEl, 4);
    const featured = pickFeaturedItems(null, featuredLimit);
    if (featured.length) {
      featuredSec?.classList.remove("hidden");
      homeFeaturedItemsEl.innerHTML = featured.map((item) => itemCardHtml(item, shopMap)).join("");
    } else {
      featuredSec?.classList.add("hidden");
      homeFeaturedItemsEl.innerHTML = "";
    }
  }

  const recentLimit = getBalancedGridLimit(homeRecentItemsEl, 8);
  const recent = allItems.slice(0, recentLimit);
  homeRecentItemsEl.innerHTML = recent.length
    ? recent.map((item) => itemCardHtml(item, shopMap)).join("")
    : `<div class="empty-box" style="grid-column:1/-1;">No items listed yet.</div>`;

  const openShopsLimit = getBalancedGridLimit(homeOpenShopsEl, 8);
  const featuredShops = openShops.slice(0, openShopsLimit);
  homeOpenShopsEl.innerHTML = featuredShops.length
    ? featuredShops.map((s) => shopCardHtml(s, false)).join("")
    : `<div class="empty-box" style="grid-column:1/-1;">No open shops yet.</div>`;
  lastHomeGridCols = getGridColumnCount(homeFeaturedItemsEl || homeRecentItemsEl);
}

let lastHomeGridCols = 0;
let homeResizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(homeResizeTimer);
  homeResizeTimer = setTimeout(() => {
    if (!allItems.length || pageViews.home?.classList.contains("hidden")) return;
    const cols = getGridColumnCount(homeFeaturedItemsEl || homeRecentItemsEl);
    if (cols !== lastHomeGridCols) {
      renderHomePage();
    }
  }, 140);
});

function syncTableSortHeaders(sortVal) {
  document.querySelectorAll("[data-th-sort]").forEach((btn) => {
    const col = btn.dataset.thSort;
    const ind = btn.querySelector(".th-sort-ind");
    let active = false;
    let label = "";
    if (col === "name" && sortVal === "name_asc") {
      active = true;
      label = "A–Z";
    } else if (col === "price" && (sortVal === "price_asc" || sortVal === "price_desc")) {
      active = true;
      label = sortVal === "price_asc" ? "↑" : "↓";
    }
    btn.classList.toggle("is-active", active);
    if (ind) ind.textContent = label;
  });
}

function renderBrowsePage() {
  const shopMap = new Map(allShops.map((s) => [s.id, s]));
  const query = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;
  const stock = stockFilter.value;
  const sort = sortFilter.value;

  syncTableSortHeaders(sort);

  let filtered = allItems.filter((item) => {
    const shop = shopMap.get(item.shop_id);
    if (activeShopFilterId && String(item.shop_id) !== String(activeShopFilterId)) return false;
    if (cat !== "all" && item.category !== cat) return false;
    if (stock !== "all" && item.stock_status !== stock) return false;

    if (query) {
      const text = [
        item.item_name,
        item.category,
        cleanOptionalText(item.notes),
        item.currency,
        shop?.shop_name,
        shop?.mc_username,
        shop?.coordinates,
        cleanOptionalText(shop?.plot_number)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!matchesSearchTokens(text, query)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (query && sort === "newest") {
      const rankA = getSearchRelevanceScore(a.item_name, query);
      const rankB = getSearchRelevanceScore(b.item_name, query);
      if (rankA !== rankB) return rankA - rankB;
    }
    if (sort === "price_asc") return Number(a.price) - Number(b.price);
    if (sort === "price_desc") return Number(b.price) - Number(a.price);
    if (sort === "name_asc") return a.item_name.localeCompare(b.item_name);
    if (query && a.item_name.length !== b.item_name.length) {
      return a.item_name.length - b.item_name.length;
    }
    return new Date(b.created_at) - new Date(a.created_at);
  });

  browseCountEl.textContent = `${filtered.length} item${filtered.length === 1 ? "" : "s"}`;
  const resetMarketBtn = document.getElementById("resetMarketFiltersBtn");
  if (resetMarketBtn) {
    const hasActiveFilters = Boolean(query || activeShopFilterId || cat !== "all" || stock !== "all" || sort !== "newest");
    resetMarketBtn.classList.toggle("hidden", !hasActiveFilters);
  }

  if (!filtered.length) {
    if (itemsTableBodyEl) itemsTableBodyEl.innerHTML = "";
    if (itemsTableWrapEl) itemsTableWrapEl.classList.add("hidden");
    itemsGridEl.innerHTML = "";
    itemsGridEl.classList.add("hidden");
    if (marketPaginationBarEl) marketPaginationBarEl.classList.add("hidden");
    itemsEmptyEl.classList.remove("hidden");
    return;
  }

  itemsEmptyEl.classList.add("hidden");
  const visibleItems = filtered.slice(0, browseVisibleLimit);
  const remaining = filtered.length - visibleItems.length;

  if (marketViewMode === "table" && itemsTableWrapEl && itemsTableBodyEl) {
    itemsTableWrapEl.classList.remove("hidden");
    itemsGridEl.classList.add("hidden");
    itemsTableBodyEl.innerHTML = visibleItems.map((item) => itemTableRowHtml(item, shopMap)).join("");
  } else {
    if (itemsTableWrapEl) itemsTableWrapEl.classList.add("hidden");
    itemsGridEl.classList.remove("hidden");
    itemsGridEl.innerHTML = visibleItems.map((item) => itemCardHtml(item, shopMap)).join("");
  }

  if (marketPaginationBarEl && marketPaginationInfoEl && marketLoadMoreBtn && marketShowAllBtn) {
    if (remaining > 0) {
      marketPaginationInfoEl.textContent = `Showing 1–${visibleItems.length} of ${filtered.length} items`;
      marketLoadMoreBtn.textContent = `Load ${Math.min(MARKET_PAGE_SIZE, remaining)} More`;
      marketShowAllBtn.textContent = `Show All (${filtered.length})`;
      marketShowAllBtn.classList.toggle("hidden", remaining <= MARKET_PAGE_SIZE);
      marketPaginationBarEl.classList.remove("hidden");
    } else {
      marketPaginationBarEl.classList.add("hidden");
    }
  }
}

function syncShopsUrl(mode = "replace") {
  const { route } = parseHashRoute();
  if (route !== "shops") return;
  const params = new URLSearchParams();
  const q = shopSearchInput?.value.trim() || "";
  const typeVal = shopTypeFilter?.value || "all";
  const sortVal = shopSortFilter?.value || "items_desc";
  if (q) params.set("q", q);
  if (typeVal !== "all") params.set("filter", typeVal);
  if (sortVal !== "items_desc") params.set("sort", sortVal);
  const nextHash = buildHashUrl("shops", params);
  if (window.location.hash === nextHash) return;
  if (mode === "push") history.pushState(null, "", nextHash);
  else history.replaceState(null, "", nextHash);
}

function renderShopsPage() {
  const q = (shopSearchInput?.value || "").trim().toLowerCase();
  const typeVal = shopTypeFilter?.value || "all";
  const sortVal = shopSortFilter?.value || "items_desc";

  const itemCounts = new Map();
  for (const it of allItems) {
    const sid = String(it.shop_id);
    itemCounts.set(sid, (itemCounts.get(sid) || 0) + 1);
  }

  const filtered = allShops.filter((s) => {
    if (typeVal === "open" && s.is_open === false) return false;
    if (typeVal === "mapped" && !hasMapPin(s)) return false;
    if (typeVal === "hall" && !isPublicHall(s)) return false;
    if (typeVal === "player" && isPublicHall(s)) return false;

    if (!q) return true;
    const text = [s.shop_name, s.mc_username, s.coordinates, cleanOptionalText(s.plot_number), cleanOptionalText(s.description)]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matchesSearchTokens(text, q);
  });

  filtered.sort((a, b) => {
    if (q) {
      const rA = getSearchRelevanceScore(a.shop_name, q);
      const rB = getSearchRelevanceScore(b.shop_name, q);
      if (rA !== rB) return rA - rB;
    }
    if (sortVal === "name_asc") {
      return String(a.shop_name || "").localeCompare(String(b.shop_name || ""));
    }
    if (sortVal === "newest") {
      const tA = Date.parse(a.updated_at || a.created_at || "") || 0;
      const tB = Date.parse(b.updated_at || b.created_at || "") || 0;
      if (tB !== tA) return tB - tA;
    }
    if (a.is_open !== b.is_open) return a.is_open === false ? 1 : -1;
    const cA = itemCounts.get(String(a.id)) || 0;
    const cB = itemCounts.get(String(b.id)) || 0;
    if (cB !== cA) return cB - cA;
    return String(a.shop_name || "").localeCompare(String(b.shop_name || ""));
  });

  shopsCountEl.textContent = `${filtered.length} shop${filtered.length === 1 ? "" : "s"}`;
  if (resetShopFiltersBtn) {
    const hasShopFilters = Boolean(q || typeVal !== "all" || sortVal !== "items_desc");
    resetShopFiltersBtn.classList.toggle("hidden", !hasShopFilters);
  }

  if (!filtered.length) {
    shopsGridEl.innerHTML = "";
    shopsEmptyEl.classList.remove("hidden");
    return;
  }

  shopsEmptyEl.classList.add("hidden");
  shopsGridEl.innerHTML = filtered.map((s) => shopCardHtml(s, false)).join("");
}

function renderProfilePage() {
  if (!currentUser) {
    profileSignedOut.classList.remove("hidden");
    profileSignedIn.classList.add("hidden");
    return;
  }

  profileSignedOut.classList.add("hidden");
  profileSignedIn.classList.remove("hidden");

  const blocked = isCurrentUserBlocked();
  blockedUserBanner.classList.toggle("hidden", !blocked);
  newShopBtn.disabled = blocked;
  saveShopBtn.disabled = blocked;
  deleteShopBtn.disabled = blocked;
  saveItemBtn.disabled = blocked;
  placePinFromProfileBtn.disabled = blocked;

  const { name, avatar } = getDiscordInfo();
  const myShops = getMyShops();
  const publicHalls = getPublicHalls();
  const accessibleIds = new Set([...myShops.map((s) => s.id), ...publicHalls.map((s) => s.id)]);
  const myShopIdSet = new Set(myShops.map((s) => String(s.id)));
  const myTotalItems = allItems.filter(
    (i) => myShopIdSet.has(String(i.shop_id)) || (currentUser && i.seller_id === currentUser.id)
  ).length;

  profileAvatar.src = avatar;
  profileName.textContent = name;
  profileStats.textContent = `${myShops.length} shop${myShops.length === 1 ? "" : "s"} · ${myTotalItems} item${myTotalItems === 1 ? "" : "s"} listed`;
  const changePassBtn = document.getElementById("profileChangePassBtn");
  if (changePassBtn) {
    changePassBtn.classList.toggle("hidden", !Boolean(currentUser?.is_exception_account));
  }
  if (profileMcIgnInput && document.activeElement !== profileMcIgnInput) {
    profileMcIgnInput.value = getSavedProfileIgn();
  }

  if (selectedProfileShopId && !accessibleIds.has(selectedProfileShopId)) {
    selectedProfileShopId = myShops[0]?.id || publicHalls[0]?.id || null;
  } else if (selectedProfileShopId === undefined) {
    selectedProfileShopId = myShops[0]?.id || null;
  }

  if (!myShops.length) {
    myShopsListEl.innerHTML = `<p class="muted" style="font-size:0.84rem;">You don't have any personal shops yet.</p>`;
  } else {
    myShopsListEl.innerHTML = myShops
      .map((s) => {
        const count = allItems.filter((i) => i.shop_id === s.id).length;
        const active = s.id === selectedProfileShopId ? "active" : "";
        const cleanPlot = cleanPlotNumber(s);
        const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
        const pinTag = hasMapPin(s) ? " · Pinned" : "";
        const hallTag = isPublicHall(s) ? " · Public Hall" : "";
        const coOwnerTag = !isPrimaryShopOwner(s) && isShopCoOwner(s) ? " · Co-owner" : "";
        return `
          <button type="button" class="shop-select-btn ${active}" data-select-shop="${escapeHtml(s.id)}">
            <strong>${escapeHtml(s.shop_name)}</strong>
            <span>${escapeHtml(s.coordinates)}${escapeHtml(plotPart)} · ${count} item${count === 1 ? "" : "s"}${coOwnerTag}${hallTag}${pinTag}</span>
          </button>
        `;
      })
      .join("");
  }

  if (publicHallsListEl) {
    const otherHalls = publicHalls.filter((h) => !isShopOwner(h));
    if (!otherHalls.length) {
      publicHallsListEl.innerHTML = `<p class="muted" style="font-size:0.82rem;">No community public halls yet.</p>`;
    } else {
      publicHallsListEl.innerHTML = otherHalls
        .map((h) => {
          const totalCount = allItems.filter((i) => i.shop_id === h.id).length;
          const mineCount = allItems.filter((i) => i.shop_id === h.id && i.seller_id === currentUser.id).length;
          const active = h.id === selectedProfileShopId ? "active" : "";
          const cleanPlot = cleanPlotNumber(h);
          const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
          return `
            <button type="button" class="shop-select-btn ${active}" data-select-shop="${escapeHtml(h.id)}">
              <strong>${escapeHtml(h.shop_name)}</strong>
              <span>Host: ${escapeHtml(h.mc_username)}${escapeHtml(plotPart)} · ${mineCount} yours / ${totalCount} total</span>
            </button>
          `;
        })
        .join("");
    }
  }

  populateShopWorkspace(myShops, publicHalls);
}

const SHOP_DRAFT_STORAGE_KEY = "summitshops_new_shop_draft_v4";

function saveNewShopDraft() {
  if (editShopId.value) return;
  try {
    const draft = {
      shop_name: inputShopName.value,
      mc_username: inputMcUsername.value,
      coord_x: inputCoordX.value,
      coord_y: inputCoordY.value,
      coord_z: inputCoordZ.value,
      plot_number: inputPlotNumber.value,
      image_url: inputImageUrl.value,
      description: inputDescription.value,
      is_open: inputIsOpen.checked
    };
    localStorage.setItem(SHOP_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function restoreNewShopDraft(defaultIgn = "") {
  try {
    const raw = localStorage.getItem(SHOP_DRAFT_STORAGE_KEY);
    if (!raw) {
      if (defaultIgn) inputMcUsername.value = defaultIgn;
      inputIsOpen.checked = true;
      return;
    }
    const draft = JSON.parse(raw);
    inputShopName.value = draft.shop_name || "";
    inputMcUsername.value = defaultIgn || draft.mc_username || "";
    inputCoordX.value = draft.coord_x ?? "";
    inputCoordY.value = draft.coord_y ?? "";
    inputCoordZ.value = draft.coord_z ?? "";
    inputPlotNumber.value = draft.plot_number || "";
    inputImageUrl.value = draft.image_url || "";
    inputDescription.value = draft.description || "";
    inputIsOpen.checked = draft.is_open !== false;
  } catch {
    if (defaultIgn) inputMcUsername.value = defaultIgn;
    inputIsOpen.checked = true;
  }
}

function clearNewShopDraft() {
  try {
    localStorage.removeItem(SHOP_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}


function updateShopReadinessUI() {
  const fillEl = document.getElementById("shopReadinessFill");
  const textEl = document.getElementById("shopReadinessText");
  if (!fillEl || !textEl) return;

  const shopId = editShopId?.value || "";
  const existingShop = shopId ? allShops.find((s) => String(s.id) === String(shopId)) : null;
  const hasBasics = Boolean((inputShopName?.value || "").trim() && (inputMcUsername?.value || "").trim());
  const hasCoords = Boolean((inputCoordX?.value || "").trim() !== "" && (inputCoordZ?.value || "").trim() !== "");
  const hasPin = Boolean(existingShop && hasMapPin(existingShop));
  const itemCount = shopId ? allItems.filter((i) => String(i.shop_id) === String(shopId)).length : 0;

  let score = 0;
  if (hasBasics) score += 1;
  if (hasCoords) score += 1;
  if (hasPin) score += 1;
  if (itemCount > 0) score += 1;

  const pct = Math.max(15, score * 25);
  fillEl.style.width = `${pct}%`;
  fillEl.classList.toggle("is-complete", score === 4);

  if (!shopId) {
    textEl.textContent = hasBasics && hasCoords ? "Ready to save shop" : "Step 1/4: Enter shop name & coordinates";
  } else if (score === 4) {
    textEl.textContent = `Complete · 3D pinned & ${itemCount} item${itemCount === 1 ? "" : "s"} live`;
  } else if (!hasPin) {
    textEl.textContent = `Step 3/4: Drop a 3D map pin (${score}/4)`;
  } else if (itemCount === 0) {
    textEl.textContent = `Step 4/4: Add your first item (${score}/4)`;
  } else {
    textEl.textContent = `Setup ${score}/4 complete`;
  }
}


function getAllKnownPlayersDirectory() {
  const dir = new Map();
  for (const p of allProfiles || []) {
    if (!p?.id) continue;
    const mc = resolvePlayerMcName(p.id, p);
    const label = mc || p.display_name || p.discord_username || p.id;
    dir.set(p.id, {
      id: p.id,
      label,
      sub: p.discord_username ? `@${p.discord_username}` : "Discord"
    });
  }
  for (const acc of getAllExceptionAccountsMerged()) {
    if (!acc?.id) continue;
    const label = String(acc.mc_username || acc.username || acc.id).trim();
    dir.set(acc.id, {
      id: acc.id,
      label,
      sub: `Exception (${acc.username})`
    });
  }
  for (const s of allShops || []) {
    if (!s?.owner_id || dir.has(s.owner_id)) continue;
    const label = String(s.mc_username || s.owner_discord || s.owner_id).trim();
    dir.set(s.owner_id, {
      id: s.owner_id,
      label,
      sub: s.owner_discord || "Player"
    });
  }
  return Array.from(dir.values()).sort((a, b) => a.label.localeCompare(b.label));
}

function attachPlayerDirectoryPicker(inputEl, resultsEl, hiddenIdEl, hiddenLabelEl) {
  if (!inputEl || !resultsEl || !hiddenIdEl) return;

  const render = () => {
    const q = inputEl.value.trim().toLowerCase();
    hiddenIdEl.value = "";
    if (hiddenLabelEl) hiddenLabelEl.value = "";
    if (!q) {
      resultsEl.innerHTML = "";
      resultsEl.classList.add("hidden");
      return;
    }
    const players = getAllKnownPlayersDirectory();
    const matches = players.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.sub.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
    if (!matches.length) {
      resultsEl.innerHTML = `<div class="adm-picker-empty">No matching player found</div>`;
      resultsEl.classList.remove("hidden");
      return;
    }
    resultsEl.innerHTML = matches
      .slice(0, 6)
      .map(
        (p) => `<button type="button" class="adm-picker-item" data-owner-pick-id="${escapeHtml(p.id)}" data-owner-pick-label="${escapeHtml(p.label)}">
          <strong>${escapeHtml(p.label)}</strong>
          <span>${escapeHtml(p.sub)}</span>
        </button>`
      )
      .join("");
    resultsEl.classList.remove("hidden");
  };

  inputEl.addEventListener("input", render);
  inputEl.addEventListener("focus", render);
  inputEl.addEventListener("blur", () => {
    setTimeout(() => resultsEl.classList.add("hidden"), 140);
  });
  resultsEl.addEventListener("mousedown", (e) => {
    const btn = e.target.closest("[data-owner-pick-id]");
    if (!btn) return;
    e.preventDefault();
    hiddenIdEl.value = btn.dataset.ownerPickId;
    if (hiddenLabelEl) hiddenLabelEl.value = btn.dataset.ownerPickLabel || "";
    inputEl.value = btn.dataset.ownerPickLabel || btn.dataset.ownerPickId;
    resultsEl.classList.add("hidden");
  });
}

function renderShopOwnersListUI(shop, listEl, canManage) {
  if (!listEl || !shop) return;
  const primaryLabel = resolvePlayerMcName(shop.owner_id, null) || shop.mc_username || shop.owner_discord || shop.owner_id || "Primary Owner";
  const coOwners = getShopCoOwners(shop);

  const primaryChip = `
    <span class="owner-chip is-primary" title="Primary Shop Owner">
      <strong>Owner:</strong> ${escapeHtml(primaryLabel)}
    </span>
  `;

  const coOwnerChips = coOwners
    .map(
      (c) => `
      <span class="owner-chip">
        <span>Co-owner: ${escapeHtml(c.label)}</span>
        ${canManage ? `<button type="button" class="owner-chip-remove" data-remove-co-owner-uid="${escapeHtml(c.user_id)}" data-co-owner-shop-id="${escapeHtml(shop.id)}" title="Remove co-owner">&times;</button>` : ""}
      </span>
    `
    )
    .join("");

  listEl.innerHTML = primaryChip + coOwnerChips;
}

async function persistShopCoOwners(shopId, nextCoOwners) {
  setLocalShopCoOwners(shopId, nextCoOwners);
  allShops = allShops.map((s) => (s.id === shopId ? { ...s, co_owners: nextCoOwners } : s));

  if (sb) {
    const { error } = await sb
      .from("shops")
      .update({ co_owners: nextCoOwners, updated_at: new Date().toISOString() })
      .eq("id", shopId);
    if (error && !String(error.message || "").toLowerCase().includes("co_owners")) {
      showToast("Saved locally (" + error.message + ")");
      return;
    }
    await loadData();
  } else {
    renderAll();
  }
}

async function addShopCoOwner(shopId, targetUserId, targetLabel = "") {
  const shop = allShops.find((s) => String(s.id) === String(shopId));
  if (!shop) return;
  if (!canManageShopSettings(shop)) {
    return showToast("Only the shop owner or an admin can add co-owners.");
  }
  const cleanUid = String(targetUserId || "").trim();
  if (!cleanUid) return showToast("Select a player from the search list first.");
  if (cleanUid === shop.owner_id) {
    return showToast("That player is already the primary owner of this shop.");
  }

  const current = getShopCoOwners(shop);
  if (current.some((c) => c.user_id === cleanUid)) {
    return showToast("That player is already a co-owner of this shop.");
  }

  const resolvedLabel = targetLabel || resolvePlayerMcName(cleanUid, null) || cleanUid;
  const next = [...current, { user_id: cleanUid, label: resolvedLabel }];
  await persistShopCoOwners(shopId, next);
  if (selectedAdminShopId === shopId) openAdminShopEditor(shopId, false);
  showToast(`Added ${resolvedLabel} as co-owner!`);
}

async function removeShopCoOwner(shopId, targetUserId) {
  const shop = allShops.find((s) => String(s.id) === String(shopId));
  if (!shop) return;
  if (!canManageShopSettings(shop)) {
    return showToast("Only the shop owner or an admin can remove co-owners.");
  }
  const next = getShopCoOwners(shop).filter((c) => c.user_id !== targetUserId);
  await persistShopCoOwners(shopId, next);
  if (selectedAdminShopId === shopId) openAdminShopEditor(shopId, false);
  showToast("Removed co-owner.");
}

async function transferShopOwnership(shopId, newOwnerId, newOwnerLabel = "") {
  const shop = allShops.find((s) => String(s.id) === String(shopId));
  if (!shop) return;
  if (!isPrimaryShopOwner(shop) && !isAdmin()) {
    return showToast("Only the primary owner or an admin can transfer this shop.");
  }
  const cleanUid = String(newOwnerId || "").trim();
  if (!cleanUid) return showToast("Select a player from the search list first.");
  if (cleanUid === shop.owner_id) {
    return showToast("That player is already the primary owner.");
  }

  const resolvedName = newOwnerLabel || resolvePlayerMcName(cleanUid, null) || cleanUid;
  if (!(await confirmAction({ title: "Transfer shop ownership?", description: `Primary ownership of "${shop.shop_name}" will be transferred to ${resolvedName}.`, confirmLabel: "Transfer Shop" }))) return;

  // Remove new owner from co_owners list if they were previously a co-owner
  const nextCoOwners = getShopCoOwners(shop).filter((c) => c.user_id !== cleanUid);
  setLocalShopCoOwners(shopId, nextCoOwners);

  const updatePayload = {
    owner_id: cleanUid,
    mc_username: resolvedName,
    owner_discord: resolvedName,
    co_owners: nextCoOwners,
    updated_at: new Date().toISOString()
  };

  if (!sb) {
    allShops = allShops.map((s) => (s.id === shopId ? { ...s, ...updatePayload } : s));
    renderAll();
    if (selectedAdminShopId === shopId) openAdminShopEditor(shopId, false);
    showToast(`Transferred "${shop.shop_name}" to ${resolvedName}!`);
    return;
  }

  let { error } = await sb.from("shops").update(updatePayload).eq("id", shopId);
  if (error && String(error.message || "").toLowerCase().includes("co_owners")) {
    const { co_owners: _ignore, ...fallbackPayload } = updatePayload;
    const res2 = await sb.from("shops").update(fallbackPayload).eq("id", shopId);
    error = res2.error;
  }
  if (error) {
    return showToast("Failed to transfer shop: " + error.message);
  }

  await loadData();
  if (selectedAdminShopId === shopId) openAdminShopEditor(shopId, false);
  showToast(`Transferred "${shop.shop_name}" to ${resolvedName}!`);
}

let profileActiveTab = "stock";
let profileStockComposerMode = null;

function setProfileWorkspaceTab(tab) {
  profileActiveTab = tab === "settings" ? "settings" : "stock";
  const stockBtn = document.getElementById("profileTabStockBtn");
  const settingsBtn = document.getElementById("profileTabSettingsBtn");
  if (stockBtn) {
    stockBtn.classList.toggle("is-active", profileActiveTab === "stock");
    stockBtn.setAttribute("aria-selected", String(profileActiveTab === "stock"));
  }
  if (settingsBtn) {
    settingsBtn.classList.toggle("is-active", profileActiveTab === "settings");
    settingsBtn.setAttribute("aria-selected", String(profileActiveTab === "settings"));
  }
  if (shopItemsPanel) shopItemsPanel.classList.toggle("hidden", profileActiveTab !== "stock");
  if (shopEditorPanel) shopEditorPanel.classList.toggle("hidden", profileActiveTab !== "settings");
}

function setProfileStockComposerMode(mode) {
  profileStockComposerMode = mode === "single" || mode === "bulk" ? mode : null;
  const drawer = document.getElementById("profileStockComposerDrawer");
  const singleBtn = document.getElementById("tabSingleItemBtn");
  const bulkBtn = document.getElementById("tabBulkItemBtn");
  if (!drawer) return;
  if (!profileStockComposerMode) {
    drawer.classList.add("hidden");
    singleBtn?.classList.remove("is-active");
    bulkBtn?.classList.remove("is-active");
    hideProfileDupPrompt();
    return;
  }
  drawer.classList.remove("hidden");
  const isSingle = profileStockComposerMode === "single";
  itemForm?.classList.toggle("hidden", !isSingle);
  bulkItemForm?.classList.toggle("hidden", isSingle);
  singleBtn?.classList.toggle("is-active", isSingle);
  bulkBtn?.classList.toggle("is-active", !isSingle);
  if (cancelEditItemBtn) cancelEditItemBtn.classList.remove("hidden");
  if (!isSingle) bulkItemsTextarea?.focus();
}

function renderShopPreview() {
  const existingShop = editShopId.value ? allShops.find((s) => String(s.id) === String(editShopId.value)) : null;
  const nextName = inputShopName.value.trim() || "Untitled Shop";
  const nextIsOpen = Boolean(inputIsOpen.checked);
  const nextIsHall = Boolean(inputIsPublicHall?.checked);
  const safeImg = normalizeImgurUrl(inputImageUrl.value.trim());

  const thumbEl = document.getElementById("profileCoverThumbPreview");
  if (thumbEl) {
    thumbEl.innerHTML = safeImg
      ? `<img src="${escapeHtml(safeImg)}" alt="" referrerpolicy="no-referrer" />`
      : `<svg class="ui-ico" aria-hidden="true"><use href="#ico-store" /></svg>`;
  }

  const wsTitleEl = document.getElementById("profileWorkspaceShopTitle");
  const wsStatusEl = document.getElementById("profileWorkspaceStatusBadge");
  const wsHallEl = document.getElementById("profileWorkspaceHallBadge");
  if (wsTitleEl && editShopId.value) wsTitleEl.textContent = nextName;
  if (wsStatusEl) {
    wsStatusEl.className = `status-tag ${nextIsOpen ? "status-open" : "status-closed"}`;
    wsStatusEl.innerHTML = `<span class="status-dot"></span>${nextIsOpen ? "Open" : "Closed"}`;
  }
  if (wsHallEl) wsHallEl.classList.toggle("hidden", !nextIsHall);

  if (shopLivePreviewEl && existingShop) {
    const draftShop = {
      id: existingShop?.id || "preview-draft",
      shop_name: nextName,
      mc_username: inputMcUsername.value.trim() || "Player",
      coordinates: formatCoordsXYZ(inputCoordX.value, inputCoordY.value, inputCoordZ.value) || "0 0 0",
      plot_number: inputPlotNumber.value.trim(),
      image_url: inputImageUrl.value.trim(),
      description: inputDescription.value.trim(),
      is_open: nextIsOpen,
      is_public_hall: nextIsHall,
      map_x: existingShop?.map_x ?? null,
      map_y: existingShop?.map_y ?? null,
      map_z: existingShop?.map_z ?? null
    };
    shopLivePreviewEl.innerHTML = shopCardHtml(draftShop, true, true);
  }
  updateShopReadinessUI();
}

function populateShopWorkspace(myShops, publicHalls = []) {
  const allAccessible = [...myShops, ...publicHalls];
  const shop = allAccessible.find((s) => s.id === selectedProfileShopId) || null;
  const wsHeader = document.getElementById("profileWorkspaceHeader");
  const editorHead = document.getElementById("shopEditorPanelHeader");
  const hallPanelHead = document.getElementById("publicHallPanelHead");
  const newShopHint = document.getElementById("newShopPinHint");
  const cancelNewBtn = document.getElementById("cancelNewShopBtn");
  const setCamBtn = document.getElementById("setCameraFromProfileBtn");
  const shopFormSub = document.getElementById("shopFormSub");

  if (!shop) {
    if (wsHeader) wsHeader.classList.add("hidden");
    if (shopEditorPanel) shopEditorPanel.classList.remove("hidden");
    if (editorHead) editorHead.classList.remove("hidden");
    if (publicHallMemberBanner) publicHallMemberBanner.classList.add("hidden");
    if (hallPanelHead) hallPanelHead.classList.add("hidden");
    if (newShopHint) newShopHint.classList.remove("hidden");
    if (cancelNewBtn) cancelNewBtn.classList.toggle("hidden", allAccessible.length === 0);
    if (setCamBtn) setCamBtn.classList.add("hidden");
    shopFormTitle.textContent = "Create New Shop";
    if (shopFormSub) shopFormSub.textContent = "Fill in your shop basics and coordinates to publish it.";
    if (saveShopBtn) saveShopBtn.textContent = "Create Shop";
    deleteShopBtn.classList.add("hidden");
    document.getElementById("profileOwnersBox")?.classList.add("hidden");
    profilePinRow.classList.add("hidden");
    editShopId.value = "";
    shopProfileForm.reset();
    if (inputIsPublicHall) inputIsPublicHall.checked = false;
    restoreNewShopDraft(getSavedProfileIgn() || myShops[0]?.mc_username || "");
    shopItemsPanel.classList.add("hidden");
    renderShopPreview();
    return;
  }

  const owned = isShopOwner(shop);
  const hall = isPublicHall(shop);
  if (newShopHint) newShopHint.classList.add("hidden");
  if (cancelNewBtn) cancelNewBtn.classList.add("hidden");

  if (!owned && hall) {
    if (wsHeader) wsHeader.classList.add("hidden");
    if (shopEditorPanel) shopEditorPanel.classList.add("hidden");
    if (publicHallMemberBanner) publicHallMemberBanner.classList.remove("hidden");
    if (hallPanelHead) hallPanelHead.classList.remove("hidden");
    shopItemsPanel.classList.remove("hidden");
    renderRecentPriceChips();
    selectedShopItemsTitle.textContent = `Public Hall Stock — ${shop.shop_name}`;
    const subEl = document.getElementById("selectedShopItemsSub");
    if (subEl) {
      const cleanPlot = cleanPlotNumber(shop);
      const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
      subEl.textContent = `Hosted by ${shop.mc_username}${plotPart} · ${formatDisplayCoords(shop.coordinates, false)}`;
    }
    renderSelectedShopItems(shop.id);
    return;
  }

  if (wsHeader) wsHeader.classList.remove("hidden");
  if (editorHead) editorHead.classList.remove("hidden");
  if (hallPanelHead) hallPanelHead.classList.add("hidden");
  if (publicHallMemberBanner) publicHallMemberBanner.classList.toggle("hidden", !hall);
  shopFormTitle.textContent = hall ? "Hall Settings" : "Shop Settings";
  if (shopFormSub) {
    shopFormSub.textContent = hall
      ? "Update coordinates, cover image, ownership, and 3D pin for this public trading hall."
      : "Update coordinates, cover image, ownership, and 3D pin.";
  }
  if (saveShopBtn) saveShopBtn.textContent = "Save Shop";
  deleteShopBtn.classList.remove("hidden");
  editShopId.value = shop.id;
  inputShopName.value = shop.shop_name || "";
  inputMcUsername.value = shop.mc_username || "";
  const parsedCoords = parseCoordsXYZ(shop.coordinates);
  inputCoordX.value = parsedCoords.x;
  inputCoordY.value = parsedCoords.y;
  inputCoordZ.value = parsedCoords.z;
  inputPlotNumber.value = shop.plot_number || "";
  inputImageUrl.value = shop.image_url || "";
  inputDescription.value = shop.description || "";
  inputIsOpen.checked = shop.is_open !== false;
  if (inputIsPublicHall) inputIsPublicHall.checked = hall;

  const profileOwnersBox = document.getElementById("profileOwnersBox");
  const profileCoOwnersList = document.getElementById("profileCoOwnersList");
  const profileTransferBtn = document.getElementById("profileTransferOwnerBtn");
  if (profileOwnersBox && profileCoOwnersList) {
    profileOwnersBox.classList.remove("hidden");
    const canEditOwners = canManageShopSettings(shop);
    renderShopOwnersListUI(shop, profileCoOwnersList, canEditOwners);
    if (profileTransferBtn) {
      profileTransferBtn.classList.toggle("hidden", !isPrimaryShopOwner(shop) && !isAdmin());
    }
  }

  profilePinRow.classList.remove("hidden");
  if (hasMapPin(shop)) {
    profilePinText.textContent = "Pin is active on the 3D Spawn Map.";
    placePinFromProfileBtn.textContent = "Move Pin";
    if (setCamBtn) setCamBtn.classList.remove("hidden");
    clearPinFromProfileBtn.classList.remove("hidden");
  } else {
    profilePinText.textContent = "No pin placed yet — drop one so players can find your shop visually.";
    placePinFromProfileBtn.textContent = "Drop Pin on 3D Map";
    if (setCamBtn) setCamBtn.classList.add("hidden");
    clearPinFromProfileBtn.classList.add("hidden");
  }

  renderRecentPriceChips();
  renderShopPreview();
  renderSelectedShopItems(shop.id);
  setProfileWorkspaceTab(profileActiveTab);
}

const bulkManageBar = document.getElementById("bulkManageBar");
const selectAllItemsCheck = document.getElementById("selectAllItemsCheck");
const selectedItemsCount = document.getElementById("selectedItemsCount");
const bulkDeleteItemsBtn = document.getElementById("bulkDeleteItemsBtn");

function getSelectedItemIds() {
  if (!myItemsListEl) return [];
  return Array.from(myItemsListEl.querySelectorAll(".item-select-check:checked"))
    .map((cb) => cb.dataset.itemSelectId)
    .filter(Boolean);
}

function syncBulkSelectionState() {
  if (!myItemsListEl || !bulkManageBar) return;
  const allChecks = Array.from(myItemsListEl.querySelectorAll(".item-select-check"));
  const checkedCount = allChecks.filter((c) => c.checked).length;
  if (selectedItemsCount) {
    selectedItemsCount.textContent = `${checkedCount}`;
  }
  if (bulkDeleteItemsBtn) {
    bulkDeleteItemsBtn.disabled = checkedCount === 0;
  }
  if (selectAllItemsCheck) {
    selectAllItemsCheck.checked = allChecks.length > 0 && checkedCount === allChecks.length;
    selectAllItemsCheck.indeterminate = checkedCount > 0 && checkedCount < allChecks.length;
  }
}

if (selectAllItemsCheck) {
  selectAllItemsCheck.addEventListener("change", () => {
    const checks = Array.from(myItemsListEl.querySelectorAll(".item-select-check"));
    checks.forEach((c) => {
      c.checked = selectAllItemsCheck.checked;
    });
    syncBulkSelectionState();
  });
}

if (bulkDeleteItemsBtn) {
  bulkDeleteItemsBtn.addEventListener("click", async () => {
    if (!sb) return;
    if (isCurrentUserBlocked()) return showToast("Your account is blocked from editing items.");
    const ids = getSelectedItemIds();
    if (!ids.length) return;
    if (!(await confirmAction({ title: `Delete ${ids.length} item${ids.length === 1 ? "" : "s"}?`, description: "Selected listings will be permanently removed from this shop.", confirmLabel: "Delete Items" }))) return;

    bulkDeleteItemsBtn.disabled = true;
    const { error } = await sb.from("items").delete().in("id", ids);
    bulkDeleteItemsBtn.disabled = false;

    if (error) return showToast("Bulk delete failed: " + error.message);
    await loadData();
    showToast(`Deleted ${ids.length} item${ids.length === 1 ? "" : "s"}.`);
  });
}

function renderSelectedShopItems(shopId) {
  const shop = allShops.find((s) => String(s.id) === String(shopId)) || null;
  const hall = isPublicHall(shop);
  const allShopItems = allItems.filter((i) => String(i.shop_id) === String(shopId));
  const tabCountEl = document.getElementById("profileTabStockCount");
  if (tabCountEl) tabCountEl.textContent = `${allShopItems.length}`;

  const stockFilterQ = (document.getElementById("profileStockSearchInput")?.value || "").trim().toLowerCase();
  const items = stockFilterQ
    ? allShopItems.filter((it) =>
        [it.item_name, it.category, it.notes, it.seller_name].filter(Boolean).join(" ").toLowerCase().includes(stockFilterQ)
      )
    : allShopItems;

  if (!items.length) {
    if (bulkManageBar) bulkManageBar.classList.add("hidden");
    myItemsListEl.innerHTML = stockFilterQ
      ? `<p class="muted" style="font-size:0.85rem;">No items in this ${hall ? "hall" : "shop"} match "${escapeHtml(stockFilterQ)}".</p>`
      : `<p class="muted" style="font-size:0.85rem;">No items in this ${hall ? "hall" : "shop"} yet. Click <strong>Add Item</strong> or <strong>Bulk Paste</strong> above.</p>`;
    return;
  }

  const editableItems = items.filter((it) => canManageItem(it, shop));
  if (bulkManageBar) bulkManageBar.classList.toggle("hidden", editableItems.length === 0);
  if (selectAllItemsCheck) {
    selectAllItemsCheck.checked = false;
    selectAllItemsCheck.indeterminate = false;
  }
  if (selectedItemsCount) selectedItemsCount.textContent = "0";
  if (bulkDeleteItemsBtn) bulkDeleteItemsBtn.disabled = true;

  myItemsListEl.innerHTML = items
    .map((item) => {
      const editable = canManageItem(item, shop);
      const isMine = currentUser && item.seller_id === currentUser.id;
      const sellerLabel = item.seller_name || shop?.mc_username || "Seller";
      const sellerPillHtml = hall
        ? `<span class="seller-pill ${isMine ? "is-you" : ""}">${isMine ? "You" : escapeHtml(sellerLabel)}</span>`
        : "";

      const checkboxHtml = editable
        ? `<input
            type="checkbox"
            class="item-select-check"
            data-item-select-id="${escapeHtml(item.id)}"
            aria-label="Select ${escapeHtml(item.item_name)}"
          />`
        : `<span style="width:16px;display:inline-block;"></span>`;

      const actionsHtml = editable
        ? `
          <div class="inline-fields-editor" title="Edit quantity, price, or currency and press Enter or leave box to save">
            <span class="inline-field-cell">
              <span class="inline-field-caption">Qty</span>
              <input
                type="number"
                class="inline-qty-input"
                data-inline-qty-id="${escapeHtml(item.id)}"
                value="${escapeHtml(item.quantity)}"
                min="1"
                max="9999"
                aria-label="Quantity for ${escapeHtml(item.item_name)}"
              />
            </span>
            <span class="inline-field-cell">
              <span class="inline-field-caption">Price</span>
              <input
                type="number"
                class="inline-price-input"
                data-inline-price-id="${escapeHtml(item.id)}"
                value="${escapeHtml(item.price)}"
                min="0"
                step="any"
                aria-label="Price for ${escapeHtml(item.item_name)}"
              />
            </span>
            <span class="inline-field-cell">
              <span class="inline-field-caption">Cur</span>
              <input
                type="text"
                class="inline-currency-input"
                data-inline-currency-id="${escapeHtml(item.id)}"
                value="${escapeHtml(item.currency || DEFAULT_CURRENCY)}"
                maxlength="25"
                aria-label="Currency for ${escapeHtml(item.item_name)}"
              />
            </span>
            <span class="inline-fields-badge" data-inline-status-id="${escapeHtml(item.id)}"></span>
          </div>
          <div class="manage-item-btns">
            <button type="button" class="btn btn-sm btn-ghost set-icon-badge-btn hidden" data-set-icon-item="${escapeHtml(item.id)}" title="This item defaulted to a letter badge — pick a vanilla icon for it">Set Icon</button>
            <button type="button" class="btn btn-sm btn-ghost" data-copy-item="${escapeHtml(item.id)}" title="Duplicate item settings and rename">Copy</button>
            <button type="button" class="btn btn-sm btn-ghost" data-cycle-stock="${escapeHtml(item.id)}" title="Cycle stock status">Stock</button>
            <button type="button" class="btn btn-sm btn-ghost" data-edit-item="${escapeHtml(item.id)}">Edit</button>
            <button type="button" class="btn btn-sm btn-danger" data-delete-item="${escapeHtml(item.id)}">Delete</button>
          </div>
        `
        : `
          <div class="manage-item-btns">
            <button type="button" class="btn btn-sm btn-ghost" data-copy-item="${escapeHtml(item.id)}" title="Copy item template to your own listing">Copy</button>
          </div>
        `;

      return `
      <div class="manage-item-row" data-item-row-id="${escapeHtml(item.id)}">
        <div class="manage-item-left">
          ${checkboxHtml}
          ${externalItemIconHtml(item.item_name, "item-row-icon", item.category, getItemCustomIcon(item), editable)}
          <div class="manage-item-info">
            <div class="manage-item-title-line">
              <strong class="manage-item-title" title="${escapeHtml(item.item_name)}">${escapeHtml(item.item_name)}</strong>
              <span class="manage-item-summary">x${escapeHtml(item.quantity)} &middot; <b>${escapeHtml(item.price)} ${escapeHtml(item.currency || DEFAULT_CURRENCY)}</b></span>
            </div>
            <div class="manage-item-meta-line">
              ${sellerPillHtml}
              <span>${escapeHtml(item.category)}</span>
              <span class="status-tag status-${escapeHtml(item.stock_status)}"><span class="status-dot"></span>${stockLabel(item.stock_status)}</span>
            </div>
          </div>
        </div>
        <div class="manage-item-actions">
          ${actionsHtml}
        </div>
      </div>
    `;
    })
    .join("");
}

function updateItemIconPreview(nameInput, customIconInput, previewBox, catSelect) {
  if (!previewBox) return;
  const itemName = (nameInput?.value || "").trim();
  const customIcon = (customIconInput?.value || "").trim();
  const cat = catSelect?.value || "";
  if (!itemName && !customIcon) {
    previewBox.innerHTML = `<span class="muted" style="font-size:0.72rem;">?</span>`;
    return;
  }
  previewBox.innerHTML = externalItemIconHtml(itemName || customIcon, "item-row-icon", cat, customIcon, false);
}

function resetItemForm(keepSettings = false) {
  const savedCat = inputItemCategory.value;
  const savedQty = inputItemQty.value;
  const savedCurType = inputItemCurrencyType.value;
  const savedCurCustom = inputItemCurrencyCustom.value;
  const savedStock = inputItemStock.value;

  itemForm.reset();
  editItemId.value = "";

  if (keepSettings) {
    inputItemCategory.value = savedCat;
    inputItemQty.value = savedQty || 1;
    inputItemCurrencyType.value = savedCurType;
    inputItemCurrencyCustom.value = savedCurCustom;
    inputItemStock.value = savedStock;
    updateCurrencyUI();
  } else {
    inputItemQty.value = 1;
    setCurrencyFormValue(DEFAULT_CURRENCY);
  }

  if (inputItemCustomIcon) inputItemCustomIcon.value = "";
  if (otherShopListingsBox) {
    otherShopListingsBox.innerHTML = "";
    otherShopListingsBox.classList.add("hidden");
  }
  updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);

  itemFormHeading.textContent = "Add Item";
  saveItemBtn.textContent = "Publish & Next";
  if (keepSettingsLabel) keepSettingsLabel.classList.remove("hidden");
  cancelEditItemBtn.classList.add("hidden");
}

let expandedAdminPlayerIds = new Set();

function resolvePlayerMcName(userId, profile = null) {
  const profMc = String(profile?.mc_username || "").trim();
  if (profMc) return profMc;
  const ownedShop = allShops.find((s) => s.owner_id === userId && String(s.mc_username || "").trim());
  if (ownedShop) return String(ownedShop.mc_username).trim();
  const postedItem = allItems.find((i) => i.seller_id === userId && String(i.seller_name || "").trim());
  if (postedItem) return String(postedItem.seller_name).trim();
  return "";
}


let adminActiveTab = "players";
let adminShopsViewMode = "flat";
let adminAccessSubTab = "admins";
let adminEditorActiveTab = "stock";
let adminStockComposerMode = null;

const ADMIN_SEARCH_PLACEHOLDERS = {
  players: "Search shops, owners, plots, or items...",
  icons: "Filter missing-icon items, shop, category...",
  health: "Filter flagged shops, issues, owner...",
  access: "Filter admins, exceptions, blocked..."
};

function syncAdminSearchUI() {
  if (adminUserSearch) {
    adminUserSearch.placeholder = ADMIN_SEARCH_PLACEHOLDERS[adminActiveTab] || ADMIN_SEARCH_PLACEHOLDERS.players;
  }
  const clearBtn = document.getElementById("adminSearchClearBtn");
  if (clearBtn && adminUserSearch) {
    clearBtn.classList.toggle("hidden", !adminUserSearch.value.trim());
  }
}

function setAdminShopsViewMode(mode) {
  adminShopsViewMode = mode === "owners" ? "owners" : "flat";
  const flatBtn = document.getElementById("admShopsModeFlatBtn");
  const ownersBtn = document.getElementById("admShopsModeOwnersBtn");
  const flatList = document.getElementById("adminFlatShopsList");
  const ownersList = document.getElementById("adminAllUsersList");
  const hideEmptyLbl = document.getElementById("admHideEmptyOwnersLabel");
  const headingEl = document.getElementById("admShopsHeading");
  const subEl = document.getElementById("admShopsSub");

  if (flatBtn) {
    flatBtn.classList.toggle("is-active", adminShopsViewMode === "flat");
    flatBtn.setAttribute("aria-pressed", String(adminShopsViewMode === "flat"));
  }
  if (ownersBtn) {
    ownersBtn.classList.toggle("is-active", adminShopsViewMode === "owners");
    ownersBtn.setAttribute("aria-pressed", String(adminShopsViewMode === "owners"));
  }
  if (flatList) flatList.classList.toggle("hidden", adminShopsViewMode !== "flat");
  if (ownersList) ownersList.classList.toggle("hidden", adminShopsViewMode !== "owners");
  if (hideEmptyLbl) hideEmptyLbl.classList.toggle("hidden", adminShopsViewMode !== "owners");
  if (headingEl) headingEl.textContent = adminShopsViewMode === "flat" ? "All shops" : "Players & shops";
  if (subEl) {
    subEl.textContent = adminShopsViewMode === "flat"
      ? "Click Stock or Edit on any shop to manage items, details, or 3D map pins."
      : "Expand any player row to manage their shops, roles, or 3D map pins.";
  }
  renderAdminPage();
}

function setAdminAccessSubTab(tab) {
  adminAccessSubTab = ["admins", "exceptions", "blocked"].includes(tab) ? tab : "admins";
  const sec = document.getElementById("adminAccessSection");
  if (sec) sec.setAttribute("data-access-view", adminAccessSubTab);
  document.querySelectorAll("[data-adm-access-tab]").forEach((btn) => {
    const active = btn.dataset.admAccessTab === adminAccessSubTab;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

function setAdminEditorTab(tab) {
  adminEditorActiveTab = tab === "settings" ? "settings" : "stock";
  const stockTabBtn = document.getElementById("adminEditorTabStock");
  const settingsTabBtn = document.getElementById("adminEditorTabSettings");
  const stockPane = document.getElementById("adminEditorPaneStock");
  const settingsPane = document.getElementById("adminEditorPaneSettings");
  const settingsFooter = document.getElementById("adminEditorSettingsFooter");
  const bodyEl = document.querySelector("#adminEditorDialog .adm-editor-body");

  if (stockTabBtn) {
    stockTabBtn.classList.toggle("is-active", adminEditorActiveTab === "stock");
    stockTabBtn.setAttribute("aria-selected", String(adminEditorActiveTab === "stock"));
  }
  if (settingsTabBtn) {
    settingsTabBtn.classList.toggle("is-active", adminEditorActiveTab === "settings");
    settingsTabBtn.setAttribute("aria-selected", String(adminEditorActiveTab === "settings"));
  }
  if (stockPane) stockPane.classList.toggle("hidden", adminEditorActiveTab !== "stock");
  if (settingsPane) settingsPane.classList.toggle("hidden", adminEditorActiveTab !== "settings");
  if (settingsFooter) settingsFooter.classList.toggle("hidden", adminEditorActiveTab !== "settings");
  if (bodyEl) bodyEl.scrollTop = 0;
}

function setAdminStockComposerMode(mode) {
  adminStockComposerMode = mode === "single" || mode === "bulk" ? mode : null;
  const drawer = document.getElementById("adminStockComposerDrawer");
  const singleBtn = document.getElementById("adminTabSingleItemBtn");
  const bulkBtn = document.getElementById("adminTabBulkItemBtn");
  const singleForm = document.getElementById("adminItemForm");
  const bulkForm = document.getElementById("adminBulkItemForm");
  const cancelBtn = document.getElementById("adminCancelEditItemBtn");

  if (!drawer) return;
  if (!adminStockComposerMode) {
    drawer.classList.add("hidden");
    singleBtn?.classList.remove("is-active");
    bulkBtn?.classList.remove("is-active");
    hideAdminDupPrompt();
    return;
  }

  drawer.classList.remove("hidden");
  const isSingle = adminStockComposerMode === "single";
  singleForm?.classList.toggle("hidden", !isSingle);
  bulkForm?.classList.toggle("hidden", isSingle);
  singleBtn?.classList.toggle("is-active", isSingle);
  bulkBtn?.classList.toggle("is-active", !isSingle);
  if (cancelBtn) cancelBtn.classList.remove("hidden");

  if (!isSingle) {
    document.getElementById("adminBulkItemsTextarea")?.focus();
  }
}

document.querySelectorAll("#page-admin [data-adm-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.admTab || "players";
    adminActiveTab = tab;
    const sectionEl = document.getElementById("page-admin");
    if (sectionEl) sectionEl.setAttribute("data-adm-view", tab);
    if (tab === "icons" && typeof ensureVanillaIconCatalog === "function") {
      ensureVanillaIconCatalog().then(() => renderAdminTextureMonitor());
    }
    document.querySelectorAll("#page-admin [data-adm-tab]").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
    syncAdminSearchUI();
    renderAdminPage();
  });
});

document.querySelectorAll("[data-adm-access-tab]").forEach((btn) => {
  btn.addEventListener("click", () => setAdminAccessSubTab(btn.dataset.admAccessTab));
});
document.getElementById("admShopsModeFlatBtn")?.addEventListener("click", () => setAdminShopsViewMode("flat"));
document.getElementById("admShopsModeOwnersBtn")?.addEventListener("click", () => setAdminShopsViewMode("owners"));
document.getElementById("admShopStatusFilter")?.addEventListener("change", () => renderAdminPage());
document.getElementById("admHideEmptyOwnersCheck")?.addEventListener("change", () => renderAdminPage());
document.getElementById("adminSearchClearBtn")?.addEventListener("click", () => {
  if (!adminUserSearch) return;
  adminUserSearch.value = "";
  syncAdminSearchUI();
  renderAdminPage();
  adminUserSearch.focus();
});

document.getElementById("adminEditorTabStock")?.addEventListener("click", () => setAdminEditorTab("stock"));
document.getElementById("adminEditorTabSettings")?.addEventListener("click", () => setAdminEditorTab("settings"));
document.getElementById("adminStockSearchInput")?.addEventListener("input", () => {
  if (selectedAdminShopId) renderAdminShopStockList(selectedAdminShopId);
});
document.getElementById("adminCancelBulkItemBtn")?.addEventListener("click", () => setAdminStockComposerMode(null));
document.getElementById("adminViewLiveShopBtn")?.addEventListener("click", () => {
  const sid = selectedAdminShopId || adminEditShopId?.value;
  if (!sid) return;
  setAdminEditorModalOpen(false);
  openShopStock(sid);
});
document.getElementById("adminModalDeleteShopBtn")?.addEventListener("click", async () => {
  const shopIdToDelete = adminEditShopId?.value || selectedAdminShopId;
  if (!shopIdToDelete || !isAdmin()) return;
  const targetShop = allShops.find((s) => String(s.id) === String(shopIdToDelete));
  const deletedImgUrl = String(targetShop?.image_url || "").trim();
  if (!(await confirmAction({ title: "Remove shop?", description: "This shop and all of its listed items will be permanently removed.", confirmLabel: "Remove Shop" }))) return;
  const { error } = await sb.from("shops").delete().eq("id", shopIdToDelete);
  if (error) return showToast("Failed to remove shop: " + error.message);
  selectedAdminShopId = null;
  setAdminEditorModalOpen(false);
  await loadData();
  if (deletedImgUrl) {
    await deleteShopImageFromStorage(deletedImgUrl);
  }
  showToast("Shop removed.");
});

document.addEventListener("click", (e) => {
  const quickEditBtn = e.target.closest("[data-global-admin-edit-shop]");
  if (!quickEditBtn || !isAdmin()) return;
  e.preventDefault();
  e.stopPropagation();
  openAdminShopEditor(quickEditBtn.dataset.globalAdminEditShop, { tab: "stock", focusForm: true });
});


function itemHasKnownIconCandidate(item) {
  if (!item) return true;
  const customIcon = getItemCustomIcon(item);
  if (customIcon) {
    return true;
  }

  const rawName = String(item.item_name || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!rawName) return false;
  if (isEnchantedBookItem(rawName, item.category)) return true;
  if (getPotionEffectInfo(rawName, item.category)) return true;

  const hornCalls = new Set(["admire", "call", "seek", "sing", "ponder", "dream", "yearn", "feel"]);
  if (hornCalls.has(rawName)) return true;

  const animatedFrameAliases = {
    clock: "clock_00",
    compass: "compass_16",
    recovery_compass: "recovery_compass_16",
    crossbow: "crossbow_standby"
  };

  const normalizedSlug = rawName
    .replace(/^minecraft:/, "")
    .replace(/sappling/g, "sapling")
    .replace(/restone/g, "redstone")
    .replace(/cinnebar/g, "cinnabar")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const variants = new Set([normalizedSlug]);
  if (animatedFrameAliases[normalizedSlug]) {
    variants.add(animatedFrameAliases[normalizedSlug]);
  }

  const blockOfMatch = normalizedSlug.match(/^blocks?_of_(.+)$/);
  if (blockOfMatch) {
    let mat = blockOfMatch[1];
    if (mat.endsWith("s") && mat.length > 3 && !mat.endsWith("glass") && !mat.endsWith("grass")) {
      mat = mat.slice(0, -1);
    }
    variants.add(`${mat}_block`);
  }

  if (normalizedSlug.endsWith("ches") || normalizedSlug.endsWith("shes") || normalizedSlug.endsWith("sses") || normalizedSlug.endsWith("xes") || normalizedSlug.endsWith("zes")) {
    variants.add(normalizedSlug.slice(0, -2));
  }
  if (normalizedSlug.endsWith("s") && normalizedSlug.length > 3 && !normalizedSlug.endsWith("glass") && !normalizedSlug.endsWith("grass")) {
    variants.add(normalizedSlug.slice(0, -1));
  }

  if (typeof MC_ITEM_PRESETS !== "undefined") {
    if (MC_ITEM_PRESETS.some((p) => p.name.toLowerCase() === rawName)) return true;
  }

  if (vanillaIconCatalog.length > 0) {
    const matched = vanillaIconCatalog.some((e) => {
      const lbl = e.label.toLowerCase();
      const slg = e.slug.toLowerCase();
      return lbl === rawName || variants.has(slg);
    });
    if (matched) return true;
  }

  return false;
}

function formatCategoryLabel(cat) {
  const raw = String(cat || "Other").trim();
  if (raw.toLowerCase() === "pet items") return "Pet Items";
  return raw || "Other";
}

function renderAdminTextureMonitor() {
  const listEl = document.getElementById("admMissingIconList");
  const countEl = document.getElementById("admMissingIconCount");
  const railBadgeEl = document.getElementById("admRailIconsCount");
  if (!listEl) return;

  const shopMap = new Map((allShops || []).map((s) => [s.id, s]));
  const allMissing = (allItems || []).filter((it) => !itemHasKnownIconCandidate(it));
  if (railBadgeEl) {
    railBadgeEl.textContent = `${allMissing.length}`;
    railBadgeEl.classList.toggle("hidden", allMissing.length === 0);
  }

  const filterQ = adminActiveTab === "icons" ? (adminUserSearch?.value || "").trim().toLowerCase() : "";
  const missingItems = filterQ
    ? allMissing.filter((it) => {
        const sh = shopMap.get(it.shop_id);
        return [it.item_name, it.category, sh?.shop_name, getItemCustomIcon(it)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(filterQ);
      })
    : allMissing;

  if (countEl) countEl.textContent = `${missingItems.length}`;

  if (!missingItems.length) {
    listEl.innerHTML = filterQ
      ? `<p class="muted" style="font-size:0.84rem;">No missing-icon items match "${escapeHtml(filterQ)}".</p>`
      : `<p class="muted" style="font-size:0.84rem;">All listed items have a matched vanilla texture or custom icon.</p>`;
    return;
  }

  listEl.innerHTML = missingItems
    .map((it) => {
      const sh = shopMap.get(it.shop_id);
      const shopLabel = sh?.shop_name || "Unknown Shop";
      const curIcon = getItemCustomIcon(it);
      return `
        <div class="adm-monitor-row" data-monitor-item-id="${escapeHtml(it.id)}">
          <div class="adm-monitor-left">
            <span class="adm-monitor-preview-wrap" data-monitor-preview-id="${escapeHtml(it.id)}">
              ${externalItemIconHtml(it.item_name, "item-row-icon", it.category, curIcon, false)}
            </span>
            <div class="adm-monitor-meta">
              <strong>${escapeHtml(it.item_name)}</strong>
              <span>${escapeHtml(shopLabel)} · ${escapeHtml(formatCategoryLabel(it.category))}</span>
            </div>
          </div>
          <div class="adm-monitor-edit-group">
            <div class="adm-monitor-input-wrap">
              <input
                type="text"
                class="adm-monitor-slug-input"
                data-monitor-icon-input="${escapeHtml(it.id)}"
                value="${escapeHtml(curIcon)}"
                placeholder="Slug (e.g. chest, bundle)..."
                autocomplete="off"
              />
              <div class="item-suggest-dropdown custom-icon-dropdown hidden" data-monitor-suggest="${escapeHtml(it.id)}" role="listbox"></div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-monitor-save-icon="${escapeHtml(it.id)}">Save Icon</button>
            <button type="button" class="btn btn-sm btn-ghost" data-admin-edit-item="${escapeHtml(it.id)}">Edit Item</button>
          </div>
        </div>
      `;
    })
    .join("");
}


const STAFF_FLAGS_STORAGE_KEY = "summitshops_admin_staff_flags_v1";

function getStaffFlagsMap() {
  try {
    return JSON.parse(localStorage.getItem(STAFF_FLAGS_STORAGE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function setShopStaffFlag(shopId, reason) {
  if (!shopId) return;
  try {
    const map = getStaffFlagsMap();
    const cleanReason = String(reason || "").trim();
    if (cleanReason) {
      map[shopId] = { reason: cleanReason, updated_at: new Date().toISOString() };
    } else {
      delete map[shopId];
    }
    localStorage.setItem(STAFF_FLAGS_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

function getShopHealthIssues(shop) {
  if (!shop) return [];
  const issues = [];
  if (!hasMapPin(shop)) issues.push("No 3D Pin");
  if (!normalizeImgurUrl(shop.image_url)) issues.push("No Image");
  const itemCount = (allItems || []).filter((i) => i.shop_id === shop.id).length;
  if (itemCount === 0) issues.push("0 Items");
  if (shop.is_open === false) issues.push("Closed");
  return issues;
}

function renderAdminStaffQueue() {
  const listEl = document.getElementById("admStaffQueueList");
  const countEl = document.getElementById("admQueueCount");
  const railBadgeEl = document.getElementById("admRailQueueCount");
  const selectEl = document.getElementById("admFlagShopSelect");
  if (!listEl) return;

  if (selectEl) {
    const prevVal = selectEl.value;
    selectEl.innerHTML =
      `<option value="">Select shop to flag...</option>` +
      (allShops || [])
        .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.shop_name)} (${escapeHtml(s.mc_username || "Owner")})</option>`)
        .join("");
    if (prevVal && (allShops || []).some((s) => s.id === prevVal)) {
      selectEl.value = prevVal;
    }
  }

  const flagsMap = getStaffFlagsMap();
  const allQueueRows = [];

  for (const sh of allShops || []) {
    const flagEntry = flagsMap[sh.id] || null;
    const healthIssues = getShopHealthIssues(sh);
    if (!flagEntry && !healthIssues.length) continue;

    allQueueRows.push({
      shop: sh,
      flagReason: flagEntry?.reason || "",
      healthIssues
    });
  }

  if (railBadgeEl) {
    railBadgeEl.textContent = `${allQueueRows.length}`;
    railBadgeEl.classList.toggle("hidden", allQueueRows.length === 0);
  }

  const filterQ = adminActiveTab === "health" ? (adminUserSearch?.value || "").trim().toLowerCase() : "";
  const queueRows = filterQ
    ? allQueueRows.filter(({ shop, flagReason, healthIssues }) =>
        [shop.shop_name, shop.mc_username, shop.plot_number, shop.coordinates, flagReason, ...healthIssues]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(filterQ)
      )
    : allQueueRows;

  if (countEl) countEl.textContent = `${queueRows.length}`;

  if (!queueRows.length) {
    listEl.innerHTML = filterQ
      ? `<p class="muted" style="font-size:0.84rem;">No queue items match "${escapeHtml(filterQ)}".</p>`
      : `<p class="muted" style="font-size:0.84rem;">No flagged shops or missing setup checks right now.</p>`;
    return;
  }

  listEl.innerHTML = queueRows
    .map(({ shop, flagReason, healthIssues }) => {
      const chipsHtml = [
        flagReason ? `<span class="adm-health-chip is-flag">Flagged: ${escapeHtml(flagReason)}</span>` : "",
        ...healthIssues.map((h) => `<span class="adm-health-chip">${escapeHtml(h)}</span>`)
      ].join("");
      const cleanPlot = cleanPlotNumber(shop);
      const metaParts = [formatDisplayCoords(shop.coordinates, false)];
      if (cleanPlot) metaParts.unshift(cleanPlot);

      return `
        <div class="adm-monitor-row">
          <div class="adm-monitor-left">
            <div class="adm-monitor-meta">
              <strong>${escapeHtml(shop.shop_name)} <span class="qty-tag">${escapeHtml(shop.mc_username || "Unknown")}</span></strong>
              <span>${escapeHtml(metaParts.join(" · "))}</span>
              <div class="adm-health-tags">${chipsHtml}</div>
            </div>
          </div>
          <div class="adm-monitor-edit-group">
            <button type="button" class="btn btn-sm btn-ghost" data-admin-edit-shop="${escapeHtml(shop.id)}">Edit</button>
            <button type="button" class="btn btn-sm btn-ghost" data-admin-pin-shop="${escapeHtml(shop.id)}">Pin</button>
            ${flagReason ? `<button type="button" class="btn btn-sm btn-ghost" data-clear-shop-flag="${escapeHtml(shop.id)}">Clear Flag</button>` : ""}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderAdminPage() {
  if (!currentUser || !isAdmin()) {
    adminDeniedBox.classList.remove("hidden");
    adminPanelContent.classList.add("hidden");
    return;
  }

  adminDeniedBox.classList.add("hidden");
  adminPanelContent.classList.remove("hidden");

  const userDirectory = new Map();

  allProfiles.forEach((p) => {
    if (!p.id) return;
    const handle = p.discord_username || "";
    const mcName = resolvePlayerMcName(p.id, p);
    const display = mcName || p.display_name || handle || p.id;
    const playerShops = allShops.filter((s) => s.owner_id === p.id);
    userDirectory.set(p.id, {
      id: p.id,
      mcName,
      handle,
      display,
      shops: playerShops,
      shopCount: playerShops.length,
      isPrimaryAdmin: handle.toLowerCase() === ADMIN_DISCORD_USERNAME
    });
  });

  allShops.forEach((s) => {
    const uid = s.owner_id;
    if (!uid) return;
    if (!userDirectory.has(uid)) {
      const playerShops = allShops.filter((x) => x.owner_id === uid);
      const mcName = resolvePlayerMcName(uid, null);
      userDirectory.set(uid, {
        id: uid,
        mcName,
        handle: s.owner_discord || "",
        display: mcName || s.owner_discord || uid,
        shops: playerShops,
        shopCount: playerShops.length,
        isPrimaryAdmin: String(s.owner_discord || "").toLowerCase() === ADMIN_DISCORD_USERNAME
      });
    }
  });

  grantedAdmins.forEach((a) => {
    if (a.user_id && !userDirectory.has(a.user_id)) {
      const mcName = resolvePlayerMcName(a.user_id, null);
      userDirectory.set(a.user_id, {
        id: a.user_id,
        mcName,
        handle: a.discord_username || "",
        display: mcName || a.discord_username || a.user_id,
        shops: [],
        shopCount: 0,
        isPrimaryAdmin: false
      });
    }
  });

  blockedUsers.forEach((b) => {
    if (b.user_id && !userDirectory.has(b.user_id)) {
      const mcName = resolvePlayerMcName(b.user_id, null);
      userDirectory.set(b.user_id, {
        id: b.user_id,
        mcName,
        handle: b.discord_username || "",
        display: mcName || b.discord_username || b.user_id,
        shops: [],
        shopCount: 0,
        isPrimaryAdmin: false
      });
    }
  });

  getAllExceptionAccountsMerged().forEach((acc) => {
    if (!acc || !acc.id) return;
    const playerShops = allShops.filter((s) => s.owner_id === acc.id);
    const mcName = String(acc.mc_username || "").trim() || resolvePlayerMcName(acc.id, null);
    if (!userDirectory.has(acc.id)) {
      userDirectory.set(acc.id, {
        id: acc.id,
        mcName,
        handle: acc.username || "",
        display: mcName || acc.username || acc.id,
        shops: playerShops,
        shopCount: playerShops.length,
        isPrimaryAdmin: false,
        isException: true
      });
    } else {
      const existingEntry = userDirectory.get(acc.id);
      existingEntry.isException = true;
      if (!existingEntry.mcName && mcName) existingEntry.mcName = mcName;
      if (!existingEntry.handle && acc.username) existingEntry.handle = acc.username;
    }
  });

  const allUsersSorted = Array.from(userDirectory.values()).sort((a, b) => {
    if ((b.shopCount > 0) !== (a.shopCount > 0)) return b.shopCount > 0 ? 1 : -1;
    return a.display.localeCompare(b.display);
  });

  const selectableUsers = allUsersSorted.filter((u) => u.id !== currentUser.id);
  const dropdownOptionsHtml =
    `<option value="">Select MC player...</option>` +
    selectableUsers
      .map((u) => {
        const discordSub = u.handle && u.handle.toLowerCase() !== u.display.toLowerCase() ? ` (Discord: @${u.handle})` : "";
        const shopsPart = u.shopCount === 0 ? " — no shops" : ` — ${u.shopCount} shop${u.shopCount === 1 ? "" : "s"}`;
        return `<option value="${escapeHtml(u.id)}">${escapeHtml(u.display)}${escapeHtml(discordSub)}${escapeHtml(shopsPart)}</option>`;
      })
      .join("");

  const currentSelectVal = adminBlockUserSelect.value;
  adminBlockUserSelect.innerHTML = dropdownOptionsHtml;
  if (currentSelectVal && userDirectory.has(currentSelectVal)) {
    adminBlockUserSelect.value = currentSelectVal;
  }

  const currentGrantSelectVal = adminGrantUserSelect.value;
  adminGrantUserSelect.innerHTML = dropdownOptionsHtml;
  if (currentGrantSelectVal && userDirectory.has(currentGrantSelectVal)) {
    adminGrantUserSelect.value = currentGrantSelectVal;
  }

  const searchQ = (adminUserSearch?.value || "").trim().toLowerCase();
  syncAdminSearchUI();

  const itemsByShop = new Map();
  for (const it of allItems || []) {
    const k = String(it.shop_id);
    if (!itemsByShop.has(k)) itemsByShop.set(k, []);
    itemsByShop.get(k).push(it);
  }

  const shopMatchesQuery = (s) => {
    if (!searchQ) return true;
    if ([s.shop_name, s.mc_username, s.owner_discord, s.plot_number, s.coordinates].filter(Boolean).join(" ").toLowerCase().includes(searchQ)) {
      return true;
    }
    const shopItems = itemsByShop.get(String(s.id)) || [];
    return shopItems.some((it) => String(it.item_name || "").toLowerCase().includes(searchQ));
  };

  const railShopsBadgeEl = document.getElementById("admRailShopsCount");
  if (railShopsBadgeEl) railShopsBadgeEl.textContent = `${allShops.length}`;

  if (adminProfilesCount) {
    adminProfilesCount.textContent = `${allUsersSorted.length}`;
  }
  if (adminShopsCount) {
    adminShopsCount.textContent = `${allShops.length}`;
  }
  const admItemsCntEl = document.getElementById("admItemsTotalCount");
  if (admItemsCntEl) {
    admItemsCntEl.textContent = `${allItems.length}`;
  }
  const admBlockedCntEl = document.getElementById("admBlockedTotalCount");
  if (admBlockedCntEl) {
    admBlockedCntEl.textContent = `${blockedUsers.length}`;
  }

  // Flat Shops list (default Shops view)
  const flatShopsListEl = document.getElementById("adminFlatShopsList");
  const statusFilterVal = document.getElementById("admShopStatusFilter")?.value || "all";
  const resultCountEl = document.getElementById("admShopsResultCount");
  if (flatShopsListEl) {
    const filteredShops = allShops
      .filter((s) => {
        if (adminActiveTab === "players" && searchQ && !shopMatchesQuery(s)) return false;
        if (statusFilterVal === "open") return s.is_open !== false;
        if (statusFilterVal === "closed") return s.is_open === false;
        if (statusFilterVal === "hall") return isPublicHall(s);
        if (statusFilterVal === "issues") return getShopHealthIssues(s).length > 0;
        return true;
      })
      .sort((a, b) => {
        if (isPublicHall(a) !== isPublicHall(b)) return isPublicHall(a) ? -1 : 1;
        if ((a.is_open !== false) !== (b.is_open !== false)) return a.is_open !== false ? -1 : 1;
        return String(a.shop_name || "").localeCompare(String(b.shop_name || ""));
      });

    if (adminShopsViewMode === "flat" && resultCountEl) {
      resultCountEl.textContent = `${filteredShops.length} of ${allShops.length} shop${allShops.length === 1 ? "" : "s"}`;
    }

    if (!filteredShops.length) {
      flatShopsListEl.innerHTML = `<p class="muted" style="font-size:0.85rem;">No shops match your current search or filter.</p>`;
    } else {
      flatShopsListEl.innerHTML = filteredShops
        .map((s) => {
          const shopItems = itemsByShop.get(String(s.id)) || [];
          const safeImg = normalizeImgurUrl(s.image_url);
          const thumbHtml = safeImg
            ? `<img src="${escapeHtml(safeImg)}" alt="" loading="lazy" referrerpolicy="no-referrer" />`
            : `<svg class="ui-ico" aria-hidden="true"><use href="#ico-store" /></svg>`;
          const cleanPlot = cleanPlotNumber(s);
          const metaParts = [s.mc_username || "Owner"];
          if (cleanPlot) metaParts.push(cleanPlot);
          metaParts.push(formatDisplayCoords(s.coordinates, false));
          const issues = getShopHealthIssues(s).filter((x) => x !== "Closed");
          const issueChip = issues.length ? `<span class="adm-health-chip">${escapeHtml(issues[0])}${issues.length > 1 ? ` +${issues.length - 1}` : ""}</span>` : "";
          const hallTag = isPublicHall(s) ? `<span class="status-tag status-hall">Public Hall</span>` : "";
          const statusTag = `<span class="status-tag ${s.is_open !== false ? "status-open" : "status-closed"}"><span class="status-dot"></span>${s.is_open !== false ? "Open" : "Closed"}</span>`;
          let matchHint = "";
          if (adminActiveTab === "players" && searchQ) {
            const matchedItem = shopItems.find((it) => String(it.item_name || "").toLowerCase().includes(searchQ));
            if (matchedItem) {
              matchHint = `<span class="adm-shop-match-hint">Matches: ${escapeHtml(matchedItem.item_name)} (${escapeHtml(matchedItem.price)} ${escapeHtml(matchedItem.currency || DEFAULT_CURRENCY)})</span>`;
            }
          }
          const editingClass = selectedAdminShopId === s.id ? "is-editing" : "";
          return `
            <div class="adm-shop-row ${editingClass}">
              <div class="adm-shop-row-main">
                <div class="adm-shop-thumb" aria-hidden="true">${thumbHtml}</div>
                <div class="adm-shop-meta">
                  <div class="adm-shop-title-line">
                    <strong>${escapeHtml(s.shop_name)}</strong>
                    ${statusTag}
                    ${hallTag}
                    <span class="qty-tag" style="margin-left:0;">${shopItems.length} item${shopItems.length === 1 ? "" : "s"}</span>
                    ${issueChip}
                  </div>
                  <span class="adm-shop-sub">${escapeHtml(metaParts.join(" · "))}</span>
                  ${matchHint}
                </div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn btn-sm btn-primary" data-admin-open-stock="${escapeHtml(s.id)}">Stock</button>
                <button type="button" class="btn btn-sm btn-ghost" data-admin-edit-shop="${escapeHtml(s.id)}">Edit</button>
                <button type="button" class="btn btn-sm btn-ghost" data-admin-pin-shop="${escapeHtml(s.id)}">Pin</button>
                <button type="button" class="btn btn-sm btn-danger" data-admin-delete-shop="${escapeHtml(s.id)}">Remove</button>
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  const hideEmptyOwners = Boolean(document.getElementById("admHideEmptyOwnersCheck")?.checked);
  const ownerFilterQ = adminActiveTab === "players" ? searchQ : "";
  const playerDirectMatches = ownerFilterQ
    ? allUsersSorted.filter((u) =>
        [u.display, u.mcName, u.handle, u.id].filter(Boolean).join(" ").toLowerCase().includes(ownerFilterQ)
      )
    : [];

  const filteredUsers = allUsersSorted
    .filter((u) => {
      if (!ownerFilterQ && hideEmptyOwners && u.shopCount === 0) return false;
      if (statusFilterVal !== "all") {
        const hasMatchingShop = u.shops.some((s) => {
          if (statusFilterVal === "open") return s.is_open !== false;
          if (statusFilterVal === "closed") return s.is_open === false;
          if (statusFilterVal === "hall") return isPublicHall(s);
          if (statusFilterVal === "issues") return getShopHealthIssues(s).length > 0;
          return true;
        });
        if (!hasMatchingShop) return false;
      }
      if (!ownerFilterQ) return true;
      if (playerDirectMatches.length > 0) {
        return [u.display, u.mcName, u.handle, u.id].filter(Boolean).join(" ").toLowerCase().includes(ownerFilterQ);
      }
      return u.shops.some(shopMatchesQuery);
    })
    .map((u) => {
      if (!ownerFilterQ || playerDirectMatches.length > 0) return u;
      return {
        ...u,
        shops: u.shops.filter(shopMatchesQuery),
        _filteredByShop: true
      };
    });

  if (adminShopsViewMode === "owners" && resultCountEl) {
    resultCountEl.textContent = `${filteredUsers.length} of ${allUsersSorted.length} owner${allUsersSorted.length === 1 ? "" : "s"}`;
  }

  if (adminAllUsersList) {
    if (!filteredUsers.length) {
      adminAllUsersList.innerHTML = `<p class="muted" style="font-size:0.85rem;">No owners or shops match your search.</p>`;
    } else {
      adminAllUsersList.innerHTML = filteredUsers
        .map((u) => {
          const isSelf = String(u.id).toLowerCase() === String(currentUser.id).toLowerCase();
          const granted = isUserGrantedAdminById(u.id);
          const blocked = isUserBlockedById(u.id);

          const matchedShopDirectly =
            Boolean(ownerFilterQ) &&
            (Boolean(u._filteredByShop) || u.shops.some(shopMatchesQuery));
          const isExpanded = expandedAdminPlayerIds.has(u.id) || Boolean(matchedShopDirectly);

          const subParts = [];
          if (!u.mcName) subParts.push("No MC IGN set");
          if (u.handle) {
            subParts.push(u.isException ? `Login: ${u.handle}` : `Discord: @${u.handle}`);
          }
          subParts.push(`${u.shopCount} shop${u.shopCount === 1 ? "" : "s"}`);

          const badges = [
            u.isPrimaryAdmin ? `<span class="status-tag status-open">Primary Admin</span>` : "",
            !u.isPrimaryAdmin && granted ? `<span class="status-tag status-open">Admin</span>` : "",
            u.isException ? `<span class="status-tag status-hall">Exception</span>` : "",
            blocked ? `<span class="status-tag status-closed">Blocked</span>` : ""
          ]
            .filter(Boolean)
            .join(" ");

          const actionsHtml = isSelf
            ? `<span class="status-tag status-open">Current session</span>`
            : `
              <button type="button" class="btn btn-sm ${granted ? "btn-danger" : "btn-ghost"}" data-dir-toggle-grant="${escapeHtml(u.id)}" data-dir-user-name="${escapeHtml(u.display)}">
                ${granted ? "Revoke Admin" : "Make Admin"}
              </button>
              <button type="button" class="btn btn-sm btn-ghost" data-dir-toggle-block="${escapeHtml(u.id)}" data-dir-user-name="${escapeHtml(u.display)}">
                ${blocked ? "Unblock" : "Block"}
              </button>
            `;

          let drawerHtml = "";
          if (isExpanded) {
            if (!u.shops.length) {
              drawerHtml = `
                <div class="admin-player-shops-drawer">
                  <span class="muted" style="font-size:0.82rem;">This player has not created any shops yet.</span>
                </div>
              `;
            } else {
              const shopsRowsHtml = u.shops
                .map((s) => {
                  const cleanPlot = cleanPlotNumber(s);
                  const plotPart = cleanPlot ? ` · ${cleanPlot}` : "";
                  const itemCount = (itemsByShop.get(String(s.id)) || []).length;
                  const editingClass = selectedAdminShopId === s.id ? "is-editing" : "";
                  const hallTag = isPublicHall(s) ? ` <span class="status-tag status-hall">Public Hall</span>` : "";
                  return `
                    <div class="admin-nested-shop-row ${editingClass}">
                      <div class="admin-nested-shop-meta">
                        <strong>${escapeHtml(s.shop_name)} <span class="qty-tag">${itemCount} item${itemCount === 1 ? "" : "s"}</span>${hallTag}</strong>
                        <span>${escapeHtml(s.mc_username)}${escapeHtml(plotPart)} · ${escapeHtml(formatDisplayCoords(s.coordinates, false))}</span>
                      </div>
                      <div class="admin-row-actions">
                        <button type="button" class="btn btn-sm btn-primary" data-admin-open-stock="${escapeHtml(s.id)}">Stock</button>
                        <button type="button" class="btn btn-sm btn-ghost" data-admin-edit-shop="${escapeHtml(s.id)}">Edit</button>
                        <button type="button" class="btn btn-sm btn-ghost" data-admin-pin-shop="${escapeHtml(s.id)}">Pin</button>
                        <button type="button" class="btn btn-sm btn-danger" data-admin-delete-shop="${escapeHtml(s.id)}">Remove</button>
                      </div>
                    </div>
                  `;
                })
                .join("");
              drawerHtml = `<div class="admin-player-shops-drawer">${shopsRowsHtml}</div>`;
            }
          }

          return `
            <div class="admin-player-card ${isExpanded ? "is-expanded" : ""}">
              <div class="admin-player-header" data-toggle-admin-player="${escapeHtml(u.id)}" title="Click to view ${escapeHtml(u.display)}'s shops">
                <div class="admin-player-left">
                  <svg class="ui-ico admin-player-chevron" aria-hidden="true"><use href="#ico-chevron-right" /></svg>
                  <div class="admin-row-meta">
                    <strong>${escapeHtml(u.display)} ${badges}</strong>
                    <span>${escapeHtml(subParts.join(" · "))}</span>
                  </div>
                </div>
                <div class="admin-row-actions">
                  ${actionsHtml}
                </div>
              </div>
              ${drawerHtml}
            </div>
          `;
        })
        .join("");
    }
  }

  const accessQ = adminActiveTab === "access" ? searchQ : "";
  const selfUid = String(currentUser.id || "").toLowerCase();
  const mergedExc = getAllExceptionAccountsMerged();

  const admCntEl = document.getElementById("admAccessAdminsCount");
  const excCntEl = document.getElementById("admAccessExcCount");
  const blkCntEl = document.getElementById("admAccessBlockedCount");
  if (admCntEl) admCntEl.textContent = `${grantedAdmins.length}`;
  if (excCntEl) excCntEl.textContent = `${mergedExc.length}`;
  if (blkCntEl) blkCntEl.textContent = `${blockedUsers.length}`;

  const visibleAdmins = accessQ
    ? grantedAdmins.filter((a) => {
        const entry = userDirectory.get(a.user_id);
        return [entry?.display, entry?.handle, a.discord_username, a.user_id].filter(Boolean).join(" ").toLowerCase().includes(accessQ);
      })
    : grantedAdmins;

  if (!visibleAdmins.length) {
    adminUsersList.innerHTML = accessQ
      ? `<p class="muted" style="font-size:0.82rem;">No admins match "${escapeHtml(accessQ)}".</p>`
      : `<p class="muted" style="font-size:0.82rem;">Primary admin: <code>the.acidic</code>. No extra granted admins.</p>`;
  } else {
    adminUsersList.innerHTML = visibleAdmins
      .map((a) => {
        const entry = userDirectory.get(a.user_id);
        const label = entry?.display || a.discord_username || a.user_id;
        const isSelfRow = String(a.user_id || "").toLowerCase() === selfUid;
        return `
          <div class="admin-row">
            <div class="admin-row-meta">
              <strong>${escapeHtml(label)} <span class="status-tag status-open">Admin</span></strong>
              <span><button type="button" class="adm-uuid-chip" data-copy="${escapeHtml(a.user_id)}" title="Click to copy UUID: ${escapeHtml(a.user_id)}">${escapeHtml(a.user_id)}</button></span>
            </div>
            <div class="admin-row-actions">
              ${isSelfRow
                ? `<span class="status-tag status-open">Current session</span>`
                : `<button type="button" class="btn btn-sm btn-danger" data-revoke-admin="${escapeHtml(a.user_id)}">Revoke</button>`}
            </div>
          </div>
        `;
      })
      .join("");
  }

  const visibleBlocked = accessQ
    ? blockedUsers.filter((b) => {
        const entry = userDirectory.get(b.user_id);
        return [entry?.display, b.discord_username, b.reason, b.user_id].filter(Boolean).join(" ").toLowerCase().includes(accessQ);
      })
    : blockedUsers;

  if (!visibleBlocked.length) {
    adminBlockedList.innerHTML = accessQ
      ? `<p class="muted" style="font-size:0.82rem;">No blocked players match "${escapeHtml(accessQ)}".</p>`
      : `<p class="muted" style="font-size:0.82rem;">No blocked players.</p>`;
  } else {
    adminBlockedList.innerHTML = visibleBlocked
      .map((b) => {
        const entry = userDirectory.get(b.user_id);
        const label = entry?.display || b.discord_username || b.user_id;
        const reasonPart = b.reason ? ` · ${escapeHtml(b.reason)}` : "";
        return `
          <div class="admin-row">
            <div class="admin-row-meta">
              <strong>${escapeHtml(label)}</strong>
              <span><button type="button" class="adm-uuid-chip" data-copy="${escapeHtml(b.user_id)}" title="Click to copy UUID: ${escapeHtml(b.user_id)}">${escapeHtml(b.user_id)}</button>${reasonPart}</span>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="btn btn-sm btn-ghost" data-unblock-user="${escapeHtml(b.user_id)}">Unblock</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const excListEl = document.getElementById("adminExceptionAccountsList");
  if (excListEl) {
    const visibleExc = accessQ
      ? mergedExc.filter((acc) => [acc.username, acc.mc_username, acc.id].filter(Boolean).join(" ").toLowerCase().includes(accessQ))
      : mergedExc;
    if (!visibleExc.length) {
      excListEl.innerHTML = accessQ
        ? `<p class="muted" style="font-size:0.82rem;">No exception accounts match "${escapeHtml(accessQ)}".</p>`
        : `<p class="muted" style="font-size:0.82rem;">No exception accounts created yet.</p>`;
    } else {
      excListEl.innerHTML = visibleExc
        .map((acc) => {
          const isSelfRow = String(acc.id || "").toLowerCase() === selfUid;
          return `
          <div class="admin-row">
            <div class="admin-row-meta">
              <strong>${escapeHtml(acc.username)} <span class="status-tag status-hall">Exception</span></strong>
              <span>IGN: ${escapeHtml(acc.mc_username || acc.username)} · <button type="button" class="adm-uuid-chip" data-copy="${escapeHtml(acc.id)}" title="Click to copy UUID: ${escapeHtml(acc.id)}">${escapeHtml(acc.id)}</button></span>
            </div>
            <div class="admin-row-actions">
              <button type="button" class="btn btn-sm btn-ghost" data-reset-exc-id="${escapeHtml(acc.id)}" data-reset-exc-user="${escapeHtml(acc.username)}">Change Password</button>
              ${isSelfRow
                ? `<span class="status-tag status-open">Current session</span>`
                : `<button type="button" class="btn btn-sm btn-danger" data-delete-exc-id="${escapeHtml(acc.id)}" data-delete-exc-user="${escapeHtml(acc.username)}">Delete</button>`}
            </div>
          </div>
        `;
        })
        .join("");
    }
  }

  renderAdminTextureMonitor();
  renderAdminStaffQueue();

  if (selectedAdminShopId) {
    const activeShop = allShops.find((s) => String(s.id) === String(selectedAdminShopId));
    if (activeShop) {
      const currentlyEditingItemId = document.getElementById("adminEditItemId")?.value || "";
      renderAdminShopStockList(activeShop.id);
      if (!currentlyEditingItemId) {
        renderAdminShopLivePreview();
      }
    } else {
      selectedAdminShopId = null;
      setAdminEditorModalOpen(false);
    }
  }
}



function renderAdminShopLivePreview() {
  const thumbEl = document.getElementById("adminCoverThumbPreview");
  const shopIdVal = document.getElementById("adminEditShopId")?.value;
  if (!shopIdVal) return;

  const nextName = (document.getElementById("adminInputShopName")?.value || "").trim() || "Untitled Shop";
  const nextIsOpen = Boolean(document.getElementById("adminInputIsOpen")?.checked);
  const nextIsHall = Boolean(document.getElementById("adminInputIsPublicHall")?.checked);
  const rawImg = (document.getElementById("adminInputImageUrl")?.value || "").trim();
  const safeImg = normalizeImgurUrl(rawImg);

  if (adminEditShopHeading) adminEditShopHeading.textContent = nextName;
  const statusBadgeEl = document.getElementById("adminEditShopStatusBadge");
  if (statusBadgeEl) {
    statusBadgeEl.className = `status-tag ${nextIsOpen ? "status-open" : "status-closed"}`;
    statusBadgeEl.innerHTML = `<span class="status-dot"></span>${nextIsOpen ? "Open" : "Closed"}`;
  }
  const hallBadgeEl = document.getElementById("adminEditShopHallBadge");
  if (hallBadgeEl) hallBadgeEl.classList.toggle("hidden", !nextIsHall);

  if (thumbEl) {
    if (safeImg) {
      thumbEl.innerHTML = `<img src="${escapeHtml(safeImg)}" alt="" referrerpolicy="no-referrer" />`;
    } else {
      thumbEl.innerHTML = `<svg class="ui-ico" aria-hidden="true"><use href="#ico-store" /></svg>`;
    }
  }
}

function getAdminSelectedItemIds() {
  const listEl = document.getElementById("adminShopItemsList");
  if (!listEl) return [];
  return Array.from(listEl.querySelectorAll(".admin-item-select-check:checked"))
    .map((cb) => cb.dataset.adminItemSelectId)
    .filter(Boolean);
}

function syncAdminBulkSelectionState() {
  const listEl = document.getElementById("adminShopItemsList");
  const bulkBar = document.getElementById("adminBulkManageBar");
  const selectAllEl = document.getElementById("adminSelectAllItemsCheck");
  const countEl = document.getElementById("adminSelectedItemsCount");
  const delBtn = document.getElementById("adminBulkDeleteItemsBtn");
  if (!listEl || !bulkBar) return;

  const allChecks = Array.from(listEl.querySelectorAll(".admin-item-select-check"));
  const checkedCount = allChecks.filter((c) => c.checked).length;
  if (countEl) countEl.textContent = `${checkedCount}`;
  if (delBtn) delBtn.disabled = checkedCount === 0;
  if (selectAllEl) {
    selectAllEl.checked = allChecks.length > 0 && checkedCount === allChecks.length;
    selectAllEl.indeterminate = checkedCount > 0 && checkedCount < allChecks.length;
  }
}

function resetAdminItemForm(keepSettings = false) {
  const formEl = document.getElementById("adminItemForm");
  const editIdEl = document.getElementById("adminEditItemId");
  const catEl = document.getElementById("adminInputItemCategory");
  const qtyEl = document.getElementById("adminInputItemQty");
  const priceEl = document.getElementById("adminInputItemPrice");
  const curTypeEl = document.getElementById("adminInputItemCurrencyType");
  const curCustomEl = document.getElementById("adminInputItemCurrencyCustom");
  const customRowEl = document.getElementById("adminCustomCurrencyRow");
  const stockEl = document.getElementById("adminInputItemStock");
  const notesEl = document.getElementById("adminInputItemNotes");
  const headingEl = document.getElementById("adminItemFormHeading");
  const saveBtnEl = document.getElementById("adminSaveItemBtn");
  const cancelBtnEl = document.getElementById("adminCancelEditItemBtn");
  const keepLblEl = document.getElementById("adminKeepSettingsLabel");
  if (!formEl) return;

  const savedCat = catEl?.value || "Other";
  const savedQty = qtyEl?.value || "1";
  const savedCurType = curTypeEl?.value || DEFAULT_CURRENCY;
  const savedCurCustom = curCustomEl?.value || "";
  const savedStock = stockEl?.value || "in_stock";

  formEl.reset();
  if (editIdEl) editIdEl.value = "";

  if (keepSettings) {
    if (catEl) catEl.value = savedCat;
    if (qtyEl) qtyEl.value = savedQty || 1;
    if (curTypeEl) curTypeEl.value = savedCurType;
    if (curCustomEl) curCustomEl.value = savedCurCustom;
    if (stockEl) stockEl.value = savedStock;
    const isOther = curTypeEl?.value === "other";
    if (customRowEl) customRowEl.classList.toggle("hidden", !isOther);
    if (curCustomEl) curCustomEl.required = isOther;
  } else {
    if (qtyEl) qtyEl.value = 1;
    setAdminCurrencyFormValue(DEFAULT_CURRENCY);
  }

  const adminCustomIconEl = document.getElementById("adminInputItemCustomIcon");
  const adminIconPrevEl = document.getElementById("adminInputItemIconPreview");
  if (adminCustomIconEl) adminCustomIconEl.value = "";
  updateItemIconPreview(document.getElementById("adminInputItemName"), adminCustomIconEl, adminIconPrevEl, catEl);

  if (headingEl) headingEl.textContent = "Add Item";
  if (saveBtnEl) saveBtnEl.textContent = "Publish & Next";
  if (keepLblEl) keepLblEl.classList.remove("hidden");
  if (cancelBtnEl) cancelBtnEl.classList.add("hidden");
  if (priceEl) priceEl.placeholder = "4";
  if (notesEl) notesEl.placeholder = "Optional details...";
}

function renderAdminShopStockList(shopId) {
  const listEl = document.getElementById("adminShopItemsList");
  const bulkBar = document.getElementById("adminBulkManageBar");
  const selectAllEl = document.getElementById("adminSelectAllItemsCheck");
  const countEl = document.getElementById("adminSelectedItemsCount");
  const delBtn = document.getElementById("adminBulkDeleteItemsBtn");
  const tabCountEl = document.getElementById("adminEditorStockCount");
  if (!listEl) return;

  const allShopItems = allItems.filter((i) => String(i.shop_id) === String(shopId));
  if (tabCountEl) tabCountEl.textContent = `${allShopItems.length}`;

  const stockFilterQ = (document.getElementById("adminStockSearchInput")?.value || "").trim().toLowerCase();
  const items = stockFilterQ
    ? allShopItems.filter((it) =>
        [it.item_name, it.category, it.notes].filter(Boolean).join(" ").toLowerCase().includes(stockFilterQ)
      )
    : allShopItems;

  if (!items.length) {
    if (bulkBar) bulkBar.classList.add("hidden");
    listEl.innerHTML = stockFilterQ
      ? `<p class="muted" style="font-size:0.85rem;">No items in this shop match "${escapeHtml(stockFilterQ)}".</p>`
      : `<p class="muted" style="font-size:0.85rem;">No items in this shop yet. Click <strong>Add Item</strong> or <strong>Bulk Paste</strong> above.</p>`;
    return;
  }

  if (bulkBar) bulkBar.classList.remove("hidden");
  if (selectAllEl) {
    selectAllEl.checked = false;
    selectAllEl.indeterminate = false;
  }
  if (countEl) countEl.textContent = "0";
  if (delBtn) delBtn.disabled = true;

  listEl.innerHTML = items
    .map(
      (item) => `
      <div class="manage-item-row" data-admin-item-row-id="${escapeHtml(item.id)}">
        <div class="manage-item-left">
          <input
            type="checkbox"
            class="item-select-check admin-item-select-check"
            data-admin-item-select-id="${escapeHtml(item.id)}"
            aria-label="Select ${escapeHtml(item.item_name)}"
          />
          ${externalItemIconHtml(item.item_name, "item-row-icon", item.category, getItemCustomIcon(item), true)}
          <div class="manage-item-info">
            <div class="manage-item-title-line">
              <strong class="manage-item-title" title="${escapeHtml(item.item_name)}">${escapeHtml(item.item_name)}</strong>
              <span class="manage-item-summary">x${escapeHtml(item.quantity)} &middot; <b>${escapeHtml(item.price)} ${escapeHtml(item.currency || DEFAULT_CURRENCY)}</b></span>
            </div>
            <div class="manage-item-meta-line">
              <span>${escapeHtml(item.category)}</span>
              <span class="status-tag status-${escapeHtml(item.stock_status)}"><span class="status-dot"></span>${stockLabel(item.stock_status)}</span>
            </div>
          </div>
        </div>
        <div class="manage-item-actions">
          <div class="inline-fields-editor" title="Edit quantity, price, or currency and press Enter or leave box to save">
            <span class="inline-field-cell">
              <span class="inline-field-caption">Qty</span>
              <input
                type="number"
                class="inline-qty-input"
                data-admin-inline-qty-id="${escapeHtml(item.id)}"
                value="${escapeHtml(item.quantity)}"
                min="1"
                max="9999"
                aria-label="Quantity for ${escapeHtml(item.item_name)}"
              />
            </span>
            <span class="inline-field-cell">
              <span class="inline-field-caption">Price</span>
              <input
                type="number"
                class="inline-price-input"
                data-admin-inline-price-id="${escapeHtml(item.id)}"
                value="${escapeHtml(item.price)}"
                min="0"
                step="any"
                aria-label="Price for ${escapeHtml(item.item_name)}"
              />
            </span>
            <span class="inline-field-cell">
              <span class="inline-field-caption">Cur</span>
              <input
                type="text"
                class="inline-currency-input"
                data-admin-inline-currency-id="${escapeHtml(item.id)}"
                value="${escapeHtml(item.currency || DEFAULT_CURRENCY)}"
                maxlength="25"
                aria-label="Currency for ${escapeHtml(item.item_name)}"
              />
            </span>
            <span class="inline-fields-badge" data-admin-inline-status-id="${escapeHtml(item.id)}"></span>
          </div>
          <div class="manage-item-btns">
            <button type="button" class="btn btn-sm btn-ghost set-icon-badge-btn hidden" data-admin-set-icon-item="${escapeHtml(item.id)}" title="This item defaulted to a letter badge — pick a vanilla icon for it">Set Icon</button>
            <button type="button" class="btn btn-sm btn-ghost" data-admin-copy-item="${escapeHtml(item.id)}" title="Duplicate item settings and rename">Copy</button>
            <button type="button" class="btn btn-sm btn-ghost" data-admin-cycle-stock="${escapeHtml(item.id)}" title="Cycle stock status">Stock</button>
            <button type="button" class="btn btn-sm btn-ghost" data-admin-edit-item="${escapeHtml(item.id)}">Edit</button>
            <button type="button" class="btn btn-sm btn-danger" data-admin-delete-item="${escapeHtml(item.id)}">Delete</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function setAdminEditorModalOpen(isOpen) {
  const dlg = document.getElementById("adminEditorDialog");
  if (!dlg) return;
  if (isOpen) {
    if (!dlg.open) {
    dlg.showModal();
    SummitMotion.animateDialog(dlg);
  }
    const bodyEl = dlg.querySelector(".admin-modal-body");
    if (bodyEl) bodyEl.scrollTop = 0;
  } else {
    if (dlg.open) dlg.close();
  }
}

function openAdminShopEditor(shopId, opts = true) {
  const options = typeof opts === "object" && opts !== null ? opts : { focusForm: Boolean(opts), tab: "stock" };
  const targetTab = options.tab === "settings" ? "settings" : "stock";
  const focusForm = options.focusForm !== false;
  const shop = allShops.find((s) => String(s.id) === String(shopId));
  if (!shop) return;
  selectedAdminShopId = shop.id;

  if (focusForm) {
    setAdminEditorModalOpen(true);
  }

  adminEditShopHeading.textContent = shop.shop_name;
  const subEl = document.getElementById("adminEditShopSub");
  if (subEl) {
    const cleanPlot = cleanPlotNumber(shop);
    const parts = [shop.mc_username || shop.owner_discord || shop.owner_id || "Player"];
    if (cleanPlot) parts.push(cleanPlot);
    parts.push(formatDisplayCoords(shop.coordinates, true));
    subEl.textContent = parts.join(" · ");
  }
  adminEditShopId.value = shop.id;
  adminInputShopName.value = shop.shop_name || "";
  adminInputMcUsername.value = shop.mc_username || "";
  const parsedAdminCoords = parseCoordsXYZ(shop.coordinates);
  adminInputCoordX.value = parsedAdminCoords.x;
  adminInputCoordY.value = parsedAdminCoords.y;
  adminInputCoordZ.value = parsedAdminCoords.z;
  adminInputPlotNumber.value = shop.plot_number || "";
  adminInputImageUrl.value = shop.image_url || "";
  adminInputDescription.value = shop.description || "";
  adminInputIsOpen.checked = shop.is_open !== false;
  const adminPublicHallEl = document.getElementById("adminInputIsPublicHall");
  if (adminPublicHallEl) adminPublicHallEl.checked = isPublicHall(shop);

  const adminCoOwnersListEl = document.getElementById("adminCoOwnersList");
  if (adminCoOwnersListEl) {
    renderShopOwnersListUI(shop, adminCoOwnersListEl, true);
  }
  const adminOwnerSearchEl = document.getElementById("adminOwnerSearchInput");
  const adminTargetIdEl = document.getElementById("adminSelectedTargetUserId");
  const adminTargetLblEl = document.getElementById("adminSelectedTargetUserLabel");
  if (adminOwnerSearchEl) adminOwnerSearchEl.value = "";
  if (adminTargetIdEl) adminTargetIdEl.value = "";
  if (adminTargetLblEl) adminTargetLblEl.value = "";

  const pinTextEl = document.getElementById("adminPinText");
  const clearPinBtnEl = document.getElementById("adminClearPinBtn");
  if (pinTextEl) {
    pinTextEl.textContent = hasMapPin(shop)
      ? "Pin is active on the 3D Spawn Map."
      : "No pin placed yet — drop one so players can find this shop visually.";
  }
  if (clearPinBtnEl) {
    clearPinBtnEl.classList.toggle("hidden", !hasMapPin(shop));
  }

  const stockSearchEl = document.getElementById("adminStockSearchInput");
  if (focusForm && stockSearchEl) stockSearchEl.value = "";

  renderAdminShopLivePreview();
  resetAdminItemForm(false);
  if (focusForm) {
    setAdminStockComposerMode(null);
    setAdminEditorTab(targetTab);
  }
  renderAdminShopStockList(shop.id);

  if (options.editItemId) {
    loadAdminItemIntoEditor(options.editItemId);
  }

  requestAnimationFrame(() => {
    const bodyEl = document.querySelector("#adminEditorDialog .adm-editor-body");
    if (bodyEl && focusForm) bodyEl.scrollTop = 0;
  });
}

function loadAdminItemIntoEditor(itemId, customIconOverride = null, focusCustomIcon = false) {
  const item = allItems.find((it) => String(it.id) === String(itemId));
  if (!item) return false;
  if (adminEditItemIdEl) adminEditItemIdEl.value = item.id;
  if (adminItemNameEl) adminItemNameEl.value = item.item_name || "";
  if (adminItemCatEl) adminItemCatEl.value = item.category || "Other";
  if (adminInputItemQtyEl) adminInputItemQtyEl.value = item.quantity ?? 1;
  if (adminInputItemPriceEl) adminInputItemPriceEl.value = item.price ?? 0;
  setAdminCurrencyFormValue(item.currency || DEFAULT_CURRENCY);
  const stockSel = document.getElementById("adminInputItemStock");
  if (stockSel) stockSel.value = item.stock_status || "in_stock";
  if (adminInputItemNotesEl) adminInputItemNotesEl.value = item.notes || "";
  const adminCustomIconEl = document.getElementById("adminInputItemCustomIcon");
  const adminIconPrevEl = document.getElementById("adminInputItemIconPreview");
  const chosenIcon = customIconOverride !== null ? customIconOverride : getItemCustomIcon(item);
  if (adminCustomIconEl) adminCustomIconEl.value = chosenIcon;
  updateItemIconPreview(adminItemNameEl, adminCustomIconEl, adminIconPrevEl, adminItemCatEl);
  setAdminEditorTab("stock");
  setAdminStockComposerMode("single");
  const headingEl = document.getElementById("adminItemFormHeading");
  const saveBtnEl = document.getElementById("adminSaveItemBtn");
  const cancelBtnEl = document.getElementById("adminCancelEditItemBtn");
  const keepLblEl = document.getElementById("adminKeepSettingsLabel");
  if (headingEl) headingEl.textContent = "Edit Item";
  if (saveBtnEl) saveBtnEl.textContent = "Update Item";
  if (keepLblEl) keepLblEl.classList.add("hidden");
  if (cancelBtnEl) cancelBtnEl.classList.remove("hidden");
  const bodyEl = document.querySelector("#adminEditorDialog .adm-editor-body");
  if (bodyEl) bodyEl.scrollTop = 0;
  if (focusCustomIcon) {
    setTimeout(() => {
      adminCustomIconEl?.focus();
      adminCustomIconEl?.select();
    }, 100);
  } else {
    adminItemNameEl?.focus();
  }
  return true;
}

function openAdminItemEditor(itemId, customIconOverride = null, focusCustomIcon = false) {
  if (!isAdmin()) return;
  const targetItem = allItems.find((it) => String(it.id) === String(itemId));
  if (!targetItem?.shop_id) {
    showToast("Could not find the shop for this item.");
    return;
  }
  openAdminShopEditor(targetItem.shop_id, { tab: "stock", focusForm: true });
  loadAdminItemIntoEditor(targetItem.id, customIconOverride, focusCustomIcon);
}

async function setUserBlocked(userId, block, labelName = "") {
  if (!sb || !isAdmin() || !userId) return;
  if (userId === currentUser.id) {
    return showToast("You cannot block your own admin account.");
  }

  if (block) {
    const reason = adminBlockReasonInput.value.trim();
    const { error } = await sb.from("blocked_users").upsert({
      user_id: userId,
      discord_username: labelName || null,
      reason: reason || null
    });
    if (error) return showToast("Failed to block user: " + error.message);
    adminBlockReasonInput.value = "";
    adminBlockUserIdInput.value = "";
    showToast("User blocked from adding shops.");
  } else {
    const { error } = await sb.from("blocked_users").delete().eq("user_id", userId);
    if (error) return showToast("Failed to unblock user: " + error.message);
    showToast("User unblocked.");
  }

  await loadData();
}

async function setUserAdmin(userId, makeAdmin, labelName = "") {
  if (!sb || !isAdmin() || !userId) return;
  if (userId === currentUser.id && !makeAdmin) {
    return showToast("You cannot revoke your own active admin session.");
  }

  if (makeAdmin) {
    const customLabel = adminGrantLabelInput.value.trim();
    const rowData = {
      user_id: userId,
      discord_username: customLabel || labelName || null,
      granted_by: getDiscordHandles()[0] || currentUser.id
    };
    let { error } = await sb.from("admin_users").upsert(rowData, { onConflict: "user_id" });
    if (error) {
      const ins = await sb.from("admin_users").insert(rowData);
      error = ins.error;
    }
    if (error) return showToast("Failed to grant admin: " + error.message);
    adminGrantLabelInput.value = "";
    adminGrantUserIdInput.value = "";
    showToast("User granted admin access!");
  } else {
    const { error } = await sb.from("admin_users").delete().eq("user_id", userId);
    if (error) return showToast("Failed to revoke admin: " + error.message);
    showToast("Admin access revoked.");
  }

  await loadData();
}

const adminGrantSearchInput = document.getElementById("adminGrantSearchInput");
const adminGrantSearchResults = document.getElementById("adminGrantSearchResults");
const adminBlockSearchInput = document.getElementById("adminBlockSearchInput");
const adminBlockSearchResults = document.getElementById("adminBlockSearchResults");

function renderAdminUserSearchPicker(inputEl, resultsEl, idInputEl, selectEl, labelInputEl = null) {
  if (!inputEl || !resultsEl) return;
  const q = inputEl.value.trim().toLowerCase();
  if (!q) {
    resultsEl.innerHTML = "";
    resultsEl.classList.add("hidden");
    return;
  }

  const allOpts = Array.from(selectEl?.options || []).filter((o) => o.value);
  const matches = allOpts.filter((o) => {
    const txt = (o.textContent || "").toLowerCase();
    const uid = (o.value || "").toLowerCase();
    return txt.includes(q) || uid.includes(q);
  });

  if (!matches.length) {
    resultsEl.innerHTML = `<div class="adm-picker-empty">No matching players</div>`;
    resultsEl.classList.remove("hidden");
    return;
  }

  resultsEl.innerHTML = matches
    .slice(0, 6)
    .map(
      (o) => `<button type="button" class="adm-picker-item" data-pick-uid="${escapeHtml(o.value)}" data-pick-label="${escapeHtml(o.textContent || "")}">
        <strong>${escapeHtml((o.textContent || "").split(" — ")[0])}</strong>
        <span>${escapeHtml(o.value.slice(0, 8))}...</span>
      </button>`
    )
    .join("");
  resultsEl.classList.remove("hidden");
}

if (adminGrantSearchInput && adminGrantSearchResults) {
  adminGrantSearchInput.addEventListener("input", () => {
    renderAdminUserSearchPicker(
      adminGrantSearchInput,
      adminGrantSearchResults,
      adminGrantUserIdInput,
      adminGrantUserSelect,
      adminGrantLabelInput
    );
  });
  adminGrantSearchInput.addEventListener("focus", () => {
    renderAdminUserSearchPicker(
      adminGrantSearchInput,
      adminGrantSearchResults,
      adminGrantUserIdInput,
      adminGrantUserSelect,
      adminGrantLabelInput
    );
  });
  adminGrantSearchInput.addEventListener("blur", () => {
    setTimeout(() => adminGrantSearchResults.classList.add("hidden"), 130);
  });
  adminGrantSearchResults.addEventListener("mousedown", (e) => {
    const item = e.target.closest("[data-pick-uid]");
    if (!item) return;
    e.preventDefault();
    const uid = item.dataset.pickUid;
    const fullText = item.dataset.pickLabel || "";
    const shortName = fullText.split(" — ")[0].trim();
    adminGrantUserIdInput.value = uid;
    adminGrantUserSelect.value = uid;
    adminGrantSearchInput.value = shortName;
    if (adminGrantLabelInput && !adminGrantLabelInput.value) {
      adminGrantLabelInput.value = shortName;
    }
    adminGrantSearchResults.classList.add("hidden");
  });
}

if (adminBlockSearchInput && adminBlockSearchResults) {
  adminBlockSearchInput.addEventListener("input", () => {
    renderAdminUserSearchPicker(
      adminBlockSearchInput,
      adminBlockSearchResults,
      adminBlockUserIdInput,
      adminBlockUserSelect,
      null
    );
  });
  adminBlockSearchInput.addEventListener("focus", () => {
    renderAdminUserSearchPicker(
      adminBlockSearchInput,
      adminBlockSearchResults,
      adminBlockUserIdInput,
      adminBlockUserSelect,
      null
    );
  });
  adminBlockSearchInput.addEventListener("blur", () => {
    setTimeout(() => adminBlockSearchResults.classList.add("hidden"), 130);
  });
  adminBlockSearchResults.addEventListener("mousedown", (e) => {
    const item = e.target.closest("[data-pick-uid]");
    if (!item) return;
    e.preventDefault();
    const uid = item.dataset.pickUid;
    const fullText = item.dataset.pickLabel || "";
    const shortName = fullText.split(" — ")[0].trim();
    adminBlockUserIdInput.value = uid;
    adminBlockUserSelect.value = uid;
    adminBlockSearchInput.value = shortName;
    adminBlockSearchResults.classList.add("hidden");
  });
}

adminGrantUserSelect.addEventListener("change", () => {
  if (adminGrantUserSelect.value) {
    adminGrantUserIdInput.value = adminGrantUserSelect.value;
    if (!adminGrantLabelInput.value) {
      adminGrantLabelInput.value = adminGrantUserSelect.options[adminGrantUserSelect.selectedIndex]?.text || "";
    }
  }
});

adminGrantForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const targetId = (adminGrantUserIdInput.value || adminGrantUserSelect.value || "").trim();
  if (!targetId) return showToast("Select a player or enter a User UUID.");
  await setUserAdmin(targetId, true, adminGrantLabelInput.value.trim());
});

adminUsersList.addEventListener("click", async (e) => {
  const revokeUid = e.target.dataset.revokeAdmin;
  if (!revokeUid) return;
  await setUserAdmin(revokeUid, false);
});

[inputShopName, inputMcUsername, inputCoordX, inputCoordY, inputCoordZ, inputPlotNumber, inputImageUrl, inputDescription].forEach((el) => {
  el.addEventListener("input", () => {
    if (el === inputImageUrl && !editShopId.value) {
      const currentVal = String(inputImageUrl.value || "").trim();
      for (const sessUrl of Array.from(pendingSessionUploadedUrls)) {
        if (sessUrl !== currentVal && !isUrlSavedInAnyShop(sessUrl)) {
          pendingSessionUploadedUrls.delete(sessUrl);
          deleteShopImageFromStorage(sessUrl);
        }
      }
    }
    saveNewShopDraft();
    renderShopPreview();
  });
});
inputIsOpen.addEventListener("change", () => {
  saveNewShopDraft();
  renderShopPreview();
});
if (inputIsPublicHall) {
  inputIsPublicHall.addEventListener("change", () => {
    saveNewShopDraft();
    renderShopPreview();
  });
}

inputItemCurrencyType.addEventListener("change", updateCurrencyUI);

adminBlockUserSelect.addEventListener("change", () => {
  if (adminBlockUserSelect.value) {
    adminBlockUserIdInput.value = adminBlockUserSelect.value;
  }
});

adminBlockForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const targetId = (adminBlockUserIdInput.value || adminBlockUserSelect.value || "").trim();
  if (!targetId) return showToast("Select a player or enter a User UUID.");
  const selectedText =
    adminBlockUserSelect.value === targetId
      ? adminBlockUserSelect.options[adminBlockUserSelect.selectedIndex]?.text || ""
      : "";
  await setUserBlocked(targetId, true, selectedText);
});

adminBlockedList.addEventListener("click", async (e) => {
  const unblockId = e.target.dataset.unblockUser;
  if (!unblockId) return;
  await setUserBlocked(unblockId, false);
});


if (adminUserSearch) {
  adminUserSearch.addEventListener("input", renderAdminPage);
}
async function handleAdminShopRowActionClick(e) {
  const grantBtn = e.target.closest("[data-dir-toggle-grant]");
  if (grantBtn) {
    e.stopPropagation();
    const grantUid = grantBtn.dataset.dirToggleGrant;
    const userName = grantBtn.dataset.dirUserName || "";
    const currentlyGranted = isUserGrantedAdminById(grantUid);
    await setUserAdmin(grantUid, !currentlyGranted, userName);
    return;
  }

  const blockBtn = e.target.closest("[data-dir-toggle-block]");
  if (blockBtn) {
    e.stopPropagation();
    const blockUid = blockBtn.dataset.dirToggleBlock;
    const userName = blockBtn.dataset.dirUserName || "";
    const currentlyBlocked = isUserBlockedById(blockUid);
    await setUserBlocked(blockUid, !currentlyBlocked, userName);
    return;
  }

  const openStockBtn = e.target.closest("[data-admin-open-stock]");
  if (openStockBtn) {
    e.stopPropagation();
    openAdminShopEditor(openStockBtn.dataset.adminOpenStock, { tab: "stock", focusForm: true });
    renderAdminPage();
    return;
  }

  const editShopBtn = e.target.closest("[data-admin-edit-shop]");
  if (editShopBtn) {
    e.stopPropagation();
    openAdminShopEditor(editShopBtn.dataset.adminEditShop, { tab: "settings", focusForm: true });
    renderAdminPage();
    return;
  }

  const pinShopBtn = e.target.closest("[data-admin-pin-shop]");
  if (pinShopBtn) {
    e.stopPropagation();
    const shop = allShops.find((s) => String(s.id) === String(pinShopBtn.dataset.adminPinShop));
    if (!shop) return;
    setAdminEditorModalOpen(false);
    navigate("map");
    if (window.SummitMap) {
      syncMapData();
      window.SummitMap.startPinPlacement(
        shop,
        async (shopId, coords) => {
          await saveShopPin(shopId, coords);
          navigate("admin");
        },
        () => {
          navigate("admin");
        }
      );
    }
    return;
  }

  const delShopBtn = e.target.closest("[data-admin-delete-shop]");
  if (delShopBtn) {
    e.stopPropagation();
    const deleteShopIdBtn = delShopBtn.dataset.adminDeleteShop;
    const targetShop = allShops.find((s) => String(s.id) === String(deleteShopIdBtn));
    const deletedImgUrl = String(targetShop?.image_url || "").trim();
    if (!(await confirmAction({ title: "Remove shop?", description: "This shop and all of its listed items will be permanently removed.", confirmLabel: "Remove Shop" }))) return;
    const { error } = await sb.from("shops").delete().eq("id", deleteShopIdBtn);
    if (error) return showToast("Failed to remove shop: " + error.message);
    if (selectedAdminShopId === deleteShopIdBtn) {
      selectedAdminShopId = null;
      setAdminEditorModalOpen(false);
    }
    await loadData();
    if (deletedImgUrl) {
      await deleteShopImageFromStorage(deletedImgUrl);
    }
    showToast("Shop removed.");
    return;
  }

  const playerHeader = e.target.closest("[data-toggle-admin-player]");
  if (playerHeader) {
    const uid = playerHeader.dataset.toggleAdminPlayer;
    if (!uid) return;
    if (expandedAdminPlayerIds.has(uid)) {
      expandedAdminPlayerIds.delete(uid);
    } else {
      expandedAdminPlayerIds.add(uid);
    }
    renderAdminPage();
  }
}

if (adminAllUsersList) {
  adminAllUsersList.addEventListener("click", handleAdminShopRowActionClick);
}
document.getElementById("adminFlatShopsList")?.addEventListener("click", handleAdminShopRowActionClick);

adminCloseEditorBtn.addEventListener("click", async () => {
  await cleanupUnusedSessionUploads();
  selectedAdminShopId = null;
  setAdminEditorModalOpen(false);
  renderAdminPage();
});

document.getElementById("adminEditorDialog")?.addEventListener("mousedown", async (e) => {
  if (e.target.id === "adminEditorDialog") {
    await cleanupUnusedSessionUploads();
    selectedAdminShopId = null;
    setAdminEditorModalOpen(false);
    renderAdminPage();
  }
});

document.getElementById("adminEditorDialog")?.addEventListener("cancel", async () => {
  await cleanupUnusedSessionUploads();
  selectedAdminShopId = null;
  renderAdminPage();
});

adminShopEditForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const shopId = String(adminEditShopId?.value || "").trim();
  if (!shopId) return showToast("No shop selected to save.");
  if (sb && !isAdmin()) return showToast("Admin access required to edit shops.");

  const saveBtn = document.getElementById("adminModalSaveShopBtn") || adminShopEditForm.querySelector('button[type="submit"]');
  if (saveBtn) saveBtn.disabled = true;

  try {
    const prevAdminShop = allShops.find((s) => String(s.id) === String(shopId));
    const prevAdminImageUrl = String(prevAdminShop?.image_url || "").trim();
    const rawImgVal = String(adminInputImageUrl?.value || "").trim();
    const nextAdminImageUrl = rawImgVal ? (normalizeImgurUrl(rawImgVal) || rawImgVal) : "";

    const basePayload = {
      shop_name: String(adminInputShopName?.value || "").trim() || prevAdminShop?.shop_name || "Shop",
      mc_username: String(adminInputMcUsername?.value || "").trim() || prevAdminShop?.mc_username || "Player",
      coordinates: formatCoordsXYZ(adminInputCoordX?.value, adminInputCoordY?.value, adminInputCoordZ?.value),
      plot_number: String(adminInputPlotNumber?.value || "").trim(),
      image_url: nextAdminImageUrl,
      description: String(adminInputDescription?.value || "").trim(),
      is_open: Boolean(adminInputIsOpen?.checked),
      updated_at: new Date().toISOString()
    };
    const payload = {
      ...basePayload,
      is_public_hall: Boolean(document.getElementById("adminInputIsPublicHall")?.checked)
    };

    if (!sb) {
      allShops = allShops.map((s) => (s.id === shopId ? { ...s, ...payload } : s));
      renderAll();
      openAdminShopEditor(shopId, false);
      showToast("Admin shop changes saved.");
      return;
    }

    let { error } = await sb.from("shops").update(payload).eq("id", shopId);
    if (error && String(error.message || "").toLowerCase().includes("is_public_hall")) {
      const fallbackRes = await sb.from("shops").update(basePayload).eq("id", shopId);
      error = fallbackRes.error;
    }
    if (error) {
      return showToast("Failed to update shop: " + error.message);
    }

    if (nextAdminImageUrl) {
      pendingSessionUploadedUrls.delete(nextAdminImageUrl);
    }

    await loadData();
    openAdminShopEditor(shopId, false);
    if (prevAdminImageUrl && prevAdminImageUrl !== nextAdminImageUrl) {
      await deleteShopImageFromStorage(prevAdminImageUrl);
    }
    showToast("Admin shop changes saved.");
  } catch (err) {
    showToast("Error saving shop: " + (err?.message || "Unknown error"));
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
});

adminMovePinBtn.addEventListener("click", () => {
  const shop = allShops.find((s) => String(s.id) === String(adminEditShopId.value));
  if (!shop) return;
  setAdminEditorModalOpen(false);
  navigate("map");
  if (window.SummitMap) {
    syncMapData();
    window.SummitMap.startPinPlacement(
      shop,
      async (shopId, coords) => {
        await saveShopPin(shopId, coords);
        navigate("admin");
      },
      () => {
        navigate("admin");
      }
    );
  }
});



newShopBtn.addEventListener("click", () => {
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from adding shops.");
  cleanupUnusedSessionUploads();
  clearNewShopDraft();
  selectedProfileShopId = null;
  setProfileStockComposerMode(null);
  resetItemForm();
  renderProfilePage();
  inputShopName.focus();
});

async function handleProfileShopSelect(e) {
  const btn = e.target.closest("[data-select-shop]");
  if (!btn) return;
  await cleanupUnusedSessionUploads();
  selectedProfileShopId = btn.dataset.selectShop;
  profileActiveTab = "stock";
  setProfileStockComposerMode(null);
  const searchEl = document.getElementById("profileStockSearchInput");
  if (searchEl) searchEl.value = "";
  resetItemForm();
  renderProfilePage();
}
myShopsListEl.addEventListener("click", handleProfileShopSelect);
if (publicHallsListEl) {
  publicHallsListEl.addEventListener("click", handleProfileShopSelect);
}

document.getElementById("profileTabStockBtn")?.addEventListener("click", () => setProfileWorkspaceTab("stock"));
document.getElementById("profileTabSettingsBtn")?.addEventListener("click", () => setProfileWorkspaceTab("settings"));
document.getElementById("profileStockSearchInput")?.addEventListener("input", () => {
  if (selectedProfileShopId) renderSelectedShopItems(selectedProfileShopId);
});
document.getElementById("profileViewLiveShopBtn")?.addEventListener("click", () => {
  if (selectedProfileShopId) openShopStock(selectedProfileShopId);
});
document.getElementById("cancelNewShopBtn")?.addEventListener("click", () => {
  const fallback = getMyShops()[0]?.id || getPublicHalls()[0]?.id || null;
  selectedProfileShopId = fallback;
  profileActiveTab = "stock";
  renderProfilePage();
});
document.getElementById("cancelBulkItemBtn")?.addEventListener("click", () => setProfileStockComposerMode(null));

// Exception account self-service password change
function openProfileChangePasswordDialog() {
  if (!currentUser?.is_exception_account) return;
  const dlg = document.getElementById("profileChangePasswordDialog");
  const subEl = document.getElementById("changePassDialogSub");
  const errEl = document.getElementById("excChangePassError");
  const formEl = document.getElementById("profileChangePassForm");
  if (!dlg || !formEl) return;
  formEl.reset();
  if (subEl) subEl.textContent = `Update password for "${currentUser.exception_username || currentUser.mc_username || "account"}"`;
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }
  if (!dlg.open) {
    dlg.showModal();
    SummitMotion.animateDialog(dlg);
  }
  setTimeout(() => document.getElementById("excCurrentPassInput")?.focus(), 40);
}

function closeProfileChangePasswordDialog() {
  const dlg = document.getElementById("profileChangePasswordDialog");
  if (dlg?.open) dlg.close();
}

document.getElementById("profileChangePassBtn")?.addEventListener("click", openProfileChangePasswordDialog);
document.getElementById("closeChangePassDialogBtn")?.addEventListener("click", closeProfileChangePasswordDialog);
document.getElementById("cancelChangePassBtn")?.addEventListener("click", closeProfileChangePasswordDialog);
document.getElementById("profileChangePasswordDialog")?.addEventListener("mousedown", (e) => {
  if (e.target.id === "profileChangePasswordDialog") closeProfileChangePasswordDialog();
});

document.getElementById("profileChangePassForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser?.is_exception_account) return;
  const errEl = document.getElementById("excChangePassError");
  const submitBtn = document.getElementById("submitChangePassBtn");
  const showErr = (msg) => {
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.classList.remove("hidden");
  };
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }

  const currentPass = String(document.getElementById("excCurrentPassInput")?.value || "");
  const newPass = String(document.getElementById("excNewPassInput")?.value || "");
  const confirmPass = String(document.getElementById("excConfirmPassInput")?.value || "");

  if (!currentPass) return showErr("Enter your current password.");
  if (newPass.length < 4) return showErr("New password must be at least 4 characters.");
  if (newPass !== confirmPass) return showErr("New passwords do not match.");

  if (submitBtn) submitBtn.disabled = true;
  try {
    const currentHash = await hashExceptionPassword(currentPass);
    let record = null;
    if (sb) {
      try {
        const { data } = await sb
          .from("exception_accounts")
          .select("*")
          .eq("id", currentUser.id)
          .limit(1);
        if (Array.isArray(data) && data.length > 0) record = data[0];
      } catch {}
    }
    if (!record) {
      record = getAllExceptionAccountsMerged().find(
        (a) =>
          String(a.id) === String(currentUser.id) ||
          String(a.username || "").toLowerCase() === String(currentUser.exception_username || "").toLowerCase()
      ) || null;
    }

    if (!record || record.password_hash !== currentHash) {
      return showErr("Current password is incorrect.");
    }

    const nextHash = await hashExceptionPassword(newPass);
    let dbErr = "";
    if (sb) {
      const { error } = await sb
        .from("exception_accounts")
        .update({ password_hash: nextHash })
        .eq("id", record.id);
      if (error) dbErr = error.message;
    }

    exceptionAccounts = exceptionAccounts.map((a) =>
      String(a.id) === String(record.id) ? { ...a, password_hash: nextHash } : a
    );
    const nextLocal = loadLocalExceptionAccounts().map((a) =>
      String(a.id) === String(record.id) ||
      String(a.username || "").toLowerCase() === String(record.username || "").toLowerCase()
        ? { ...a, password_hash: nextHash }
        : a
    );
    saveLocalExceptionAccounts(nextLocal);
    closeProfileChangePasswordDialog();
    showToast(dbErr ? `Password updated locally (Supabase: ${dbErr})` : "Password updated successfully.");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

placePinFromProfileBtn.addEventListener("click", () => {
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from modifying shops.");
  const shop = getMyShops().find((s) => s.id === selectedProfileShopId);
  if (!shop) return;
  navigate("map");
  if (window.SummitMap) {
    syncMapData();
    window.SummitMap.startPinPlacement(
      shop,
      async (shopId, coords, camOffset) => {
        await saveShopPin(shopId, coords, camOffset);
      },
      () => {
        navigate("profile");
      }
    );
  }
});

document.getElementById("setCameraFromProfileBtn")?.addEventListener("click", () => {
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from modifying shops.");
  const shop = getMyShops().find((s) => s.id === selectedProfileShopId);
  if (!shop || !hasMapPin(shop)) return;
  navigate("map");
  if (window.SummitMap) {
    syncMapData();
    window.SummitMap.startViewAngleEdit(
      shop,
      async (shopId, camOffset) => {
        await saveShopCameraView(shopId, camOffset);
      },
      () => {
        navigate("profile");
      }
    );
  }
});

clearPinFromProfileBtn.addEventListener("click", async () => {
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from modifying shops.");
  if (!selectedProfileShopId) return;
  await clearShopPin(selectedProfileShopId);
});

shopProfileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !sb) return;
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from adding or editing shops.");
  if (editShopId.value) {
    const targetShop = allShops.find((s) => String(s.id) === String(editShopId.value));
    if (!canManageShopSettings(targetShop)) {
      return showToast("You do not have permission to edit this hall's settings.");
    }
  }

  const prevSavedShop = editShopId.value ? allShops.find((s) => String(s.id) === String(editShopId.value)) : null;
  const prevSavedImageUrl = String(prevSavedShop?.image_url || "").trim();

  const { name, avatar } = getDiscordInfo();
  const nextImageUrl = normalizeImgurUrl(inputImageUrl.value);
  const preservedOwnerId = prevSavedShop?.owner_id || currentUser.id;
  const preservedOwnerDiscord = prevSavedShop?.owner_discord || name;
  const preservedOwnerAvatar = prevSavedShop?.owner_avatar || avatar;
  const payload = {
    owner_id: preservedOwnerId,
    owner_discord: preservedOwnerDiscord,
    owner_avatar: preservedOwnerAvatar,
    shop_name: inputShopName.value.trim(),
    mc_username: inputMcUsername.value.trim(),
    coordinates: formatCoordsXYZ(inputCoordX.value, inputCoordY.value, inputCoordZ.value),
    plot_number: inputPlotNumber.value.trim(),
    image_url: nextImageUrl,
    description: inputDescription.value.trim(),
    is_open: inputIsOpen.checked,
    is_public_hall: Boolean(inputIsPublicHall?.checked),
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

  if (nextImageUrl) {
    pendingSessionUploadedUrls.delete(nextImageUrl);
  }

  if (!editShopId.value) {
    clearNewShopDraft();
  }
  if (!getSavedProfileIgn() && payload.mc_username) {
    try {
      localStorage.setItem(`summitshops_mc_ign_${currentUser.id}`, payload.mc_username);
    } catch {}
    await sb.from("profiles").update({ mc_username: payload.mc_username }).eq("id", currentUser.id);
  }
  selectedProfileShopId = res.data.id;
  await loadData();
  if (prevSavedImageUrl && prevSavedImageUrl !== nextImageUrl) {
    await deleteShopImageFromStorage(prevSavedImageUrl);
  }
  await sweepOrphanedUserStorageFiles();
  showToast(editShopId.value ? "Shop updated." : "Shop created!");
});

deleteShopBtn.addEventListener("click", async () => {
  if (!selectedProfileShopId || !sb) return;
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from removing shops.");
  const targetShop = allShops.find((s) => String(s.id) === String(selectedProfileShopId));
  if (!canManageShopSettings(targetShop)) {
    return showToast("Only the hall owner can delete this hall.");
  }
  if (!(await confirmAction({ title: "Delete shop?", description: "This shop and all of its listed items will be permanently deleted.", confirmLabel: "Delete Shop" }))) return;

  const deletedShopImageUrl = String(targetShop?.image_url || "").trim();
  const { error } = await sb.from("shops").delete().eq("id", selectedProfileShopId);
  if (error) return showToast("Failed to delete shop: " + error.message);

  selectedProfileShopId = null;
  await loadData();
  if (deletedShopImageUrl) {
    await deleteShopImageFromStorage(deletedShopImageUrl);
  }
  await sweepOrphanedUserStorageFiles();
  showToast("Shop deleted.");
});

// Profile duplicate prompt state & helpers
let profilePendingDupState = null;
const profileDupBoxEl = document.getElementById("duplicateItemPrompt");

function hideProfileDupPrompt() {
  profilePendingDupState = null;
  if (profileDupBoxEl) profileDupBoxEl.classList.add("hidden");
  const listEl = document.getElementById("duplicatePromptList");
  if (listEl) listEl.innerHTML = "";
}

function showProfileDupPrompt(state) {
  profilePendingDupState = state;
  if (!profileDupBoxEl) return;
  const names = Array.from(
    new Set((state.duplicateRows || []).map((r) => String(r.item_name || "").trim()).filter(Boolean))
  );
  const titleEl = document.getElementById("duplicatePromptTitle");
  const descEl = document.getElementById("duplicatePromptDesc");
  const listEl = document.getElementById("duplicatePromptList");
  if (titleEl) {
    titleEl.textContent =
      state.mode === "single"
        ? `"${names[0] || "Item"}" already exists in this shop`
        : `${state.duplicateRows.length} duplicate item${state.duplicateRows.length === 1 ? "" : "s"} found in bulk paste`;
  }
  if (descEl) {
    descEl.textContent =
      state.mode === "single"
        ? "Add another listing of this item anyway, or ignore it?"
        : `${state.nonDuplicateRows.length} new item${state.nonDuplicateRows.length === 1 ? "" : "s"} ready. Add duplicates anyway or ignore them?`;
  }
  if (listEl) {
    listEl.innerHTML = names.slice(0, 8).map((n) => `<span class="dup-chip">${escapeHtml(n)}</span>`).join("");
  }
  profileDupBoxEl.classList.remove("hidden");
}

async function commitProfileSinglePayload(payload, wasEditing, existingId) {
  let error = null;
  let savedRow = null;
  const { custom_icon: _ci, ...basePayload } = payload;

  if (!sb) {
    if (wasEditing && existingId) {
      allItems = allItems.map((it) => (it.id === existingId ? { ...it, ...payload, id: existingId } : it));
      setLocalItemCustomIcon(existingId, payload.custom_icon || "");
    } else {
      const newId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const createdRow = { ...payload, id: newId, created_at: new Date().toISOString() };
      allItems = [createdRow, ...allItems];
      setLocalItemCustomIcon(newId, payload.custom_icon || "");
    }
    recordUsedPrice(payload.price);
    hideProfileDupPrompt();
    const keepSettings = !wasEditing && Boolean(keepItemSettingsCheck?.checked);
    resetItemForm(keepSettings);
    renderSelectedShopItems(payload.shop_id);
    renderHomePage();
    renderBrowsePage();
    showToast(wasEditing ? "Item updated." : "Item published!");
    if (!wasEditing && inputItemName) inputItemName.focus();
    return;
  }

  if (wasEditing && existingId) {
    let updRes = await sb.from("items").update(payload).eq("id", existingId).select().single();
    if (updRes.error) {
      updRes = await sb.from("items").update(basePayload).eq("id", existingId).select().single();
    }
    error = updRes.error;
    savedRow = updRes.data;
    setLocalItemCustomIcon(existingId, payload.custom_icon || "");
  } else {
    let insRes = await sb.from("items").insert(payload).select().single();
    if (insRes.error) {
      insRes = await sb.from("items").insert(basePayload).select().single();
    }
    error = insRes.error;
    savedRow = insRes.data;
    if (savedRow?.id) {
      setLocalItemCustomIcon(savedRow.id, payload.custom_icon || "");
    }
  }

  if (error) return showToast("Failed to save item: " + error.message);
  recordUsedPrice(payload.price);
  hideProfileDupPrompt();

  const keepSettings = !wasEditing && Boolean(keepItemSettingsCheck?.checked);
  resetItemForm(keepSettings);
  await loadData();
  showToast(wasEditing ? "Item updated." : "Item published!");
  if (!wasEditing && inputItemName) {
    inputItemName.focus();
  }
}

async function commitProfileBulkRows(rowsToInsert) {
  if (!rowsToInsert.length) {
    hideProfileDupPrompt();
    showToast("No new items added (duplicates ignored).");
    return;
  }
  publishBulkBtn.disabled = true;
  const { error } = await sb.from("items").insert(rowsToInsert);
  publishBulkBtn.disabled = false;

  if (error) return showToast("Bulk publish failed: " + error.message);
  hideProfileDupPrompt();
  bulkItemsTextarea.value = "";
  bulkParsedCount.textContent = "0 valid lines ready";
  await loadData();
  showToast(`Published ${rowsToInsert.length} item${rowsToInsert.length === 1 ? "" : "s"}!`);
}

document.getElementById("dupAddAnywayBtn")?.addEventListener("click", async () => {
  if (!profilePendingDupState) return;
  if (profilePendingDupState.mode === "single") {
    await commitProfileSinglePayload(profilePendingDupState.allRows[0], false, null);
  } else {
    await commitProfileBulkRows(profilePendingDupState.allRows);
  }
});

document.getElementById("dupIgnoreBtn")?.addEventListener("click", async () => {
  if (!profilePendingDupState) return;
  if (profilePendingDupState.mode === "single") {
    hideProfileDupPrompt();
    showToast("Duplicate item ignored.");
  } else {
    await commitProfileBulkRows(profilePendingDupState.nonDuplicateRows);
  }
});

document.getElementById("dupCancelBtn")?.addEventListener("click", hideProfileDupPrompt);

itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!selectedProfileShopId) return;
  if (!currentUser && sb) return;
  if (isCurrentUserBlocked()) return showToast("Your account is blocked from posting items.");

  const targetShop = allShops.find((s) => String(s.id) === String(selectedProfileShopId));
  if (!canPostToShop(targetShop)) {
    return showToast("You cannot post items to this shop.");
  }

  const sellerInfo = getCurrentSellerPayload();
  const customIconVal = (inputItemCustomIcon?.value || "").trim() || null;
  const payload = {
    shop_id: selectedProfileShopId,
    item_name: inputItemName.value.trim(),
    category: inputItemCategory.value,
    quantity: Math.max(1, parseInt(inputItemQty.value, 10) || 1),
    price: Number(inputItemPrice.value),
    currency: getSelectedCurrency(),
    stock_status: inputItemStock.value,
    notes: inputItemNotes.value.trim(),
    custom_icon: customIconVal,
    updated_at: new Date().toISOString()
  };

  const wasEditing = Boolean(editItemId.value);
  if (wasEditing) {
    const existingItem = allItems.find((i) => String(i.id) === String(editItemId.value));
    if (!canManageItem(existingItem, targetShop)) {
      return showToast("You can only edit your own items.");
    }
    await commitProfileSinglePayload(payload, true, editItemId.value);
    return;
  }

  const insertPayload = { ...payload, ...sellerInfo };
  if (hasDuplicateItemInShop(selectedProfileShopId, payload.item_name)) {
    showProfileDupPrompt({
      mode: "single",
      shopId: selectedProfileShopId,
      allRows: [insertPayload],
      duplicateRows: [insertPayload],
      nonDuplicateRows: []
    });
    return;
  }

  await commitProfileSinglePayload(insertPayload, false, null);
});

myItemsListEl.addEventListener("change", (e) => {
  if (e.target.matches(".item-select-check")) {
    syncBulkSelectionState();
  }
});

myItemsListEl.addEventListener("click", async (e) => {
  const copyEl = e.target.closest("[data-copy-item]");
  const cycleEl = e.target.closest("[data-cycle-stock]");
  const setIconEl = e.target.closest("[data-set-icon-item]");
  const editEl = setIconEl || e.target.closest("[data-edit-item]");
  const deleteEl = e.target.closest("[data-delete-item]");

  const copyId = copyEl?.dataset.copyItem;
  const cycleId = cycleEl?.dataset.cycleStock;
  const setIconId = setIconEl?.dataset.setIconItem;
  const editId = editEl?.dataset.setIconItem || editEl?.dataset.editItem;
  const deleteId = deleteEl?.dataset.deleteItem;

  if (copyId) {
    if (isCurrentUserBlocked()) return showToast("Your account is blocked from posting items.");
    const item = allItems.find((i) => String(i.id) === String(copyId));
    if (!item) return;
    editItemId.value = "";
    inputItemName.value = item.item_name;
    inputItemCategory.value = item.category;
    inputItemQty.value = item.quantity;
    inputItemPrice.value = item.price;
    setCurrencyFormValue(item.currency);
    inputItemStock.value = item.stock_status;
    inputItemNotes.value = item.notes || "";
    if (inputItemCustomIcon) inputItemCustomIcon.value = getItemCustomIcon(item);
    updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);
    setProfileStockComposerMode("single");
    if (keepSettingsLabel) keepSettingsLabel.classList.remove("hidden");
    itemFormHeading.textContent = "Copy Item (Rename & Publish)";
    saveItemBtn.textContent = "Publish Copy";
    cancelEditItemBtn.classList.remove("hidden");
    document.getElementById("profileStockComposerDrawer")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    inputItemName.focus();
    inputItemName.select();
    return;
  }

  if (cycleId) {
    if (isCurrentUserBlocked()) return showToast("Your account is blocked from editing items.");
    const item = allItems.find((i) => String(i.id) === String(cycleId));
    if (!item) return;
    if (!canManageItem(item)) return showToast("You can only edit your own items.");
    const order = ["in_stock", "low_stock", "out_of_stock"];
    const prevStatus = item.stock_status;
    const nextStatus = order[(order.indexOf(prevStatus) + 1) % order.length];
    allItems = allItems.map((i) => (String(i.id) === String(cycleId) ? { ...i, stock_status: nextStatus } : i));
    renderSelectedShopItems(item.shop_id);
    renderHomePage();
    renderBrowsePage();
    if (sb) {
      const { error } = await sb.from("items").update({ stock_status: nextStatus, updated_at: new Date().toISOString() }).eq("id", cycleId);
      if (error) {
        allItems = allItems.map((i) => (String(i.id) === String(cycleId) ? { ...i, stock_status: prevStatus } : i));
        renderSelectedShopItems(item.shop_id);
        renderHomePage();
        renderBrowsePage();
        return showToast("Could not update stock status. Reverted.");
      }
    }
    showToast(`Marked as ${stockLabel(nextStatus)}.`);
  }

  if (editId) {
    if (isCurrentUserBlocked()) return showToast("Your account is blocked from editing items.");
    const item = allItems.find((i) => String(i.id) === String(editId));
    if (!item) return;
    if (!canManageItem(item)) return showToast("You can only edit your own items.");
    editItemId.value = item.id;
    inputItemName.value = item.item_name;
    inputItemCategory.value = item.category;
    inputItemQty.value = item.quantity;
    inputItemPrice.value = item.price;
    setCurrencyFormValue(item.currency);
    inputItemStock.value = item.stock_status;
    inputItemNotes.value = item.notes || "";
    if (inputItemCustomIcon) inputItemCustomIcon.value = getItemCustomIcon(item);
    updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);
    setProfileStockComposerMode("single");
    if (keepSettingsLabel) keepSettingsLabel.classList.add("hidden");
    itemFormHeading.textContent = "Edit Item";
    saveItemBtn.textContent = "Update Item";
    cancelEditItemBtn.classList.remove("hidden");
    document.getElementById("profileStockComposerDrawer")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (setIconId && inputItemCustomIcon) {
      setTimeout(() => {
        inputItemCustomIcon.focus();
        inputItemCustomIcon.select();
      }, 150);
    }
  }

  if (deleteId) {
    const item = allItems.find((i) => String(i.id) === String(deleteId));
    if (!item || !canManageItem(item)) return showToast("You can only delete your own items.");
    if (!(await confirmAction({ title: "Delete item?", description: "This listing will be permanently removed from your shop.", confirmLabel: "Delete Item" }))) return;
    if (sb) {
      const { error } = await sb.from("items").delete().eq("id", deleteId);
      if (error) return showToast("Error: " + error.message);
      await loadData();
    } else {
      allItems = allItems.filter((i) => i.id !== deleteId);
      renderSelectedShopItems(item.shop_id);
      renderHomePage();
      renderBrowsePage();
    }
    showToast("Item deleted.");
  }
});

homeSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = homeSearchInput.value.trim();
  searchInput.value = q;
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  categoryFilter.value = "all";
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (marketViewMode === "table") params.set("view", "table");
  navigate("browse", params);
});

homeCategoryPills.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-cat]");
  if (!pill) return;
  searchInput.value = "";
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  categoryFilter.value = pill.dataset.cat;
  const params = new URLSearchParams();
  params.set("cat", pill.dataset.cat);
  if (marketViewMode === "table") params.set("view", "table");
  navigate("browse", params);
});

searchInput.addEventListener("input", () => {
  browseVisibleLimit = MARKET_PAGE_SIZE;
  renderBrowsePage();
  clearTimeout(browseUrlTimer);
  browseUrlTimer = setTimeout(() => syncBrowseUrl("replace"), 250);
});

[categoryFilter, stockFilter, sortFilter].forEach((el) => {
  el.addEventListener("change", () => {
    browseVisibleLimit = MARKET_PAGE_SIZE;
    renderBrowsePage();
    syncBrowseUrl("push");
  });
});

document.querySelectorAll("[data-th-sort]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const col = btn.dataset.thSort;
    if (col === "name") {
      sortFilter.value = sortFilter.value === "name_asc" ? "newest" : "name_asc";
    } else if (col === "price") {
      sortFilter.value = sortFilter.value === "price_asc" ? "price_desc" : "price_asc";
    }
    browseVisibleLimit = MARKET_PAGE_SIZE;
    renderBrowsePage();
    syncBrowseUrl("push");
  });
});

marketLoadMoreBtn?.addEventListener("click", () => {
  browseVisibleLimit += MARKET_PAGE_SIZE;
  renderBrowsePage();
});

marketShowAllBtn?.addEventListener("click", () => {
  browseVisibleLimit = Number.MAX_SAFE_INTEGER;
  renderBrowsePage();
});

document.getElementById("marketViewTableBtn")?.addEventListener("click", () => setMarketViewMode("table", true));
document.getElementById("marketViewGridBtn")?.addEventListener("click", () => setMarketViewMode("grid", true));

let shopsUrlTimer = null;
shopSearchInput.addEventListener("input", () => {
  renderShopsPage();
  clearTimeout(shopsUrlTimer);
  shopsUrlTimer = setTimeout(() => syncShopsUrl("replace"), 250);
});

[shopTypeFilter, shopSortFilter].forEach((el) => {
  el?.addEventListener("change", () => {
    renderShopsPage();
    syncShopsUrl("push");
  });
});

resetShopFiltersBtn?.addEventListener("click", () => {
  if (shopSearchInput) shopSearchInput.value = "";
  if (shopTypeFilter) shopTypeFilter.value = "all";
  if (shopSortFilter) shopSortFilter.value = "items_desc";
  renderShopsPage();
  syncShopsUrl("push");
});

clearShopFilterBtn.addEventListener("click", () => {
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  browseVisibleLimit = MARKET_PAGE_SIZE;
  renderBrowsePage();
  syncBrowseUrl("push");
});

document.addEventListener("click", (e) => {
  const copyBtn = e.target.closest("[data-copy]");
  if (copyBtn) {
    copyText(copyBtn.dataset.copy, copyBtn);
    return;
  }

  const locateBtn = e.target.closest("[data-locate-shop]");
  if (locateBtn) {
    locateShopOnMap(locateBtn.dataset.locateShop);
    return;
  }

  const shareItemBtn = e.target.closest("[data-share-item]");
  if (shareItemBtn) {
    e.stopPropagation();
    shareItemLink(shareItemBtn.dataset.shareItem);
    return;
  }

  const openItemBtn = e.target.closest("[data-open-item]");
  if (openItemBtn) {
    openItemShowcase(openItemBtn.dataset.openItem);
    return;
  }

  const filterBtn = e.target.closest("[data-filter-shop]");
  if (filterBtn) {
    openShopStock(filterBtn.dataset.filterShop);
  }
});

profileLoginBtn.addEventListener("click", () => openLoginScreen(false));
profileSignOutBtn.addEventListener("click", signOut);

if (profileIgnForm) {
  profileIgnForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser || !sb) return;
    const ign = (profileMcIgnInput?.value || "").trim();
    if (!ign) {
      return showToast("Enter your Minecraft username first.");
    }

    if (saveProfileIgnBtn) saveProfileIgnBtn.disabled = true;
    try {
      localStorage.setItem(`summitshops_mc_ign_${currentUser.id}`, ign);
    } catch {}

    const meta = currentUser.user_metadata || {};
    const handle =
      meta.user_name ||
      meta.preferred_username ||
      meta.username ||
      meta.slug ||
      meta.name ||
      null;
    const display =
      meta.full_name ||
      meta.custom_claims?.global_name ||
      handle ||
      "Player";
    const avatar = meta.avatar_url || null;

    const { error } = await sb
      .from("profiles")
      .upsert(
        {
          id: currentUser.id,
          discord_username: handle,
          display_name: display,
          avatar_url: avatar,
          mc_username: ign,
          last_seen_at: new Date().toISOString()
        },
        { onConflict: "id" }
      )
      .select("id, mc_username");

    if (error) {
      if (saveProfileIgnBtn) saveProfileIgnBtn.disabled = false;
      showToast("Failed to save IGN: " + error.message);
      return;
    }

    await Promise.all([
      sb.from("shops").update({ mc_username: ign, updated_at: new Date().toISOString() }).eq("owner_id", currentUser.id),
      sb.from("items").update({ seller_name: ign }).eq("seller_id", currentUser.id)
    ]);

    if (saveProfileIgnBtn) saveProfileIgnBtn.disabled = false;

    allProfiles = allProfiles.some((p) => p.id === currentUser.id)
      ? allProfiles.map((p) => (p.id === currentUser.id ? { ...p, mc_username: ign } : p))
      : [...allProfiles, { id: currentUser.id, discord_username: handle, display_name: display, mc_username: ign }];

    await loadData();
    showToast(`Minecraft IGN saved as ${ign}!`);

    if (inputMcUsername) {
      inputMcUsername.value = ign;
      renderShopPreview();
    }
  });
}

cancelEditItemBtn.addEventListener("click", () => {
  resetItemForm(false);
  setProfileStockComposerMode(null);
});


const SHOP_IMAGES_BUCKET = (typeof APP_CONFIG !== "undefined" && APP_CONFIG.SHOP_IMAGES_BUCKET) || "shop-images";
const pendingSessionUploadedUrls = new Set();

function extractSupabaseStoragePath(publicUrl) {
  if (!publicUrl) return null;
  try {
    const parsed = new URL(String(publicUrl).trim());
    const marker = `/storage/v1/object/public/${SHOP_IMAGES_BUCKET}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = parsed.pathname.slice(idx + marker.length);
    return rawPath ? decodeURIComponent(rawPath) : null;
  } catch {
    return null;
  }
}

async function deleteShopImageFromStorage(publicUrl) {
  if (!sb || !currentUser || !publicUrl) return;
  const storagePath = extractSupabaseStoragePath(publicUrl);
  if (!storagePath) return;

  const stillReferenced = allShops.some(
    (s) => String(s.image_url || "").trim() === String(publicUrl).trim()
  );
  if (stillReferenced) return;

  try {
    await sb.storage.from(SHOP_IMAGES_BUCKET).remove([storagePath]);
  } catch {
    // Non-blocking best-effort storage cleanup
  }
}

function isUrlSavedInAnyShop(url) {
  const target = String(url || "").trim();
  if (!target) return false;
  return (allShops || []).some((s) => String(s?.image_url || "").trim() === target);
}

async function cleanupUnusedSessionUploads(keepUrl = "") {
  if (!sb || !currentUser || pendingSessionUploadedUrls.size === 0) return;
  const keepTrimmed = String(keepUrl || "").trim();

  const urlsToCheck = Array.from(pendingSessionUploadedUrls);
  for (const url of urlsToCheck) {
    if (keepTrimmed && url === keepTrimmed) continue;
    pendingSessionUploadedUrls.delete(url);
    if (!isUrlSavedInAnyShop(url)) {
      await deleteShopImageFromStorage(url);
    }
  }
}


async function sweepOrphanedUserStorageFiles() {
  if (!sb || !currentUser) return;
  try {
    const { data: files, error } = await sb.storage
      .from(SHOP_IMAGES_BUCKET)
      .list(currentUser.id, { limit: 200 });
    if (error || !Array.isArray(files) || !files.length) return;

    const referencedPaths = new Set();
    for (const s of allShops || []) {
      const p = extractSupabaseStoragePath(s.image_url);
      if (p) referencedPaths.add(p);
    }
    for (const u of pendingSessionUploadedUrls) {
      const p = extractSupabaseStoragePath(u);
      if (p) referencedPaths.add(p);
    }
    if (editShopId?.value && inputImageUrl?.value) {
      const p = extractSupabaseStoragePath(inputImageUrl.value);
      if (p) referencedPaths.add(p);
    }
    if (adminEditShopId?.value && adminInputImageUrl?.value) {
      const p = extractSupabaseStoragePath(adminInputImageUrl.value);
      if (p) referencedPaths.add(p);
    }

    const orphanPaths = [];
    for (const f of files) {
      if (!f?.name || f.name.endsWith("/")) continue;
      const fullPath = `${currentUser.id}/${f.name}`;
      if (!referencedPaths.has(fullPath)) {
        orphanPaths.push(fullPath);
      }
    }

    if (orphanPaths.length > 0) {
      await sb.storage.from(SHOP_IMAGES_BUCKET).remove(orphanPaths);
    }
  } catch {
    // Non-blocking
  }
}

async function compressShopImageFile(file) {
  if (!file) throw new Error("No file selected.");
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file (PNG, JPG, WebP, or GIF).");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Image must be under 12 MB.");
  }

  // Keep animated GIFs intact if <= 4 MB
  if (file.type === "image/gif" && file.size <= 4 * 1024 * 1024) {
    return { blob: file, ext: "gif", contentType: "image/gif" };
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Invalid image file."));
    el.src = dataUrl;
  });

  const maxDim = 960;
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxDim || h > maxDim) {
    if (w >= h) {
      h = Math.round((h * maxDim) / w);
      w = maxDim;
    } else {
      w = Math.round((w * maxDim) / h);
      h = maxDim;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const webpBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.84));
  if (webpBlob && webpBlob.size > 0) {
    return { blob: webpBlob, ext: "webp", contentType: "image/webp" };
  }

  const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!jpgBlob) throw new Error("Failed to process image.");
  return { blob: jpgBlob, ext: "jpg", contentType: "image/jpeg" };
}

async function uploadShopImageToSupabase(file, targetFolder = "shops") {
  if (!sb || !currentUser) {
    throw new Error("Sign in with Discord before uploading images.");
  }
  const { blob, ext, contentType } = await compressShopImageFile(file);
  const rand = Math.random().toString(36).slice(2, 9);
  const filePath = `${currentUser.id}/${targetFolder}-${Date.now()}-${rand}.${ext}`;

  const { error: uploadError } = await sb.storage
    .from(SHOP_IMAGES_BUCKET)
    .upload(filePath, blob, {
      cacheControl: "31536000",
      contentType,
      upsert: false
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = sb.storage.from(SHOP_IMAGES_BUCKET).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Upload succeeded, but could not get public URL.");
  }
  return data.publicUrl;
}

function bindShopImageUpload(buttonEl, fileInputEl, urlInputEl, onPreviewUpdate) {
  if (!buttonEl || !fileInputEl || !urlInputEl) return;

  buttonEl.addEventListener("click", () => {
    if (isCurrentUserBlocked()) {
      return showToast("Your account is blocked from modifying shops.");
    }
    if (!sb || !currentUser) {
      return showToast("Sign in with Discord first to upload an image.");
    }
    fileInputEl.value = "";
    fileInputEl.click();
  });

  fileInputEl.addEventListener("change", async () => {
    const file = fileInputEl.files?.[0];
    if (!file) return;

    const origText = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = "Uploading...";

    try {
      const prevInputUrl = String(urlInputEl.value || "").trim();
      const publicUrl = await uploadShopImageToSupabase(file, "shop");
      if (prevInputUrl && prevInputUrl !== publicUrl && pendingSessionUploadedUrls.has(prevInputUrl)) {
        pendingSessionUploadedUrls.delete(prevInputUrl);
        deleteShopImageFromStorage(prevInputUrl);
      }
      pendingSessionUploadedUrls.add(publicUrl);
      urlInputEl.value = publicUrl;
      saveNewShopDraft();
      if (typeof onPreviewUpdate === "function") {
        onPreviewUpdate();
      }
      showToast("Shop image uploaded! Remember to click Save Shop.");
    } catch (err) {
      showToast("Image upload failed: " + (err?.message || "Unknown error"));
    } finally {
      buttonEl.disabled = false;
      buttonEl.textContent = origText;
      fileInputEl.value = "";
    }
  });
}

bindShopImageUpload(
  document.getElementById("uploadShopImageBtn"),
  document.getElementById("inputImageFile"),
  inputImageUrl,
  renderShopPreview
);
bindShopImageUpload(
  document.getElementById("adminUploadShopImageBtn"),
  document.getElementById("adminInputImageFile"),
  adminInputImageUrl,
  renderAdminShopLivePreview
);

const imageLinkInfoBtn = document.getElementById("imageLinkInfoBtn");
const imageLinkInfoBox = document.getElementById("imageLinkInfoBox");

if (imageLinkInfoBtn && imageLinkInfoBox) {
  imageLinkInfoBtn.addEventListener("click", () => {
    const isHidden = imageLinkInfoBox.classList.toggle("hidden");
    imageLinkInfoBtn.setAttribute("aria-expanded", String(!isHidden));
  });
}

// ============================================================
// FAST ITEM ENTRY: PRESETS, AUTO-CATEGORY, KEEP-SETTINGS & BULK
// ============================================================
const MC_ITEM_PRESETS = [
  { name: "Mending Book", category: "Enchanted Books" },
  { name: "Unbreaking III Book", category: "Enchanted Books" },
  { name: "Efficiency V Book", category: "Enchanted Books" },
  { name: "Fortune III Book", category: "Enchanted Books" },
  { name: "Silk Touch Book", category: "Enchanted Books" },
  { name: "Protection IV Book", category: "Enchanted Books" },
  { name: "Sharpness V Book", category: "Enchanted Books" },
  { name: "Feather Falling IV Book", category: "Enchanted Books" },
  { name: "Shulker Box", category: "Blocks" },
  { name: "Shulker Shell", category: "Mob Drops" },
  { name: "Elytra", category: "Tools & Armor" },
  { name: "Heavy Core", category: "Collectibles & Rare" },
  { name: "Netherite Ingot", category: "Ingots" },
  { name: "Iron Ingot", category: "Ingots" },
  { name: "Gold Ingot", category: "Ingots" },
  { name: "Beacon", category: "Collectibles & Rare" },
  { name: "Totem of Undying", category: "Collectibles & Rare" },
  { name: "Golden Carrots", category: "Food & Potions" },
  { name: "Golden Apple", category: "Food & Potions" },
  { name: "Firework Rockets (Flight 1)", category: "Redstone" },
  { name: "Firework Rockets (Flight 3)", category: "Redstone" },
  { name: "Ender Pearls", category: "Mob Drops" },
  { name: "Blaze Rods", category: "Mob Drops" },
  { name: "Gunpowder", category: "Mob Drops" },
  { name: "Quartz Blocks", category: "Blocks" },
  { name: "Name Tag", category: "Pet items" },
  { name: "Saddle", category: "Pet items" },
  { name: "Wolf Armor", category: "Pet items" }
];

const tabSingleItemBtn = document.getElementById("tabSingleItemBtn");
const tabBulkItemBtn = document.getElementById("tabBulkItemBtn");
const bulkItemForm = document.getElementById("bulkItemForm");
const quickQtyBar = document.getElementById("quickQtyBar");
const itemSuggestDropdown = document.getElementById("itemSuggestDropdown");
const keepItemSettingsCheck = document.getElementById("keepItemSettingsCheck");
const keepSettingsLabel = document.getElementById("keepSettingsLabel");

const bulkFillExampleBtn = document.getElementById("bulkFillExampleBtn");
const bulkDefaultQty = document.getElementById("bulkDefaultQty");
const bulkDefaultPrice = document.getElementById("bulkDefaultPrice");
const bulkDefaultCategory = document.getElementById("bulkDefaultCategory");
const bulkDefaultCurrency = document.getElementById("bulkDefaultCurrency");
const bulkDefaultStock = document.getElementById("bulkDefaultStock");
const bulkItemsTextarea = document.getElementById("bulkItemsTextarea");
const bulkParsedCount = document.getElementById("bulkParsedCount");
const publishBulkBtn = document.getElementById("publishBulkBtn");

const RECENT_PRICES_PREFIX = "summitshops_recent_prices_v4_";
const recentPriceBar = document.getElementById("recentPriceBar");

let suggestActiveIdx = -1;

function inferCategoryFromName(name) {
  const lower = String(name || "").trim().toLowerCase();
  if (!lower) return null;

  if (lower.includes("ingot") || lower.includes("raw iron") || lower.includes("raw gold") || lower.includes("raw copper")) {
    return "Ingots";
  }
  if (lower.includes("name tag") || lower.includes("saddle") || lower.includes("horse armor") || lower.includes("wolf armor") || lower.includes("lead")) {
    return "Pet items";
  }
  if (
    lower.includes("sapling") || lower.includes("sappling") || lower.includes("flower") ||
    lower.includes("seed") || lower.includes("leaves") || lower.includes("fern") ||
    lower.includes("vine") || lower.includes("moss") || lower.includes("lily") ||
    lower.includes("orchid") || lower.includes("tulip") || lower.includes("daisy") ||
    lower.includes("poppy") || lower.includes("dandelion") || lower.includes("allium") ||
    lower.includes("cornflower") || lower.includes("rose") || lower.includes("azalea") ||
    lower.includes("bamboo") || lower.includes("sugar cane") || lower.includes("cactus") ||
    lower.includes("kelp") || lower.includes("seagrass") || lower.includes("spore blossom") ||
    lower.includes("dripleaf") || lower.includes("sweet berries") || lower.includes("glow berries") ||
    lower.includes("wheat") || lower.includes("nether wart") || lower.includes("propagule") ||
    lower.includes("cherry blossom") || lower.includes("pink petals")
  ) {
    return "Plants";
  }

  const exact = MC_ITEM_PRESETS.find((p) => p.name.toLowerCase() === lower);
  if (exact) return exact.category;

  if (isEnchantedBookItem(lower, "")) {
    return "Enchanted Books";
  }
  if (lower.includes("nautilus armor") || lower.includes("spear") || lower.includes("sword") || lower.includes("pickaxe") || lower.includes("axe") || lower.includes("shovel") || lower.includes("helmet") || lower.includes("chestplate") || lower.includes("leggings") || lower.includes("boots") || lower.includes("elytra") || lower.includes("trident") || lower.includes("mace") || lower.includes("netherite")) {
    return "Tools & Armor";
  }
  if (lower.includes("redstone") || lower.includes("piston") || lower.includes("observer") || lower.includes("repeater") || lower.includes("comparator") || lower.includes("hopper") || lower.includes("rocket")) {
    return "Redstone";
  }
  if (lower.includes("potion") || lower.includes("carrot") || lower.includes("steak") || lower.includes("apple") || lower.includes("bread") || lower.includes("chorus")) {
    return "Food & Potions";
  }
  if (lower.includes("pearl") || lower.includes("blaze") || lower.includes("gunpowder") || lower.includes("bone") || lower.includes("membrane") || lower.includes("ghast") || lower.includes("wither")) {
    return "Mob Drops";
  }
  if (
    lower.includes("cushion") || lower.includes("straw bed") || lower.includes("poplar") ||
    lower.includes("shulker") || lower.includes("stone") || lower.includes("wood") ||
    lower.includes("log") || lower.includes("plank") || lower.includes("glass") ||
    lower.includes("concrete") || lower.includes("terracotta") || lower.includes("wool") ||
    lower.includes("lantern") || lower.includes("quartz") || lower.includes("brick") ||
    lower.includes("ore") || lower.includes("dirt") || lower.includes("sand") ||
    lower.includes("gravel") || lower.includes("clay") || lower.includes("mud") ||
    lower.includes("deepslate") || lower.includes("obsidian") || lower.includes("mycelium") ||
    lower.includes("netherrack") || lower.includes("basalt") || lower.includes("tuff")
  ) {
    return "Blocks";
  }
  if (lower.includes("head") || lower.includes("disc") || lower.includes("trim") || lower.includes("beacon") || lower.includes("totem") || lower.includes("core") || lower.includes("key")) {
    return "Collectibles & Rare";
  }
  return null;
}

const CUSTOM_ICON_LOCAL_KEY = "summitshops_item_custom_icons_v1";

function getLocalCustomIconMap() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_ICON_LOCAL_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function getItemCustomIcon(item) {
  if (!item) return "";
  const dbIcon = cleanOptionalText(item.custom_icon);
  if (dbIcon) return dbIcon;
  const map = getLocalCustomIconMap();
  return cleanOptionalText(map[item.id]);
}

function setLocalItemCustomIcon(itemId, iconName) {
  if (!itemId) return;
  try {
    const map = getLocalCustomIconMap();
    const clean = String(iconName || "").trim();
    if (clean) map[itemId] = clean;
    else delete map[itemId];
    localStorage.setItem(CUSTOM_ICON_LOCAL_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function findCatalogSlugByLabel(cleanName) {
  if (!cleanName || !vanillaIconCatalog.length) return "";
  const stripped = cleanName.replace(/^minecraft:/, "").trim();
  const exact = vanillaIconCatalog.find(
    (e) => e.label.toLowerCase() === stripped || e.slug.toLowerCase() === stripped.replace(/\s+/g, "_")
  );
  return exact ? exact.slug : "";
}

function getExternalItemIconUrls(itemName, category = "", options = {}) {
  const clean = String(itemName || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!clean) return [];
  const catalogSlug = findCatalogSlugByLabel(clean);
  const catLower = String(category || "").trim().toLowerCase();
  const renderApiBase = "https://api.minecraftitems.xyz/api/item";
  const mcIconsBase = "https://cdn.jsdelivr.net/gh/Krutoy242/mc-icons@master/i";
  const mcAssetsBase = MC_ASSETS_26_3_BASE;

  const normalizeGrammar = (raw) => {
    let s = raw
      .replace(/^minecraft:/, "")
      .replace(/sappling/g, "sapling")
      .replace(/restone/g, "redstone")
      .replace(/cinnebar/g, "cinnabar")
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

    const blockOfMatch = s.match(/^blocks?_of_(.+)$/);
    if (blockOfMatch) {
      let mat = blockOfMatch[1];
      if (mat.endsWith("s") && mat.length > 3 && !mat.endsWith("glass") && !mat.endsWith("grass")) {
        mat = mat.slice(0, -1);
      }
      s = `${mat}_block`;
    }

    const potionMatch = s.match(/^(splash_potion|lingering_potion|potion)_of_.+$/) || s.match(/^.+_(potion|splash_potion|lingering_potion)$/);
    if (potionMatch) {
      s = potionMatch[1].startsWith("potion") || potionMatch[1].endsWith("_potion") ? potionMatch[1] : "potion";
      if (s === "splash") s = "splash_potion";
      if (s === "lingering") s = "lingering_potion";
    }

    return s;
  };

  const baseSlug = clean
    .replace(/^minecraft:/, "")
    .replace(/['’]/g, "_")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const grammarSlug = normalizeGrammar(clean);
  const normalizedEnchSlug = normalizeEnchantmentKey(clean).replace(/\s+/g, "_");

  const singularVariants = (s) => {
    if (!s) return [];
    const out = [s];
    if (s.endsWith("ches") || s.endsWith("shes") || s.endsWith("sses") || s.endsWith("xes") || s.endsWith("zes")) {
      out.push(s.slice(0, -2));
    }
    if (s.endsWith("s") && s.length > 3 && !s.endsWith("glass") && !s.endsWith("grass")) {
      out.push(s.slice(0, -1));
    }
    return out;
  };

  const hornCalls = new Set(["admire", "call", "seek", "sing", "ponder", "dream", "yearn", "feel"]);
  const animatedFrameAliases = {
    clock: "clock_00",
    compass: "compass_16",
    recovery_compass: "recovery_compass_16",
    crossbow: "crossbow_standby"
  };
  const extraFallbacks = [];
  if (hornCalls.has(clean)) {
    extraFallbacks.push("goat_horn");
  }
  const aliasMatch = animatedFrameAliases[grammarSlug] || animatedFrameAliases[baseSlug] || "";

  // Enchanted books use the vanilla `enchanted_book` sprite directly so they load in one CDN request.
  const isEnchBook = isEnchantedBookItem(clean, catLower);

  const rawCandidates = Array.from(
    new Set([
      ...(isEnchBook ? ["enchanted_book"] : []),
      ...(aliasMatch ? [aliasMatch] : []),
      ...(catalogSlug ? [catalogSlug] : []),
      ...singularVariants(grammarSlug),
      ...singularVariants(baseSlug),
      ...(isEnchBook && normalizedEnchSlug ? [normalizedEnchSlug] : []),
      ...extraFallbacks
    ].filter((s) => Boolean(s) && /^[a-z0-9_.-]+$/.test(s)))
  );

  // Once the vanilla texture index is loaded, filter out custom/non-vanilla phrases immediately
  // so custom player items render crisp letter fallback badges with zero 404 / ORB network errors.
  const slugCandidates =
    vanillaSlugSet.size > 500
      ? rawCandidates.filter((s) => vanillaSlugSet.has(s))
      : rawCandidates;

  if (!slugCandidates.length) return [];

  const pushCdnUrls = (out) => {
    for (const c of slugCandidates) {
      if (catLower === "blocks") {
        out.push(
          `${MC_ASSETS_26_4_BASE}/block/${c}.png`,
          `${MC_ASSETS_26_4_BASE}/block/${c}_top.png`,
          `${MC_ASSETS_26_4_BASE}/item/${c}.png`,
          `${mcAssetsBase}/block/${c}.png`,
          `${mcAssetsBase}/block/${c}_top.png`,
          `${mcAssetsBase}/item/${c}.png`
        );
      } else {
        out.push(
          `${MC_ASSETS_26_4_BASE}/item/${c}.png`,
          `${MC_ASSETS_26_4_BASE}/block/${c}.png`,
          `${mcAssetsBase}/item/${c}.png`,
          `${mcAssetsBase}/block/${c}.png`,
          `${mcAssetsBase}/block/${c}_top.png`
        );
      }
    }
  };

  const pushRenderApiUrls = (out) => {
    for (const c of slugCandidates) {
      out.push(`${renderApiBase}/${c}`);
    }
  };

  const urls = [];
  if (options.preferFastCdn) {
    pushCdnUrls(urls);
    pushRenderApiUrls(urls);
  } else {
    // Prefer 3D isometric renders from api.minecraftitems.xyz first (SummitShops OLD style),
    // with fast 26.4 / 26.3 jsDelivr textures as immediate fallbacks.
    pushRenderApiUrls(urls);
    pushCdnUrls(urls);
  }
  return urls;
}

function handleItemIconLoad(img) {
  if (img && img.naturalWidth > 0 && img.naturalHeight > img.naturalWidth * 1.5) {
    img.classList.add("is-spritesheet");
  }
}



const POTION_EFFECT_TEXTURE_SLUGS = {
  "fire resistance": "fire_resistance",
  "healing": "instant_health",
  "instant health": "instant_health",
  "regeneration": "regeneration",
  "swiftness": "speed",
  "speed": "speed",
  "strength": "strength",
  "night vision": "night_vision",
  "invisibility": "invisibility",
  "water breathing": "water_breathing",
  "leaping": "jump_boost",
  "jump boost": "jump_boost",
  "slow falling": "slow_falling",
  "turtle master": "resistance",
  "poison": "poison",
  "harming": "instant_damage",
  "instant damage": "instant_damage",
  "weakness": "weakness",
  "slowness": "slowness",
  "luck": "luck",
  "decay": "wither",
  "wind charging": "wind_charged",
  "weaving": "weaving",
  "oozing": "oozing",
  "infested": "infested"
};

function getSeparatePotionIconUrls(itemName, category = "", potionInfo = null) {
  const clean = String(itemName || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!clean && !potionInfo) return [];

  const rawEff = String(potionInfo?.effect || "").trim().toLowerCase();
  const mappedEffectSlug =
    POTION_EFFECT_TEXTURE_SLUGS[rawEff] ||
    (rawEff ? rawEff.replace(/[^a-z0-9]+/g, "_") : "");

  const effectSpriteBases = [
    `${MC_ASSETS_26_4_BASE}/mob_effect`,
    `${MC_ASSETS_26_3_BASE}/mob_effect`
  ];

  const urls = [];
  if (mappedEffectSlug) {
    for (const base of effectSpriteBases) {
      urls.push(`${base}/${encodeURIComponent(mappedEffectSlug)}.png`);
    }
  }
  return urls;
}

function externalItemIconHtml(itemName, className = "item-row-icon", category = "", customIcon = "", showSetIconBtn = false, options = {}) {
  const effectiveName = String(customIcon || "").trim() || String(itemName || "").trim();
  const isEnchBook = !String(customIcon || "").trim() && isEnchantedBookItem(itemName, category);
  const finalClass = isEnchBook ? `${className} is-enchanted-book` : className;
  const urls = getExternalItemIconUrls(effectiveName, customIcon ? "" : category, options);
  const badgeChar = escapeHtml((String(itemName || "?").trim()[0] || "?").toUpperCase());
  const isCard = className.includes("item-card-icon");
  const isTbl = className.includes("item-tbl-icon");
  const badgeClass = isCard ? "item-icon-fallback is-card" : isTbl ? "item-icon-fallback is-tbl" : "item-icon-fallback";
  if (!urls.length) {
    return `<span class="${badgeClass}" style="display:inline-flex;" aria-hidden="true">${badgeChar}</span>`;
  }
  const potionInfo = !String(customIcon || "").trim() ? getPotionEffectInfo(itemName, category) : null;
  const potionTintStyle = potionInfo
    ? ` style="border-color:${escapeHtml(potionInfo.color)};box-shadow:0 0 10px ${escapeHtml(potionInfo.color)}66;filter:drop-shadow(0 0 4px ${escapeHtml(potionInfo.color)}88);"`
    : "";
  const potionOverlayHtml = potionInfo
    ? `<span class="potion-liquid-tint" style="background:${escapeHtml(potionInfo.color)};" title="${escapeHtml(potionInfo.effect)}"></span>`
    : "";
  const potionApiUrls = potionInfo ? getSeparatePotionIconUrls(itemName, category, potionInfo) : [];
  const effectiveUrls = potionApiUrls.length ? [...potionApiUrls, ...urls] : urls;
  const effectiveFallbackList = JSON.stringify(effectiveUrls.slice(1)).replace(/"/g, "&quot;");
  const revealAttr = showSetIconBtn ? ' data-reveal-set-icon="1"' : "";
  const imgTag = `<img class="${finalClass}" src="${escapeHtml(effectiveUrls[0])}" data-mc-icon="1" data-fallbacks="${effectiveFallbackList}"${revealAttr} alt="" decoding="async"${potionTintStyle} /><span class="${badgeClass}" style="display:none;" aria-hidden="true">${badgeChar}</span>`;
  return potionOverlayHtml ? `<span class="potion-icon-wrap">${imgTag}${potionOverlayHtml}</span>` : imgTag;
}


const POTION_EFFECT_COLORS = {
  "fire resistance": "#f97316",
  "healing": "#ef4444",
  "instant health": "#ef4444",
  "regeneration": "#ec4899",
  "swiftness": "#38bdf8",
  "speed": "#38bdf8",
  "strength": "#991b1b",
  "night vision": "#3b82f6",
  "invisibility": "#94a3b8",
  "water breathing": "#2563eb",
  "leaping": "#22c55e",
  "jump boost": "#22c55e",
  "slow falling": "#e2e8f0",
  "turtle master": "#a8a29e",
  "poison": "#65a30d",
  "harming": "#7f1d1d",
  "instant damage": "#7f1d1d",
  "weakness": "#52525b",
  "slowness": "#64748b",
  "wind charging": "#bae6fd",
  "weaving": "#a1a1aa",
  "oozing": "#84cc16",
  "infested": "#78716c",
  "luck": "#16a34a",
  "decay": "#27272a"
};

function getPotionEffectInfo(itemName = "", category = "") {
  const raw = String(itemName || "").trim().toLowerCase();
  if (!raw) return null;
  const catLower = String(category || "").trim().toLowerCase();
  const hasPotionWord = /\b(potion|splash|lingering)\b/.test(raw) || catLower === "food & potions";
  if (!hasPotionWord) return null;

  for (const [effectName, hexColor] of Object.entries(POTION_EFFECT_COLORS)) {
    if (raw.includes(effectName)) {
      const isSplash = raw.includes("splash");
      const isLingering = raw.includes("lingering");
      const baseTextureSlug = isLingering ? "lingering_potion" : isSplash ? "splash_potion" : "potion";
      return {
        effect: effectName,
        color: hexColor,
        baseTextureSlug,
        isSplash,
        isLingering
      };
    }
  }
  return null;
}

function buildPotionCatalogEntries() {
  const entries = [];
  const effects = [
    "Fire Resistance",
    "Healing",
    "Instant Health",
    "Regeneration",
    "Swiftness",
    "Speed",
    "Strength",
    "Night Vision",
    "Invisibility",
    "Water Breathing",
    "Leaping",
    "Jump Boost",
    "Slow Falling",
    "Turtle Master",
    "Poison",
    "Harming",
    "Instant Damage",
    "Weakness",
    "Slowness",
    "Luck",
    "Decay",
    "Wind Charging",
    "Weaving",
    "Oozing",
    "Infested"
  ];
  for (const eff of effects) {
    const effSlug = eff.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    entries.push({ slug: `potion_of_${effSlug}`, label: `Potion of ${eff}` });
    entries.push({ slug: `splash_potion_of_${effSlug}`, label: `Splash Potion of ${eff}` });
    entries.push({ slug: `lingering_potion_of_${effSlug}`, label: `Lingering Potion of ${eff}` });
  }
  return entries;
}

function buildEnchantedBookCatalogEntries() {
  const maxLevels = {
    "aqua affinity": "",
    "bane of arthropods": "V",
    "blast protection": "IV",
    breach: "IV",
    channeling: "",
    cleaving: "III",
    "curse of binding": "",
    "curse of vanishing": "",
    density: "V",
    "depth strider": "III",
    efficiency: "V",
    "feather falling": "IV",
    "fire aspect": "II",
    "fire protection": "IV",
    flame: "",
    fortune: "III",
    "frost walker": "II",
    impaling: "V",
    infinity: "",
    knockback: "II",
    looting: "III",
    loyalty: "III",
    "luck of the sea": "III",
    lure: "III",
    mending: "",
    multishot: "",
    piercing: "IV",
    power: "V",
    "projectile protection": "IV",
    protection: "IV",
    punch: "II",
    "quick charge": "III",
    respiration: "III",
    riptide: "III",
    sharpness: "V",
    "silk touch": "",
    smite: "V",
    "soul speed": "III",
    "sweeping edge": "III",
    "swift sneak": "III",
    thorns: "III",
    unbreaking: "III",
    "wind burst": "III"
  };
  const entries = [];
  for (const ench of KNOWN_ENCHANTMENTS) {
    const title = ench
      .split(" ")
      .map((w) => (w === "of" ? "of" : w[0].toUpperCase() + w.slice(1)))
      .join(" ");
    const lvl = maxLevels[ench] ? ` ${maxLevels[ench]}` : "";
    const label = `${title}${lvl} Book`;
    entries.push({
      slug: ench.replace(/[^a-z0-9]+/g, "_") + "_book",
      iconSlug: "enchanted_book",
      label,
      category: "Enchanted Books",
      synthetic: true
    });
  }
  return entries;
}

function searchVanillaRegistryItems(rawQuery, limit = 6) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return [];
  const qSlug = q.replace(/\s+/g, "_");
  const combinedCatalog = [
    ...(vanillaIconCatalog || []),
    ...buildEnchantedBookCatalogEntries(),
    ...buildPotionCatalogEntries().map((p) => ({ ...p, synthetic: true }))
  ];
  const seenLabels = new Set();

  const matches = [];
  for (const entry of combinedCatalog) {
    const labelLower = entry.label.toLowerCase();
    if (seenLabels.has(labelLower)) continue;
    const slugLower = entry.slug.toLowerCase();
    if (labelLower.includes(q) || slugLower.includes(qSlug)) {
      seenLabels.add(labelLower);
      let rank = 3;
      if (labelLower === q || slugLower === qSlug) rank = 0;
      else if (labelLower.startsWith(q) || slugLower.startsWith(qSlug)) rank = 1;
      else if (labelLower.split(/\s+/).some((w) => w.startsWith(q))) rank = 2;
      matches.push({ entry, rank });
    }
  }

  matches.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.entry.label.length !== b.entry.label.length) return a.entry.label.length - b.entry.label.length;
    return a.entry.label.localeCompare(b.entry.label);
  });

  return matches.slice(0, limit).map((m) => m.entry);
}

function hideItemSuggestions() {
  suggestActiveIdx = -1;
  if (itemSuggestDropdown) {
    itemSuggestDropdown.innerHTML = "";
    itemSuggestDropdown.classList.add("hidden");
  }
}

async function renderItemSuggestions() {
  if (!itemSuggestDropdown || !inputItemName) return;
  const rawQuery = inputItemName.value.trim();
  if (!rawQuery) {
    hideItemSuggestions();
    return;
  }

  await ensureVanillaIconCatalog();
  if (inputItemName.value.trim() !== rawQuery) return;

  const matches = searchVanillaRegistryItems(rawQuery, 6);
  if (!matches.length) {
    // Custom item name that doesn't match any real vanilla item -> show nothing
    hideItemSuggestions();
    return;
  }

  suggestActiveIdx = -1;
  itemSuggestDropdown.innerHTML = matches
    .map((m, idx) => {
      const cat = m.category || inferCategoryFromName(m.label) || inferCategoryFromName(m.slug) || "Other";
      const iconName = m.iconSlug || (m.synthetic ? m.label : m.slug);
      const customOverride = m.synthetic ? (m.iconSlug || "") : m.slug;
      const autoSlugAttr = m.synthetic ? "" : escapeHtml(m.slug);
      return `<button type="button" class="item-suggest-option" data-suggest-idx="${idx}" data-suggest-name="${escapeHtml(m.label)}" data-suggest-slug="${autoSlugAttr}" data-suggest-cat="${escapeHtml(cat)}">
        <span class="custom-icon-opt-left">
          ${externalItemIconHtml(iconName, "item-row-icon", cat, customOverride, false, { preferFastCdn: true })}
          <span>${escapeHtml(m.label)}</span>
        </span>
        <span class="item-suggest-meta">${escapeHtml(m.iconSlug || m.slug)}</span>
      </button>`;
    })
    .join("");
  itemSuggestDropdown.classList.remove("hidden");
}

function getRecentPricesStorageKey() {
  const uid = currentUser?.id || "guest";
  return `${RECENT_PRICES_PREFIX}${uid}`;
}

function getRecentPrices(limit = 4) {
  const ordered = [];
  const seen = new Set();

  try {
    const stored = JSON.parse(localStorage.getItem(getRecentPricesStorageKey()) || "[]");
    if (Array.isArray(stored)) {
      for (const val of stored) {
        const num = Number(val);
        if (Number.isFinite(num) && num >= 0 && !seen.has(num)) {
          seen.add(num);
          ordered.push(num);
          if (ordered.length >= limit) return ordered;
        }
      }
    }
  } catch {
    // Ignore storage errors
  }

  const myShopIds = new Set(getMyShops().map((s) => s.id));
  const myOwnItems = allItems.filter((i) => myShopIds.has(i.shop_id));
  for (const item of myOwnItems) {
    const num = Number(item?.price);
    if (Number.isFinite(num) && num >= 0 && !seen.has(num)) {
      seen.add(num);
      ordered.push(num);
      if (ordered.length >= limit) break;
    }
  }
  return ordered;
}

function recordUsedPrice(priceVal) {
  const num = Number(priceVal);
  if (!Number.isFinite(num) || num < 0) return;
  try {
    const key = getRecentPricesStorageKey();
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    const next = [num, ...(Array.isArray(stored) ? stored.map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n !== num) : [])].slice(0, 8);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  renderRecentPriceChips();
}

function renderRecentPriceChips() {
  if (!recentPriceBar) return;
  const prices = getRecentPrices(4);
  if (!prices.length) {
    recentPriceBar.innerHTML = "";
    return;
  }
  recentPriceBar.innerHTML = prices
    .map((p) => `<button type="button" class="qty-chip" data-set-price="${escapeHtml(p)}" title="Your recent price: ${escapeHtml(p)}">${escapeHtml(p)}</button>`)
    .join("");
}

const VANILLA_CATALOG_CACHE_KEY = "summitshops_item_db_26_4";
const MC_ASSETS_26_4_BASE = "https://cdn.jsdelivr.net/gh/InventivetalentDev/minecraft-assets@26.4-pre-3/assets/minecraft/textures";
const MC_ASSETS_26_3_BASE = "https://cdn.jsdelivr.net/gh/InventivetalentDev/minecraft-assets@26.3/assets/minecraft/textures";
let vanillaIconCatalog = [];
let vanillaSlugSet = new Set();
let vanillaCatalogPromise = null;

function rebuildVanillaSlugSet(list) {
  const next = new Set(["enchanted_book", "goat_horn", "clock_00", "compass_16", "recovery_compass_16", "crossbow_standby", "potion", "splash_potion", "lingering_potion"]);
  for (const entry of list || []) {
    if (entry && entry.slug) next.add(String(entry.slug).toLowerCase());
  }
  vanillaSlugSet = next;
}

try {
  const bootCached = JSON.parse(localStorage.getItem(VANILLA_CATALOG_CACHE_KEY) || "null");
  if (Array.isArray(bootCached) && bootCached.length > 500) {
    vanillaIconCatalog = bootCached;
    rebuildVanillaSlugSet(bootCached);
  }
} catch {}

function formatCatalogLabel(slug) {
  return String(slug || "")
    .replace(/^minecraft:/, "")
    .split("_")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

async function ensureVanillaIconCatalog() {
  if (vanillaIconCatalog.length > 0) return vanillaIconCatalog;
  if (vanillaCatalogPromise) return vanillaCatalogPromise;

  vanillaCatalogPromise = (async () => {
    try {
      const cached = JSON.parse(localStorage.getItem(VANILLA_CATALOG_CACHE_KEY) || "null");
      if (Array.isArray(cached) && cached.length > 500) {
        vanillaIconCatalog = cached;
        rebuildVanillaSlugSet(cached);
        return vanillaIconCatalog;
      }
    } catch {}

    const slugMap = new Map();
    const registerEntry = (slug, label = "") => {
      const s = String(slug || "").trim().toLowerCase().replace(/^minecraft:/, "");
      if (!s || s === "air") return;
      const cleanLabel = String(label || "").trim() || formatCatalogLabel(s);
      if (!slugMap.has(s)) {
        slugMap.set(s, { slug: s, label: cleanLabel });
      }
    };

    // 1. Fetch 26.4 / latest minecraft-data items.json first (including pc_26_4 branch if published)
    const data26_4_urls = [
      "https://raw.githubusercontent.com/PrismarineJS/minecraft-data/pc_26_4/data/pc/26.4/items.json",
      "https://cdn.jsdelivr.net/gh/PrismarineJS/minecraft-data@pc_26_4/data/pc/26.4/items.json",
      "https://raw.githubusercontent.com/PrismarineJS/minecraft-data/master/data/pc/26.4/items.json",
      "https://raw.githubusercontent.com/PrismarineJS/minecraft-data/master/data/pc/1.21.4/items.json",
      "https://cdn.jsdelivr.net/gh/PrismarineJS/minecraft-data@master/data/pc/1.21.4/items.json"
    ];
    for (const url of data26_4_urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const itemsJson = await res.json();
        if (Array.isArray(itemsJson) && itemsJson.length > 0) {
          for (const it of itemsJson) {
            registerEntry(it?.name, it?.displayName);
          }
          if (slugMap.size > 500) break;
        }
      } catch {}
    }

    // 2. Fetch 26.4 & 26.3 item and block texture lists from InventivetalentDev/minecraft-assets
    const assetListUrls = [
      `${MC_ASSETS_26_4_BASE}/item/_list.json`,
      "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/26.4-pre-3/assets/minecraft/textures/item/_list.json",
      `${MC_ASSETS_26_3_BASE}/item/_list.json`,
      "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/26.3/assets/minecraft/textures/item/_list.json",
      `${MC_ASSETS_26_4_BASE}/block/_list.json`,
      `${MC_ASSETS_26_3_BASE}/block/_list.json`
    ];
    for (const url of assetListUrls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          for (const f of data) {
            if (typeof f !== "string" || !f.endsWith(".png")) continue;
            const slug = f.slice(0, -4).trim();
            registerEntry(slug);
            const strippedBlock = slug.replace(/_(top|bottom|side|front|back|end)$/, "");
            if (strippedBlock !== slug) {
              registerEntry(strippedBlock);
            }
          }
        }
      } catch {}
    }

    // 3. Fallback icon index if external asset lists were unreachable
    if (slugMap.size < 500) {
      try {
        const res2 = await fetch("https://data.jsdelivr.com/v1/packages/gh/Krutoy242/mc-icons@master/flat");
        if (res2.ok) {
          const pkg = await res2.json();
          const files = Array.isArray(pkg?.files) ? pkg.files : [];
          for (const f of files) {
            const n = String(f.name || "");
            if (n.startsWith("/i/") && n.endsWith(".png")) {
              registerEntry(n.slice(3, -4));
            }
          }
        }
      } catch {}
    }

    if (slugMap.size > 0) {
      vanillaIconCatalog = Array.from(slugMap.values());
      rebuildVanillaSlugSet(vanillaIconCatalog);
      try {
        localStorage.setItem(VANILLA_CATALOG_CACHE_KEY, JSON.stringify(vanillaIconCatalog));
      } catch {}
      if (typeof renderAll === "function" && allItems.length > 0) {
        setTimeout(() => renderAll(), 0);
      }
      return vanillaIconCatalog;
    }

    vanillaCatalogPromise = null;
    return vanillaIconCatalog;
  })();

  return vanillaCatalogPromise;
}

function attachCustomIconAutocomplete(inputEl, dropdownEl, getPreviewFn) {
  if (!inputEl || !dropdownEl) return;
  let activeIdx = -1;

  const hide = () => {
    activeIdx = -1;
    dropdownEl.innerHTML = "";
    dropdownEl.classList.add("hidden");
  };

  const render = async () => {
    const rawQuery = inputEl.value.trim();
    if (!rawQuery) {
      hide();
      return;
    }
    const q = rawQuery.toLowerCase();
    const qSlug = q.replace(/\s+/g, "_");

    const catalog = await ensureVanillaIconCatalog();
    if (inputEl.value.trim().toLowerCase() !== q) return;

    const seen = new Set();
    const pool = [];

    for (const item of allItems || []) {
      const ci = getItemCustomIcon(item);
      if (ci && !seen.has(ci.toLowerCase())) {
        seen.add(ci.toLowerCase());
        pool.push({ slug: ci, label: formatCatalogLabel(ci) });
      }
    }
    for (const entry of catalog) {
      if (!seen.has(entry.slug)) {
        seen.add(entry.slug);
        pool.push(entry);
      }
    }

    const matches = pool.filter(
      (e) => e.slug.includes(qSlug) || e.label.toLowerCase().includes(q)
    );

    if (!matches.length) {
      hide();
      return;
    }

    matches.sort((a, b) => {
      const aExact = a.slug === qSlug || a.label.toLowerCase() === q ? 0 : 1;
      const bExact = b.slug === qSlug || b.label.toLowerCase() === q ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      const aStarts = a.slug.startsWith(qSlug) || a.label.toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.slug.startsWith(qSlug) || b.label.toLowerCase().startsWith(q) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.label.localeCompare(b.label);
    });

    activeIdx = -1;
    dropdownEl.innerHTML = matches
      .slice(0, 4)
      .map(
        (m, idx) => `<button type="button" class="item-suggest-option" data-icon-opt-idx="${idx}" data-icon-slug="${escapeHtml(m.slug)}">
          <span class="custom-icon-opt-left">
            ${externalItemIconHtml(m.slug, "item-row-icon", "", m.slug, false)}
            <span>${escapeHtml(m.label)}</span>
          </span>
          <span class="item-suggest-meta">${escapeHtml(m.slug)}</span>
        </button>`
      )
      .join("");
    dropdownEl.classList.remove("hidden");
  };

  inputEl.addEventListener("input", render);

  inputEl.addEventListener("keydown", (e) => {
    if (dropdownEl.classList.contains("hidden")) return;
    const opts = Array.from(dropdownEl.querySelectorAll("[data-icon-slug]"));
    if (!opts.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("active", i === activeIdx));
      opts[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + opts.length) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("active", i === activeIdx));
      opts[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && activeIdx >= 0 && opts[activeIdx]) {
      e.preventDefault();
      inputEl.value = opts[activeIdx].dataset.iconSlug;
      hide();
      if (typeof getPreviewFn === "function") getPreviewFn();
    } else if (e.key === "Escape") {
      hide();
    }
  });

  dropdownEl.addEventListener("mousedown", (e) => {
    const opt = e.target.closest("[data-icon-slug]");
    if (!opt) return;
    e.preventDefault();
    inputEl.value = opt.dataset.iconSlug;
    hide();
    if (typeof getPreviewFn === "function") getPreviewFn();
  });

  inputEl.addEventListener("blur", () => {
    setTimeout(hide, 120);
  });
}

function initItemAutocomplete() {
  hideItemSuggestions();
  renderRecentPriceChips();
  ensureVanillaIconCatalog();
  attachCustomIconAutocomplete(
    inputItemCustomIcon,
    document.getElementById("inputItemCustomIconDropdown"),
    () => updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory)
  );
  attachCustomIconAutocomplete(
    document.getElementById("adminInputItemCustomIcon"),
    document.getElementById("adminInputItemCustomIconDropdown"),
    () => updateItemIconPreview(
      document.getElementById("adminInputItemName"),
      document.getElementById("adminInputItemCustomIcon"),
      document.getElementById("adminInputItemIconPreview"),
      document.getElementById("adminInputItemCategory")
    )
  );
}

if (recentPriceBar) {
  recentPriceBar.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-set-price]");
    if (!chip || !inputItemPrice) return;
    inputItemPrice.value = chip.dataset.setPrice;
    inputItemNotes.focus();
  });
}

function findMatchingOtherShopListings(itemName, excludeShopId = null) {
  const target = String(itemName || "").trim().toLowerCase();
  if (!target || target.length < 2) return [];
  const shopById = new Map((allShops || []).map((s) => [s.id, s]));
  const seen = new Set();
  const results = [];

  for (const it of allItems || []) {
    if (excludeShopId && it.shop_id === excludeShopId) continue;
    const nameLower = String(it.item_name || "").trim().toLowerCase();
    if (!nameLower) continue;
    if (nameLower === target || nameLower.includes(target) || target.includes(nameLower)) {
      const shop = shopById.get(it.shop_id) || {};
      const shopName = shop.shop_name || shop.mc_username || "Other Shop";
      const cur = (it.currency || DEFAULT_CURRENCY).toLowerCase();
      const key = `${shopName.toLowerCase()}::${it.quantity}::${it.price}::${cur}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        item: it,
        shopName,
        exact: nameLower === target
      });
    }
  }

  results.sort((a, b) => (a.exact === b.exact ? 0 : a.exact ? -1 : 1));
  return results.slice(0, 4);
}

function renderOtherShopListingsHint(itemName, boxEl, excludeShopId) {
  if (!boxEl) return;
  const matches = findMatchingOtherShopListings(itemName, excludeShopId);
  if (!matches.length) {
    boxEl.innerHTML = "";
    boxEl.classList.add("hidden");
    return;
  }

  boxEl.innerHTML = `
    <span class="other-listings-label">Also sold at:</span>
    <div class="other-listings-chips">
      ${matches
        .map(
          (m) => `<button type="button" class="other-listing-chip"
            data-fill-qty="${escapeHtml(m.item.quantity)}"
            data-fill-price="${escapeHtml(m.item.price)}"
            data-fill-currency="${escapeHtml(m.item.currency || DEFAULT_CURRENCY)}"
            data-fill-cat="${escapeHtml(m.item.category || "")}"
            data-fill-notes="${escapeHtml(m.item.notes || "")}"
            title="Click to autofill ${escapeHtml(m.item.price)} ${escapeHtml(m.item.currency || DEFAULT_CURRENCY)} (x${escapeHtml(m.item.quantity)})"
          >
            <strong>${escapeHtml(m.shopName)}</strong>: ${escapeHtml(m.item.price)} ${escapeHtml(m.item.currency || DEFAULT_CURRENCY)} <span class="muted">(x${escapeHtml(m.item.quantity)})</span>
          </button>`
        )
        .join("")}
    </div>
  `;
  boxEl.classList.remove("hidden");
}

function applyVanillaItemSuggestion(opt) {
  if (!opt) return;
  const chosenName = opt.dataset.suggestName;
  const chosenSlug = opt.dataset.suggestSlug || "";
  const chosenCat = opt.dataset.suggestCat;
  inputItemName.value = chosenName;
  if (!editItemId.value) {
    inputItemCategory.value = chosenCat || inferCategoryFromName(chosenName) || inputItemCategory.value;
  }
  const plainSlug = chosenName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (inputItemCustomIcon && chosenSlug && chosenSlug !== plainSlug) {
    inputItemCustomIcon.value = chosenSlug;
  }
  updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);
  renderOtherShopListingsHint(chosenName, document.getElementById("otherShopListingsBox"), selectedProfileShopId);
  hideItemSuggestions();
  inputItemPrice.focus();
}

if (itemSuggestDropdown) {
  itemSuggestDropdown.addEventListener("mousedown", (e) => {
    const opt = e.target.closest("[data-suggest-name]");
    if (!opt) return;
    e.preventDefault();
    applyVanillaItemSuggestion(opt);
  });
}

if (inputItemCustomIcon) {
  inputItemCustomIcon.addEventListener("input", () => {
    updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);
  });
}
if (inputItemName) {
  inputItemName.addEventListener("input", () => {
    updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);
  });
}
if (inputItemCategory) {
  inputItemCategory.addEventListener("change", () => {
    updateItemIconPreview(inputItemName, inputItemCustomIcon, inputItemIconPreview, inputItemCategory);
  });
}

const otherShopListingsBox = document.getElementById("otherShopListingsBox");
if (otherShopListingsBox) {
  otherShopListingsBox.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-fill-price]");
    if (!chip) return;
    if (chip.dataset.fillQty) inputItemQty.value = chip.dataset.fillQty;
    if (chip.dataset.fillPrice !== undefined) inputItemPrice.value = chip.dataset.fillPrice;
    if (chip.dataset.fillCurrency) setCurrencyFormValue(chip.dataset.fillCurrency);
    if (chip.dataset.fillCat && !editItemId.value) inputItemCategory.value = chip.dataset.fillCat;
    if (chip.dataset.fillNotes && !inputItemNotes.value) inputItemNotes.value = chip.dataset.fillNotes;
    showToast(`Filled ${chip.dataset.fillPrice} ${chip.dataset.fillCurrency} (x${chip.dataset.fillQty})`);
  });
}

if (inputItemName) {
  inputItemName.addEventListener("input", () => {
    if (!editItemId.value) {
      const inferred = inferCategoryFromName(inputItemName.value);
      if (inferred) {
        inputItemCategory.value = inferred;
      }
    }
    renderItemSuggestions();
    renderOtherShopListingsHint(inputItemName.value, otherShopListingsBox, selectedProfileShopId);
  });

  inputItemName.addEventListener("keydown", (e) => {
    if (!itemSuggestDropdown || itemSuggestDropdown.classList.contains("hidden")) return;
    const opts = Array.from(itemSuggestDropdown.querySelectorAll("[data-suggest-name]"));
    if (!opts.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      suggestActiveIdx = (suggestActiveIdx + 1) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("active", i === suggestActiveIdx));
      opts[suggestActiveIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      suggestActiveIdx = (suggestActiveIdx - 1 + opts.length) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("active", i === suggestActiveIdx));
      opts[suggestActiveIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && suggestActiveIdx >= 0 && opts[suggestActiveIdx]) {
      e.preventDefault();
      applyVanillaItemSuggestion(opts[suggestActiveIdx]);
    } else if (e.key === "Escape") {
      hideItemSuggestions();
    }
  });

  inputItemName.addEventListener("blur", () => {
    setTimeout(hideItemSuggestions, 120);
  });
}

if (quickQtyBar) {
  quickQtyBar.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-set-qty]");
    if (!chip) return;
    inputItemQty.value = chip.dataset.setQty;
    inputItemPrice.focus();
  });
}

if (tabSingleItemBtn && tabBulkItemBtn) {
  tabSingleItemBtn.addEventListener("click", () => {
    if (profileStockComposerMode === "single" && !editItemId.value) {
      setProfileStockComposerMode(null);
      return;
    }
    resetItemForm(false);
    setProfileStockComposerMode("single");
    inputItemName?.focus();
  });

  tabBulkItemBtn.addEventListener("click", () => {
    if (profileStockComposerMode === "bulk") {
      setProfileStockComposerMode(null);
      return;
    }
    setProfileStockComposerMode("bulk");
  });
}

function parseBulkLines(rawText) {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const defaultQty = Math.max(1, parseInt(bulkDefaultQty?.value, 10) || 1);
  const rawDefaultPrice = bulkDefaultPrice?.value;
  const defaultPrice = rawDefaultPrice !== "" && rawDefaultPrice !== undefined ? Number(rawDefaultPrice) : 1;
  const fallbackPrice = Number.isFinite(defaultPrice) && defaultPrice >= 0 ? defaultPrice : 1;
  const defaultCat = bulkDefaultCategory?.value || "Other";
  const defaultCur = (bulkDefaultCurrency?.value || DEFAULT_CURRENCY).trim() || DEFAULT_CURRENCY;
  const defaultStock = bulkDefaultStock?.value || "in_stock";

  const parsed = [];
  for (const line of lines) {
    const sep = line.includes("|") ? "|" : line.includes(",") ? "," : null;
    if (sep) {
      const parts = line.split(sep).map((p) => p.trim());
      const name = parts[0];
      if (!name) continue;
      let qty = defaultQty;
      let price = fallbackPrice;
      let notes = "";

      if (parts.length === 2) {
        const p1 = Number(parts[1]);
        if (Number.isFinite(p1) && p1 >= 0) price = p1;
      } else if (parts.length >= 3) {
        qty = Math.max(1, parseInt(parts[1], 10) || defaultQty);
        const p2 = Number(parts[2]);
        if (Number.isFinite(p2) && p2 >= 0) price = p2;
        notes = parts.slice(3).join(sep === "," ? ", " : " | ").trim();
      }

      parsed.push({
        item_name: name.slice(0, 80),
        category: inferCategoryFromName(name) || defaultCat,
        quantity: qty,
        price,
        currency: defaultCur,
        stock_status: defaultStock,
        notes: notes.slice(0, 120)
      });
    } else {
      const m = line.match(/^(.+?)(?:\s+-\s+|:\s+)(\d+(?:\.\d+)?)$/);
      if (m) {
        const name = m[1].trim();
        const price = Number(m[2]);
        if (!name || !Number.isFinite(price) || price < 0) continue;
        parsed.push({
          item_name: name.slice(0, 80),
          category: inferCategoryFromName(name) || defaultCat,
          quantity: defaultQty,
          price,
          currency: defaultCur,
          stock_status: defaultStock,
          notes: ""
        });
      } else {
        parsed.push({
          item_name: line.slice(0, 80),
          category: inferCategoryFromName(line) || defaultCat,
          quantity: defaultQty,
          price: fallbackPrice,
          currency: defaultCur,
          stock_status: defaultStock,
          notes: ""
        });
      }
    }
  }
  return parsed;
}

if (bulkItemsTextarea) {
  bulkItemsTextarea.addEventListener("input", () => {
    const count = parseBulkLines(bulkItemsTextarea.value).length;
    bulkParsedCount.textContent = `${count} valid item${count === 1 ? "" : "s"} ready`;
  });
}

if (bulkFillExampleBtn) {
  bulkFillExampleBtn.addEventListener("click", () => {
    bulkItemsTextarea.value = [
      "Mending Book",
      "Unbreaking III Book",
      "Efficiency V Book, 5",
      "Shulker Box, 1, 2",
      "Golden Carrots, 64, 1, Left chest"
    ].join("\n");
    bulkItemsTextarea.dispatchEvent(new Event("input"));
  });
}

if (bulkItemForm) {
  bulkItemForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedProfileShopId || !sb) return;
    if (isCurrentUserBlocked()) return showToast("Your account is blocked from posting items.");

    const parsed = parseBulkLines(bulkItemsTextarea.value);
    if (!parsed.length) {
      return showToast("No valid lines found. Use format: Item Name | Qty | Price");
    }

    const targetShop = allShops.find((s) => String(s.id) === String(selectedProfileShopId));
    if (!canPostToShop(targetShop)) {
      return showToast("You cannot post items to this shop.");
    }
    const sellerInfo = getCurrentSellerPayload();
    const rows = parsed.map((p) => ({
      ...p,
      ...sellerInfo,
      shop_id: selectedProfileShopId,
      updated_at: new Date().toISOString()
    }));

    const dupRows = rows.filter((r) => hasDuplicateItemInShop(selectedProfileShopId, r.item_name));
    const nonDupRows = rows.filter((r) => !hasDuplicateItemInShop(selectedProfileShopId, r.item_name));
    if (dupRows.length > 0) {
      showProfileDupPrompt({
        mode: "bulk",
        shopId: selectedProfileShopId,
        allRows: rows,
        duplicateRows: dupRows,
        nonDuplicateRows: nonDupRows
      });
      return;
    }

    await commitProfileBulkRows(rows);
  });
}

const adminImageLinkInfoBtn = document.getElementById("adminImageLinkInfoBtn");
const adminImageLinkInfoBox = document.getElementById("adminImageLinkInfoBox");
if (adminImageLinkInfoBtn && adminImageLinkInfoBox) {
  adminImageLinkInfoBtn.addEventListener("click", () => {
    const isHidden = adminImageLinkInfoBox.classList.toggle("hidden");
    adminImageLinkInfoBtn.setAttribute("aria-expanded", String(!isHidden));
  });
}

[
  adminInputShopName,
  adminInputMcUsername,
  adminInputCoordX,
  adminInputCoordY,
  adminInputCoordZ,
  adminInputPlotNumber,
  adminInputImageUrl,
  adminInputDescription
].forEach((el) => {
  if (el) el.addEventListener("input", renderAdminShopLivePreview);
});
if (adminInputIsOpen) {
  adminInputIsOpen.addEventListener("change", renderAdminShopLivePreview);
}
document.getElementById("adminInputIsPublicHall")?.addEventListener("change", renderAdminShopLivePreview);

const adminClearPinBtnEl = document.getElementById("adminClearPinBtn");
if (adminClearPinBtnEl) {
  adminClearPinBtnEl.addEventListener("click", async () => {
    if (!sb || !isAdmin()) return;
    const shopId = adminEditShopId.value;
    if (!shopId) return;
    const { error } = await sb
      .from("shops")
      .update({ map_x: null, map_y: null, map_z: null, updated_at: new Date().toISOString() })
      .eq("id", shopId);
    if (error) return showToast("Failed to remove pin: " + error.message);
    await loadData();
    openAdminShopEditor(shopId, false);
    showToast("Map pin removed.");
  });
}

const adminTabSingleBtn = document.getElementById("adminTabSingleItemBtn");
const adminTabBulkBtn = document.getElementById("adminTabBulkItemBtn");
const adminItemFormEl = document.getElementById("adminItemForm");
const adminBulkItemFormEl = document.getElementById("adminBulkItemForm");
if (adminTabSingleBtn && adminTabBulkBtn && adminItemFormEl && adminBulkItemFormEl) {
  adminTabSingleBtn.addEventListener("click", () => {
    if (adminStockComposerMode === "single" && !adminEditItemIdEl?.value) {
      setAdminStockComposerMode(null);
      return;
    }
    resetAdminItemForm(false);
    setAdminStockComposerMode("single");
    adminItemNameEl?.focus();
  });
  adminTabBulkBtn.addEventListener("click", () => {
    if (adminStockComposerMode === "bulk") {
      setAdminStockComposerMode(null);
      return;
    }
    setAdminStockComposerMode("bulk");
  });
}

const adminCurTypeEl = document.getElementById("adminInputItemCurrencyType");
const adminCurCustomEl = document.getElementById("adminInputItemCurrencyCustom");
const adminCurRowEl = document.getElementById("adminCustomCurrencyRow");
if (adminCurTypeEl && adminCurCustomEl && adminCurRowEl) {
  adminCurTypeEl.addEventListener("change", () => {
    const isOther = adminCurTypeEl.value === "other";
    adminCurRowEl.classList.toggle("hidden", !isOther);
    adminCurCustomEl.required = isOther;
    if (!isOther) adminCurCustomEl.value = "";
  });
}

const adminQuickQtyBarEl = document.getElementById("adminQuickQtyBar");
const adminInputItemQtyEl = document.getElementById("adminInputItemQty");
const adminInputItemPriceEl = document.getElementById("adminInputItemPrice");
if (adminQuickQtyBarEl && adminInputItemQtyEl && adminInputItemPriceEl) {
  adminQuickQtyBarEl.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-admin-set-qty]");
    if (!chip) return;
    adminInputItemQtyEl.value = chip.dataset.adminSetQty;
    adminInputItemPriceEl.focus();
  });
}

const adminRecentPriceBarEl = document.getElementById("adminRecentPriceBar");
const adminInputItemNotesEl = document.getElementById("adminInputItemNotes");
if (adminRecentPriceBarEl && adminInputItemPriceEl && adminInputItemNotesEl) {
  const recentPrices = getRecentPrices(4);
  if (recentPrices.length) {
    adminRecentPriceBarEl.innerHTML = recentPrices
      .map((p) => `<button type="button" class="qty-chip" data-admin-set-price="${escapeHtml(p)}">${escapeHtml(p)}</button>`)
      .join("");
  }
  adminRecentPriceBarEl.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-admin-set-price]");
    if (!chip) return;
    adminInputItemPriceEl.value = chip.dataset.adminSetPrice;
    adminInputItemNotesEl.focus();
  });
}

const adminItemNameEl = document.getElementById("adminInputItemName");
const adminItemCatEl = document.getElementById("adminInputItemCategory");
const adminItemSuggestEl = document.getElementById("adminItemSuggestDropdown");
const adminEditItemIdEl = document.getElementById("adminEditItemId");

const adminCustomIconInputEl = document.getElementById("adminInputItemCustomIcon");
const adminIconPreviewBoxEl = document.getElementById("adminInputItemIconPreview");
if (adminCustomIconInputEl) {
  adminCustomIconInputEl.addEventListener("input", () => {
    updateItemIconPreview(adminItemNameEl, adminCustomIconInputEl, adminIconPreviewBoxEl, adminItemCatEl);
  });
}
if (adminItemNameEl) {
  adminItemNameEl.addEventListener("input", () => {
    updateItemIconPreview(adminItemNameEl, adminCustomIconInputEl, adminIconPreviewBoxEl, adminItemCatEl);
  });
}
if (adminItemCatEl) {
  adminItemCatEl.addEventListener("change", () => {
    updateItemIconPreview(adminItemNameEl, adminCustomIconInputEl, adminIconPreviewBoxEl, adminItemCatEl);
  });
}

if (adminItemNameEl && adminItemCatEl && adminItemSuggestEl) {
  let adminSuggestIdx = -1;

  const hideAdminSug = () => {
    adminSuggestIdx = -1;
    adminItemSuggestEl.innerHTML = "";
    adminItemSuggestEl.classList.add("hidden");
  };

  const adminOtherBox = document.getElementById("adminOtherShopListingsBox");
  if (adminOtherBox) {
    adminOtherBox.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-fill-price]");
      if (!chip) return;
      if (chip.dataset.fillQty && adminInputItemQtyEl) adminInputItemQtyEl.value = chip.dataset.fillQty;
      if (chip.dataset.fillPrice !== undefined && adminInputItemPriceEl) adminInputItemPriceEl.value = chip.dataset.fillPrice;
      if (chip.dataset.fillCurrency) {
        setAdminCurrencyFormValue(chip.dataset.fillCurrency);
      }
      if (chip.dataset.fillCat && !adminEditItemIdEl?.value && adminItemCatEl) adminItemCatEl.value = chip.dataset.fillCat;
      if (chip.dataset.fillNotes && adminInputItemNotesEl && !adminInputItemNotesEl.value) adminInputItemNotesEl.value = chip.dataset.fillNotes;
      showToast(`Filled ${chip.dataset.fillPrice} ${chip.dataset.fillCurrency} (x${chip.dataset.fillQty})`);
    });
  }

  const applyAdminSug = (opt) => {
    if (!opt) return;
    const chosenName = opt.dataset.suggestName;
    const chosenSlug = opt.dataset.suggestSlug || "";
    const chosenCat = opt.dataset.suggestCat;
    adminItemNameEl.value = chosenName;
    if (!adminEditItemIdEl?.value) {
      adminItemCatEl.value = chosenCat || inferCategoryFromName(chosenName) || adminItemCatEl.value;
    }
    const plainSlug = chosenName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (adminCustomIconInputEl && chosenSlug && chosenSlug !== plainSlug) {
      adminCustomIconInputEl.value = chosenSlug;
    }
    updateItemIconPreview(adminItemNameEl, adminCustomIconInputEl, adminIconPreviewBoxEl, adminItemCatEl);
    renderOtherShopListingsHint(chosenName, adminOtherBox, adminEditShopId?.value);
    hideAdminSug();
    adminInputItemPriceEl.focus();
  };

  adminItemNameEl.addEventListener("input", async () => {
    if (!adminEditItemIdEl?.value) {
      const inferred = inferCategoryFromName(adminItemNameEl.value);
      if (inferred) adminItemCatEl.value = inferred;
    }
    renderOtherShopListingsHint(adminItemNameEl.value, document.getElementById("adminOtherShopListingsBox"), adminEditShopId?.value);
    const rawQuery = adminItemNameEl.value.trim();
    if (!rawQuery) {
      hideAdminSug();
      return;
    }
    await ensureVanillaIconCatalog();
    if (adminItemNameEl.value.trim() !== rawQuery) return;

    const matches = searchVanillaRegistryItems(rawQuery, 6);
    if (!matches.length) {
      hideAdminSug();
      return;
    }
    adminSuggestIdx = -1;
    adminItemSuggestEl.innerHTML = matches
      .map((m, idx) => {
        const cat = m.category || inferCategoryFromName(m.label) || inferCategoryFromName(m.slug) || "Other";
        const iconName = m.iconSlug || (m.synthetic ? m.label : m.slug);
        const customOverride = m.synthetic ? (m.iconSlug || "") : m.slug;
        const autoSlugAttr = m.synthetic ? "" : escapeHtml(m.slug);
        return `<button type="button" class="item-suggest-option" data-admin-suggest-idx="${idx}" data-suggest-name="${escapeHtml(m.label)}" data-suggest-slug="${autoSlugAttr}" data-suggest-cat="${escapeHtml(cat)}">
          <span class="custom-icon-opt-left">
            ${externalItemIconHtml(iconName, "item-row-icon", cat, customOverride, false, { preferFastCdn: true })}
            <span>${escapeHtml(m.label)}</span>
          </span>
          <span class="item-suggest-meta">${escapeHtml(m.iconSlug || m.slug)}</span>
        </button>`;
      })
      .join("");
    adminItemSuggestEl.classList.remove("hidden");
  });

  adminItemSuggestEl.addEventListener("mousedown", (e) => {
    const opt = e.target.closest("[data-suggest-name]");
    if (!opt) return;
    e.preventDefault();
    applyAdminSug(opt);
  });

  adminItemNameEl.addEventListener("keydown", (e) => {
    if (adminItemSuggestEl.classList.contains("hidden")) return;
    const opts = Array.from(adminItemSuggestEl.querySelectorAll("[data-suggest-name]"));
    if (!opts.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      adminSuggestIdx = (adminSuggestIdx + 1) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("active", i === adminSuggestIdx));
      opts[adminSuggestIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      adminSuggestIdx = (adminSuggestIdx - 1 + opts.length) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("active", i === adminSuggestIdx));
      opts[adminSuggestIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && adminSuggestIdx >= 0 && opts[adminSuggestIdx]) {
      e.preventDefault();
      applyAdminSug(opts[adminSuggestIdx]);
    } else if (e.key === "Escape") {
      hideAdminSug();
    }
  });

  adminItemNameEl.addEventListener("blur", () => {
    setTimeout(hideAdminSug, 120);
  });
}

document.getElementById("adminCancelEditItemBtn")?.addEventListener("click", () => {
  resetAdminItemForm(false);
  setAdminStockComposerMode(null);
});

let adminPendingDupState = null;
const adminDupBoxEl = document.getElementById("adminDuplicateItemPrompt");
function hideAdminDupPrompt() {
  adminPendingDupState = null;
  if (adminDupBoxEl) adminDupBoxEl.classList.add("hidden");
  const listEl = document.getElementById("adminDuplicatePromptList");
  if (listEl) listEl.innerHTML = "";
}
function showAdminDupPrompt(state) {
  adminPendingDupState = state;
  if (!adminDupBoxEl) return;
  const names = Array.from(new Set((state.duplicateRows || []).map((r) => String(r.item_name || "").trim()).filter(Boolean)));
  const titleEl = document.getElementById("adminDuplicatePromptTitle");
  const descEl = document.getElementById("adminDuplicatePromptDesc");
  const listEl = document.getElementById("adminDuplicatePromptList");
  if (titleEl) {
    titleEl.textContent =
      state.mode === "single"
        ? `"${names[0] || "Item"}" already exists in this shop`
        : `${state.duplicateRows.length} duplicate item${state.duplicateRows.length === 1 ? "" : "s"} found in bulk paste`;
  }
  if (descEl) {
    descEl.textContent =
      state.mode === "single"
        ? "Add another listing of this item anyway, or ignore it?"
        : `${state.nonDuplicateRows.length} new item${state.nonDuplicateRows.length === 1 ? "" : "s"} ready. Add duplicates anyway or ignore them?`;
  }
  if (listEl) {
    listEl.innerHTML = names.slice(0, 8).map((n) => `<span class="dup-chip">${escapeHtml(n)}</span>`).join("");
  }
  adminDupBoxEl.classList.remove("hidden");
}

async function commitAdminSinglePayload(payload, wasEditing, existingId) {
  let error = null;
  let savedRow = null;
  const { custom_icon: _aci, ...fbPayload } = payload;
  const resolvedId = wasEditing && existingId
    ? (allItems.find((it) => String(it.id) === String(existingId))?.id ?? existingId)
    : null;

  if (!sb) {
    if (wasEditing && existingId) {
      allItems = allItems.map((it) => (String(it.id) === String(existingId) ? { ...it, ...payload, id: it.id } : it));
      setLocalItemCustomIcon(existingId, payload.custom_icon || "");
    } else {
      const newId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const createdRow = { ...payload, id: newId, created_at: new Date().toISOString() };
      allItems = [createdRow, ...allItems];
      setLocalItemCustomIcon(newId, payload.custom_icon || "");
    }
    recordUsedPrice(payload.price);
    hideAdminDupPrompt();
    const keepSettings = !wasEditing && Boolean(document.getElementById("adminKeepItemSettingsCheck")?.checked);
    resetAdminItemForm(keepSettings);
    renderAdminShopStockList(payload.shop_id);
    renderAdminTextureMonitor();
    renderHomePage();
    renderBrowsePage();
    showToast(wasEditing ? "Item updated." : "Item published!");
    if (!wasEditing) adminItemNameEl?.focus();
    return;
  }

  if (wasEditing && resolvedId !== null) {
    let upd = await sb.from("items").update(payload).eq("id", resolvedId).select().single();
    if (upd.error) {
      upd = await sb.from("items").update(fbPayload).eq("id", resolvedId).select().single();
    }
    error = upd.error;
    savedRow = upd.data;
    setLocalItemCustomIcon(resolvedId, payload.custom_icon || "");
  } else {
    let ins = await sb.from("items").insert(payload).select().single();
    if (ins.error) {
      ins = await sb.from("items").insert(fbPayload).select().single();
    }
    error = ins.error;
    savedRow = ins.data;
    if (savedRow?.id) setLocalItemCustomIcon(savedRow.id, payload.custom_icon || "");
  }
  if (error) return showToast("Failed to save item: " + error.message);

  if (wasEditing && resolvedId !== null) {
    allItems = allItems.map((it) =>
      String(it.id) === String(resolvedId) ? { ...it, ...payload, ...(savedRow || {}), id: it.id } : it
    );
  }

  recordUsedPrice(payload.price);
  hideAdminDupPrompt();
  const keepSettings = !wasEditing && Boolean(document.getElementById("adminKeepItemSettingsCheck")?.checked);
  resetAdminItemForm(keepSettings);
  await loadData();
  renderAdminShopStockList(payload.shop_id);
  showToast(wasEditing ? "Item updated." : "Item published!");
  if (!wasEditing) adminItemNameEl?.focus();
}

async function commitAdminBulkRows(rowsToInsert) {
  const shopId = adminEditShopId.value;
  if (!rowsToInsert.length) {
    hideAdminDupPrompt();
    showToast("No new items added (duplicates ignored).");
    return;
  }
  const pubBtn = document.getElementById("adminPublishBulkBtn");
  if (pubBtn) pubBtn.disabled = true;
  const { error } = await sb.from("items").insert(rowsToInsert);
  if (pubBtn) pubBtn.disabled = false;
  if (error) return showToast("Bulk publish failed: " + error.message);
  hideAdminDupPrompt();
  const ta = document.getElementById("adminBulkItemsTextarea");
  const pc = document.getElementById("adminBulkParsedCount");
  if (ta) ta.value = "";
  if (pc) pc.textContent = "0 valid items ready";
  await loadData();
  if (shopId) renderAdminShopStockList(shopId);
  showToast(`Published ${rowsToInsert.length} item${rowsToInsert.length === 1 ? "" : "s"}!`);
}

document.getElementById("adminDupAddAnywayBtn")?.addEventListener("click", async () => {
  if (!adminPendingDupState) return;
  if (adminPendingDupState.mode === "single") {
    await commitAdminSinglePayload(adminPendingDupState.allRows[0], false, null);
  } else {
    await commitAdminBulkRows(adminPendingDupState.allRows);
  }
});
document.getElementById("adminDupIgnoreBtn")?.addEventListener("click", async () => {
  if (!adminPendingDupState) return;
  if (adminPendingDupState.mode === "single") {
    hideAdminDupPrompt();
    showToast("Duplicate item ignored.");
  } else {
    await commitAdminBulkRows(adminPendingDupState.nonDuplicateRows);
  }
});
document.getElementById("adminDupCancelBtn")?.addEventListener("click", hideAdminDupPrompt);

if (adminItemFormEl) {
  adminItemFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sb && !isAdmin()) return showToast("Admin access required to edit items.");
    const shopId = String(adminEditShopId?.value || "").trim() || selectedAdminShopId || "";
    if (!shopId) return showToast("Open a shop editor first to save items.");

    const currency =
      adminCurTypeEl?.value === "other"
        ? (adminCurCustomEl?.value.trim() || DEFAULT_CURRENCY)
        : (adminCurTypeEl?.value || DEFAULT_CURRENCY);

    const adminCustomIconVal = (document.getElementById("adminInputItemCustomIcon")?.value || "").trim() || null;
    const payload = {
      shop_id: shopId,
      item_name: adminItemNameEl.value.trim(),
      category: adminItemCatEl.value,
      quantity: Math.max(1, parseInt(adminInputItemQtyEl.value, 10) || 1),
      price: Number(adminInputItemPriceEl.value),
      currency,
      stock_status: document.getElementById("adminInputItemStock")?.value || "in_stock",
      notes: (adminInputItemNotesEl?.value || "").trim(),
      custom_icon: adminCustomIconVal,
      updated_at: new Date().toISOString()
    };

    const editingId = adminEditItemIdEl?.value || "";
    if (!editingId && hasDuplicateItemInShop(shopId, payload.item_name)) {
      showAdminDupPrompt({
        mode: "single",
        shopId,
        allRows: [payload],
        duplicateRows: [payload],
        nonDuplicateRows: []
      });
      return;
    }

    await commitAdminSinglePayload(payload, Boolean(editingId), editingId || null);
  });
}

const adminBulkTextareaEl = document.getElementById("adminBulkItemsTextarea");
const adminBulkCountEl = document.getElementById("adminBulkParsedCount");
if (adminBulkTextareaEl && adminBulkCountEl) {
  adminBulkTextareaEl.addEventListener("input", () => {
    const count = parseBulkLines(adminBulkTextareaEl.value).length;
    adminBulkCountEl.textContent = `${count} valid item${count === 1 ? "" : "s"} ready`;
  });
}

document.getElementById("adminBulkFillExampleBtn")?.addEventListener("click", () => {
  if (!adminBulkTextareaEl) return;
  adminBulkTextareaEl.value = [
    "Mending Book",
    "Unbreaking III Book",
    "Efficiency V Book, 5",
    "Shulker Box, 1, 2",
    "Golden Carrots, 64, 1, Left chest"
  ].join("\n");
  adminBulkTextareaEl.dispatchEvent(new Event("input"));
});

if (adminBulkItemFormEl) {
  adminBulkItemFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser || !isAdmin() || !sb) return;
    const shopId = adminEditShopId.value;
    if (!shopId) return;

    const defQty = Math.max(1, parseInt(document.getElementById("adminBulkDefaultQty")?.value, 10) || 1);
    const rawPrice = document.getElementById("adminBulkDefaultPrice")?.value;
    const defPrice = rawPrice !== "" && rawPrice !== undefined ? Number(rawPrice) : 1;
    const defCat = document.getElementById("adminBulkDefaultCategory")?.value || "Other";
    const defCur = (document.getElementById("adminBulkDefaultCurrency")?.value || DEFAULT_CURRENCY).trim() || DEFAULT_CURRENCY;
    const defStock = document.getElementById("adminBulkDefaultStock")?.value || "in_stock";

    const lines = String(adminBulkTextareaEl?.value || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    for (const line of lines) {
      const sep = line.includes("|") ? "|" : line.includes(",") ? "," : null;
      if (sep) {
        const parts = line.split(sep).map((p) => p.trim());
        const name = parts[0];
        if (!name) continue;
        let qty = defQty;
        let price = Number.isFinite(defPrice) && defPrice >= 0 ? defPrice : 1;
        let notes = "";
        if (parts.length === 2) {
          const p1 = Number(parts[1]);
          if (Number.isFinite(p1) && p1 >= 0) price = p1;
        } else if (parts.length >= 3) {
          qty = Math.max(1, parseInt(parts[1], 10) || defQty);
          const p2 = Number(parts[2]);
          if (Number.isFinite(p2) && p2 >= 0) price = p2;
          notes = parts.slice(3).join(sep === "," ? ", " : " | ").trim();
        }
        parsed.push({
          shop_id: shopId,
          item_name: name.slice(0, 80),
          category: inferCategoryFromName(name) || defCat,
          quantity: qty,
          price,
          currency: defCur,
          stock_status: defStock,
          notes: notes.slice(0, 120),
          updated_at: new Date().toISOString()
        });
      } else {
        parsed.push({
          shop_id: shopId,
          item_name: line.slice(0, 80),
          category: inferCategoryFromName(line) || defCat,
          quantity: defQty,
          price: Number.isFinite(defPrice) && defPrice >= 0 ? defPrice : 1,
          currency: defCur,
          stock_status: defStock,
          notes: "",
          updated_at: new Date().toISOString()
        });
      }
    }

    if (!parsed.length) {
      return showToast("No valid lines found. Use format: Item Name, Qty, Price");
    }

    const dupRows = parsed.filter((r) => hasDuplicateItemInShop(shopId, r.item_name));
    const nonDupRows = parsed.filter((r) => !hasDuplicateItemInShop(shopId, r.item_name));
    if (dupRows.length > 0) {
      showAdminDupPrompt({
        mode: "bulk",
        shopId,
        allRows: parsed,
        duplicateRows: dupRows,
        nonDuplicateRows: nonDupRows
      });
      return;
    }

    await commitAdminBulkRows(parsed);
  });
}

document.getElementById("adminSelectAllItemsCheck")?.addEventListener("change", (e) => {
  const listEl = document.getElementById("adminShopItemsList");
  if (!listEl) return;
  listEl.querySelectorAll(".admin-item-select-check").forEach((c) => {
    c.checked = e.target.checked;
  });
  syncAdminBulkSelectionState();
});

document.getElementById("adminBulkDeleteItemsBtn")?.addEventListener("click", async () => {
  if (!sb || !isAdmin()) return;
  const ids = getAdminSelectedItemIds();
  if (!ids.length) return;
  if (!(await confirmAction({ title: `Delete ${ids.length} item${ids.length === 1 ? "" : "s"}?`, description: "Selected listings will be permanently removed from this shop.", confirmLabel: "Delete Items" }))) return;
  const { error } = await sb.from("items").delete().in("id", ids);
  if (error) return showToast("Bulk delete failed: " + error.message);
  await loadData();
  renderAdminShopStockList(adminEditShopId.value);
  showToast(`Deleted ${ids.length} item${ids.length === 1 ? "" : "s"}.`);
});

if (adminShopItemsList) {
  adminShopItemsList.addEventListener("change", (e) => {
    if (e.target.matches(".admin-item-select-check")) {
      syncAdminBulkSelectionState();
    }
  });

    adminShopItemsList.addEventListener("click", async (e) => {
    const deleteEl = e.target.closest("[data-admin-delete-item]");
    const copyEl = e.target.closest("[data-admin-copy-item]");
    const cycleEl = e.target.closest("[data-admin-cycle-stock]");
    const setIconEl = e.target.closest("[data-admin-set-icon-item]");
    const editEl = setIconEl || e.target.closest("[data-admin-edit-item]");

    const deleteItemIdBtn = deleteEl?.dataset.adminDeleteItem;
    const copyId = copyEl?.dataset.adminCopyItem;
    const cycleId = cycleEl?.dataset.adminCycleStock;
    const adminSetIconId = setIconEl?.dataset.adminSetIconItem;
    const editId = editEl?.dataset.adminSetIconItem || editEl?.dataset.adminEditItem;

    if (copyId) {
      const item = allItems.find((i) => String(i.id) === String(copyId));
      if (!item) return;
      if (adminEditItemIdEl) adminEditItemIdEl.value = "";
      if (adminItemNameEl) adminItemNameEl.value = item.item_name;
      if (adminItemCatEl) adminItemCatEl.value = item.category;
      if (adminInputItemQtyEl) adminInputItemQtyEl.value = item.quantity;
      if (adminInputItemPriceEl) adminInputItemPriceEl.value = item.price;
      setAdminCurrencyFormValue(item.currency || DEFAULT_CURRENCY);
      const stockSel = document.getElementById("adminInputItemStock");
      if (stockSel) stockSel.value = item.stock_status;
      if (adminInputItemNotesEl) adminInputItemNotesEl.value = item.notes || "";
      const adminCustomIconEl = document.getElementById("adminInputItemCustomIcon");
      const adminIconPrevEl = document.getElementById("adminInputItemIconPreview");
      if (adminCustomIconEl) adminCustomIconEl.value = getItemCustomIcon(item);
      updateItemIconPreview(adminItemNameEl, adminCustomIconEl, adminIconPrevEl, adminItemCatEl);
      setAdminStockComposerMode("single");
      const headingEl = document.getElementById("adminItemFormHeading");
      const saveBtnEl = document.getElementById("adminSaveItemBtn");
      const cancelBtnEl = document.getElementById("adminCancelEditItemBtn");
      if (headingEl) headingEl.textContent = "Copy Item (Rename & Publish)";
      if (saveBtnEl) saveBtnEl.textContent = "Publish Copy";
      if (cancelBtnEl) cancelBtnEl.classList.remove("hidden");
      const bodyEl = document.querySelector("#adminEditorDialog .adm-editor-body");
      if (bodyEl) bodyEl.scrollTop = 0;
      adminItemNameEl?.focus();
      adminItemNameEl?.select();
      return;
    }

    if (cycleId) {
      const item = allItems.find((i) => String(i.id) === String(cycleId));
      if (!item) return;
      const order = ["in_stock", "low_stock", "out_of_stock"];
      const nextStatus = order[(order.indexOf(item.stock_status) + 1) % order.length];
      if (sb) {
        const { error } = await sb.from("items").update({ stock_status: nextStatus }).eq("id", cycleId);
        if (error) return showToast("Error: " + error.message);
        await loadData();
      } else {
        allItems = allItems.map((i) => (i.id === cycleId ? { ...i, stock_status: nextStatus } : i));
        renderHomePage();
        renderBrowsePage();
      }
      renderAdminShopStockList(adminEditShopId.value);
      showToast(`Marked as ${stockLabel(nextStatus)}.`);
      return;
    }

    if (editId) {
      loadAdminItemIntoEditor(editId, null, Boolean(adminSetIconId));
      return;
    }

    if (deleteItemIdBtn) {
      if (!isAdmin()) return;
      if (!(await confirmAction({ title: "Remove item listing?", description: "This item will be permanently removed from the shop.", confirmLabel: "Remove Item" }))) return;
      if (sb) {
        const { error } = await sb.from("items").delete().eq("id", deleteItemIdBtn);
        if (error) return showToast("Failed to remove post: " + error.message);
        await loadData();
      } else {
        allItems = allItems.filter((i) => i.id !== deleteItemIdBtn);
        renderHomePage();
        renderBrowsePage();
      }
      renderAdminShopStockList(adminEditShopId.value);
      showToast("Item post removed.");
    }
  });

}

function bindInlineStockEditor(listEl, { rowAttr, qtyAttr, priceAttr, curAttr, statusAttr, checkPermission }) {
  if (!listEl) return;
  const selector = `[${qtyAttr}], [${priceAttr}], [${curAttr}]`;

  async function commitRow(itemId, targetEl) {
    const existing = allItems.find((i) => String(i.id) === String(itemId));
    if (!existing) return;
    if (typeof checkPermission === "function" && !checkPermission(existing)) return;

    const rowEl = listEl.querySelector(`[${rowAttr}="${CSS.escape(itemId)}"]`);
    const qEl = rowEl?.querySelector(`[${qtyAttr}="${CSS.escape(itemId)}"]`);
    const pEl = rowEl?.querySelector(`[${priceAttr}="${CSS.escape(itemId)}"]`);
    const cEl = rowEl?.querySelector(`[${curAttr}="${CSS.escape(itemId)}"]`);

    const nextQty = Math.max(1, parseInt(qEl?.value, 10) || existing.quantity);
    const nextPrice = Number.isFinite(Number(pEl?.value)) && Number(pEl?.value) >= 0 ? Number(pEl?.value) : existing.price;
    const nextCur = (cEl?.value || existing.currency || DEFAULT_CURRENCY).trim() || DEFAULT_CURRENCY;
    if (nextQty === existing.quantity && nextPrice === Number(existing.price) && nextCur === (existing.currency || DEFAULT_CURRENCY)) {
      return;
    }

    const snapshot = { ...existing };
    allItems = allItems.map((it) =>
      String(it.id) === String(itemId) ? { ...it, quantity: nextQty, price: nextPrice, currency: nextCur } : it
    );
    const titleEl = rowEl?.querySelector(".manage-item-info strong");
    if (titleEl) titleEl.textContent = `${existing.item_name} (x${nextQty}) — ${nextPrice} ${nextCur}`;

    if (sb) {
      const { error } = await sb
        .from("items")
        .update({ quantity: nextQty, price: nextPrice, currency: nextCur, updated_at: new Date().toISOString() })
        .eq("id", itemId);
      if (error) {
        allItems = allItems.map((it) => (String(it.id) === String(itemId) ? snapshot : it));
        if (qEl) qEl.value = String(snapshot.quantity);
        if (pEl) pEl.value = String(snapshot.price);
        if (cEl) cEl.value = String(snapshot.currency || DEFAULT_CURRENCY);
        if (titleEl) titleEl.textContent = `${snapshot.item_name} (x${snapshot.quantity}) — ${snapshot.price} ${snapshot.currency}`;
        return showToast("Could not save item update. Reverted changes.");
      }
    }

    const badgeEl = rowEl?.querySelector(`[${statusAttr}="${CSS.escape(itemId)}"]`);
    if (badgeEl) {
      badgeEl.textContent = "Saved";
      badgeEl.classList.add("is-saved");
      rowEl?.classList.add("is-saved-pulse");
      setTimeout(() => {
        badgeEl.textContent = "";
        badgeEl.classList.remove("is-saved");
        rowEl?.classList.remove("is-saved-pulse");
      }, 1200);
    }
    renderHomePage();
    renderBrowsePage();
    if (targetEl) targetEl.blur();
  }

  listEl.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!t.matches(selector)) return;
    const itemId = t.getAttribute(qtyAttr) || t.getAttribute(priceAttr) || t.getAttribute(curAttr);
    if (e.key === "Enter") {
      e.preventDefault();
      commitRow(itemId, t);
    } else if (e.key === "Escape") {
      const existing = allItems.find((i) => String(i.id) === String(itemId));
      const rowEl = listEl.querySelector(`[${rowAttr}="${CSS.escape(itemId)}"]`);
      if (rowEl && existing) {
        const qEl = rowEl.querySelector(`[${qtyAttr}]`);
        const pEl = rowEl.querySelector(`[${priceAttr}]`);
        const cEl = rowEl.querySelector(`[${curAttr}]`);
        if (qEl) qEl.value = String(existing.quantity);
        if (pEl) pEl.value = String(existing.price);
        if (cEl) cEl.value = String(existing.currency || DEFAULT_CURRENCY);
      }
      t.blur();
    }
  });

  listEl.addEventListener("focusout", async (e) => {
    const t = e.target;
    if (!t.matches(selector)) return;
    const itemId = t.getAttribute(qtyAttr) || t.getAttribute(priceAttr) || t.getAttribute(curAttr);
    await new Promise((r) => setTimeout(r, 60));
    const rowEl = listEl.querySelector(`[${rowAttr}="${CSS.escape(itemId)}"]`);
    if (rowEl && document.activeElement && rowEl.contains(document.activeElement) && document.activeElement.matches(selector)) {
      return;
    }
    commitRow(itemId, null);
  });
}

bindInlineStockEditor(myItemsListEl, {
  rowAttr: "data-item-row-id",
  qtyAttr: "data-inline-qty-id",
  priceAttr: "data-inline-price-id",
  curAttr: "data-inline-currency-id",
  statusAttr: "data-inline-status-id",
  checkPermission: (item) => canManageItem(item)
});

bindInlineStockEditor(adminShopItemsList, {
  rowAttr: "data-admin-item-row-id",
  qtyAttr: "data-admin-inline-qty-id",
  priceAttr: "data-admin-inline-price-id",
  curAttr: "data-admin-inline-currency-id",
  statusAttr: "data-admin-inline-status-id",
  checkPermission: () => isAdmin()
});


document.getElementById("admFlagShopForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!isAdmin()) return;
  const shopId = document.getElementById("admFlagShopSelect")?.value || "";
  const reasonInput = document.getElementById("admFlagReasonInput");
  const reason = (reasonInput?.value || "").trim() || "Needs staff review";
  if (!shopId) return showToast("Select a shop to flag.");
  setShopStaffFlag(shopId, reason);
  if (reasonInput) reasonInput.value = "";
  renderAdminStaffQueue();
  showToast("Shop added to staff queue.");
});

document.getElementById("admStaffQueueList")?.addEventListener("click", async (e) => {
  const clearBtn = e.target.closest("[data-clear-shop-flag]");
  if (clearBtn) {
    setShopStaffFlag(clearBtn.dataset.clearShopFlag, "");
    renderAdminStaffQueue();
    showToast("Staff flag cleared.");
    return;
  }

  const editShopBtn = e.target.closest("[data-admin-edit-shop]");
  if (editShopBtn) {
    openAdminShopEditor(editShopBtn.dataset.adminEditShop, { tab: "settings", focusForm: true });
    renderAdminPage();
    return;
  }

  const pinShopBtn = e.target.closest("[data-admin-pin-shop]");
  if (pinShopBtn) {
    const shop = allShops.find((s) => String(s.id) === String(pinShopBtn.dataset.adminPinShop));
    if (!shop) return;
    navigate("map");
    if (window.SummitMap) {
      syncMapData();
      window.SummitMap.startPinPlacement(
        shop,
        async (shopId, coords) => {
          await saveShopPin(shopId, coords);
          navigate("admin");
        },
        () => {
          navigate("admin");
        }
      );
    }
  }
});

document.getElementById("admMissingIconList")?.addEventListener("input", (e) => {
  const inputEl = e.target.closest("[data-monitor-icon-input]");
  if (!inputEl) return;
  const itemId = inputEl.dataset.monitorIconInput;
  const item = (allItems || []).find((it) => String(it.id) === String(itemId));
  const previewWrap = document.querySelector(`[data-monitor-preview-id="${CSS.escape(itemId)}"]`);
  if (!previewWrap || !item) return;
  const typedIcon = String(inputEl.value || "").trim();
  previewWrap.innerHTML = externalItemIconHtml(item.item_name, "item-row-icon", item.category, typedIcon, false);

  const dropEl = document.querySelector(`[data-monitor-suggest="${CSS.escape(itemId)}"]`);
  if (!dropEl) return;
  const q = typedIcon.toLowerCase().replace(/\s+/g, "_");
  if (!q || !Array.isArray(vanillaIconCatalog) || !vanillaIconCatalog.length) {
    dropEl.classList.add("hidden");
    dropEl.innerHTML = "";
    return;
  }
  const matches = vanillaIconCatalog
    .filter((entry) => entry.slug.includes(q) || entry.label.toLowerCase().includes(typedIcon.toLowerCase()))
    .slice(0, 7);
  if (!matches.length) {
    dropEl.classList.add("hidden");
    dropEl.innerHTML = "";
    return;
  }
  dropEl.innerHTML = matches
    .map(
      (entry) => `
        <button type="button" class="item-suggest-opt" data-monitor-pick-slug="${escapeHtml(entry.slug)}" data-monitor-pick-item="${escapeHtml(itemId)}">
          ${externalItemIconHtml(entry.slug, "suggest-icon", "", entry.slug, false)}
          <span class="suggest-name">${escapeHtml(entry.label)}</span>
          <span class="suggest-cat">${escapeHtml(entry.slug)}</span>
        </button>
      `
    )
    .join("");
  dropEl.classList.remove("hidden");
});

document.getElementById("admMissingIconList")?.addEventListener("focusout", (e) => {
  const inputEl = e.target.closest("[data-monitor-icon-input]");
  if (!inputEl) return;
  const itemId = inputEl.dataset.monitorIconInput;
  setTimeout(() => {
    const dropEl = document.querySelector(`[data-monitor-suggest="${CSS.escape(itemId)}"]`);
    if (dropEl) dropEl.classList.add("hidden");
  }, 150);
});

document.getElementById("admMissingIconList")?.addEventListener("click", async (e) => {
  const pickBtn = e.target.closest("[data-monitor-pick-slug]");
  if (pickBtn) {
    const slug = pickBtn.dataset.monitorPickSlug;
    const itemId = pickBtn.dataset.monitorPickItem;
    const inputEl = document.querySelector(`[data-monitor-icon-input="${CSS.escape(itemId)}"]`);
    const dropEl = document.querySelector(`[data-monitor-suggest="${CSS.escape(itemId)}"]`);
    if (inputEl) {
      inputEl.value = slug;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (dropEl) dropEl.classList.add("hidden");
    return;
  }

  const fullEditBtn = e.target.closest("[data-admin-edit-item]");
  if (fullEditBtn) {
    const targetItemId = fullEditBtn.dataset.adminEditItem;
    const rowInputEl = document.querySelector(`[data-monitor-icon-input="${CSS.escape(targetItemId)}"]`);
    const targetItem = allItems.find((it) => String(it.id) === String(targetItemId));
    const chosenIcon = (rowInputEl?.value || "").trim() || getItemCustomIcon(targetItem);
    openAdminItemEditor(targetItemId, chosenIcon, false);
    return;
  }

  const saveBtn = e.target.closest("[data-monitor-save-icon]");
  if (!saveBtn) return;
  const itemId = saveBtn.dataset.monitorSaveIcon;
  const rowEl = document.querySelector(`[data-monitor-item-id="${CSS.escape(itemId)}"]`);
  const inputEl = rowEl?.querySelector(`[data-monitor-icon-input="${CSS.escape(itemId)}"]`);
  const nextIcon = String(inputEl?.value || "").trim() || null;

  saveBtn.disabled = true;
  if (typeof ensureVanillaIconCatalog === "function") {
    await ensureVanillaIconCatalog();
  }

  let error = null;
  if (sb) {
    const res = await sb
      .from("items")
      .update({ custom_icon: nextIcon, updated_at: new Date().toISOString() })
      .eq("id", itemId);
    error = res.error;
  }
  saveBtn.disabled = false;

  setLocalItemCustomIcon(itemId, nextIcon || "");
  allItems = (allItems || []).map((it) => (it.id === itemId ? { ...it, custom_icon: nextIcon } : it));

  if (error && !String(error.message || "").includes("custom_icon")) {
    showToast("Saved icon locally (" + error.message + ")");
  } else {
    showToast(nextIcon ? `Saved icon: ${nextIcon}` : "Cleared custom icon");
  }

  renderAdminTextureMonitor();
  renderHomePage();
  renderBrowsePage();
  if (selectedAdminShopId) {
    renderAdminShopStockList(selectedAdminShopId);
  }
});


function resetAllMarketFilters() {
  searchInput.value = "";
  categoryFilter.value = "all";
  stockFilter.value = "all";
  sortFilter.value = "newest";
  activeShopFilterId = null;
  activeShopFilterBar.classList.add("hidden");
  browseVisibleLimit = MARKET_PAGE_SIZE;
  renderBrowsePage();
  syncBrowseUrl("push");
}

document.getElementById("resetMarketFiltersBtn")?.addEventListener("click", resetAllMarketFilters);
document.getElementById("emptyResetFiltersBtn")?.addEventListener("click", resetAllMarketFilters);

// Keyboard shortcuts: Ctrl/Cmd+K for Quick Jump, `/` for active page search
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (cmdPaletteDialog?.open) closeCmdPalette();
    else openCmdPalette();
    return;
  }

  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector("dialog[open]")) return;
  const tag = (document.activeElement?.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable) return;

  const { route } = parseHashRoute();
  const targetInput =
    route === "browse" ? searchInput :
    route === "shops" ? shopSearchInput :
    route === "map" ? document.getElementById("mapSearchInput") :
    route === "admin" ? adminUserSearch :
    homeSearchInput;
  if (targetInput && !targetInput.closest(".hidden")) {
    e.preventDefault();
    targetInput.focus();
    targetInput.select();
  }
});

// ============================================================
// QUICK JUMP COMMAND PALETTE (Ctrl+K / Cmd+K)
// ============================================================
const cmdPaletteDialog = document.getElementById("cmdPaletteDialog");
const cmdPaletteInput = document.getElementById("cmdPaletteInput");
const cmdPaletteResults = document.getElementById("cmdPaletteResults");
let cmdMatches = [];
let cmdActiveIdx = 0;

function openCmdPalette() {
  if (!cmdPaletteDialog) return;
  if (!cmdPaletteDialog.open) {
    cmdPaletteDialog.showModal();
    SummitMotion.animateDialog(cmdPaletteDialog);
  }
  if (cmdPaletteInput) {
    cmdPaletteInput.value = "";
    cmdPaletteInput.focus();
  }
  renderCmdPaletteResults();
}

function closeCmdPalette() {
  if (cmdPaletteDialog?.open) cmdPaletteDialog.close();
}

function buildCmdEntries(rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  const entries = [];

  const navActions = [
    { type: "Page", title: "Home", sub: "#home", run: () => navigate("home") },
    { type: "Page", title: "Market Listings", sub: "#browse", run: () => navigate("browse") },
    { type: "Page", title: "Shops Directory", sub: "#shops", run: () => navigate("shops") },
    { type: "Page", title: "3D Spawn Map", sub: "#map", run: () => navigate("map") }
  ];
  if (currentUser) {
    navActions.push({ type: "Page", title: "Profile & My Shops", sub: "#profile", run: () => navigate("profile") });
  }
  if (isAdmin()) {
    navActions.push({ type: "Page", title: "Admin Control", sub: "#admin", run: () => navigate("admin") });
  }

  for (const act of navActions) {
    if (!q || act.title.toLowerCase().includes(q) || act.sub.includes(q)) {
      entries.push(act);
    }
  }

  if (q) {
    const adminEditIntent = isAdmin() && q.startsWith("edit ");
    const effectiveQ = adminEditIntent ? q.slice(5).trim() : q;
    const matchQ = effectiveQ || q;

    const shopMatches = allShops
      .filter((s) =>
        matchesSearchTokens([s.shop_name, s.mc_username, s.plot_number, s.coordinates].filter(Boolean).join(" ").toLowerCase(), matchQ)
      )
      .sort((a, b) => {
        const rA = getSearchRelevanceScore(a.shop_name, matchQ);
        const rB = getSearchRelevanceScore(b.shop_name, matchQ);
        if (rA !== rB) return rA - rB;
        return String(a.shop_name || "").length - String(b.shop_name || "").length;
      })
      .slice(0, 5);
    for (const s of shopMatches) {
      if (adminEditIntent) {
        entries.push({
          type: "Admin Edit",
          title: `Edit ${s.shop_name}`,
          sub: `${s.mc_username}${s.plot_number ? " · " + s.plot_number : ""}`,
          run: () => openAdminShopEditor(s.id, { tab: "stock", focusForm: true })
        });
      } else {
        entries.push({
          type: "Shop",
          title: s.shop_name,
          sub: `${s.mc_username}${s.plot_number ? " · " + s.plot_number : ""}`,
          run: () => openShopStock(s.id)
        });
        if (isAdmin()) {
          entries.push({
            type: "Admin Edit",
            title: `Edit ${s.shop_name}`,
            sub: "Open shop stock & settings editor",
            run: () => openAdminShopEditor(s.id, { tab: "stock", focusForm: true })
          });
        }
        if (hasMapPin(s)) {
          entries.push({
            type: "3D Pin",
            title: `Locate ${s.shop_name} on 3D Map`,
            sub: formatDisplayCoords(s.coordinates, false),
            run: () => locateShopOnMap(s.id)
          });
        }
      }
    }

    const shopMap = new Map(allShops.map((s) => [s.id, s]));
    const itemMatches = allItems
      .filter((it) =>
        matchesSearchTokens([it.item_name, it.category, it.notes].filter(Boolean).join(" ").toLowerCase(), matchQ)
      )
      .sort((a, b) => {
        const rA = getSearchRelevanceScore(a.item_name, matchQ);
        const rB = getSearchRelevanceScore(b.item_name, matchQ);
        if (rA !== rB) return rA - rB;
        if (a.item_name.length !== b.item_name.length) return a.item_name.length - b.item_name.length;
        return Number(a.price) - Number(b.price);
      })
      .slice(0, 6);
    for (const it of itemMatches) {
      const sh = shopMap.get(it.shop_id);
      if (adminEditIntent) {
        entries.push({
          type: "Admin Edit",
          title: `Edit ${it.item_name} (x${it.quantity})`,
          sub: `${it.price} ${it.currency} · ${sh?.shop_name || "Shop"}`,
          run: () => openAdminItemEditor(it.id)
        });
      } else {
        entries.push({
          type: "Item",
          title: `${it.item_name} (x${it.quantity})`,
          sub: `${it.price} ${it.currency} · ${sh?.shop_name || "Shop"}`,
          run: () => openItemShowcase(it.id)
        });
      }
    }
  }

  return entries.slice(0, 12);
}

function renderCmdPaletteResults() {
  if (!cmdPaletteResults) return;
  cmdMatches = buildCmdEntries(cmdPaletteInput?.value || "");
  cmdActiveIdx = 0;

  if (!cmdMatches.length) {
    cmdPaletteResults.innerHTML = `<div class="cmd-empty">No matching pages, shops, or items.</div>`;
    return;
  }

  cmdPaletteResults.innerHTML = cmdMatches
    .map(
      (entry, idx) => `
      <button type="button" class="cmd-item ${idx === cmdActiveIdx ? "is-active" : ""}" data-cmd-idx="${idx}" role="option">
        <span class="cmd-item-left">
          <span class="status-tag">${escapeHtml(entry.type)}</span>
          <span class="cmd-item-title">${escapeHtml(entry.title)}</span>
        </span>
        <span class="cmd-item-sub">${escapeHtml(entry.sub)}</span>
      </button>
    `
    )
    .join("");
}

function syncCmdActiveVisual() {
  if (!cmdPaletteResults) return;
  cmdPaletteResults.querySelectorAll(".cmd-item").forEach((el, idx) => {
    el.classList.toggle("is-active", idx === cmdActiveIdx);
    if (idx === cmdActiveIdx) el.scrollIntoView({ block: "nearest" });
  });
}

document.getElementById("openCmdPaletteBtn")?.addEventListener("click", openCmdPalette);
cmdPaletteDialog?.addEventListener("mousedown", (e) => {
  if (e.target === cmdPaletteDialog) closeCmdPalette();
});
cmdPaletteInput?.addEventListener("input", renderCmdPaletteResults);
cmdPaletteInput?.addEventListener("keydown", (e) => {
  if (!cmdMatches.length) return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    cmdActiveIdx = (cmdActiveIdx + 1) % cmdMatches.length;
    syncCmdActiveVisual();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    cmdActiveIdx = (cmdActiveIdx - 1 + cmdMatches.length) % cmdMatches.length;
    syncCmdActiveVisual();
  } else if (e.key === "Enter") {
    e.preventDefault();
    const chosen = cmdMatches[cmdActiveIdx];
    closeCmdPalette();
    if (chosen) chosen.run();
  }
});
cmdPaletteResults?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cmd-idx]");
  if (!btn) return;
  const idx = Number(btn.dataset.cmdIdx);
  const chosen = cmdMatches[idx];
  closeCmdPalette();
  if (chosen) chosen.run();
});



attachPlayerDirectoryPicker(
  document.getElementById("profileOwnerSearchInput"),
  document.getElementById("profileOwnerSearchResults"),
  document.getElementById("profileSelectedTargetUserId"),
  document.getElementById("profileSelectedTargetUserLabel")
);

attachPlayerDirectoryPicker(
  document.getElementById("adminOwnerSearchInput"),
  document.getElementById("adminOwnerSearchResults"),
  document.getElementById("adminSelectedTargetUserId"),
  document.getElementById("adminSelectedTargetUserLabel")
);

document.getElementById("profileAddCoOwnerBtn")?.addEventListener("click", async () => {
  const shopId = editShopId?.value || selectedProfileShopId;
  const uid = document.getElementById("profileSelectedTargetUserId")?.value || "";
  const lbl = document.getElementById("profileSelectedTargetUserLabel")?.value || "";
  await addShopCoOwner(shopId, uid, lbl);
  const inp = document.getElementById("profileOwnerSearchInput");
  if (inp) inp.value = "";
});

document.getElementById("profileTransferOwnerBtn")?.addEventListener("click", async () => {
  const shopId = editShopId?.value || selectedProfileShopId;
  const uid = document.getElementById("profileSelectedTargetUserId")?.value || "";
  const lbl = document.getElementById("profileSelectedTargetUserLabel")?.value || "";
  await transferShopOwnership(shopId, uid, lbl);
  const inp = document.getElementById("profileOwnerSearchInput");
  if (inp) inp.value = "";
});

document.getElementById("adminAddCoOwnerBtn")?.addEventListener("click", async () => {
  const shopId = adminEditShopId?.value || selectedAdminShopId;
  const uid = document.getElementById("adminSelectedTargetUserId")?.value || "";
  const lbl = document.getElementById("adminSelectedTargetUserLabel")?.value || "";
  await addShopCoOwner(shopId, uid, lbl);
  const inp = document.getElementById("adminOwnerSearchInput");
  if (inp) inp.value = "";
});

document.getElementById("adminTransferOwnerBtn")?.addEventListener("click", async () => {
  const shopId = adminEditShopId?.value || selectedAdminShopId;
  const uid = document.getElementById("adminSelectedTargetUserId")?.value || "";
  const lbl = document.getElementById("adminSelectedTargetUserLabel")?.value || "";
  await transferShopOwnership(shopId, uid, lbl);
  const inp = document.getElementById("adminOwnerSearchInput");
  if (inp) inp.value = "";
});

document.addEventListener("click", async (e) => {
  const removeCoBtn = e.target.closest("[data-remove-co-owner-uid]");
  if (removeCoBtn) {
    const uid = removeCoBtn.dataset.removeCoOwnerUid;
    const shopId = removeCoBtn.dataset.coOwnerShopId;
    await removeShopCoOwner(shopId, uid);
  }
});


let lastResponsiveGridCols = getGridColumnCount(null);
let responsiveGridTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(responsiveGridTimer);
  responsiveGridTimer = setTimeout(() => {
    const nextCols = getGridColumnCount(null);
    if (nextCols === lastResponsiveGridCols) return;
    lastResponsiveGridCols = nextCols;
    if (!hasLoadedInitialData) return;
    const { route, params } = parseHashRoute();
    if (route === "home") {
      renderHomePage();
    } else if (route === "item") {
      renderItemDetailPage(params.get("id") || params.get("item") || activeItemPageId);
    }
  }, 160);
});

// Single delegated pointer-tracked specular rim sheen for fine-pointer desktops
if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let sheenRaf = 0;
  let lastSheenEvent = null;
  document.addEventListener(
    "pointermove",
    (e) => {
      const card = e.target instanceof Element ? e.target.closest(".card") : null;
      if (!card) return;
      lastSheenEvent = { card, x: e.clientX, y: e.clientY };
      if (sheenRaf) return;
      sheenRaf = requestAnimationFrame(() => {
        sheenRaf = 0;
        if (!lastSheenEvent) return;
        const rect = lastSheenEvent.card.getBoundingClientRect();
        lastSheenEvent.card.style.setProperty("--mx", `${(lastSheenEvent.x - rect.left).toFixed(1)}px`);
        lastSheenEvent.card.style.setProperty("--my", `${(lastSheenEvent.y - rect.top).toFixed(1)}px`);
      });
    },
    { passive: true }
  );
}

initItemAutocomplete();
init();
