// Perfect Roll — app logic. Plain JS, no build step.
(() => {
  const STORE_KEY = "gearLedger.v1";
  const TIER_NAMES = ["Starter", "Mid", "Endgame"];
  // Leveling builds use level stages instead of budget tiers, picked from the character's level.
  const LEVEL_TIER_NAMES = ["Lvl 1–30", "Lvl 30–60", "Lvl 60+"];
  const levelStage = (c) => { const l = Number(c.level) || 1; return l < 30 ? 0 : l < 60 ? 1 : 2; };
  const INV_CELLS = 40; // 10 x 4 inventory
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Socketable base items (white/grey runeword bases) for the stash's Bases section.
  const TIER_WORD = { n: "Normal", x: "Exceptional", e: "Elite" };
  const BASE_KIND = { "Body armor": "body armor", Helms: "helm", Shields: "shield", Weapons: "weapon" };
  for (const [name, b] of Object.entries(ITEM_BASES)) {
    const st = [`${TIER_WORD[b.tier]} ${BASE_KIND[b.cat]}`, `Up to ${b.sock} socket${b.sock > 1 ? "s" : ""}`];
    if (b.def) st.push(`Defense up to ${b.def}`);
    if (b.dmg) st.push(`Damage ${b.dmg}`);
    if (b.wsm !== undefined) st.push(`Speed ${b.wsm > 0 ? "+" : ""}${b.wsm}`);
    if (b.str) st.push(`Req strength ${b.str}`);
    if (b.dex) st.push(`Req dexterity ${b.dex}`);
    ITEMS.push({ name, type: "base", slot: "base", base: name, btype: b.type, req: b.lvl, stats: st.join(", ") });
  }
  const byName = new Map(ITEMS.map((i) => [i.name, i]));
  // Which runewords a base with a given socket count can take (game item-type rules).
  const rwKey = (n) => String(n).toLowerCase().replace(/\s*\((sword|shield|helm|weapon|armor)\)$/, "").replace(/[^a-z0-9]/g, "");
  const RW_FIT = new Map();
  for (const [n, r] of Object.entries(RW_TYPES)) { const k = rwKey(n); RW_FIT.set(k, [...(RW_FIT.get(k) || []), r]); }
  const typeFamily = (code) => { const seen = new Set(); const q = [code]; while (q.length) { const c = q.shift(); if (!c || seen.has(c)) continue; seen.add(c); q.push(...(TYPE_PARENTS[c] || [])); } return seen; };
  function baseFitsRw(baseName, sockets, rwName) {
    const b = ITEM_BASES[baseName]; if (!b) return false;
    const fam = typeFamily(b.type);
    return (RW_FIT.get(rwKey(rwName)) || []).some((r) => r.n === Number(sockets) && r.it.some((t) => fam.has(t)) && !r.ex.some((t) => fam.has(t)));
  }
  // Item types a runeword base can be, for "Runewords by gear" (game type codes).
  const RW_GEAR_TYPES = [
    ["tors", "Body armor"], ["helm", "Helm"], ["circ", "Circlet"], ["phlm", "Barbarian helm"], ["pelt", "Druid pelt"],
    ["shie", "Shield"], ["ashd", "Paladin shield"], ["head", "Necromancer head"], ["grim", "Warlock grimoire"],
    ["swor", "Sword"], ["axe", "Axe"], ["mace", "Mace"], ["club", "Club"], ["hamm", "Hammer"], ["scep", "Scepter"],
    ["knif", "Dagger"], ["spea", "Spear"], ["pole", "Polearm"], ["staf", "Staff"], ["wand", "Wand"], ["orb", "Sorceress orb"],
    ["h2h", "Claw"], ["bow", "Bow"], ["xbow", "Crossbow"], ["abow", "Amazon bow"], ["aspe", "Amazon spear"],
  ].filter(([t]) => Object.values(ITEM_BASES).some((b) => b.type === t));
  const basesOfType = (t) => Object.entries(ITEM_BASES).filter(([, b]) => b.type === t || (t === "h2h" && b.type === "h2h2"))
    .sort((a, z) => "nxe".indexOf(a[1].tier) - "nxe".indexOf(z[1].tier) || a[0].localeCompare(z[0]));
  function gearFitsRw(type, base, sockets, rwName) {
    if (base) return (ITEM_BASES[base]?.sock || 0) >= sockets && baseFitsRw(base, sockets, rwName);
    return basesOfType(type).some(([n, b]) => b.sock >= sockets && baseFitsRw(n, sockets, rwName));
  }
  const DUAL_WIELD = ["Barbarian", "Assassin"]; // classes that can hold a weapon in the off-hand
  const uid = () => Math.random().toString(36).slice(2, 10);

  // ---------- accounts (encrypted on this device) ----------
  // Each account: { id, name, salt, iv, data } — data is AES-GCM ciphertext of
  // { chars, stash, current }, keyed by PBKDF2 of the account password.
  const ACCTS_KEY = "gearLedger.accounts.v2";
  // Character slots, as in the game: each online realm (SC, HC, SC Ladder, HC Ladder) has its
  // own 24 slots; offline has no limit in the game, so offline characters are capped at 50 in all.
  const ONLINE_SLOTS = 24, OFFLINE_SLOTS = 50;
  const PBKDF2_ITERS = 250000;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (buf) => {
    const u = new Uint8Array(buf); let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));

  let accounts = loadAccounts();
  let session = null; // { acct, key } while unlocked
  let state = null;   // decrypted { chars, stashes, current } of the unlocked account
  let tab = "gear";
  let pickedAcct = null;
  let stashType = "helm"; // last gear type used when adding to the stash
  let stashFind = ""; // filter text for the stash list (kept while you remove items)
  // Newest first: entries carry `added`; older ones without it keep their saved order.
  const newestFirst = (list) => list.map((e, i) => ({ e, k: e.added || i })).sort((a, b) => b.k - a.k).map((x) => x.e);
  const fmtAdded = (t) => {
    const d = new Date(t), days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86400000);
    return days === 0 ? `today ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : days === 1 ? "yesterday" : d.toLocaleDateString([], { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  };
  const latestAdded = (list) => list.reduce((m, e) => Math.max(m, e.added || 0), 0);
  let flashId = null; // entry to highlight and scroll to after adding
  function showFlash(body) {
    const el = flashId && body.querySelector(".charm-row.flash");
    flashId = null;
    if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function loadAccounts() {
    try { return JSON.parse(localStorage.getItem(ACCTS_KEY)) || []; } catch (e) { return []; }
  }
  function writeAccounts() {
    try { localStorage.setItem(ACCTS_KEY, JSON.stringify(accounts)); return true; }
    catch (e) { alert("Couldn't save — browser storage is unavailable or full."); return false; }
  }
  async function deriveKey(password, salt) {
    const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: PBKDF2_ITERS, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function sealInto(acct, key, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(data)));
    acct.iv = b64(iv); acct.data = b64(ct);
  }
  async function openAcct(acct, password) {
    const key = await deriveKey(password, unb64(acct.salt));
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(acct.iv) }, key, unb64(acct.data)); // throws on wrong password
    return { key, data: JSON.parse(dec.decode(pt)) };
  }
  async function createAccount(name, password, data) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const acct = { id: uid(), name, salt: b64(salt), created: Date.now() };
    const key = await deriveKey(password, salt);
    await sealInto(acct, key, data);
    accounts.push(acct);
    if (!writeAccounts()) { accounts.pop(); return null; }
    return { acct, key };
  }
  // Realms with their own shared stash. A character's Mode decides which one it uses.
  const REALMS = ["Softcore", "Hardcore", "SC Ladder", "HC Ladder", "Offline SC", "Offline HC"];
  const REALM_LABEL = { "Softcore": "Non-ladder Softcore", "Hardcore": "Non-ladder Hardcore", "SC Ladder": "Ladder Softcore", "HC Ladder": "Ladder Hardcore", "Offline SC": "Offline Softcore", "Offline HC": "Offline Hardcore" };
  const realmOf = (c) => (REALMS.includes(c?.mode) ? c.mode : "Softcore");
  const curRealm = (d) => realmOf((d.chars || []).find((c) => c.id === d.current));
  function mainRealm(chars) {
    const n = {};
    (chars || []).forEach((c) => { const r = realmOf(c); n[r] = (n[r] || 0) + 1; });
    return REALMS.reduce((best, r) => ((n[r] || 0) > (n[best] || 0) ? r : best), "Softcore");
  }
  // Slot group: each online realm on its own; both offline modes share one group.
  const groupOfMode = (m) => (/^Offline/.test(m) ? "Offline" : (REALMS.includes(m) ? m : "Softcore"));
  const groupOf = (c) => groupOfMode(realmOf(c));
  const slotsOf = (g) => (g === "Offline" ? OFFLINE_SLOTS : ONLINE_SLOTS);
  const groupLabel = (g) => (g === "Offline" ? "Offline" : REALM_LABEL[g]);
  const groupCount = (chars, g) => chars.filter((c) => groupOf(c) === g).length;
  const groupFull = (chars, g) => groupCount(chars, g) >= slotsOf(g);
  const SLOT_RULE = `${ONLINE_SLOTS} characters in each online mode (Softcore, Hardcore, SC Ladder, HC Ladder) and ${OFFLINE_SLOTS} offline`;
  // Keep only the characters that fit their mode's slots, in order.
  function fitSlots(chars, existing = []) {
    const n = {};
    return chars.filter((c) => {
      const g = groupOf(c);
      if (n[g] === undefined) n[g] = groupCount(existing, g);
      if (n[g] >= slotsOf(g)) return false;
      n[g]++; return true;
    });
  }
  const allStash = () => REALMS.flatMap((r) => state.stashes[r] || []);
  function normalize(d) {
    d = d || {};
    delete d.tz; // old Terror Zones settings (D2RuneWizard email/token), no longer used
    if (!Array.isArray(d.custom)) d.custom = []; // user-defined items not in the database
    if (!Array.isArray(d.chars)) d.chars = [];
    if (!d.current && d.chars.length) d.current = d.chars[0].id;
    // One shared stash per realm, as in the game: Softcore, Hardcore, SC Ladder and HC Ladder
    // never share items. Older saves had a single stash; it goes to the realm most characters use.
    if (!d.stashes || typeof d.stashes !== "object") d.stashes = {};
    const desc = Object.getOwnPropertyDescriptor(d, "stash");
    if (desc && !desc.get) {
      if (Array.isArray(d.stash) && d.stash.length) {
        const r = mainRealm(d.chars);
        d.stashes[r] = [...(Array.isArray(d.stashes[r]) ? d.stashes[r] : []), ...d.stash];
      }
      delete d.stash;
    }
    REALMS.forEach((r) => { if (!Array.isArray(d.stashes[r])) d.stashes[r] = []; });
    // state.stash is the current character's realm stash (not saved itself; d.stashes is).
    if (!Object.getOwnPropertyDescriptor(d, "stash")) Object.defineProperty(d, "stash", {
      enumerable: false, configurable: true,
      get() { return d.stashes[curRealm(d)]; },
      set(v) { d.stashes[curRealm(d)] = v; },
    });
    if (!Array.isArray(d.runs)) d.runs = []; // Runs tab: timed runs with their drops
    if (!Array.isArray(d.runSessions)) d.runSessions = [];
    d.runs.forEach((r) => { if (!Array.isArray(r.drops)) r.drops = []; });
    if (!Array.isArray(d.locRecent)) d.locRecent = []; // stash locations, most recently used first
    return d;
  }

  // Saves are encrypted asynchronously; queue so writes land in order.
  let saveChain = Promise.resolve();
  function save() {
    if (!session) return;
    const { acct, key } = session;
    const snapshot = JSON.parse(JSON.stringify(state));
    saveChain = saveChain.then(async () => { await sealInto(acct, key, snapshot); writeAccounts(); }).catch(() => {});
  }
  function lock() { clearInterval(runClock); hideBar(); syncWakeLock(false); unregisterCustom(); session = null; state = null; pickedAcct = null; tab = "gear"; render(); }

  // ---------- old photo cleanup ----------
  // Photos used to be stored with items; they no longer are. Remove any left in
  // IndexedDB for this account and strip the references from its entries.
  function purgePhotos() {
    let changed = false;
    const strip = (en) => { if (en && en.photo) { delete en.photo; changed = true; } };
    state.chars.forEach((c) => { Object.values(c.gear).forEach(strip); c.charms.forEach(strip); });
    allStash().forEach(strip);
    if (changed) save();
    try {
      const r = indexedDB.open("gearLedger");
      r.onupgradeneeded = () => r.transaction.abort(); // never existed — nothing to clean
      r.onsuccess = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains("photos")) { d.close(); return; }
        const tx = d.transaction("photos", "readwrite");
        const req = tx.objectStore("photos").index("acct").getAllKeys(session.acct.id);
        req.onsuccess = () => req.result.forEach((k) => tx.objectStore("photos").delete(k));
        tx.oncomplete = () => d.close();
      };
    } catch (e) { /* ignore */ }
  }


  // ---------- custom items (per account) ----------
  // Stored as { name, slot, type, stats } and merged into the item catalog while unlocked.
  let customLoaded = [];
  function registerCustom() {
    unregisterCustom();
    for (const ci of state.custom || []) {
      const it = { name: ci.name, slot: ci.slot, type: ci.type || "misc", stats: ci.stats || "", custom: true };
      ITEMS.push(it); byName.set(it.name, it); SEARCH_INDEX.push(indexEntry(it)); customLoaded.push(it);
    }
  }
  function unregisterCustom() {
    for (const it of customLoaded) {
      const i = ITEMS.indexOf(it); if (i >= 0) ITEMS.splice(i, 1);
      if (byName.get(it.name) === it) byName.delete(it.name);
      const j = SEARCH_INDEX.findIndex((e) => e.it === it); if (j >= 0) SEARCH_INDEX.splice(j, 1);
    }
    customLoaded = [];
  }
  // Drop custom definitions nothing refers to any more.
  function pruneCustom() {
    const used = new Set([...allStash().map((e) => e.item), ...state.chars.flatMap((c) => [...Object.values(c.gear).map((g) => g?.item), ...c.charms.map((x) => x.item)])]);
    const before = state.custom.length;
    state.custom = state.custom.filter((ci) => used.has(ci.name));
    if (state.custom.length !== before) registerCustom();
  }

  // Characters saved by the earlier single-user version (plain, unencrypted).
  function legacyData() {
    try { const raw = localStorage.getItem(STORE_KEY); return raw ? normalize(JSON.parse(raw)) : null; } catch (e) { return null; }
  }

  const SLOT_LABELS = { helm: "Helms", amulet: "Amulets", ring: "Rings", weapon: "Weapons", offhand: "Shields & off-hands", armor: "Armor", gloves: "Gloves", belt: "Belts", boots: "Boots", charm: "Charms", rune: "Runes", gem: "Gems", jewel: "Jewels & facets", misc: "Keys, organs & other", base: "Bases" };
  const inStash = (name) => state.stash.some((s) => s.item === name);
  // Runes, gems, keys, essences etc. stack: one stash entry with a count.
  const STACKABLE = ["rune", "gem", "misc"];
  const qtyOf = (e) => Math.max(1, Number(e.qty) || 1);
  const stackable = (name) => STACKABLE.includes(byName.get(name)?.slot);
  const stashCount = () => state.stash.reduce((n, e) => n + qtyOf(e), 0);
  // Add to the stash; a stackable item you already hold (same notes) just goes up by the amount added.
  function addToStash(item, note = "", n = 1) {
    n = Math.max(1, Math.floor(Number(n)) || 1);
    if (stackable(item)) {
      const same = state.stash.find((e) => e.item === item && (e.note || "") === (note || "") && !(e.loc || "").trim());
      if (same) { same.qty = qtyOf(same) + n; same.added = Date.now(); return same.id; }
    }
    const id = uid();
    const entry = { id, added: Date.now(), item, note: note || "" };
    if (n > 1) entry.qty = n;
    state.stash.push(entry);
    return id;
  }
  // Where a stash item is kept (shared stash, a mule's name…), typed by the player.
  const locOf = (e) => (e?.loc || "").trim();
  const knownLocs = () => [...new Set(state.stash.map(locOf).filter(Boolean))].sort((a, z) => a.localeCompare(z));
  const LOC_SHOW = 5;
  // Remember a location as the most recently used one.
  function rememberLoc(v) {
    v = (v || "").trim();
    if (!v) return;
    const k = v.toLowerCase();
    state.locRecent = [v, ...(state.locRecent || []).filter((x) => x.toLowerCase() !== k)].slice(0, 40);
  }
  // Up to 5 locations for the dropdown: most recently used first, then any others in the stash,
  // matching what's typed (anywhere in the name), leaving out exactly what's already in the box.
  function locChoices(typed, current = typed) {
    const q = (typed || "").trim().toLowerCase();
    const cur = (current || "").trim().toLowerCase();
    const seen = new Set(); const out = [];
    for (const l of [...(state.locRecent || []), ...knownLocs()]) {
      const k = l.toLowerCase();
      if (seen.has(k)) continue; seen.add(k);
      if (k === cur || (q && !k.includes(q))) continue;
      out.push(l);
      if (out.length === LOC_SHOW) break;
    }
    return out;
  }
  const QTY_MAX = 9999;
  // A typed quantity box: tap it to type a total; + / - keys (and the arrow keys) step it by one.
  // onCommit(n, how): how is "step" (a +/- key), "enter", or "change" (edited, then left the box).
  function wireQtyInput(input, onCommit, min = 1) {
    const clamp = (v) => Math.min(QTY_MAX, Math.max(min, Math.floor(Number(v)) || 0));
    const step = (d) => { input.value = clamp((Number(input.value) || 0) + d); };
    input.addEventListener("focus", () => input.select());
    input.addEventListener("click", () => input.select());
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "+" || ev.key === "=" || ev.key === "ArrowUp") { ev.preventDefault(); step(1); if (onCommit) onCommit(clamp(input.value), "step"); }
      else if (ev.key === "-" || ev.key === "_" || ev.key === "ArrowDown") { ev.preventDefault(); step(-1); if (onCommit) onCommit(clamp(input.value), "step"); }
      else if (ev.key === "Enter") { ev.preventDefault(); input.value = clamp(input.value); if (onCommit) onCommit(clamp(input.value), "enter"); else input.blur(); }
    });
    input.addEventListener("input", () => { input.value = input.value.replace(/\D/g, "").slice(0, 4); });
    input.addEventListener("change", () => { input.value = clamp(input.value); if (onCommit) onCommit(clamp(input.value), "change"); });
    return { step, value: () => clamp(input.value) };
  }
  // Older stashes may hold the same rune several times: fold those into one entry with a count.
  function mergeStacks() {
    const seen = new Map(); let changed = false;
    state.stash = state.stash.filter((e) => {
      if (!stackable(e.item)) return true;
      const k = e.item + "|" + (e.note || "") + "|" + (e.loc || "").trim().toLowerCase();
      const first = seen.get(k);
      if (!first) { seen.set(k, e); return true; }
      first.qty = qtyOf(first) + qtyOf(e); first.added = Math.max(first.added || 0, e.added || 0); changed = true;
      return false;
    });
    return changed;
  }
  // Traderie search filtered to the character's mode: ladder or non-ladder, softcore or hardcore (PC).
  // Offline characters can't trade, so they get non-ladder prices of the same core.
  const tradeMode = (realm) => {
    const r = REALMS.includes(realm) ? realm : (state ? curRealm(state) : "Softcore");
    const hc = /HC|Hardcore/.test(r), ladder = /Ladder/.test(r);
    return { hc, ladder, short: `${ladder ? "Ladder" : "Non-ladder"} ${hc ? "HC" : "SC"}` };
  };
  function traderieUrl(name, realm) {
    const m = tradeMode(realm);
    return `https://traderie.com/diablo2resurrected/products?search=${encodeURIComponent(name)}&prop_Platform=PC&prop_Mode=${m.hc ? "hardcore" : "softcore"}&prop_Ladder=${m.ladder}`;
  }
  const traderieA = (name, label, realm) => `<a class="ext" href="${esc(traderieUrl(name, realm))}" target="_blank" rel="noopener" title="Traderie prices: ${esc(tradeMode(realm).short)}">${label}</a>`;
  // Traderie search link; generic rare/crafted entries have no single listing.
  function traderieLink(it) {
    if (!it || it.type === "rare" || (it.type === "charm" && !it.unique1)) return "";
    const q = it.name.replace(/ \((sword|shield|helm)\)$/, "");
    return traderieA(q, `Traderie (${esc(tradeMode().short)}) ↗`);
  }

  const cur = () => state.chars.find((c) => c.id === state.current) || null;
  const buildOf = (c) => BUILDS.find((b) => b.id === c.build) || null;
  const tierNamesOf = (c) => (buildOf(c)?.leveling ? LEVEL_TIER_NAMES : TIER_NAMES);
  const targetTier = (c) => (buildOf(c)?.leveling ? levelStage(c) : Math.min(Number(c.budget) || 0, 2));

  function newChar() {
    // New characters start in the current character's mode, or the first mode with a free slot.
    const want = realmOf(cur());
    const mode = [want, ...REALMS].find((m) => !groupFull(state.chars, groupOfMode(m)));
    if (!mode) { alert(`Every mode is full (${SLOT_RULE}). Delete a character or use another account.`); return; }
    const name = prompt(mode !== want ? `${groupLabel(groupOfMode(want))} is full, so this will be a ${REALM_LABEL[mode]} character. Character name?` : `New ${REALM_LABEL[mode]} character. Name?`, "New hero");
    if (name === null) return;
    const c = { id: uid(), name: name.trim() || "New hero", cls: "Sorceress", level: 1, build: "blizz-sorc", budget: 1, mode, extraFcr: 0, gear: {}, charms: [] };
    state.chars.push(c);
    state.current = c.id;
    save(); render();
  }

  // ---------- tiers & recommendations ----------
  const listKey = (slotKey) => (slotKey === "ring1" || slotKey === "ring2" ? "ring" : slotKey);

  // ---------- mercenary type, slots and what it can use ----------
  const mercType = (c) => MERC_TYPES.find((t) => t.key === c?.merc?.type) || MERC_TYPES[1];
  function mercSlots(c) {
    const t = mercType(c);
    const out = [{ key: "merc_weapon", label: "Merc weapon", list: "weapon", mercOnly: true }];
    if (t.key === "a5" && c.merc?.variant === "Frenzy") out.push({ key: "merc_weapon2", label: "Merc 2nd weapon", list: "weapon", mercOnly: true });
    if (t.key === "a3") out.push({ key: "merc_offhand", label: "Merc shield", list: "offhand" });
    out.push({ key: "merc_helm", label: "Merc helm", list: "helm" }, { key: "merc_armor", label: "Merc armor", list: "armor" });
    return out;
  }
  const TWO_HAND_SWORDS = /two-handed sword|claymore|giant sword|bastard sword|flamberge|great sword|espandon|dacian falx|tusk sword|gothic sword|zweihander|executioner sword|legend sword|highland blade|balrog blade|champion sword|colossus (?:sword|blade)/i;
  // Weapon kinds an item counts as, from its game base type, runeword bases, name or stats prefix.
  function weaponKinds(it) {
    const k = new Set();
    const bt = it.btype || "";
    if (bt === "bow" || bt === "abow") k.add("bow");
    if (bt === "swor") { k.add("sword"); if (!TWO_HAND_SWORDS.test(it.base || "")) k.add("sword1h"); }
    if (bt === "pole") k.add("polearm");
    if (bt === "spea" || bt === "aspe") k.add("spear");
    if (bt === "jave" || bt === "ajav") k.add("javelin");
    if (!bt) {
      const txt = `${it.bases || ""} ${(/^\s*(\w+):/.exec(it.stats || "") || [])[1] || ""} ${(/\((sword|weapon)\)/.exec(it.name) || [])[1] || ""}`.toLowerCase();
      if (/\bbows?\b|missile/.test(txt)) k.add("bow");
      if (/swords?\b/.test(txt)) { k.add("sword"); k.add("sword1h"); }
      if (/polearms?\b/.test(txt)) k.add("polearm");
      if (/spears?\b/.test(txt)) k.add("spear");
      if (/javelins?\b/.test(txt)) k.add("javelin");
      if (/(^|[\s-])weapons?\b|melee weapons|\(weapon\)/.test(txt)) ["bow", "sword", "sword1h", "polearm", "spear", "javelin"].forEach((x) => k.add(x));
      if (!k.size && it.merc) { k.add("polearm"); k.add("spear"); }
    }
    return k;
  }
  function mercItemOk(c, slot, it) {
    const t = mercType(c);
    const kinds = it.slot === "weapon" ? weaponKinds(it) : null;
    if (it.cls && !(t.key === "a1" && kinds?.has("bow"))) return false; // mercs can't use class items (Act 1 can use Amazon bows)
    if (slot.mercOnly) return t.weapons.some((w) => kinds.has(w));
    if (slot.key === "merc_offhand") return !it.btype || it.btype === "shie";
    return true;
  }
  const lvlFor = (c, key) => Number(String(key || "").startsWith("merc") ? c.merc?.level : c.level) || 0;
  const fitsSlot = (it, c, key) => { const L = lvlFor(c, key); return !L || !it.req || it.req <= L; };
  // Tier lists for a slot: merc types other than Act 2 have their own weapon lists.
  function tiersFor(build, slotKey, c) {
    if (c && slotKey.startsWith("merc") && !build?.leveling) { const o = MERC_RECS[mercType(c).key]?.[slotKey]; if (o) return o; }
    return build?.tiers[listKey(slotKey)];
  }

  function tierOf(build, slotKey, itemName, c) {
    if (!build || !itemName) return null;
    const tiers = tiersFor(build, slotKey, c);
    if (!tiers) return null;
    for (let t = 2; t >= 0; t--) if (tiers[t].includes(itemName)) return t;
    return -1;
  }

  function recommendations(c, slotKey) {
    const b = buildOf(c);
    if (!b) return { status: "nobuild", items: [] };
    const tiers = tiersFor(b, slotKey, c);
    if (!tiers) return { status: "none", items: [] };
    const target = targetTier(c);
    const curName = c.gear[slotKey]?.item;
    const t = curName ? tierOf(b, slotKey, curName, c) : -2; // -2 empty, -1 off-build
    if (t >= target) return { status: "ok", tier: t, items: [] };
    const seen = new Set();
    const items = [];
    for (let k = target; k > Math.max(t, -1); k--) {
      for (const n of tiers[k]) {
        if (n === curName || seen.has(n)) continue;
        const it = byName.get(n);
        if (!it || !fitsSlot(it, c, slotKey)) continue;
        seen.add(n);
        items.push({ item: it, tier: k });
      }
    }
    // if level gates everything, still show the target tier as goals
    if (!items.length) for (const n of tiers[target]) { const it = byName.get(n); if (it && n !== curName) items.push({ item: it, tier: target, gated: true }); }
    // Items already in the shared stash come first.
    items.forEach((x) => (x.stash = inStash(x.item.name) && !x.gated));
    items.sort((a, z) => (z.stash ? 1 : 0) - (a.stash ? 1 : 0));
    return { status: t === -2 ? "empty" : t === -1 ? "off" : "below", tier: t, gap: target - t, items };
  }
  const fitsLevel = (it, c) => !c.level || !it.req || it.req <= Number(c.level);

  // FCR from worn gear and charms (actual stats when entered, else lowest typical roll), plus the manual extra.
  function fcrTotal(c) {
    return (statSummary(c).totals.fcr || 0) + (Number(c.extraFcr) || 0);
  }

  // Items kept in the inventory besides charms (all on unless turned off for this character).
  const KEPT = [
    { key: "id", label: "Tome of Identify", size: 2 },
    { key: "tp", label: "Tome of Town Portal", size: 2 },
    { key: "cube", label: "Horadric Cube", size: 4 },
  ];
  const keptOn = (c, k) => !(c.kept && c.kept[k] === false);
  const keptCells = (c) => KEPT.reduce((n, k) => n + (keptOn(c, k.key) ? k.size : 0), 0);
  const charmCells = (c) => c.charms.reduce((n, ch) => n + (byName.get(ch.item)?.size || 1), 0);
  function cellsUsed(c) { return keptCells(c) + charmCells(c); }

  // ---------- render ----------
  function render() {
    document.body.classList.toggle("locked", !session);
    if (!session) { $("#acctName").textContent = "D2R inventory & upgrades"; renderLogin(); return; }
    renderRoster();
    const c = cur();
    const app = $("#app");
    if (!c) {
      app.innerHTML = `<div class="card empty"><h2>No characters yet</h2><p>Add one to start tracking gear, charms and your mercenary.</p><button class="btn" id="emptyNew">+ New character</button></div>`;
      $("#emptyNew").onclick = newChar;
      return;
    }
    const builds = BUILDS.filter((b) => b.cls === c.cls);
    const bk = backupDue();
    app.innerHTML = `
      ${bk ? `<aside class="backup-nag" role="status"><span>💾 <b>Back up your data.</b> ${esc(bk)} Everything is saved only on this ${inNativeApp() ? "phone" : "browser"}.</span>
        <span class="row-btns"><button class="btn small" id="bkNow" type="button">Export backup</button><button class="btn ghost small" id="bkLater" type="button">Later</button></span></aside>` : ""}
      <section class="card char-head">
        <div class="field"><label>Name</label><input type="text" id="fName" value="${esc(c.name)}"></div>
        <div class="field"><label>Class</label><select id="fCls">${CLASSES.map((k) => `<option ${k === c.cls ? "selected" : ""}>${k}</option>`).join("")}</select></div>
        <div class="field"><label>Level</label><input type="number" id="fLvl" min="1" max="99" value="${esc(c.level)}"></div>
        <div class="field"><label>Build</label><select id="fBuild">${builds.length ? [["Endgame builds", builds.filter((b) => !b.leveling)], ["Leveling builds", builds.filter((b) => b.leveling)]].filter(([, l]) => l.length).map(([g, l]) => `<optgroup label="${g}">${l.map((b) => `<option value="${b.id}" ${b.id === c.build ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</optgroup>`).join("") : `<option value="">No guide yet for ${c.cls}</option>`}</select></div>
        ${buildOf(c)?.leveling ? `<div class="field"><label>Gear stage</label><select id="fBudget" disabled title="Set by level">${LEVEL_TIER_NAMES.map((n, i) => `<option ${i === levelStage(c) ? "selected" : ""}>${n} (from level)</option>`).join("")}</select></div>` : `<div class="field"><label>Budget target</label><select id="fBudget">${TIER_NAMES.map((n, i) => `<option value="${i}" ${i === Number(c.budget) ? "selected" : ""}>${n}</option>`).join("")}</select></div>`}
        <div class="field"><label>Mode</label><select id="fMode">${REALMS.map((m) => `<option value="${m}" ${m === realmOf(c) ? "selected" : ""}>${m}</option>`).join("")}</select></div>
      </section>
      <nav class="tabs" role="tablist">
        ${[["runs", activeRun() ? "Runs ●" : "Runs"], ["gear", "Gear"], ["merc", "Mercenary"], ["charms", "Charms"], ["stash", `Stash (${stashCount()})`], ["runewords", "Runewords"], ["cube", "Gems & Cube"], ["skills", "Skills"], ["upgrades", "Upgrades"]].map(([k, l]) => `<button class="tab" role="tab" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`).join("")}
      </nav>
      ${!["upgrades", "skills", "runewords", "cube", "runs"].includes(tab) ? `<div class="scan-row"><label class="btn scan-btn">📷 Take photo of gear<input type="file" id="scanCam" accept="image/*" capture="environment"></label><label class="btn ghost scan-btn">🖼 From gallery<input type="file" id="scanInput" accept="image/*" multiple></label><span class="notes">Point at the item tooltip in the game — straight on, whole box in frame.</span></div>` : ""}
      <section id="tabBody"></section>`;

    const bkNow = $("#bkNow"); if (bkNow) bkNow.onclick = () => exportBackup();
    const bkLater = $("#bkLater"); if (bkLater) bkLater.onclick = () => { state.backupSnooze = Date.now() + 3 * 86400000; save(); render(); };
    $("#fName").oninput = (e) => { c.name = e.target.value; save(); renderRoster(); };
    $("#fCls").onchange = (e) => {
      c.cls = e.target.value;
      const first = BUILDS.find((b) => b.cls === c.cls);
      c.build = first ? first.id : "";
      save(); render();
    };
    $("#fLvl").onchange = (e) => { c.level = Math.max(1, Math.min(99, Number(e.target.value) || 1)); save(); render(); };
    $("#fBuild").onchange = (e) => { c.build = e.target.value; save(); render(); };
    $("#fBudget").onchange = (e) => { if (buildOf(c)?.leveling) return; c.budget = Number(e.target.value); save(); render(); };
    $("#fMode").onchange = (e) => {
      const g = groupOfMode(e.target.value);
      if (g !== groupOf(c) && groupFull(state.chars, g)) {
        alert(`${groupLabel(g)} already has ${slotsOf(g)} characters, the most it can hold.`);
        e.target.value = realmOf(c); return;
      }
      c.mode = e.target.value; save(); render();
    };
    app.querySelectorAll(".tab").forEach((t) => (t.onclick = () => { tab = t.dataset.tab; render(); }));
    ["#scanInput", "#scanCam"].forEach((sel) => {
      const si = $(sel);
      if (si) si.onchange = (e) => { const files = [...e.target.files]; e.target.value = ""; scanPhotos(c, files); };
    });

    // Keep the open tab in view in the scrolling tab bar (phones).
    const nav = $(".tabs"), selTab = nav && $(".tab[aria-selected=true]", nav);
    if (selTab && (selTab.offsetLeft < nav.scrollLeft || selTab.offsetLeft + selTab.offsetWidth > nav.scrollLeft + nav.clientWidth)) nav.scrollLeft = selTab.offsetLeft - 16;

    const body = $("#tabBody");
    if (tab === "gear") renderSlots(body, c, GEAR_SLOTS);
    else if (tab === "merc") renderMerc(body, c);
    else if (tab === "charms") renderCharms(body, c);
    else if (tab === "stash") renderStash(body, c);
    else if (tab === "skills") renderSkills(body, c);
    else if (tab === "runewords") renderRunewords(body, c);
    else if (tab === "cube") renderCube(body, c);
    else if (tab === "runs") renderRuns(body, c);
    else renderUpgrades(body, c);
  }

  function renderRoster() {
    const sel = $("#charSelect");
    sel.innerHTML = state.chars.length
      ? state.chars.map((c) => `<option value="${c.id}" ${c.id === state.current ? "selected" : ""}>${esc(c.name)} — ${esc(c.cls)} ${esc(c.level)}</option>`).join("")
      : `<option>No characters</option>`;
    sel.disabled = !state.chars.length;
    const g = groupOf(cur());
    $("#acctName").textContent = `${session.acct.name} · ${groupLabel(g)} ${groupCount(state.chars, g)}/${slotsOf(g)}`;
    $("#newChar").disabled = REALMS.every((m) => groupFull(state.chars, groupOfMode(m)));
  }

  // ---------- Runs tab: timed farming runs with their drops ----------
  // state.runs: [{ id, n, type, charId, realm, start, end, mf, sid, drops: [{ id, item, free, eth, sock, t }] }]
  // state.runSessions: [{ id, start, end }] — a session groups the runs of one sitting.
  // A run with end === null is the active one (at most one per account); same for sessions.
  const RUN_TYPES = ["Mephisto", "Andariel", "Duriel", "Countess", "Summoner", "Nihlathak", "Pindleskin", "Eldritch", "Shenk", "Thresh Socket",
    "Travincal", "Diablo / Chaos Sanctuary", "Baal", "Cows", "Ancient Tunnels", "The Pit", "Lower Kurast", "Arcane Sanctuary",
    "Worldstone Keep", "Uber Tristram", "Other"];
  let runFind = "";        // filter text for the run history
  let runStatsType = null; // run type the stats card shows; null = the selected run type, "*" = all
  let runSessionsShown = 5;
  let runClock = null;     // interval that ticks the live timer
  const fmtDur = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
  };
  const fmtClock = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const fmtDay = (t) => new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  // datetime-local wants local time without a zone.
  const toLocalInput = (t) => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const activeRun = () => state.runs.find((r) => !r.end) || null;
  const activeSession = () => state.runSessions.find((s) => !s.end) || null;
  const runPrefs = () => (state.runPrefs = state.runPrefs || { type: RUN_TYPES[0], mf: {} });
  const nextRunNo = (type, charId) => state.runs.reduce((m, r) => (r.type === type && r.charId === charId ? Math.max(m, r.n || 0) : m), 0) + 1;
  const dropName = (d) => d.item;
  const dropLabel = (d) => {
    const it = !d.free && byName.get(d.item);
    const extra = it && it.slot === "base" ? [d.eth ? "Eth" : "", d.sock ? `${d.sock}os` : ""].filter(Boolean).join(" ") : "";
    return { it, text: d.item + (extra ? ` (${extra})` : "") };
  };
  const dropHay = (d) => { const it = !d.free && byName.get(d.item); return sNorm([d.item, it?.alias, it?.base, it?.set, TYPE_LABEL[it?.type], d.eth ? "eth ethereal" : "", d.sock ? `${d.sock}os ${d.sock} socket` : ""].filter(Boolean).join(" ")); };

  function startRun(c) {
    const p = runPrefs();
    let s = activeSession();
    // A long break (3+ hours since the session's last run) starts a new session.
    if (s) {
      const last = state.runs.filter((r) => r.sid === s.id).reduce((m, r) => Math.max(m, r.end || r.start), s.start);
      if (Date.now() - last > 3 * 3600 * 1000) { s.end = last; s = null; }
    }
    if (!s) { s = { id: uid(), start: Date.now(), end: null }; state.runSessions.push(s); }
    const mf = mfFor(c);
    state.runs.push({ id: uid(), n: nextRunNo(p.type, c.id), type: p.type, charId: c.id, realm: realmOf(c), start: Date.now(), end: null, mf, sid: s.id, drops: [] });
  }
  // Pauses (town trips, phone calls) don't count toward a run's time: r.pauses = [{ s, e }].
  const pausedMs = (r, now = Date.now()) => (r.pauses || []).reduce((n, x) => n + Math.max(0, Math.min(x.e || r.end || now, r.end || now) - x.s), 0);
  const runDur = (r, now = Date.now()) => Math.max(0, (r.end || now) - r.start - pausedMs(r, now));
  const isPaused = (r) => !!(r && !r.end && r.pauses && r.pauses.length && !r.pauses[r.pauses.length - 1].e);
  function finishRun(r, t = Date.now()) {
    r.end = Math.max(r.start, t);
    if (r.pauses) { r.pauses = r.pauses.filter((x) => x.s < r.end); r.pauses.forEach((x) => { if (!x.e || x.e > r.end) x.e = r.end; }); }
  }
  function togglePause(r) {
    if (!r || r.end) return;
    r.pauses = r.pauses || [];
    if (isPaused(r)) r.pauses[r.pauses.length - 1].e = Date.now(); else r.pauses.push({ s: Date.now() });
  }
  // Quick notes on a run: tags plus a few words of your own.
  const RUN_TAGS = ["Died", "Chickened", "Bad game", "Lag", "Interrupted"];
  function runNotesHTML(r) {
    return `<div class="run-notes" data-run="${r.id}"><div class="tag-row">${RUN_TAGS.map((t) => `<button type="button" class="tag-chip ${(r.tags || []).includes(t) ? "on" : ""}" data-tag="${esc(t)}" aria-pressed="${(r.tags || []).includes(t)}">${esc(t)}</button>`).join("")}</div>
      <input type="text" class="run-note" maxlength="120" placeholder="Note (optional)" value="${esc(r.note || "")}" aria-label="Run note"></div>`;
  }
  const runNoteText = (r) => [...(r.tags || []), r.note || ""].filter(Boolean).join(" · ");
  function wireRunNotes(root) {
    root.querySelectorAll(".run-notes").forEach((box) => {
      const r = state.runs.find((x) => x.id === box.dataset.run); if (!r) return;
      box.querySelectorAll(".tag-chip").forEach((b) => (b.onclick = () => {
        const t = b.dataset.tag; r.tags = r.tags || [];
        r.tags = r.tags.includes(t) ? r.tags.filter((x) => x !== t) : [...r.tags, t];
        b.classList.toggle("on"); b.setAttribute("aria-pressed", r.tags.includes(t)); save();
      }));
      $(".run-note", box).onchange = (e) => { r.note = e.target.value.trim().slice(0, 120); save(); };
    });
  }
  function endRun() { const r = activeRun(); if (r) finishRun(r); }
  function endSession() {
    endRun();
    const s = activeSession(); if (!s) return;
    const last = state.runs.filter((r) => r.sid === s.id).reduce((m, r) => Math.max(m, r.end || 0), 0);
    s.end = last || Date.now();
    if (!state.runs.some((r) => r.sid === s.id)) state.runSessions = state.runSessions.filter((x) => x !== s);
  }
  function runStats(list) {
    const done = list.filter((r) => r.end);
    const times = done.map((r) => runDur(r));
    const total = times.reduce((a, b) => a + b, 0);
    const mfs = list.filter((r) => r.mf > 0);
    return {
      runs: list.length, done: done.length, total,
      avg: done.length ? total / done.length : 0,
      fast: done.length ? Math.min(...times) : 0,
      slow: done.length ? Math.max(...times) : 0,
      drops: list.reduce((n, r) => n + r.drops.length, 0),
      mf: mfs.length ? Math.round(mfs.reduce((n, r) => n + r.mf, 0) / mfs.length) : 0,
    };
  }

  // Drops: a name drop-down of uniques, sets, runes, bases and the other items worth logging. Tap to open the full list (A–Z,
  // uniques then sets) or type to narrow it; nicknames work ("shako" → Harlequin Crest).
  // Groups in the drop list, in order. Misc groups are fixed item lists from data.js.
  const DROP_GROUPS = [
    ["Uniques", (it) => it.type === "unique"],
    ["Set items", (it) => it.type === "set"],
    ["Runes", (it) => it.type === "rune"],
    ["Gems", (it) => it.type === "gem"],
    ["Essences", (it) => /^(Twisted|Charged|Burning|Festering) Essence of /.test(it.name)],
    ["Keys", (it) => /^Key of (Terror|Hate|Destruction)$/.test(it.name)],
    ["Statues", (it) => ["Talic's Anguish", "Korlic's Pain", "Madawc's Ire", "Bul-Kathos' Nightmare", "Worusk's End"].includes(it.name)],
    ["Worldstone Shards", (it) => it.name === "Worldstone Shard"],
    ["Base items", (it) => it.type === "base"],
  ];
  const DROP_OK = (it) => !it.custom && DROP_GROUPS.some(([, f]) => f(it));
  const DROP_ALL = () => DROP_GROUPS.map(([label, f]) => [label, ITEMS.filter((it) => !it.custom && f(it)).sort((a, z) => (/^(Uniques|Set items|Base items)$/.test(label) ? a.name.localeCompare(z.name) : 0))]); // misc groups keep game order
  function dropBoxHTML(runId, placeholder = "Pick a drop: unique, set, rune, gem, base, essence…") {
    return `<div class="isearch drop-search" data-run="${runId}"><div class="drop-pick"><input type="search" class="isearch-in" placeholder="${esc(placeholder)}" autocomplete="off" enterkeyhint="done" aria-label="Drop name"><button type="button" class="drop-open" aria-label="Show all items">▾</button>
      <label class="drop-cam" title="Take a photo of the item's tooltip" aria-label="Add drop from a photo">📷<input type="file" class="drop-photo" data-run="${runId}" accept="image/*" capture="environment" hidden></label></div><ul class="isearch-res" hidden></ul></div>`;
  }
  function wireDropBox(box, onAdd) {
    const inp = $(".isearch-in", box), res = $(".isearch-res", box), tog = $(".drop-open", box);
    const row = (it) => `<li><button type="button" data-name="${esc(it.name)}">${itemIcon(it)}<span><span class="n-${it.type}">${esc(it.name)}</span><small>${esc(it.type === "misc" ? (it.name === "Worldstone Shard" ? "Crafting material" : DROP_GROUPS.find(([, f]) => f(it))[0].replace(/s$/, "")) : it.type === "rune" ? "Rune" : it.type === "gem" ? "Gem" : it.type === "base" ? ["Base", String(it.stats || "").split(",")[0]].filter(Boolean).join(" · ") : [TYPE_LABEL[it.type], it.set ? it.set : it.base || SLOT_NAME[it.slot]].filter(Boolean).join(" · "))}</small></span></button></li>`;
    const close = () => { res.hidden = true; };
    const show = () => {
      const q = inp.value.trim();
      if (!q) {
        res.innerHTML = DROP_ALL().map(([label, list]) => `<li class="drop-grp">${label} (${list.length})</li>${list.map(row).join("")}`).join("");
      } else {
        const n = sNorm(q);
        const rank = (it) => (sNorm(it.alias) === n ? 0 : sNorm(it.name).startsWith(n) ? 1 : 2);
        const hits = searchItems(q, DROP_OK, 600).map((it, i) => ({ it, i, r: rank(it) })).sort((a, z) => a.r - z.r || a.i - z.i).map((x) => x.it);
        res.innerHTML = hits.length ? hits.map(row).join("") : `<li class="none">No drop matches "${esc(q)}"</li>`;
      }
      res.hidden = false;
      res.scrollTop = 0;
      res.querySelectorAll("button").forEach((b) => (b.onclick = () => { inp.value = ""; close(); onAdd({ item: b.dataset.name }); }));
    };
    inp.onfocus = show;
    inp.oninput = show;
    tog.onclick = () => { if (res.hidden) { show(); } else close(); };
    inp.onkeydown = (e) => {
      if (e.key === "Enter") { e.preventDefault(); if (inp.value.trim()) $("button", res)?.click(); }
      if (e.key === "Escape") { inp.value = ""; close(); inp.blur(); }
    };
  }
  // Tapping outside an open drop list closes it (one listener for every box).
  document.addEventListener("pointerdown", (e) => {
    document.querySelectorAll(".drop-search").forEach((b) => { if (!b.contains(e.target)) $(".isearch-res", b).hidden = true; });
  });
  // Send a logged drop to the shared stash of the mode the run was in. The drop remembers the
  // stash entry so it shows as sent; removing it from the stash later just clears the mark.
  function stashOf(realm) { return realm && state.stashes[realm] ? state.stashes[realm] : state.stash; }
  function dropStashed(d, run) { return !!d.stashed && stashOf(run.realm).some((e) => e.id === d.stashed); }
  function sendDropToStash(run, d) {
    if (dropStashed(d, run) || !byName.get(d.item)) return false;
    const target = stashOf(run.realm);
    if (target === state.stash) d.stashed = addToStash(d.item);
    else if (stackable(d.item) && target.find((e) => e.item === d.item && !(e.note || "") && !(e.loc || "").trim())) {
      const same = target.find((e) => e.item === d.item && !(e.note || "") && !(e.loc || "").trim());
      same.qty = qtyOf(same) + 1; same.added = Date.now(); d.stashed = same.id;
    } else { const id = uid(); target.push({ id, added: Date.now(), item: d.item, note: "" }); d.stashed = id; }
    return true;
  }
  // Keep the screen on while a run is going (Screen Wake Lock; silently skipped where unsupported).
  let wakeLock = null;
  async function syncWakeLock(want) {
    try {
      if (want && !wakeLock && document.visibilityState === "visible" && navigator.wakeLock) {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener("release", () => { wakeLock = null; });
      } else if (!want && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
    } catch (err) { wakeLock = null; }
  }
  const wantAwake = () => !!(state && state.runs && state.runs.some((r) => !r.end) && (state.runPrefs?.awake ?? true));
  document.addEventListener("visibilitychange", () => syncWakeLock(wantAwake()));

  // Log a drop from a photo of its in-game tooltip: read the name on the device, confirm, add.
  // The photo is only read, never kept. Optionally put it in the stash with the rolls it read.
  async function dropFromPhoto(run, file) {
    const status = $("#scanStatus");
    const progress = (msg) => { status.textContent = msg; status.hidden = false; };
    let text = "";
    try { const worker = await getWorker(progress); progress("Reading the photo…"); text = await readPhoto(worker, file, (t) => matchItems(t).some((x) => DROP_OK(x.it) && !x.guess)); }
    catch (err) { status.hidden = true; alert("Couldn't read the photo. The text reader needs an internet connection the first time it loads."); return; }
    status.hidden = true;
    const cands = matchItems(text).filter((x) => DROP_OK(x.it) && !x.guess);
    const d = $("#scanDialog");
    const url = URL.createObjectURL(file);
    d.innerHTML = `<form method="dialog" class="stack">
      <h2>Add drop to ${esc(run.type)} #${run.n}</h2>
      <img class="scan-thumb" src="${url}" alt="Your photo">
      ${cands.length ? `<div class="field"><span>Best match${cands.length > 1 ? "es" : ""}</span><div class="cands">
        ${cands.map((x, i) => `<label class="cand"><input type="radio" name="dcand" value="${esc(x.it.name)}" ${i === 0 ? "checked" : ""}> ${itemLine(x.it)} <span class="runes">${Math.round(Math.min(1, x.score) * 100)}% match</span></label>`).join("")}
        <label class="cand"><input type="radio" name="dcand" value=""> Something else…</label></div></div>`
        : `<p class="err">Couldn't read the item's name. Pick it below; a closer, straight-on photo usually helps.</p>`}
      <div id="dOther" ${cands.length ? "hidden" : ""}>${dropBoxHTML("photo", "Pick the drop…")}<p class="notes" id="dPicked"></p></div>
      <label class="check"><input type="checkbox" id="dStash" checked> Also put it in the shared stash, with the stats read from the photo</label>
      <details class="raw"><summary>Text read from photo (${lastScanSecs.toFixed(1)} s)</summary><p class="notes">Read: ${esc(lastScanHow)}</p><pre>${esc(text.trim()) || "(nothing)"}</pre></details>
      <div class="row-btns end"><button class="btn ghost" value="cancel" formnovalidate>Cancel</button><button class="btn" value="ok">Add drop</button></div>
    </form>`;
    let other = null;
    const chosen = () => { const r = $('input[name="dcand"]:checked', d); return r && r.value ? r.value : other; };
    d.querySelectorAll('input[name="dcand"]').forEach((r) => (r.onchange = () => { $("#dOther", d).hidden = !!r.value; }));
    wireDropBox($(".drop-search", d), (drop) => { other = drop.item; $("#dPicked", d).textContent = `Picked: ${drop.item}`; });
    d.showModal();
    $("form", d).onsubmit = (e) => {
      e.preventDefault();
      if ((e.submitter?.value || "ok") !== "ok") { d.close(); URL.revokeObjectURL(url); return; }
      const name = chosen();
      if (!name) { $("#dPicked", d).textContent = "Pick the item first."; $("#dOther", d).hidden = false; return; }
      d.close(); URL.revokeObjectURL(url);
      const drop = { id: uid(), item: name, t: Date.now() };
      run.drops.push(drop);
      if ($("#dStash", d).checked) {
        const it = byName.get(name);
        const note = it ? statNotes(text, it) : "";
        const target = stashOf(run.realm);
        if (target === state.stash && !note) drop.stashed = addToStash(name);
        else if (!note && stackable(name)) sendDropToStash(run, drop);
        else { const id = uid(); target.push({ id, added: Date.now(), item: name, note }); drop.stashed = id; }
      }
      flashId = drop.id; save(); render();
    };
    d.oncancel = () => URL.revokeObjectURL(url);
  }

  function addDrop(run, drop) {
    const d = { id: uid(), item: drop.item, t: Date.now() };
    run.drops.push(d);
    flashId = d.id;
    save(); render();
  }
  function dropChipsHTML(run, editable) {
    if (!run.drops.length) return `<p class="notes drop-none">No drops logged.</p>`;
    const unsent = run.drops.filter((d) => byName.get(d.item) && !dropStashed(d, run)).length;
    return `<ul class="drops">${run.drops.map((d) => {
      const { it, text } = dropLabel(d);
      const base = it && it.slot === "base" ? ITEM_BASES[d.item] : null;
      return `<li class="drop ${d.id === flashId ? "flash" : ""}" data-drop="${d.id}" data-run="${run.id}">
        ${it ? itemIcon(it) : `<span class="item-ico" aria-hidden="true">✎</span>`}
        <span class="drop-main"><span class="n-${it ? it.type : "misc"}">${esc(text)}</span>${it ? `<small>${esc(TYPE_LABEL[it.type] || (it.slot === "base" ? "Base" : ""))} · ${fmtClock(d.t)} · ${traderieA(d.item, `Price on Traderie (${esc(tradeMode(run.realm).short)}) ↗`, run.realm)}</small>` : `<small>Typed · ${fmtClock(d.t)}</small>`}
        ${editable && base ? `<span class="drop-base"><label class="check"><input type="checkbox" class="d-eth" ${d.eth ? "checked" : ""}> Eth</label>
          <select class="d-sock" aria-label="Sockets">${Array.from({ length: base.sock + 1 }, (_, i) => `<option value="${i}" ${i === (d.sock || 0) ? "selected" : ""}>${i ? i + " os" : "No sockets"}</option>`).join("")}</select></span>` : ""}
        </span>
        <span class="drop-acts">${it ? (dropStashed(d, run) ? `<span class="d-in" title="Sent to the shared stash">✓ Stash</span>` : `<button class="btn ghost small d-send" title="Add to the shared stash">→ Stash</button>`) : ""}
        ${editable ? `<button class="btn ghost small d-rm" aria-label="Remove drop">✕</button>` : ""}</span>
      </li>`;
    }).join("")}</ul>${unsent > 1 ? `<button class="btn ghost small d-send-all" data-run="${run.id}">→ Send all ${unsent} to stash</button>` : ""}`;
  }
  function wireDrops(root) {
    const find = (el) => { const li = el.closest(".drop"); const r = state.runs.find((x) => x.id === li.dataset.run); return { r, d: r && r.drops.find((x) => x.id === li.dataset.drop) }; };
    root.querySelectorAll(".d-send").forEach((b) => (b.onclick = () => { const { r, d } = find(b); if (d && sendDropToStash(r, d)) { save(); render(); } }));
    root.querySelectorAll(".d-send-all").forEach((b) => (b.onclick = () => {
      const r = state.runs.find((x) => x.id === b.dataset.run); if (!r) return;
      let n = 0; r.drops.forEach((d) => { if (sendDropToStash(r, d)) n++; });
      if (n) { save(); render(); }
    }));
    root.querySelectorAll(".d-rm").forEach((b) => (b.onclick = () => { const { r, d } = find(b); if (d) removeDrop(r, d); }));
    root.querySelectorAll(".d-eth").forEach((b) => (b.onchange = () => { const { d } = find(b); if (d) { d.eth = b.checked; save(); } }));
    root.querySelectorAll(".d-sock").forEach((b) => (b.onchange = () => { const { d } = find(b); if (d) { d.sock = Number(b.value) || 0; save(); } }));
  }

  // ---------- Runs: undo bar, MF from gear, luck stats, sharing, CSV ----------
  // A bar at the bottom of the screen for short messages, optionally with one action (Undo).
  let barTimer = null;
  function showBar(msg, actionLabel, action, ms = 7000) {
    let bar = document.getElementById("undoBar");
    if (!bar) { bar = document.createElement("div"); bar.id = "undoBar"; bar.className = "undo-bar"; bar.setAttribute("role", "status"); document.body.appendChild(bar); }
    bar.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button type="button" class="btn small">${esc(actionLabel)}</button>` : ""}`;
    bar.hidden = false;
    clearTimeout(barTimer);
    const btn = $("button", bar);
    if (btn) btn.onclick = () => { hideBar(); if (state) action(); };
    barTimer = setTimeout(hideBar, ms);
  }
  function hideBar() { clearTimeout(barTimer); const bar = document.getElementById("undoBar"); if (bar) bar.hidden = true; }
  function offerUndo(msg, restore) { showBar(msg, "Undo", () => { restore(); save(); render(); }); }
  function discardRun(r) {
    const i = state.runs.indexOf(r); if (i < 0) return;
    state.runs.splice(i, 1);
    const s = state.runSessions.find((x) => x.id === r.sid);
    let si = -1;
    if (s && s.end && !state.runs.some((x) => x.sid === s.id)) { si = state.runSessions.indexOf(s); state.runSessions.splice(si, 1); }
    save(); render();
    offerUndo(`Discarded ${r.type} run #${r.n}${r.drops.length ? ` and ${r.drops.length} drop${r.drops.length === 1 ? "" : "s"}` : ""}`, () => {
      if (!r.end && activeRun()) finishRun(r); // another run started meanwhile: keep only one going
      state.runs.splice(Math.min(i, state.runs.length), 0, r);
      if (si >= 0) state.runSessions.splice(Math.min(si, state.runSessions.length), 0, s);
    });
  }
  function removeDrop(r, d) {
    const i = r.drops.indexOf(d); if (i < 0) return;
    r.drops.splice(i, 1); save(); render();
    offerUndo(`Removed ${d.item}`, () => r.drops.splice(Math.min(i, r.drops.length), 0, d));
  }
  // Magic Find from worn gear and charms (the same totals the Upgrades tab shows).
  const gearMf = (c) => { try { return Math.max(0, Math.round(statSummary(c).totals.mf || 0)); } catch (err) { return 0; } };
  const useGearMf = (c) => (runPrefs().mfGear?.[c.id] ?? true) && gearMf(c) > 0;
  const mfFor = (c) => (useGearMf(c) ? gearMf(c) : Number(runPrefs().mf[c.id]) || 0);
  // How lucky the runs in `list` were.
  function luckStats(list) {
    const sorted = [...list].sort((a, z) => a.start - z.start);
    const drops = sorted.reduce((n, r) => n + r.drops.length, 0);
    const hours = sorted.filter((r) => r.end).reduce((n, r) => n + runDur(r), 0) / 3600000;
    let lastIdx = -1; sorted.forEach((r, i) => { if (r.drops.length) lastIdx = i; });
    return {
      perDrop: drops ? sorted.length / drops : 0,
      since: sorted.length - 1 - lastIdx, anyDrop: lastIdx >= 0,
      // Per-hour rates mean nothing from a few seconds of play: wait for 10 minutes of run time.
      perHour: hours >= 1 / 6 ? drops / hours : 0, hours,
    };
  }
  function itemLog(list) {
    const m = new Map();
    [...list].sort((a, z) => a.start - z.start).forEach((r) => r.drops.forEach((d) => {
      const e = m.get(d.item) || { item: d.item, n: 0, first: r, firstT: d.t || r.start };
      e.n++; m.set(d.item, e);
    }));
    return [...m.values()].sort((a, z) => z.n - a.n || a.item.localeCompare(z.item));
  }
  function sessionText(c, sid) {
    const all = state.runs.filter((r) => r.sid === sid && r.charId === c.id && r.end).sort((a, z) => a.start - z.start);
    if (!all.length) return "";
    const t = runStats(all);
    const types = new Map(); all.forEach((r) => types.set(r.type, (types.get(r.type) || 0) + 1));
    const drops = all.flatMap((r) => r.drops.map((d) => `${dropLabel(d).text} (${r.type} #${r.n})`));
    return [
      `${c.name} · ${fmtDay(all[0].start)}`,
      `${t.runs} run${t.runs === 1 ? "" : "s"} (${[...types].map(([k, n]) => `${k} ${n}`).join(", ")}) · avg ${fmtDur(t.avg)} · fastest ${fmtDur(t.fast)} · ${fmtDur(t.total)} total${t.mf ? ` · ${t.mf}% MF` : ""}`,
      drops.length ? `Drops: ${drops.join(", ")}` : "No drops this time.",
      "Tracked with Perfect Roll",
    ].join("\n");
  }
  async function shareText(text) {
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (err) { if (err && err.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); showBar("Session summary copied. Paste it anywhere.", null, null, 4000); return; } catch (err) { /* fall through */ }
    prompt("Copy this summary:", text);
  }
  async function saveBlob(blob, fileName, desc, accept) {
    // Not in the Android app: its WebView lists this "Save as" window but never opens it, so the
    // save would hang. There the link below is handed to the app's own Save window instead.
    if (window.showSaveFilePicker && !inNativeApp()) {
      try {
        const fh = await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: desc, accept }] });
        const w = await fh.createWritable(); await w.write(blob); await w.close(); return;
      } catch (err) { if (err && err.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // File name with each run type and its run-number range, e.g.
  // perfect-roll-runs-Mephisto-1-42_Baal-1-10-2026-12-08.csv (first 3 types, then "and-N-more").
  function csvName(kind, runs) {
    const byType = new Map();
    runs.forEach((r) => { const t = byType.get(r.type) || { lo: r.n, hi: r.n, last: r.start }; t.lo = Math.min(t.lo, r.n); t.hi = Math.max(t.hi, r.n); t.last = Math.max(t.last, r.start); byType.set(r.type, t); });
    const slug = (t) => t.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const types = [...byType].sort((a, z) => z[1].last - a[1].last);
    const parts = types.slice(0, 3).map(([t, x]) => `${slug(t)}-${x.lo === x.hi ? x.lo : `${x.lo}-${x.hi}`}`);
    if (types.length > 3) parts.push(`and-${types.length - 3}-more`);
    const d = new Date(), pad = (n) => String(n).padStart(2, "0");
    return `perfect-roll-${kind}-${parts.length ? parts.join("_") + "-" : ""}${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`;
  }
  function exportRunsCsv() {
    const pad = (n) => String(n).padStart(2, "0");
    const ts = (t) => { if (!t) return ""; const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
    const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
    const rows = [["Character", "Mode", "Run type", "Run #", "Start", "End", "Seconds", "Duration", "MF %", "Drop count", "Drops", "Notes", "Session start"]];
    [...state.runs].sort((a, z) => a.start - z.start).forEach((r) => {
      const ch = state.chars.find((x) => x.id === r.charId);
      const s = state.runSessions.find((x) => x.id === r.sid);
      rows.push([ch ? ch.name : "(deleted character)", REALM_LABEL[r.realm] || r.realm || "", r.type, r.n, ts(r.start), ts(r.end),
        r.end ? Math.round(runDur(r) / 1000) : "", r.end ? fmtDur(runDur(r)) : "running", r.mf || 0,
        r.drops.length, r.drops.map((d) => `${dropLabel(d).text} (${r.type} #${r.n})`).join("; "), runNoteText(r), ts(s?.start)]);
    });
    const csv = "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
    saveBlob(new Blob([csv], { type: "text/csv" }), csvName("runs", state.runs), "Spreadsheet (CSV)", { "text/csv": [".csv"] });
  }
  // One row per drop, with the run it dropped on.
  function exportDropsCsv() {
    const pad = (n) => String(n).padStart(2, "0");
    const ts = (t) => { if (!t) return ""; const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
    const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
    const rows = [["Item", "Type", "Run type", "Run #", "Dropped at", "Character", "Mode", "MF %", "In stash"]];
    [...state.runs].sort((a, z) => a.start - z.start).forEach((r) => {
      const ch = state.chars.find((x) => x.id === r.charId);
      r.drops.forEach((d) => {
        const it = byName.get(d.item);
        rows.push([dropLabel(d).text, it ? TYPE_LABEL[it.type] || it.type : "Typed", r.type, r.n, ts(d.t || r.start),
          ch ? ch.name : "(deleted character)", REALM_LABEL[r.realm] || r.realm || "", r.mf || 0, dropStashed(d, r) ? "Yes" : "No"]);
      });
    });
    const csv = "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
    saveBlob(new Blob([csv], { type: "text/csv" }), csvName("drops", state.runs.filter((r) => r.drops.length)), "Spreadsheet (CSV)", { "text/csv": [".csv"] });
  }
  // A run left going far longer than usual: [elapsed, limit, average] or null.
  function overdue(run) {
    if (!run || run.end || run.longOk) return null;
    const done = state.runs.filter((r) => r.end && r.type === run.type && r.charId === run.charId);
    const a = done.length >= 3 ? runStats(done).avg : 0;
    const avg = a >= 30000 ? a : 0; // ignore averages from test taps of a few seconds
    const limit = avg ? Math.max(avg * 3, 5 * 60000) : 30 * 60000;
    const el = runDur(run);
    return el > limit ? { el, avg } : null;
  }

  function renderRuns(body, c) {
    const p = runPrefs();
    if (!RUN_TYPES.includes(p.type)) p.type = RUN_TYPES[0];
    const run = activeRun();
    const runChar = run && state.chars.find((x) => x.id === run.charId);
    const sess = activeSession();
    const mine = state.runs.filter((r) => r.charId === c.id);
    const sType = runStatsType === "*" ? "*" : (runStatsType || p.type);
    const st = runStats(mine.filter((r) => sType === "*" || r.type === sType));
    const statList = mine.filter((r) => sType === "*" || r.type === sType);
    const lk = luckStats(statList);
    const items = itemLog(statList);
    const byType = [...new Set(mine.map((r) => r.type))].map((type) => {
      const l = mine.filter((r) => r.type === type), t = runStats(l), k = luckStats(l);
      return { type, runs: t.runs, drops: t.drops, perDrop: k.perDrop, perHour: k.perHour };
    }).sort((a, z) => z.perHour - a.perHour || z.drops - a.drops);
    const sessRuns = sess ? state.runs.filter((r) => r.sid === sess.id) : [];
    const ss = runStats(sessRuns);

    // History: this character's runs grouped by session, newest first, filtered by the find box.
    const q = sNorm(runFind).split(" ").filter(Boolean);
    const matches = (r) => { const hay = sNorm(r.type) + " " + sNorm(runNoteText(r)) + " " + r.drops.map(dropHay).join(" "); return q.every((w) => hay.includes(w)); };
    const hist = mine.filter((r) => r.end && matches(r)).sort((a, z) => z.start - a.start);
    const bySid = new Map();
    hist.forEach((r) => { if (!bySid.has(r.sid)) bySid.set(r.sid, []); bySid.get(r.sid).push(r); });
    const sids = [...bySid.keys()];
    const shownSids = q.length ? sids : sids.slice(0, runSessionsShown);
    const sessionHTML = shownSids.map((sid) => {
      const list = bySid.get(sid);
      const s = state.runSessions.find((x) => x.id === sid);
      const all = state.runs.filter((r) => r.sid === sid && r.charId === c.id);
      const t = runStats(all);
      const from = s ? s.start : list[list.length - 1].start, to = s && s.end ? s.end : null;
      const types = [...new Set(all.map((r) => r.type))].join(", ");
      return `<details class="run-sess" ${q.length || sid === sess?.id || sid === sids[0] ? "open" : ""}>
        <summary><span class="rs-title">${fmtDay(from)} · ${fmtClock(from)}–${to ? fmtClock(to) : "now"}</span>
          <span class="rs-sub">${esc(types)} · ${t.runs} run${t.runs === 1 ? "" : "s"} · avg ${fmtDur(t.avg)} · ${t.drops} drop${t.drops === 1 ? "" : "s"}${sid === sess?.id ? " · <b class=\"ok\">active</b>" : ""}</span></summary>
        ${list.map((r) => `<div class="run-row" data-run="${r.id}">
          <div class="run-line"><b>#${r.n}</b> <span>${esc(r.type)}</span>
            <span class="run-time">${fmtClock(r.start)}–${fmtClock(r.end)} · ${fmtDur(runDur(r))}${pausedMs(r) >= 1000 ? ` (paused ${fmtDur(pausedMs(r))})` : ""}</span>
            ${r.mf ? `<span class="badge">${r.mf}% MF</span>` : ""}
            <button class="btn ghost small run-discard" type="button" aria-label="Discard run #${r.n}">✕ Discard</button></div>
          ${runNoteText(r) ? `<div class="run-note-line">📝 ${esc(runNoteText(r))}</div>` : ""}
          ${dropChipsHTML(r, true)}
          <details class="run-edit"><summary>Add drop / notes / edit run</summary>
            ${dropBoxHTML(r.id, "Add a drop to this run…")}
            ${runNotesHTML(r)}
            <div class="run-edit-grid">
              <label class="field"><span>Run type</span><select class="re-type">${RUN_TYPES.map((k) => `<option ${k === r.type ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
              <label class="field"><span>Run #</span><input type="number" class="re-n" min="1" value="${r.n}"></label>
              <label class="field"><span>Magic Find %</span><input type="number" class="re-mf" min="0" max="9999" value="${r.mf || 0}"></label>
              <label class="field wide"><span>Start</span><input type="datetime-local" class="re-start" value="${toLocalInput(r.start)}"></label>
              <label class="field wide"><span>End</span><input type="datetime-local" class="re-end" value="${toLocalInput(r.end)}"></label>
            </div>
          </details>
        </div>`).join("")}
        <div class="sess-acts"><button class="btn ghost small sess-share" data-sid="${sid}" type="button">Share session</button></div>
      </details>`;
    }).join("");

    body.innerHTML = `
      <div class="card run-card ${run ? "live" : ""}">
        ${run ? `
          <div class="run-live-head">
            <div><div class="notes">${esc(runChar ? runChar.name : "")} · ${esc(run.type)}</div>
              <h3>Run #${run.n}</h3>
              <div class="notes">Started ${fmtClock(run.start)}${run.mf ? ` · ${run.mf}% MF` : ""}${pausedMs(run) >= 1000 && !isPaused(run) ? ` · paused ${fmtDur(pausedMs(run))}` : ""}</div></div>
            <div class="run-clock-wrap"><div class="run-clock ${isPaused(run) ? "paused" : ""}" id="runClock">${fmtDur(runDur(run))}</div>
              <button class="btn ${isPaused(run) ? "" : "ghost"} small run-pause" id="runPause" type="button">${isPaused(run) ? "▶ Resume" : "⏸ Pause"}</button></div>
          </div>
          ${isPaused(run) ? `<p class="notes paused-note">Paused. Town, trades and breaks don't count toward this run's time.</p>` : ""}
          ${(() => {
            const od = overdue(run); if (!od) return "";
            const lastDrop = run.drops.reduce((m, d) => Math.max(m, d.t || 0), 0);
            return `<div class="run-warn" id="runWarn"><b>Still running?</b> Run #${run.n} has been going ${fmtDur(od.el)}${od.avg ? `, about ${Math.round(od.el / od.avg)}× your ${esc(run.type)} average of ${fmtDur(od.avg)}` : ""}.
              <div class="row-btns">${lastDrop ? `<button class="btn small" data-od="drop">End at last drop (${fmtClock(lastDrop)})</button>` : ""}
              ${od.avg ? `<button class="btn small ${lastDrop ? "ghost" : ""}" data-od="avg">End at average (${fmtDur(od.avg)})</button>` : ""}
              <button class="btn small ghost" data-od="now">End now</button><button class="btn small ghost" data-od="keep">Keep going</button></div></div>`;
          })()}
          ${runChar && runChar.id !== c.id ? `<p class="notes">This run belongs to ${esc(runChar.name)}. Switch characters to see its history.</p>` : ""}
          <div class="row-btns run-btns"><button class="btn ghost small" id="runCancel" title="Discard this run">Discard run</button></div>
          <h3 class="grp">Drops this run</h3>
          ${dropBoxHTML(run.id)}
          ${dropChipsHTML(run, true)}
          <details class="run-more live-notes" ${runNoteText(run) ? "open" : ""}><summary>Run notes</summary>${runNotesHTML(run)}</details>
        ` : `
          <h3>Start a run</h3>
          <div class="run-setup">
            <label class="field"><span>Run</span><select id="runType">${RUN_TYPES.map((k) => `<option ${k === p.type ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
            <div class="field"><label for="runMf"><span>Magic Find % (${esc(c.name)})</span></label><input type="number" id="runMf" min="0" max="9999" inputmode="numeric" value="${useGearMf(c) ? gearMf(c) : Number(p.mf[c.id]) || ""}" placeholder="e.g. 450" ${useGearMf(c) ? "disabled" : ""}>
              ${gearMf(c) ? `<label class="check mf-gear"><input type="checkbox" id="runMfGear" ${useGearMf(c) ? "checked" : ""}> From gear: ${gearMf(c)}%</label>` : `<small class="notes">Equip gear with MF and it fills in here.</small>`}</div>
          </div>
          <p class="notes">Next is ${esc(p.type)} run #${nextRunNo(p.type, c.id)} for ${esc(c.name)}.</p>
          <label class="check run-awake"><input type="checkbox" id="runAwake" ${(p.awake ?? true) ? "checked" : ""}> Keep the screen on during runs</label>
        `}
        ${sess ? `<div class="sess-bar"><span>Session since ${fmtClock(sess.start)} · ${ss.runs} run${ss.runs === 1 ? "" : "s"}${ss.done ? ` · avg ${fmtDur(ss.avg)}` : ""} · ${ss.drops} drop${ss.drops === 1 ? "" : "s"}</span>
          <button class="btn ghost small" id="sessEnd">End session</button></div>` : ""}
      </div>

      <div class="card" style="margin-top:12px">
        <div class="run-stats-head"><h3>Stats · ${esc(c.name)}</h3>
          <select id="runStatsType" aria-label="Run type for stats"><option value="*" ${sType === "*" ? "selected" : ""}>All run types</option>${RUN_TYPES.map((k) => `<option ${k === sType ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></div>
        <div class="run-stats">
          <div><span class="notes">Runs</span><b>${st.runs}</b></div>
          <div><span class="notes">Avg time</span><b>${st.done ? fmtDur(st.avg) : "—"}</b></div>
          <div><span class="notes">Fastest</span><b>${st.done ? fmtDur(st.fast) : "—"}</b></div>
          <div><span class="notes">Slowest</span><b>${st.done ? fmtDur(st.slow) : "—"}</b></div>
          <div><span class="notes">Total time</span><b>${st.done ? fmtDur(st.total) : "—"}</b></div>
          <div><span class="notes">Drops</span><b>${st.drops}</b></div>
          <div><span class="notes">Avg MF</span><b>${st.mf ? st.mf + "%" : "—"}</b></div>
          <div><span class="notes">Runs per drop</span><b>${lk.perDrop ? lk.perDrop.toFixed(1) : "—"}</b></div>
          <div><span class="notes">Since last drop</span><b>${st.runs ? `${lk.since} run${lk.since === 1 ? "" : "s"}` : "—"}</b></div>
          <div><span class="notes">Drops / hour</span><b>${lk.hours >= 1 / 6 ? lk.perHour.toFixed(1) : "—"}</b>${lk.hours > 0 && lk.hours < 1 / 6 ? `<small class="notes">after 10 min of runs</small>` : ""}</div>
        </div>
        ${byType.length > 1 ? `<details class="run-more"><summary>Best run types for drops</summary>
          <table class="run-table"><thead><tr><th>Run</th><th>Runs</th><th>Drops</th><th>Per drop</th><th>Per hour</th></tr></thead><tbody>
          ${byType.map((x) => `<tr><td>${esc(x.type)}</td><td>${x.runs}</td><td>${x.drops}</td><td>${x.perDrop ? x.perDrop.toFixed(1) : "—"}</td><td>${x.perHour ? x.perHour.toFixed(1) : "—"}</td></tr>`).join("")}
          </tbody></table></details>` : ""}
        ${items.length ? `<details class="run-more"><summary>Items found (${items.length})</summary>
          <ul class="run-items">${items.map((x) => { const it = byName.get(x.item); return `<li><span class="n-${it ? it.type : "misc"}">${esc(x.item)}</span>${x.n > 1 ? ` <b>×${x.n}</b>` : ""}<small>first: ${esc(x.first.type)} #${x.first.n} · ${fmtDay(x.firstT)}</small></li>`; }).join("")}</ul></details>` : ""}
      </div>

      <div class="card" style="margin-top:12px">
        <h3>Run history</h3>
        ${mine.some((r) => r.end) ? `<label class="field stash-find"><span>Find runs by drop, run type or note</span>
          <input type="search" id="runFind" placeholder="Shako, Griffon's, Tal Rasha, Mephisto…" value="${esc(runFind)}" autocomplete="off"></label>` : ""}
        ${sessionHTML || `<p class="notes">${q.length ? "No runs match." : `No finished runs yet for ${esc(c.name)}.`}</p>`}
        ${!q.length && sids.length > runSessionsShown ? `<button class="btn ghost small" id="runMore">Show older sessions (${sids.length - runSessionsShown} more)</button>` : ""}
        ${state.runs.some((r) => r.end) ? `<div class="run-export"><button class="btn ghost small" id="runCsv" type="button">Export all runs (CSV)</button>${state.runs.some((r) => r.drops.length) ? `<button class="btn ghost small" id="dropCsv" type="button">Export drops (CSV)</button>` : ""}<span class="notes">Every character's runs, or one row per drop with the run # it dropped on.</span></div>` : ""}
        ${mine.some((r) => r.end) ? `<div class="run-clear"><span class="notes">Start over: removes finished runs and their drops, and run numbers restart at #1.</span>
          <label class="field"><span>Clear runs</span><select id="runClearType"><option value="*">All run types</option>${[...new Set(mine.filter((r) => r.end).map((r) => r.type))].map((k) => `<option ${k === p.type ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
          <button class="btn ghost small danger" id="runClear">Clear runs…</button></div>` : ""}
      </div>
      <div class="run-bar">${run
        ? `<button class="btn ghost run-bar-end" id="runEnd">■ End</button><button class="btn run-bar-next" id="runNext">Next run #${run.n + 1} ▶</button>`
        : `<button class="btn run-bar-next" id="runStart">▶ Start ${esc(p.type)} #${nextRunNo(p.type, c.id)}</button>`}</div>`;

    // Live clock.
    clearInterval(runClock);
    if (run) runClock = setInterval(() => {
      const el = $("#runClock"), r = activeRun();
      if (!el || !r) { clearInterval(runClock); return; }
      el.textContent = fmtDur(runDur(r));
      const typing = document.activeElement && document.activeElement.matches("input, select, textarea");
      if (!$("#runWarn") && overdue(r) && !typing) render();
    }, 1000);

    syncWakeLock(wantAwake());
    const aw = $("#runAwake"); if (aw) aw.onchange = () => { p.awake = aw.checked; save(); };
    const rt = $("#runType"); if (rt) rt.onchange = () => { p.type = rt.value; runStatsType = null; save(); render(); };
    const mf = $("#runMf"); if (mf) mf.onchange = () => { p.mf[c.id] = Math.max(0, Math.min(9999, Number(mf.value) || 0)); save(); };
    const mg = $("#runMfGear"); if (mg) mg.onchange = () => { p.mfGear = p.mfGear || {}; p.mfGear[c.id] = mg.checked; save(); render(); };
    const go = $("#runStart"); if (go) go.onclick = () => { if (mf && !mf.disabled) p.mf[c.id] = Math.max(0, Math.min(9999, Number(mf.value) || 0)); startRun(c); save(); render(); };
    body.querySelectorAll("[data-od]").forEach((b) => (b.onclick = () => {
      const r = activeRun(); if (!r) return;
      const od = overdue(r), k = b.dataset.od;
      if (k === "keep") r.longOk = true;
      else if (k === "drop") finishRun(r, r.drops.reduce((m, d) => Math.max(m, d.t || 0), 0));
      else if (k === "avg" && od) finishRun(r, r.start + pausedMs(r) + Math.round(od.avg));
      else finishRun(r);
      save(); render();
    }));
    body.querySelectorAll(".sess-share").forEach((b) => (b.onclick = () => { const t = sessionText(c, b.dataset.sid); if (t) shareText(t); }));
    const csv = $("#runCsv"); if (csv) csv.onclick = exportRunsCsv;
    const dcsv = $("#dropCsv"); if (dcsv) dcsv.onclick = exportDropsCsv;
    const pz = $("#runPause"); if (pz) pz.onclick = () => { togglePause(activeRun()); save(); render(); };
    wireRunNotes(body);
    const nx = $("#runNext"); if (nx) nx.onclick = () => {
      endRun();
      const owner = state.chars.find((x) => x.id === run.charId) || c;
      p.type = run.type; startRun(owner); save(); render();
    };
    const en = $("#runEnd"); if (en) en.onclick = () => { endRun(); save(); render(); };
    const cx = $("#runCancel"); if (cx) cx.onclick = () => discardRun(run);
    const se = $("#sessEnd"); if (se) se.onclick = () => { endSession(); save(); render(); };
    // Picking a run type in Stats also makes it the next run (unless a run is going); "All" only changes the stats.
    $("#runStatsType").onchange = (e) => {
      const v = e.target.value;
      if (v !== "*" && !activeRun()) { p.type = v; runStatsType = null; save(); } else runStatsType = v;
      render();
    };
    const rf = $("#runFind"); if (rf) rf.oninput = () => { runFind = rf.value; const pos = rf.selectionStart; render(); const n = $("#runFind"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
    const more = $("#runMore"); if (more) more.onclick = () => { runSessionsShown += 10; render(); };
    const clr = $("#runClear"); if (clr) clr.onclick = () => {
      const t = $("#runClearType").value;
      const gone = mine.filter((r) => r.end && (t === "*" || r.type === t));
      if (!gone.length) return;
      const drops = gone.reduce((n, r) => n + r.drops.length, 0);
      const what = t === "*" ? "ALL finished runs" : `all ${t} runs`;
      if (!confirm(`Clear ${what} for ${c.name}? That's ${gone.length} run${gone.length === 1 ? "" : "s"} and ${drops} drop${drops === 1 ? "" : "s"}. This can't be undone (a backup export keeps a copy).`)) return;
      const ids = new Set(gone.map((r) => r.id));
      state.runs = state.runs.filter((r) => !ids.has(r.id));
      state.runSessions = state.runSessions.filter((x) => !x.end || state.runs.some((r) => r.sid === x.id));
      runFind = ""; save(); render();
    };

    body.querySelectorAll(".drop-search").forEach((box) => {
      const r = state.runs.find((x) => x.id === box.dataset.run);
      if (r) wireDropBox(box, (drop) => addDrop(r, drop));
    });
    body.querySelectorAll(".drop-photo").forEach((inp) => (inp.onchange = (e) => {
      const r = state.runs.find((x) => x.id === inp.dataset.run), f = e.target.files[0];
      e.target.value = "";
      if (r && f) dropFromPhoto(r, f);
    }));
    wireDrops(body);
    body.querySelectorAll(".run-row").forEach((row) => {
      const r = state.runs.find((x) => x.id === row.dataset.run); if (!r) return;
      $(".re-type", row).onchange = (e) => { r.type = e.target.value; save(); render(); };
      $(".re-n", row).onchange = (e) => { r.n = Math.max(1, Number(e.target.value) || r.n); save(); render(); };
      $(".re-mf", row).onchange = (e) => { r.mf = Math.max(0, Math.min(9999, Number(e.target.value) || 0)); save(); render(); };
      const setTime = (key) => (e) => {
        const t = new Date(e.target.value).getTime();
        if (!t) return;
        const next = { start: r.start, end: r.end, [key]: t };
        if (next.end < next.start) { alert("End can't be before start."); e.target.value = toLocalInput(r[key]); return; }
        r[key] = t; save(); render();
      };
      $(".re-start", row).onchange = setTime("start");
      $(".re-end", row).onchange = setTime("end");
      $(".run-discard", row).onclick = () => discardRun(r);
    });
    const fl = flashId && body.querySelector(".drop.flash");
    flashId = null;
    if (fl) requestAnimationFrame(() => fl.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  // ---------- README shown on the landing page ----------
  let readmeHtml = null; // null = not fetched yet, "" = unavailable
  let readmeOpen = null; // user's expand/collapse choice; null = open only when there are no accounts yet
  const mdInline = (t) => esc(t)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener"><img src="$2" alt="$1" loading="lazy"></a>')
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  function mdToHtml(md) {
    const out = []; let list = false, para = [];
    const flush = () => { if (para.length) out.push(`<p>${mdInline(para.join(" "))}</p>`); para = []; if (list) { out.push("</ul>"); list = false; } };
    for (const line of md.split(/\r?\n/)) {
      const h = line.match(/^(#{1,3})\s+(.*)/), li = line.match(/^\s*[-*]\s+(.*)/);
      if (h) { flush(); out.push(`<h${h[1].length + 1}>${mdInline(h[2])}</h${h[1].length + 1}>`); }
      else if (li) { if (para.length) { out.push(`<p>${mdInline(para.join(" "))}</p>`); para = []; } if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${mdInline(li[1])}</li>`); }
      else if (!line.trim()) flush();
      else { if (list) { out.push("</ul>"); list = false; } para.push(line.trim()); }
    }
    flush();
    return out.join("");
  }
  function loadReadme() {
    if (readmeHtml !== null) return;
    readmeHtml = "";
    fetch("README.md", { cache: "no-cache" })
      .then((r) => (r.ok ? r.text() : ""))
      .then((md) => { readmeHtml = md ? mdToHtml(md.replace(/^#\s.*\n/, "")) : ""; const el = $("#readme"); if (el) { el.innerHTML = readmeHtml; $("#readmeBox").hidden = !readmeHtml; } })
      .catch(() => {});
  }

  // ---------- login / account screens ----------
  function renderLogin() {
    const app = $("#app");
    const legacy = legacyData();
    const list = accounts.map((a) => `<button class="acct ${pickedAcct === a.id ? "on" : ""}" data-id="${a.id}"><span class="acct-ico">🔒</span>${esc(a.name)}</button>`).join("");
    const picked = accounts.find((a) => a.id === pickedAcct);
    app.innerHTML = `
      <div class="login">
        <details class="card readme" id="readmeBox" ${readmeHtml ? "" : "hidden"} ${(readmeOpen ?? !accounts.length) ? "open" : ""}><summary>About Perfect Roll</summary><div id="readme">${readmeHtml || ""}</div></details>
        ${accounts.length ? `<section class="card">
          <h2>Accounts</h2>
          <div class="acct-list">${list}</div>
          ${picked ? `<form id="unlockForm" class="stack">
            <label class="field"><span>Password for ${esc(picked.name)}</span><input type="password" id="unlockPw" autocomplete="current-password" required></label>
            <button class="btn" type="submit">Unlock</button>
            <p class="err" id="unlockErr"></p>
            <button type="button" class="link danger" id="loginDelete">Delete ${esc(picked.name)} from this device</button>
          </form>` : `<p class="notes">Pick an account to unlock it.</p>`}
        </section>` : ""}
        <section class="card">
          <h2>${accounts.length ? "New account" : "Create your first account"}</h2>
          <p class="notes">Each account holds up to ${SLOT_RULE}, with a separate shared stash for each mode, locked with its password on this device. <b>A forgotten password can't be recovered.</b></p>
          <form id="createForm" class="stack">
            <label class="field"><span>Account name</span><input type="text" id="newName" placeholder="e.g. Main, Ladder, Hardcore" required maxlength="40"></label>
            <label class="field"><span>Password</span><input type="password" id="newPw" autocomplete="new-password" required minlength="4"></label>
            <label class="field"><span>Confirm password</span><input type="password" id="newPw2" autocomplete="new-password" required></label>
            ${legacy && legacy.chars.length ? `<label class="check"><input type="checkbox" id="moveLegacy" checked> Move my ${legacy.chars.length} existing character${legacy.chars.length > 1 ? "s" : ""} and stash into this account</label>` : ""}
            <button class="btn" type="submit">Create account</button>
            <p class="err" id="createErr"></p>
          </form>
        </section>
        <section class="card">
          <h2>Restore</h2>
          <p class="notes">Import an account backup exported from another device. You'll unlock it with its original password.</p>
          <label class="btn ghost file-btn">Import account backup<input type="file" id="loginImport"></label>
        </section>
      </div>`;

    loadReadme();
    $("#readmeBox").ontoggle = (e) => { readmeOpen = e.target.open; };
    app.querySelectorAll(".acct").forEach((b) => (b.onclick = () => { pickedAcct = b.dataset.id; renderLogin(); $("#unlockPw")?.focus(); }));
    const ld = $("#loginDelete");
    if (ld) ld.onclick = () => {
      const a = accounts.find((x) => x.id === pickedAcct);
      if (!a) return;
      const typed = prompt(`This permanently deletes the account "${a.name}", its characters and its stash from this device. A backup file you saved isn't affected.\n\nType the account name to confirm:`);
      if (typed === null) return;
      if (typed.trim().toLowerCase() !== a.name.trim().toLowerCase()) { alert(`"${typed.trim()}" doesn't match "${a.name}", so nothing was deleted.`); return; }
      accounts = accounts.filter((x) => x.id !== a.id);
      writeAccounts();
      pickedAcct = null;
      renderLogin();
    };
    const uf = $("#unlockForm");
    if (uf) uf.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("button", uf); btn.disabled = true; btn.textContent = "Unlocking…";
      try {
        const { key, data } = await openAcct(picked, $("#unlockPw").value);
        session = { acct: picked, key }; state = normalize(data); registerCustom(); purgePhotos();
        if (state.runs.some((r) => !r.end)) tab = "runs"; // a run is in progress: open straight to it
        render(); showWhatsNew(false); autoBackup();
      } catch (err) {
        btn.disabled = false; btn.textContent = "Unlock";
        $("#unlockErr").textContent = "Wrong password.";
        $("#unlockPw").select();
      }
    };
    $("#createForm").onsubmit = async (e) => {
      e.preventDefault();
      const name = $("#newName").value.trim(), pw = $("#newPw").value;
      const errEl = $("#createErr");
      if (pw !== $("#newPw2").value) { errEl.textContent = "Passwords don't match."; return; }
      if (accounts.some((a) => a.name.toLowerCase() === name.toLowerCase())) { errEl.textContent = "There's already an account with that name."; return; }
      const move = $("#moveLegacy")?.checked;
      let data = normalize(move ? legacy : null);
      const fit = fitSlots(data.chars);
      if (fit.length < data.chars.length) { errEl.textContent = `You have ${data.chars.length} existing characters; only ${fit.length} fit (${SLOT_RULE}).`; data.chars = fit; }
      const s = await createAccount(name, pw, data);
      if (!s) return;
      if (move) { try { localStorage.removeItem(STORE_KEY); } catch (err) { /* ignore */ } }
      session = s; state = data; registerCustom(); render();
    };
    $("#loginImport").onchange = (e) => importFile(e);
  }

  function addImportedAccount(rec) {
    let name = rec.name || "Imported", n = 2;
    while (accounts.some((a) => a.name.toLowerCase() === name.toLowerCase())) name = `${rec.name} (${n++})`;
    const acct = { id: uid(), name, salt: rec.salt, iv: rec.iv, data: rec.data, created: Date.now() };
    accounts.push(acct);
    writeAccounts();
    return acct;
  }

  async function importFile(e) {
    const f = e.target.files[0];
    e.target.value = "";
    $(".menu").open = false;
    if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); } catch (err) { alert("That file isn't a Perfect Roll backup."); return; }
    if (data.format === "gear-ledger-account" && data.salt && data.iv && data.data) {
      const acct = addImportedAccount(data);
      alert(`Added account "${acct.name}". Unlock it with its password.`);
      if (session) lock(); else { pickedAcct = acct.id; render(); }
      return;
    }
    if (Array.isArray(data.chars)) {
      if (!session) { alert("That's an older single-list backup. Unlock or create an account first, then import it from the ⋯ menu."); return; }
      const ids = new Set(state.chars.map((c) => c.id));
      const incoming = data.chars.filter((c) => !ids.has(c.id));
      const fit = fitSlots(incoming, state.chars);
      state.chars.push(...fit);
      const sids = new Set(state.stash.map((s) => s.id));
      state.stash.push(...(data.stash || []).filter((s) => !sids.has(s.id)));
      state.current = state.current || state.chars[0]?.id || null;
      save(); render();
      if (fit.length < incoming.length) alert(`Only ${fit.length} of ${incoming.length} character${incoming.length === 1 ? "" : "s"} fit (limit ${SLOT_RULE}).`);
      return;
    }
    alert("That file isn't a Perfect Roll backup.");
  }

  // Small password dialog (change password).
  function pwDialog() {
    return new Promise((resolve) => {
      const d = $("#pwDialog");
      const f = $("form", d);
      f.reset(); $("#pwErr").textContent = "";
      d.showModal();
      f.onsubmit = (e) => {
        e.preventDefault();
        if (e.submitter?.value === "cancel") { d.close(); resolve(null); return; }
        const a = $("#pw1").value, b = $("#pw2").value;
        if (a.length < 4) { $("#pwErr").textContent = "Use at least 4 characters."; return; }
        if (a !== b) { $("#pwErr").textContent = "Passwords don't match."; return; }
        d.close(); resolve(a);
      };
    });
  }

  function itemOptions(c, slot, selected) {
    const b = buildOf(c);
    const dualWield = (slot.key === "offhand" || slot.key === "swap_offhand") && DUAL_WIELD.includes(c.cls);
    const isMerc = slot.key.startsWith("merc");
    const usable = ITEMS.filter((i) => (i.slot === slot.list || (dualWield && i.slot === "weapon")) && (isMerc ? mercItemOk(c, slot, i) : !i.cls || i.cls === c.cls));
    const opt = (i) => `<option value="${esc(i.name)}" ${i.name === selected ? "selected" : ""}>${esc(i.name)}${i.alias ? ` (${esc(i.alias)})` : ""} · lvl ${i.req ?? "?"}</option>`;
    let html = `<option value="">— empty —</option>`;
    const recNames = new Set();
    if (b && tiersFor(b, slot.key, c)) {
      const tiers = tiersFor(b, slot.key, c);
      html += `<optgroup label="Recommended for ${esc(b.name)}">`;
      for (let t = 2; t >= 0; t--) for (const n of tiers[t]) {
        if (recNames.has(n)) continue;
        const it = byName.get(n);
        if (it && usable.includes(it)) { recNames.add(n); html += opt(it); }
      }
      html += `</optgroup>`;
    }
    const groups = [["unique", "Uniques"], ["set", "Set items"], ["runeword", "Runewords"], ["rare", "Rare / crafted / magic"]];
    for (const [type, label] of groups) {
      const list = usable.filter((i) => i.type === type && !recNames.has(i.name)).sort((a, z) => a.req - z.req);
      if (list.length) html += `<optgroup label="${label}">${list.map(opt).join("")}</optgroup>`;
    }
    return html;
  }

  function tierBadge(c, slotKey, name) {
    const b = buildOf(c);
    if (b && !tiersFor(b, slotKey, c)) return `<span class="badge">not used by build</span>`;
    if (!name) return `<span class="badge">empty</span>`;
    const t = tierOf(buildOf(c), slotKey, name, c);
    if (t === null) return "";
    if (t === -1) return `<span class="badge off">off-build</span>`;
    return `<span class="badge t${t}">${tierNamesOf(c)[t]}</span>`;
  }

  function itemLine(it) {
    if (!it) return "";
    return `<span class="n-${it.type}">${esc(it.name)}</span>${it.runes ? ` <span class="runes">(${esc(it.runes)})</span>` : ""}`;
  }

  const TYPE_LABEL = { unique: "Unique", set: "Set item", runeword: "Runeword", rare: "Rare / crafted", magic: "Magic", charm: "Charm", rune: "Rune", gem: "Gem", jewel: "Jewel", misc: "Other" };
  // Split "a, b (x, y), c" into stat lines without breaking inside parentheses.
  const statLines = (s) => String(s || "").split(/,\s+(?![^()]*\))/).map((x) => x.trim()).filter(Boolean);
  const noteLines = (s) => String(s || "").split(/\n|\s·\s/).map((x) => x.trim()).filter(Boolean);

  // Original line icons per item class (icons.js), tinted by item rarity.
  // Horadric Cube tier upgrades: a unique or set item on a normal or exceptional base can be
  // cubed up a tier (same item, better base). BASE_LADDERS: each base's normal, exceptional and
  // elite versions, from the game's item data (blizzhackers/d2data, MIT).
  const BASE_LADDERS = [["Ancient Armor","Ornate Armor","Sacred Armor"],["Jawbone Cap","Jawbone Visor","Carnage Helm"],["Fanged Helm","Lion Helm","Fury Visor"],["Horned Helm","Rage Mask","Destroyer Helm"],["Assault Helmet","Savage Helmet","Conqueror Crown"],["Avenger Guard","Slayer Guard","Guardian Crown"],["Bone Helm","Grim Helm","Bone Visage"],["Breast Plate","Cuirass","Great Hauberk"],["Bone Shield","Grim Shield","Troll Nest"],["Buckler","Defender","Heater"],["Cap","War Hat","Shako"],["Chain Mail","Mesh Armor","Boneweave"],["Circlet","Tiara","Diadem"],["Coronet","Tiara","Diadem"],["Crown","Grand Crown","Corona"],["Wolf Head","Alpha Helm","Blood Spirit"],["Hawk Helm","Griffon Headress","Sun Spirit"],["Antlers","Hunter's Guise","Earth Spirit"],["Falcon Mask","Sacred Feathers","Sky Spirit"],["Spirit Mask","Totemic Mask","Dream Spirit"],["Full Helm","Basinet","Giant Conch"],["Field Plate","Sharktooth Armor","Kraken Shell"],["Full Plate Mail","Chaos Armor","Shadow Plate"],["Great Helm","Winged Helm","Spired Helm"],["Gothic Plate","Embossed Plate","Lacquered Plate"],["Gothic Shield","Ancient Shield","Ward"],["Plated Belt","War Belt","Colossus Girdle"],["Greaves","War Boots","Myrmidon Greaves"],["Gauntlets","War Gauntlets","Ogre Gauntlets"],["Hard Leather Armor","Demonhide Armor","Scarab Husk"],["Helm","Casque","Armet"],["Kite Shield","Dragon Shield","Monarch"],["Sash","Demonhide Sash","Spiderweb Sash"],["Boots","Demonhide Boots","Wyrmhide Boots"],["Leather Armor","Serpentskin Armor","Wyrmhide"],["Leather Gloves","Demonhide Gloves","Bramble Mitts"],["Large Shield","Scutum","Hyperion"],["Light Plate","Mage Plate","Archon Plate"],["Belt","Mesh Belt","Mithril Coil"],["Chain Boots","Mesh Boots","Boneweave Boots"],["Chain Gloves","Heavy Bracers","Vambraces"],["Mask","Death Mask","Demonhead"],["Preserved Head","Mummified Trophy","Minion Skull"],["Zombie Head","Fetish Trophy","Hellspawn Skull"],["Unraveller Head","Sexton Trophy","Overseer Skull"],["Gargoyle Head","Cantor Trophy","Succubus Skull"],["Demon Head","Heirophant Trophy","Bloodlord Skull"],["Targe","Akaran Targe","Sacred Targe"],["Rondache","Akaran Rondache","Sacred Rondache"],["Heraldic Shield","Protector Shield","Ancient Shield"],["Aerin Shield","Gilded Shield","Zakarum Shield"],["Crown Shield","Royal Shield","Vortex Shield"],["Plate Mail","Templar Coat","Hellforge Plate"],["Quilted Armor","Ghost Armor","Dusk Shroud"],["Ring Mail","Linked Mail","Diamond Mail"],["Scale Mail","Tigulated Mail","Loricated Mail"],["Skull Cap","Sallet","Hydraskull"],["Small Shield","Round Shield","Luna"],["Spiked Shield","Barbed Shield","Blade Barrier"],["Splint Mail","Russet Armor","Balrog Skin"],["Studded Leather","Trellised Armor","Wire Fleece"],["Heavy Belt","Battle Belt","Troll Belt"],["Light Plated Boots","Battle Boots","Mirrored Boots"],["Light Gauntlets","Battle Gauntlets","Crusader Gauntlets"],["Tower Shield","Pavise","Aegis"],["Heavy Boots","Sharkskin Boots","Scarabshell Boots"],["Light Belt","Sharkskin Belt","Vampirefang Belt"],["Heavy Gloves","Sharkskin Gloves","Vampirebone Gloves"],["Old Book","Burnt Text","Forgotten Volume"],["Tome","Dark Tome","Occult Tome"],["Codex","Dark Codex","Occult Codex"],["Compendium","Possessed Compendium","Blasphemous Compendium"],["Grimoire","Possessed Grimoire","Blasphemous Grimoire"],["Double Axe","Twin Axe","Ettin Axe"],["Two-Handed Sword","Espandon","Legend Sword"],["Battle Staff","Gothic Staff","Shillelagh"],["Composite Bow","Double Bow","Great Bow"],["Gnarled Staff","Cedar Staff","Elder Staff"],["Hunter's Bow","Razor Bow","Blade Bow"],["Heavy Crossbow","Ballista","Colossus Crossbow"],["Long Battle Bow","Long Siege Bow","Crusader Bow"],["Long Bow","Cedar Bow","Shadow Bow"],["Long Staff","Quarterstaff","Stalagmite"],["Long War Bow","Gothic Bow","Hydra Bow"],["Light Crossbow","Arbalest","Pellet Bow"],["Crossbow","Siege Crossbow","Gorgon Crossbow"],["Repeating Crossbow","Chu-Ko-Nu","Demon Crossbow"],["Short Battle Bow","Short Siege Bow","Diamond Bow"],["Short Bow","Edge Bow","Spider Bow"],["Short Staff","Jo Staff","Walking Stick"],["Short War Bow","Rune Bow","Ward Bow"],["War Staff","Rune Staff","Archon Staff"],["Katar","Quhab","Suwayyah"],["Axe","Cleaver","Small Crescent"],["Bastard Sword","Gothic Sword","Champion Sword"],["Balanced Axe","Hurlbat","Winged Axe"],["Broad Axe","Bearded Axe","Silver-edged Axe"],["Balanced Knife","War Dart","Winged Knife"],["Blade","Stilleto","Legend Spike"],["Brandistock","War Fork","Mancatcher"],["Broad Sword","Battle Sword","Conquest Sword"],["Battle Axe","Tabar","Decapitator"],["Bone Wand","Tomb Wand","Lich Wand"],["Club","Cudgel","Truncheon"],["Claymore","Dacian Falx","Highland Blade"],["Crystal Sword","Dimensional Blade","Phase Blade"],["Cestus","Hand Scythe","Battle Cestus"],["Dagger","Poignard","Bone Knife"],["Dirk","Rondel","Mithral Point"],["Flamberge","Zweihander","Colossal Sword"],["Falchion","Tulwar","Hydra Edge"],["Flail","Knout","Scourge"],["Great Axe","Gothic Axe","Champion Axe"],["Great Sword","Executioner Sword","Colossus Blade"],["Giant Axe","Ancient Axe","Glorious Axe"],["Glaive","Spiculum","Ghost Glaive"],["Great Maul","Martel de Fer","Thunder Maul"],["Giant Sword","Tusk Sword","Balrog Blade"],["Grim Wand","Grave Wand","Unearthed Wand"],["Halberd","Bec-de-Corbin","Great Poleaxe"],["Hand Axe","Hatchet","Tomahawk"],["Javelin","War Javelin","Hyperion Javelin"],["Kriss","Cinquedeas","Fanged Knife"],["Large Axe","Military Axe","Feral Axe"],["Long Sword","Rune Sword","Cryptic Sword"],["Claws","Greater Claws","Feral Claws"],["Maul","War Club","Ogre Maul"],["Mace","Flanged Mace","Reinforced Mace"],["Military Pick","Crowbill","War Spike"],["Morning Star","Jagged Star","Devil Star"],["Bardiche","Lochaber Axe","Ogre Axe"],["Pike","Lance","War Pike"],["Poleaxe","Partizan","Cryptic Axe"],["Pilum","Great Pilum","Stygian Pilum"],["Scissors Katar","Scissors Quhab","Scissors Suwayyah"],["Grand Scepter","Holy Water Sprinkler","Seraph Rod"],["Short Spear","Simbilan","Balrog Spear"],["Scythe","Battle Scythe","Thresher"],["Saber","Shamshir","Elegant Blade"],["Scepter","Rune Scepter","Mighty Scepter"],["Scimitar","Cutlass","Ataghan"],["Spiked Club","Barbed Club","Tyrant Club"],["Spear","War Spear","Hyperion Spear"],["Short Sword","Gladius","Falcata"],["Spetum","Yari","Ghost Spear"],["Throwing Axe","Francisca","Flying Axe"],["Throwing Knife","Battle Dart","Flying Knife"],["Trident","Fuscina","Stygian Pike"],["Throwing Spear","Harpoon","Winged Harpoon"],["Blade Talons","Greater Talons","Runic Talons"],["Voulge","Bill","Colossus Voulge"],["War Axe","Naga","Berserker Axe"],["Wrist Blade","Wrist Spike","Wrist Sword"],["War Scythe","Grim Scythe","Giant Thresher"],["War Sword","Ancient Sword","Mythical Sword"],["War Hammer","Battle Hammer","Legendary Mallet"],["Wand","Burnt Wand","Polished Wand"],["War Scepter","Divine Scepter","Caduceus"],["Hatchet Hands","Fascia","War Fist"],["Yew Wand","Petrified Wand","Ghost Wand"],["Stag Bow","Ashwood Bow","Matriarchal Bow"],["Reflex Bow","Ceremonial Bow","Grand Matron Bow"],["Maiden Spear","Ceremonial Spear","Matriarchal Spear"],["Maiden Pike","Ceremonial Pike","Matriarchal Pike"],["Maiden Javelin","Ceremonial Javelin","Matriarchal Javelin"],["Eagle Orb","Glowing Orb","Heavenly Stone"],["Sacred Globe","Crystalline Globe","Eldritch Orb"],["Smoked Sphere","Cloudy Sphere","Demon Heart"],["Clasped Orb","Sparkling Ball","Vortex Orb"],["Jared's Stone","Swirling Crystal","Dimensional Shard"]];
  const BASE_STEP = new Map();
  for (const row of BASE_LADDERS) row.forEach((n, i) => { if (!BASE_STEP.has(n) || i < 2) BASE_STEP.set(n, { row, i }); });
  const CUBE_UP = {
    armor: [["Tal", "Shael", "Perfect Diamond"], ["Ko", "Lem", "Perfect Diamond"]],
    weapon: [["Ral", "Sol", "Perfect Emerald"], ["Lum", "Pul", "Perfect Emerald"]],
  };
  // { to: "Exceptional"|"Elite", into: next base name, recipe: [rune, rune, gem], kind } or null.
  function cubeUpgrade(it) {
    if (!it || !it.base || !(it.type === "unique" || it.type === "set")) return null;
    const step = BASE_STEP.get(it.base);
    if (!step || step.i > 1) return null;
    const into = step.row[step.i + 1];
    if (!into || into === it.base) return null;
    const kind = WEAPON_BASES[it.base] ? "weapon" : "armor";
    return { to: step.i === 0 ? "Exceptional" : "Elite", into, recipe: CUBE_UP[kind][step.i], kind };
  }
  const upgradeTag = (it) => cubeUpgrade(it) ? `<span class="upg-tag">Upgradeable</span>` : "";
  const upgradeLine = (it) => {
    const u = cubeUpgrade(it);
    return u ? `<p class="upg-how">⬆ Cube to <b>${esc(u.into)}</b> (${u.to.toLowerCase()}): ${esc(u.recipe.join(" + "))} + this ${u.kind}. Same stats, better base.</p>` : "";
  };
  const itemIcon = (it) => `<span class="item-ico n-${it.type}" aria-hidden="true">${ItemIcons.svg(it)}</span>`;

  // ---------- item search ----------
  const SLOT_NAME = { helm: "Helm", armor: "Armor", weapon: "Weapon", offhand: "Shield / off-hand", gloves: "Gloves", belt: "Belt", boots: "Boots", amulet: "Amulet", ring: "Ring", charm: "Charm", rune: "Rune", gem: "Gem", jewel: "Jewel", misc: "Other" };
  const sNorm = (s) => String(s || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const indexEntry = (it) => ({ it, hay: sNorm([it.name, it.alias, it.runes, it.cls, it.base, it.set].filter(Boolean).join(" ")), name: sNorm(it.name) });
  const SEARCH_INDEX = ITEMS.map(indexEntry);
  // Rank: name starts with query > a word starts with it > contains it anywhere (incl. alias, runes).
  function searchItems(q, filter, limit = 8) {
    const n = sNorm(q);
    if (!n) return [];
    const words = n.split(" ");
    // Each typed word must start a word in the item's name/alias/runes; fall back to anywhere-in-text.
    const collect = (test) => {
      const out = [];
      for (const e of SEARCH_INDEX) {
        if (filter && !filter(e.it)) continue;
        if (!words.every((w) => test(e.hay, w))) continue;
        out.push({ it: e.it, score: e.name.startsWith(n) ? 0 : 1 });
      }
      return out;
    };
    let out = collect((hay, w) => (" " + hay).includes(" " + w));
    if (!out.length) out = collect((hay, w) => hay.includes(w));
    return out.sort((a, z) => a.score - z.score || a.it.name.localeCompare(z.it.name)).slice(0, limit).map((x) => x.it);
  }
  const searchHTML = (placeholder) => `<div class="isearch"><input type="search" class="isearch-in" placeholder="🔍 ${esc(placeholder)}" autocomplete="off" enterkeyhint="search"><ul class="isearch-res" hidden></ul></div>`;
  // Wire a search box: filter(it) limits results, onPick(it) handles the choice.
  function wireSearch(box, filter, onPick, ctx) {
    if (!box) return;
    const inp = $(".isearch-in", box), res = $(".isearch-res", box);
    const show = () => {
      const hits = searchItems(inp.value, filter);
      res.hidden = !inp.value.trim();
      res.innerHTML = hits.length
        ? hits.map((it) => `<li><button type="button" data-name="${esc(it.name)}">${itemIcon(it)}<span><span class="n-${it.type}">${esc(it.name)}</span><small>${esc([SLOT_NAME[it.slot], TYPE_LABEL[it.type], it.cls ? it.cls + " only" : ""].filter(Boolean).join(" · "))}</small></span></button></li>`).join("")
        : `<li class="none">No items match "${esc(inp.value)}"</li>`;
      res.querySelectorAll("button").forEach((b) => (b.onclick = () => { inp.value = ""; res.hidden = true; onPick(byName.get(b.dataset.name)); }));
    };
    inp.oninput = show;
    inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("button", res)?.click(); } if (e.key === "Escape") { inp.value = ""; res.hidden = true; } };
  }

  // Tooltip-style item block: icon, typical stats, then your item's actual stats.
  // opts.noteKey marks the entry for wiring (see wireEntries).
  function entryHTML(entry, it, opts = {}) {
    if (!it) return opts.empty ? `<div class="tip empty-tip">${opts.empty}</div>` : "";
    const mine = noteLines(entry.note);
    const typical = statLines(it.stats);
    const sub = [it.custom ? "Custom" : "", TYPE_LABEL[it.type], it.base || (it.custom ? SLOT_NAME[it.slot] : ""), it.set ? `${it.set} set` : "", it.req ? `lvl ${it.req}` : "", it.cls ? `${it.cls} only` : ""].filter(Boolean).join(" · ");
    return `<div class="tip" data-entry="${opts.noteKey || ""}">
      <div class="tip-top">
        <div class="ico-col">${itemIcon(it)}${upgradeTag(it)}</div>
        <div class="tip-head">
          <div class="tip-name n-${it.type}">${esc(it.name)}</div>
          <div class="tip-sub">${esc(sub)}</div>
          ${it.runes ? `<div class="tip-runes">'${esc(it.runes.replace(/ /g, ""))}'</div>` : ""}
        </div>
      </div>
      ${upgradeLine(it)}
      ${typical.length ? `<div class="tip-h">Typical stats</div><ul class="tip-stats">${typical.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
      ${mine.length ? `<hr class="tip-divider" ${typical.length ? "" : "hidden"}><div class="tip-h">Actual stats</div><ul class="tip-stats mine">${mine.map((l) => /\(check\)$/.test(l) ? `<li class="check-line" title="Not read from the photo — tap Edit stats to enter your roll">${esc(l.replace(/\s*\(check\)$/, ""))}<span class="chk">check</span></li>` : `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
      <div class="tip-actions">
        <label class="link">📷 Scan stats<input type="file" class="scan-in" accept="image/*" capture="environment" hidden></label>
        <label class="link">🖼 From gallery<input type="file" class="scan-in" accept="image/*" hidden></label>
        <button class="link edit-note" type="button">✎ ${mine.length ? "Edit stats" : "Type stats"}</button>
      </div>
      <textarea class="note" rows="4" hidden placeholder="One stat per line, e.g. +35% Faster Cast Rate">${esc(mine.join("\n"))}</textarea>
    </div>`;
  }

  // Read actual stats for one item from a photo (the photo isn't kept).
  async function scanInto(en) {
    const status = $("#scanStatus");
    const progress = (m) => { status.textContent = m; status.hidden = false; };
    return async (file) => {
      try {
        const worker = await getWorker(progress);
        progress("Reading stats from photo…");
        const text = await readPhoto(worker, file, (t) => !!statNotes(t, byName.get(en.item)));
        status.hidden = true;
        const lines = statNotes(text, byName.get(en.item));
        if (!lines) { alert("Couldn't find any stat lines in that photo. Try again straight on, closer to the tooltip."); return; }
        if (!en.note || confirm(`Replace the actual stats with these?\n\n${lines}`)) { en.note = lines; save(); render(); }
      } catch (err) { status.hidden = true; alert("Couldn't read the photo — the text reader needs an internet connection the first time it loads."); }
    };
  }

  // Hook up stat editing and per-item scanning for every .tip under root.
  function wireEntries(root, lookup) {
    root.querySelectorAll(".tip[data-entry]").forEach((tip) => {
      const k = tip.dataset.entry;
      if (!k) return;
      const get = () => lookup(k);
      const ta = $(".note", tip);
      const editBtn = $(".edit-note", tip);
      if (editBtn) editBtn.onclick = () => { ta.hidden = !ta.hidden; if (!ta.hidden) ta.focus(); };
      if (ta) {
        ta.oninput = () => { const en = get(); if (en) { en.note = ta.value; save(); } };
        ta.onblur = () => render();
      }
      tip.querySelectorAll(".scan-in").forEach((inp) => inp.onchange = async () => {
        const f = inp.files[0]; inp.value = "";
        const en = get(); if (!f || !en) return;
        (await scanInto(en))(f);
      });
    });
  }

  // ---------- socket fillers (runes, gems, jewels in an item's sockets) ----------
  // Which socket table an item uses: weapon, shield, or armor (body armor and helms).
  function socketCat(it) {
    if (it.slot === "weapon") return "weapon";
    if (it.slot === "offhand") return WEAPON_BASES[it.base] ? "weapon" : "shield";
    return "armor";
  }
  const SOCKET_SLOTS = ["helm", "armor", "weapon", "offhand"];
  const socketable = (it) => it && SOCKET_SLOTS.includes(it.slot) && it.type !== "runeword";
  const maxSockets = (it) => ITEM_BASES[it.base]?.sock || { helm: 3, armor: 4, offhand: 4, weapon: 6 }[it.slot] || 0;
  // Stat lines one filler adds. f: "r:Ist" | "g:Perfect Ruby" | { j: "15% IAS, 40% ED" }
  function fillerLines(f, cat) {
    if (!f) return [];
    if (typeof f === "object") return String(f.j || "").split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);
    const [kind, name] = [f.slice(0, 1), f.slice(2)];
    if (kind === "r") {
      const m = /Weapon:\s*(.*?),\s*Armor\/helm:\s*(.*)$/.exec(byName.get(name + " Rune")?.stats || "");
      if (!m) return [];
      if (cat === "weapon") return m[1].split(/,\s+/);
      let main = m[2]; const paren = /\s*\(shield([^)]*)\)/.exec(main);
      main = main.replace(/\s*\(shield[^)]*\)/, "");
      if (cat === "shield" && paren) {
        const inner = paren[1].trim();
        if (inner.startsWith(":")) main = inner.slice(1).trim();
        else if (/[a-z]/i.test(inner)) main = inner;
        else main = main.replace(/[+-]?\d+(?=%?\s*$)/, inner.replace(/%$/, ""));
      }
      return [main];
    }
    if (kind === "g") {
      const parts = name.split(" "); const type = parts.pop(); const grade = GEM_GRADES.indexOf(parts.join(" "));
      return (GEM_SOCKET[type]?.[cat] || []).map((x) => (Array.isArray(x) ? x[0].replace("{n}", x[1][grade]) : x));
    }
    return [];
  }
  const fillerName = (f) => (!f ? "" : typeof f === "object" ? "Jewel" : f.slice(2) + (f[0] === "r" ? " rune" : ""));
  // Socket lines to count for an entry. Actual stats read from a tooltip already include sockets.
  function socketLines(entry, it) {
    if (!socketable(it) || !entry?.fill?.length) return [];
    if (noteLines(entry.note).length && !entry.sockExtra) return [];
    const cat = socketCat(it);
    return entry.fill.slice(0, entry.sock || 0).flatMap((f) => fillerLines(f, cat));
  }
  function socketBlockHTML(entry, it) {
    const max = maxSockets(it);
    const n = Math.min(Number(entry.sock) || 0, max);
    const fill = entry.fill || [];
    const cat = socketCat(it);
    const gemOpts = GEM_TYPES.map((t) => `<optgroup label="${t}s">${GEM_GRADES.slice().reverse().map((g) => { const nm = gemName(g, t); return `<option value="g:${esc(nm)}">${esc(nm)}</option>`; }).join("")}</optgroup>`).join("");
    const runeOpts = `<optgroup label="Runes">${RUNE_ORDER.map((r) => `<option value="r:${r}">${r}</option>`).join("")}</optgroup>`;
    const sel = (i) => {
      const f = fill[i]; const v = !f ? "" : typeof f === "object" ? "j" : f;
      return `<div class="sock-row"><select class="sock-fill" data-i="${i}" aria-label="Socket ${i + 1}"><option value="">Socket ${i + 1}: empty</option>${runeOpts}${gemOpts}<optgroup label="Jewel"><option value="j">Jewel (type its stats)</option></optgroup></select>
        ${v === "j" ? `<input type="text" class="sock-jewel" data-i="${i}" maxlength="120" value="${esc(f.j || "")}" placeholder="e.g. 15% IAS, 30 all res">` : ""}</div>`.replace(`value="${esc(v)}"`, `value="${esc(v)}" selected`);
    };
    const lines = entry.fill ? entry.fill.slice(0, n).flatMap((f) => fillerLines(f, cat)) : [];
    const hasActual = noteLines(entry.note).length > 0;
    return `<details class="sockets" ${n ? "open" : ""}>
        <summary>Sockets${n ? ` (${n}${fill.slice(0, n).filter(Boolean).length < n ? `, ${n - fill.slice(0, n).filter(Boolean).length} empty` : ""})` : ""}</summary>
        <label class="field sock-n"><span>Number of sockets</span><select class="sock-count">${Array.from({ length: max + 1 }, (_, k) => `<option value="${k}" ${k === n ? "selected" : ""}>${k === 0 ? "None" : k}</option>`).join("")}</select></label>
        ${Array.from({ length: n }, (_, i) => sel(i)).join("")}
        ${lines.length ? `<p class="notes sock-adds">Adds: ${lines.map(esc).join(" · ")}</p>` : ""}
        ${hasActual && n ? `<label class="check sock-extra"><input type="checkbox" class="sock-extra-in" ${entry.sockExtra ? "checked" : ""}> Count these on top of the actual stats</label><p class="notes">Actual stats read from the in-game tooltip already include what's in the sockets, so they aren't added again unless you tick this.</p>` : ""}
      </details>`;
  }
  function wireSockets(root, getEntry) {
    root.querySelectorAll(".sockets").forEach((box) => {
      const entry = getEntry(box);
      if (!entry) return;
      const sc = $(".sock-count", box);
      if (sc) sc.onchange = () => { entry.sock = Number(sc.value) || 0; entry.fill = (entry.fill || []).slice(0, entry.sock); save(); render(); };
      box.querySelectorAll(".sock-fill").forEach((sel) => (sel.onchange = () => {
        const i = Number(sel.dataset.i); entry.fill = entry.fill || [];
        entry.fill[i] = sel.value === "j" ? { j: "" } : sel.value || null;
        save(); render();
      }));
      box.querySelectorAll(".sock-jewel").forEach((inp) => (inp.onchange = () => { const i = Number(inp.dataset.i); entry.fill = entry.fill || []; entry.fill[i] = { j: inp.value.trim() }; save(); render(); }));
      const ex = $(".sock-extra-in", box);
      if (ex) ex.onchange = () => { entry.sockExtra = ex.checked || undefined; save(); render(); };
    });
  }

  function renderSlots(body, c, slots) {
    body.innerHTML = `<div class="grid">${slots.map((s) => {
      const g = c.gear[s.key] || {};
      const it = byName.get(g.item);
      return `<div class="card slot" data-slot="${s.key}">
        <h3><span>${s.label}</span>${tierBadge(c, s.key, g.item)}${it && !fitsSlot(it, c, s.key) ? `<span class="badge off">needs lvl ${it.req}</span>` : ""}</h3>
        ${searchHTML(`Search ${s.label.toLowerCase()}…`)}
        <select class="pick" aria-label="${s.label}">${itemOptions(c, s, g.item)}</select>
        ${entryHTML(g, it, { noteKey: s.key })}
        ${socketable(it) ? socketBlockHTML(g, it) : ""}
      </div>`;
    }).join("")}</div>`;
    body.querySelectorAll(".slot").forEach((el) => {
      const key = el.dataset.slot;
      $(".pick", el).onchange = (e) => {
        const old = c.gear[key] || {};
        // A different item: its old photo and rolls no longer apply.
        c.gear[key] = e.target.value ? { item: e.target.value, note: "" } : {};
        save(); render();
      };
      const slot = slots.find((s) => s.key === key);
      wireSearch($(".isearch", el), (it) => slotsFor(c, it).some((s) => s.key === key), (it) => {
        if (c.gear[key]?.item !== it.name) c.gear[key] = { item: it.name, note: "" };
        save(); render();
      });
    });
    wireEntries(body, (k) => c.gear[k]);
    wireSockets(body, (box) => c.gear[box.closest(".slot")?.dataset.slot]);
  }

  function renderMerc(body, c) {
    const m = c.merc || {};
    const t = mercType(c);
    const slots = mercSlots(c);
    renderSlots(body, c, slots);
    const variant = t.variants.includes(m.variant) ? m.variant : t.variants[0];
    const wrong = slots.filter((s) => { const it = byName.get(c.gear[s.key]?.item); return it && !mercItemOk(c, s, it); }).map((s) => byName.get(c.gear[s.key].item).name);
    body.insertAdjacentHTML("afterbegin", `<div class="card merc-head">
        <h3>${esc(m.name || "Mercenary")}</h3>
        <div class="merc-grid">
          <div class="field"><label for="mType">Type</label><select id="mType">${MERC_TYPES.map((x) => `<option value="${x.key}" ${x.key === t.key ? "selected" : ""}>${esc(x.label)}</option>`).join("")}</select></div>
          <div class="field"><label for="mVar">${t.key === "a2" ? "Aura" : t.key === "a5" ? "Skills" : "Element"}</label><select id="mVar">${t.variants.map((v) => `<option ${v === variant ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></div>
          <div class="field"><label for="mLvl">Level</label><input type="number" id="mLvl" min="1" max="99" inputmode="numeric" value="${esc(m.level || "")}" placeholder="—"></div>
          <div class="field"><label for="mName">Name</label><input type="text" id="mName" maxlength="30" value="${esc(m.name || "")}" placeholder="Optional"></div>
        </div>
        <p class="notes">Uses ${esc(t.weaponText)}.${t.variantNote ? ` ${esc(t.variantNote)}` : ""}${m.level ? ` Items above level ${esc(m.level)} are flagged, and suggestions stay at or below it.` : " Set a level to flag items it can't wear yet."}</p>
        ${wrong.length ? `<p class="err">${wrong.map(esc).join(", ")} can't be used by an ${esc(t.short)} merc. Pick a new item below.</p>` : ""}
      </div>`);
    const sum = statSummary(c, slots, false);
    const resLine = [["fire", "Fire"], ["cold", "Cold"], ["light", "Lightning"], ["poison", "Poison"]].map(([e, n]) => {
      const v = (sum.totals[e] || 0) + (sum.totals.allres || 0);
      return `<div class="res-tile res-${e}"><span class="rt-name">${n}</span><span class="rt-val">${v > 0 ? "+" : ""}${v}%</span><span class="rt-cap">from gear${sum.totals["max_" + e] ? ` · +${sum.totals["max_" + e]} max` : ""}</span></div>`;
    }).join("");
    const auras = auraList(sum.totals);
    const typicalCount = sum.sources.filter((x) => !x.actual && Object.keys(x.got).length).length;
    body.insertAdjacentHTML("beforeend", `<div class="card stat-sum merc-sum" style="margin-top:12px">
        <h3>Merc stats &amp; resists</h3>
        <div class="res-grid">${resLine}</div>
        <p class="notes">Resists from gear only. The merc's own resists rise with its level, and the difficulty penalty applies, so check its stat screen for the final number.</p>
        ${(() => { const rows = bpRows(MERC_FHR[t.key]); const f = sum.totals.fhr || 0; return `<h4 class="rw-sub">Faster Hit Recovery: ${f}% · ${framesAt(rows, f)} frames</h4>${bpChips(rows, f, "%")}<p class="notes">${bpNext(rows, f, "FHR")}</p>`; })()}
        <p class="notes">Auras: ${esc(t.key === "a2" ? `${variant} (hired)` : "none hired")}${auras.length ? `, plus from gear: ${auras.map(esc).join(", ")}` : ""}</p>
        ${otherStatsHTML(sum.totals)}
        ${typicalCount ? `<p class="notes">${typicalCount} item${typicalCount === 1 ? " has" : "s have"} no actual stats, so ${typicalCount === 1 ? "its" : "their"} lowest typical roll is used.</p>` : ""}
        <details class="ss-src"><summary>Where it comes from</summary>${sourcesHTML(sum.sources)}</details>
      </div>`);
    const setM = (patch) => { c.merc = { ...(c.merc || {}), ...patch }; save(); render(); };
    $("#mType").onchange = (e) => { const nt = MERC_TYPES.find((x) => x.key === e.target.value); setM({ type: nt.key, variant: nt.variants[0] }); };
    $("#mVar").onchange = (e) => setM({ variant: e.target.value });
    $("#mLvl").onchange = (e) => { const v = Math.min(99, Math.max(0, Math.round(Number(e.target.value) || 0))); setM({ level: v || undefined }); };
    $("#mName").onchange = (e) => setM({ name: e.target.value.trim() || undefined });
  }

  function renderCharms(body, c) {
    const used = cellsUsed(c);
    const charmItems = ITEMS.filter((i) => i.slot === "charm");
    const counts = {};
    c.charms.forEach((ch) => (counts[ch.item] = (counts[ch.item] || 0) + 1));
    const dupes = Object.keys(counts).filter((n) => byName.get(n)?.unique1 && counts[n] > 1);
    let cells = "";
    const kept = keptCells(c), charmsUsed = used - kept;
    for (let i = 0; i < Math.max(INV_CELLS, used); i++) cells += `<i class="${i >= INV_CELLS ? "over" : i < kept ? "k" : i < used ? "f" : ""}"></i>`;
    body.innerHTML = `
      <div class="card">
        <h3>Inventory space</h3>
        <div class="inv">${cells}</div>
        <div class="kept-row">${KEPT.map((k) => `<label class="kept"><input type="checkbox" data-kept="${k.key}" ${keptOn(c, k.key) ? "checked" : ""}> ${k.label} <span class="runes">${k.size} cells</span></label>`).join("")}</div>
        <div class="notes">${(() => {
          const n = { 3: 0, 2: 0, 1: 0 };
          c.charms.forEach((ch) => { const z = byName.get(ch.item)?.size || 1; n[z] = (n[z] || 0) + 1; });
          return `Charms: ${n[3]} grand · ${n[2]} large · ${n[1]} small`;
        })()}<br>${used} of ${INV_CELLS} cells used: ${charmsUsed} by charms${kept ? `, ${kept} by tomes &amp; cube` : ""}${used > INV_CELLS ? ` — <b style="color:var(--bad)">over capacity</b>` : `, ${INV_CELLS - used} free for loot`}.
        ${dupes.length ? `<br><b style="color:var(--bad)">Only one of each can be active:</b> ${dupes.map(esc).join(", ")}` : ""}</div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>Charms</h3>
        <div id="charmList">${c.charms.length ? newestFirst(c.charms).map((ch) => {
          const it = byName.get(ch.item);
          return `<div class="charm-row ${ch.id === flashId ? "flash" : ""}" data-id="${ch.id}">
            ${entryHTML(ch, it, { noteKey: ch.id })}
            <div class="row-btns"><span class="runes">${it ? `${it.size} cell${it.size > 1 ? "s" : ""}` : ""}</span><button class="btn ghost small rm" aria-label="Remove">✕</button></div>
          </div>`;
        }).join("") : `<p class="notes">No charms yet.</p>`}</div>
        <div class="add-row">
          <select id="addCharm">${charmItems.map((i) => `<option value="${esc(i.name)}">${esc(i.name)} (${i.size} cell${i.size > 1 ? "s" : ""})</option>`).join("")}</select>
          <button class="btn" id="addCharmBtn">Add</button>
        </div>
      </div>`;
    body.querySelectorAll("[data-kept]").forEach((cb) => (cb.onchange = () => {
      c.kept = { ...(c.kept || {}), [cb.dataset.kept]: cb.checked }; save(); render();
    }));
    $("#addCharmBtn").onclick = () => { const id = uid(); c.charms.push({ id, added: Date.now(), item: $("#addCharm").value, note: "" }); flashId = id; save(); render(); };
    body.querySelectorAll(".charm-row").forEach((row) => {
      const ch = c.charms.find((x) => x.id === row.dataset.id);
      $(".rm", row).onclick = () => { c.charms = c.charms.filter((x) => x !== ch); save(); render(); };
    });
    wireEntries(body, (k) => c.charms.find((x) => x.id === k));
    showFlash(body);
  }

  // Slots on this character (and merc) a given item could go into.
  function slotsFor(c, it) {
    return [...GEAR_SLOTS, ...mercSlots(c)].filter((s) => {
      const isMerc = s.key.startsWith("merc");
      const listOk = it.slot === s.list || ((s.key === "offhand" || s.key === "swap_offhand") && DUAL_WIELD.includes(c.cls) && it.slot === "weapon");
      if (!listOk) return false;
      if (isMerc) return mercItemOk(c, s, it);
      return !it.cls || it.cls === c.cls;
    });
  }

  // Stash items that beat what this character (or merc) has now.
  function stashUpgrades(c) {
    const b = buildOf(c);
    if (!b) return [];
    const out = [];
    const haveCharms = new Set(c.charms.map((ch) => ch.item));
    for (const entry of state.stash) {
      const it = byName.get(entry.item);
      if (!it) continue;
      if (it.slot === "charm") {
        if (b.charms.includes(it.name) && !haveCharms.has(it.name) && fitsLevel(it, c)) out.push({ entry, it, label: "Charm inventory", why: "Recommended for this build" });
        continue;
      }
      let best = null;
      for (const s of slotsFor(c, it)) {
        const t = tierOf(b, s.key, it.name, c);
        if (t === null || t < 0) continue;
        const curName = c.gear[s.key]?.item;
        const ct = curName ? tierOf(b, s.key, curName, c) : -2;
        if (t > ct && fitsSlot(it, c, s.key) && (!best || ct < best.ct)) best = { s, t, ct, curName };
      }
      if (best) out.push({ entry, it, slotKey: best.s.key, label: best.s.label, tier: best.t, why: best.curName ? `Replaces ${best.curName}` : "Slot is empty" });
    }
    return out;
  }

  function equipFromStash(c, entry, slotKey) {
    const it = byName.get(entry.item);
    if (!it) return;
    if (qtyOf(entry) > 1) entry.qty = qtyOf(entry) - 1;
    else state.stash = state.stash.filter((x) => x !== entry);
    if (it.slot === "charm") {
      c.charms.push({ id: uid(), added: Date.now(), item: it.name, note: entry.note || "" });
    } else {
      const old = c.gear[slotKey];
      if (old?.item) {
        if (old.sock || old.fill) state.stash.push({ ...old, id: uid(), added: Date.now() });
        else addToStash(old.item, old.note || "");
      }
      const moved = { item: it.name, note: entry.note || "" };
      for (const k of ["sock", "fill", "eth", "sockExtra"]) if (entry[k] !== undefined) moved[k] = entry[k];
      c.gear[slotKey] = moved;
    }
    save(); render();
  }

  // ---------- runewords from the runes in the shared stash ----------
  const RUNE_ORDER = ["El", "Eld", "Tir", "Nef", "Eth", "Ith", "Tal", "Ral", "Ort", "Thul", "Amn", "Sol", "Shael", "Dol", "Hel", "Io", "Lum", "Ko", "Fal", "Lem", "Pul", "Um", "Mal", "Ist", "Gul", "Vex", "Ohm", "Lo", "Sur", "Ber", "Jah", "Cham", "Zod"];
  const runeRank = (r) => RUNE_ORDER.indexOf(r);
  let rwFilter = "all";
  let craftType = "Caster"; // crafting type shown on the Gems & Cube tab
  let rwRune = null;     // rune tapped on the Runewords tab: show every runeword that uses it
  let rwCubeRune = null; // rune picked in "Cube a rune" (null = Ist)
  let rwGear = { type: "", base: "", sock: 0 }; // "Runewords by gear": item type, optional base, sockets
  function stashRunes() {
    const have = {};
    for (const e of state.stash) {
      const it = byName.get(e.item);
      if (it?.slot !== "rune") continue;
      const r = e.item.replace(/ Rune$/, "");
      if (runeRank(r) >= 0) have[r] = (have[r] || 0) + qtyOf(e);
    }
    return have;
  }
  // One entry per runeword (Fortitude weapon/armor share runes), with what's missing.
  function runewordStatus(have) {
    const groups = new Map();
    for (const it of ITEMS) {
      if (it.type !== "runeword" || !it.runes) continue;
      const name = it.name.replace(/ \((sword|shield|helm|weapon|armor)\)$/, "");
      const g = groups.get(name) || { name, items: [], runes: it.runes.split(" "), bases: new Set(), req: it.req };
      g.items.push(it); if (it.bases) g.bases.add(it.bases);
      groups.set(name, g);
    }
    const out = [];
    for (const g of groups.values()) {
      const need = {}; g.runes.forEach((r) => (need[r] = (need[r] || 0) + 1));
      const missing = [];
      for (const [r, n] of Object.entries(need)) for (let k = (have[r] || 0); k < n; k++) missing.push(r);
      missing.sort((a, b) => runeRank(a) - runeRank(b));
      const owned = g.runes.length - missing.length;
      // How many you could make with the runes you hold (each counted on its own).
      const qty = Math.min(...Object.entries(need).map(([r, n]) => Math.floor((have[r] || 0) / n)));
      out.push({ ...g, missing, owned, qty, hardest: missing.length ? Math.max(...missing.map(runeRank)) : -1 });
    }
    return out;
  }
  // Produce one rune of rank i from t.pool by cubing lower runes; records steps and gems in t.
  function cubeOne(i, t) {
    if (i <= 0) return false;
    const rec = runeRecipe(i - 1);
    for (let k = 0; k < rec.qty; k++) {
      if ((t.pool[rec.from] || 0) > 0) t.pool[rec.from]--;
      else if (!cubeOne(i - 1, t)) return false;
    }
    t.steps[i - 1] = (t.steps[i - 1] || 0) + 1;
    if (rec.gem) t.gems[rec.gem] = (t.gems[rec.gem] || 0) + 1;
    return true;
  }
  // Most runes of rank i you could end up with, cubing everything below it upward (gems ignored).
  function maxMakeable(have, i) {
    let carry = 0;
    for (let k = 0; ; k++) { const n = (have[RUNE_ORDER[k]] || 0) + carry; if (k === i) return n; carry = Math.floor(n / runeRecipe(k).qty); }
  }
  // Plan one runeword: use runes you hold first, then cube missing ones up from
  // lower runes (not counting runes the recipe itself needs). Gems are listed, not required.
  function planRuneword(g, have, gems) {
    const pool = { ...have };
    const need = {}; g.runes.forEach((r) => (need[r] = (need[r] || 0) + 1));
    const short = [];
    for (const [r, n] of Object.entries(need)) { const use = Math.min(pool[r] || 0, n); pool[r] = (pool[r] || 0) - use; for (let k = use; k < n; k++) short.push(r); }
    short.sort((a, b) => runeRank(a) - runeRank(b));
    let steps = {}, gemNeed = {};
    const toFind = [], cubed = [];
    const makeOne = cubeOne;
    let cur = { pool, steps, gems: gemNeed };
    for (const r of short) {
      const t = { pool: { ...cur.pool }, steps: { ...cur.steps }, gems: { ...cur.gems } };
      if (makeOne(runeRank(r), t)) { cur = t; cubed.push(r); } else toFind.push(r);
    }
    const stepList = Object.entries(cur.steps).map(([i, times]) => ({ ...runeRecipe(+i), times })).sort((a, b) => runeRank(a.from) - runeRank(b.from));
    const gemList = Object.entries(cur.gems).map(([gem, n]) => ({ gem, n, have: gems[gem] || 0 }));
    return { held: g.runes.length - short.length, cubed, toFind, steps: stepList, gems: gemList, gemsShort: gemList.filter((x) => x.have < x.n) };
  }
  function renderRunewords(body, c) {
    const have = stashRunes();
    const total = Object.values(have).reduce((a, b) => a + b, 0);
    const b = buildOf(c);
    const inBuild = new Set(b ? Object.values(b.tiers).flat(2).map((n) => String(n).replace(/ \((sword|shield|helm|weapon|armor)\)$/, "")) : []);
    let all = runewordStatus(have);
    if (rwFilter === "build") all = all.filter((g) => inBuild.has(g.name));
    // A runeword is only makeable with a fitting socketed base in the stash.
    const baseQty = (name) => stashBasesFor(name).reduce((n, e) => n + qtyOf(e), 0);
    all.forEach((g) => { g.baseQty = baseQty(g.name); if (g.qty) g.qty = Math.min(g.qty, g.baseQty); });
    const needBase = all.filter((g) => !g.missing.length && !g.baseQty).sort((x, y) => (inBuild.has(y.name) - inBuild.has(x.name)) || (y.req || 0) - (x.req || 0));
    const ready = all.filter((g) => !g.missing.length && g.baseQty).sort((x, y) => (inBuild.has(y.name) - inBuild.has(x.name)) || (y.req || 0) - (x.req || 0));
    // "Close": you own at least half the runes and are missing at most two.
    const close = all.filter((g) => g.missing.length && g.missing.length <= 2 && g.owned >= Math.ceil(g.runes.length / 2))
      .sort((x, y) => x.missing.length - y.missing.length || (inBuild.has(y.name) - inBuild.has(x.name)) || x.hardest - y.hardest);
    // Rune chips are buttons: tap one to list every runeword that uses that rune.
    const chip = (r, ok) => `<button type="button" class="rune-chip ${ok ? "have" : "need"} ${r === rwRune ? "picked" : ""}" data-rw-rune="${esc(r)}" title="Runewords with ${esc(r)}">${esc(r)}</button>`;
    const gemChip = (gm, cls) => `<span class="gem-chip ${cls} gem-${(gm.split(" ").pop() || "").toLowerCase()}">${esc(gm)}</span>`;
    const trLink = (r) => traderieA(r + " Rune", `${esc(r)} ↗`);
    const everyRw = runewordStatus(have);
    const rwByName = new Map(everyRw.map((g) => [g.name.toLowerCase(), g]));
    for (const g of everyRw) for (const it of g.items) if (it.alias) rwByName.set(String(it.alias).toLowerCase(), g);
    const target = c.rwTarget ? rwByName.get(c.rwTarget.toLowerCase()) : null;
    const planCard = (() => {
      const picker = `<div class="field rw-pick"><label for="rwTarget">Runeword to plan</label>
          <div class="rw-pick-row"><input type="search" id="rwTarget" list="rwNames" placeholder="Type a name, e.g. Enigma or HotO" value="${esc(target ? target.name : "")}" autocomplete="off">
          ${target ? `<button class="btn small ghost" id="rwClear">Clear</button>` : ""}</div>
          <datalist id="rwNames">${everyRw.map((g) => g.name).sort().map((n) => `<option value="${esc(n)}">`).join("")}</datalist></div>`;
      if (!target) return `<div class="card rw-plan" style="margin-top:12px"><h3>Plan a runeword</h3>${picker}<p class="notes">Pick any runeword to see which runes you hold, which you can cube up from lower runes in your stash, and what's left to find or trade for. You can also tap <b>Plan</b> on any card below.</p></div>`;
      const p = planRuneword(target, have, stashCounts("gem"));
      const it = target.items[0];
      const used = {};
      const chips = target.runes.map((r) => { used[r] = (used[r] || 0) + 1; return chip(r, used[r] <= (have[r] || 0)); }).join("");
      const hasBase = stashBasesFor(target.name).length > 0;
      const status = !hasBase && !p.toFind.length ? `<span class="badge">Needs a base</span>`
        : !p.cubed.length && !p.toFind.length ? `<span class="rw-qty">Ready to make</span>`
        : !p.toFind.length ? `<span class="rw-qty">${p.gemsShort.length ? "Ready after cubing — gems short" : "Ready after cubing"}</span>`
        : `<span class="badge">${p.toFind.length} rune${p.toFind.length === 1 ? "" : "s"} to find</span>`;
      return `<div class="card rw-plan" style="margin-top:12px">
        <h3>Plan a runeword</h3>${picker}
        <div class="rw-card">
          <div class="rw-head"><button type="button" class="n-runeword rw-name rw-name-btn" data-rw-info="${esc(target.name)}">${esc(target.name)}</button>${status}${inBuild.has(target.name) ? `<span class="badge t2">★ ${esc(b.name)}</span>` : ""}</div>
          <div class="rw-runes">${chips}</div>
          <div class="notes">${esc([...target.bases].join(" · ") || "")}${target.req ? ` · lvl ${target.req}` : ""}</div>
          ${(() => { const bs = stashBasesFor(target.name); return `<p class="notes rw-base ${bs.length ? "ok" : ""}">${bs.length ? `Base in stash: ${bs.slice(0, 3).map((e) => `${esc(baseLabel(e))}${locOf(e) ? ` (📍 ${esc(locOf(e))})` : ""}`).join(", ")}` : `No ${target.runes.length}-socket base for it in your stash yet. Add one on the Stash tab under Base.`}</p>`; })()}
          <p class="notes rw-sum">In your stash: ${p.held} of ${target.runes.length}${p.cubed.length ? ` · Cube up: ${p.cubed.map(esc).join(", ")}` : ""}${p.toFind.length ? ` · Still to find: ${p.toFind.map(esc).join(", ")}` : ""}</p>
          ${p.steps.length ? `<h4 class="rw-sub">Cube steps, in order</h4>
            ${p.steps.map((r) => `<div class="cube-row"><div class="cube-recipe">${r.qty} × ${chip(r.from, true)}${r.gem ? ` + ${gemChip(r.gem, (stashCounts("gem")[r.gem] || 0) ? "have" : "need")}` : ""} <span class="arrow">→</span> <span class="rune-chip out">${esc(r.to)}</span></div><div class="cube-meta">${r.times > 1 ? `<span class="rw-qty">×${r.times}</span>` : ""}</div></div>`).join("")}` : ""}
          ${p.gems.length ? `<h4 class="rw-sub">Gems for cubing</h4><div class="rw-runes">${p.gems.map((x) => `${gemChip(x.gem, x.have >= x.n ? "have" : "need")}<span class="notes">${x.have} of ${x.n}</span>`).join(" ")}</div>
            ${p.gemsShort.length ? `<p class="notes">Short on gems: ${p.gemsShort.map((x) => `${x.n - x.have} ${esc(x.gem)}`).join(", ")}. 3 of a grade cube into the next grade (Gems &amp; Cube tab).</p>` : ""}` : ""}
          ${p.toFind.length ? `<div class="notes rw-miss">Find or trade: ${p.toFind.map(trLink).join(" ")}</div><p class="notes">Not enough lower runes to cube ${p.toFind.length === 1 ? "this one" : "these"} up.</p>` : ""}
          <details class="rw-stats"><summary>Stats</summary><ul class="tip-stats">${statLines(it.stats).map((l) => `<li>${esc(l)}</li>`).join("")}</ul></details>
        </div>
      </div>`;
    })();
    // Runewords using the tapped rune, by status.
    const runeCard = () => {
      const picker = `<label class="field"><span>Runewords that use</span><select id="rwRunePick"><option value="">Pick a rune…</option>${RUNE_ORDER.map((n) => `<option ${n === rwRune ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
      if (!rwRune) return `<div class="card rw-by-rune" style="margin-top:12px"><h3>Runewords by rune</h3>${picker}<p class="notes">Or tap any rune on this page.</p></div>`;
      const list = all.filter((g) => g.runes.includes(rwRune));
      const st = (g) => (!g.missing.length ? (g.baseQty ? 0 : 1) : g.missing.length <= 2 && g.owned >= Math.ceil(g.runes.length / 2) ? 2 : 3);
      const groups = [["Ready to make", 0], ["Have the runes, need a base", 1], ["Almost there", 2], ["Further off", 3]].map(([label, k]) => {
        const gs = list.filter((g) => st(g) === k).sort((x, y) => x.missing.length - y.missing.length || (inBuild.has(y.name) - inBuild.has(x.name)) || (y.req || 0) - (x.req || 0));
        return gs.length ? `<h4 class="rw-sub">${label} (${gs.length})</h4>${k === 3 ? `<details class="run-more"><summary>Show ${gs.length}</summary>${gs.map(card).join("")}</details>` : gs.map(card).join("")}` : "";
      }).join("");
      return `<div class="card rw-by-rune" style="margin-top:12px">
        <div class="rw-head"><h3>Runewords with ${esc(rwRune)} (${list.length})</h3><button type="button" class="btn small ghost" id="rwRuneClear">Clear</button></div>
        ${picker}
        <p class="notes">You hold ${have[rwRune] || 0} ${esc(rwRune)}.${rwFilter === "build" && b ? ` Showing ${esc(b.name)} runewords only.` : ""}</p>
        ${groups || `<p class="notes">No runeword${rwFilter === "build" ? " for this build" : ""} uses ${esc(rwRune)}.</p>`}
      </div>`;
    };
    // Runewords by gear: pick an item type (and optionally a base) and a socket count.
    const gearCard = () => {
      const { type, base } = rwGear;
      const bases = type ? basesOfType(type) : [];
      const maxSock = base ? ITEM_BASES[base]?.sock || 0 : Math.max(0, ...bases.map(([, x]) => x.sock));
      const sock = Math.min(rwGear.sock || 0, maxSock);
      const tierWord = { n: "Normal", x: "Exceptional", e: "Elite" };
      const pickers = `<div class="rw-gear-pick">
        <label class="field"><span>Gear</span><select id="rwGearType"><option value="">Pick a gear type…</option>${RW_GEAR_TYPES.map(([t, l]) => `<option value="${t}" ${t === type ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field"><span>Base</span><select id="rwGearBase" ${type ? "" : "disabled"}><option value="">Any ${type ? esc(RW_GEAR_TYPES.find(([t]) => t === type)[1].toLowerCase()) : "base"}</option>${
          ["n", "x", "e"].map((tr) => { const bs = bases.filter(([, x]) => x.tier === tr); return bs.length ? `<optgroup label="${tierWord[tr]}">${bs.map(([n, x]) => `<option value="${esc(n)}" ${n === base ? "selected" : ""}>${esc(n)} (max ${x.sock})</option>`).join("")}</optgroup>` : ""; }).join("")}</select></label>
        <label class="field"><span>Sockets</span><select id="rwGearSock" ${type ? "" : "disabled"}><option value="0">Pick…</option>${[2, 3, 4, 5, 6].filter((n) => n <= maxSock).map((n) => `<option value="${n}" ${n === sock ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      </div>`;
      if (!type || !sock) return `<div class="card rw-by-gear" style="margin-top:12px"><h3>Runewords by gear</h3>${pickers}<p class="notes">Pick a gear type and a socket count to see every runeword that fits. Pick a base too to narrow it to that exact item.</p></div>`;
      const what = `${sock}-socket ${base ? esc(base) : esc(RW_GEAR_TYPES.find(([t]) => t === type)[1].toLowerCase())}`;
      const list = all.filter((g) => gearFitsRw(type, base, sock, g.name));
      const st = (g) => (!g.missing.length ? (g.baseQty ? 0 : 1) : g.missing.length <= 2 && g.owned >= Math.ceil(g.runes.length / 2) ? 2 : 3);
      const groups = [["Ready to make", 0], ["Have the runes, need a base", 1], ["Almost there", 2], ["Further off", 3]].map(([label, k]) => {
        const gs = list.filter((g) => st(g) === k).sort((x, y) => x.missing.length - y.missing.length || (inBuild.has(y.name) - inBuild.has(x.name)) || (y.req || 0) - (x.req || 0));
        return gs.length ? `<h4 class="rw-sub">${label} (${gs.length})</h4>${gs.map(card).join("")}` : "";
      }).join("");
      return `<div class="card rw-by-gear" style="margin-top:12px">
        <div class="rw-head"><h3>Runewords for a ${what} (${list.length})</h3><button type="button" class="btn small ghost" id="rwGearClear">Clear</button></div>
        ${pickers}
        ${groups || `<p class="notes">No runeword${rwFilter === "build" ? " for this build" : ""} fits a ${what}.</p>`}
      </div>`;
    };
    // Cube a rune: the Horadric Cube recipe that makes the picked rune, with what you hold.
    const cubeCard = (() => {
      const target = RUNE_ORDER.includes(rwCubeRune) && RUNE_ORDER.indexOf(rwCubeRune) > 0 ? rwCubeRune : "Ist";
      const r = runeRecipe(RUNE_ORDER.indexOf(target) - 1);
      const gemsHave = stashCounts("gem");
      const runeHave = have[r.from] || 0, gemHave = r.gem ? gemsHave[r.gem] || 0 : 0;
      const can = Math.min(Math.floor(runeHave / r.qty), r.gem ? gemHave : Infinity);
      const row = (x) => `<tr><td><button type="button" class="link" data-cube-rune="${x.to}">${x.to}</button></td><td>${x.qty} × ${x.from}</td><td>${x.gem ? esc(x.gem) : "—"}</td></tr>`;
      return `<div class="card rw-cube" style="margin-top:12px">
        <h3>Cube a rune</h3>
        <label class="field"><span>Rune to make</span><select id="rwCubeRune">${RUNE_ORDER.slice(1).map((n) => `<option ${n === target ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <div class="cube-row cube-big"><div class="cube-recipe">${r.qty} × ${chip(r.from, runeHave >= r.qty)}${r.gem ? ` + ${gemChip(r.gem, gemHave ? "have" : "need")}` : ""} <span class="arrow">→</span> <span class="rune-chip out">${esc(target)}</span></div></div>
        <p class="notes">Put ${r.qty} ${esc(r.from)} rune${r.qty > 1 ? "s" : ""}${r.gem ? ` and 1 ${esc(r.gem)}` : ""} in the Horadric Cube and transmute.</p>
        <p class="notes">In your stash: ${runeHave} ${esc(r.from)}${r.gem ? ` · ${gemHave} ${esc(r.gem)}` : ""}. ${can > 0 ? `<b class="ok">You can make ${can} ${esc(target)} now.</b>` : `Short ${runeHave < r.qty ? `${r.qty - runeHave} ${esc(r.from)}` : ""}${runeHave < r.qty && r.gem && !gemHave ? " and " : ""}${r.gem && !gemHave ? `1 ${esc(r.gem)}` : ""}.`}</p>
        <details class="run-more"><summary>All rune recipes</summary>
          <table class="run-table cube-table"><thead><tr><th>Makes</th><th>Runes</th><th>Gem</th></tr></thead><tbody>
          ${RUNE_ORDER.slice(0, -1).map((_, i) => row(runeRecipe(i))).join("")}</tbody></table></details>
      </div>`;
    })();
    const card = (g) => {
      const it = g.items[0];
      const used = {}; // mark which of the recipe's runes you already hold
      const chips = g.runes.map((r) => { used[r] = (used[r] || 0) + 1; return chip(r, used[r] <= (have[r] || 0)); }).join("");
      return `<div class="rw-card">
        <div class="rw-head"><button type="button" class="n-runeword rw-name rw-name-btn" data-rw-info="${esc(g.name)}">${esc(g.name)}</button>${g.qty ? `<span class="rw-qty" title="How many you can make from the runes and bases in your stash">×${g.qty} <small>can make</small></span>` : ""}${inBuild.has(g.name) ? `<span class="badge t2">★ ${esc(b.name)}</span>` : ""}<button class="btn small ghost rw-plan-btn" data-plan="${esc(g.name)}">Plan</button></div>
        <div class="rw-runes">${chips}</div>
        <div class="notes">${esc([...g.bases].join(" · ") || "")}${g.req ? ` · lvl ${g.req}` : ""}</div>
        ${(() => { const bs = stashBasesFor(g.name); return bs.length ? `<div class="notes rw-base ok">Base in stash: ${bs.slice(0, 3).map((e) => `${esc(baseLabel(e))}${locOf(e) ? ` (📍 ${esc(locOf(e))})` : ""}`).join(", ")}${bs.length > 3 ? ` +${bs.length - 3} more` : ""}</div>` : `<div class="notes rw-base">No ${g.runes.length}-socket base for it in your stash</div>`; })()}
        ${g.missing.length ? `<div class="notes rw-miss">Need: ${g.missing.map(trLink).join(" ")}</div>` : ""}
        <details class="rw-stats"><summary>Stats</summary><ul class="tip-stats">${statLines(it.stats).map((l) => `<li>${esc(l)}</li>`).join("")}</ul></details>
      </div>`;
    };
    body.innerHTML = `
      <div class="card">
        <h3>Runes in your stash</h3>
        ${total ? `<div class="rw-runes">${RUNE_ORDER.filter((r) => have[r]).map((r) => `<button type="button" class="rune-chip have ${r === rwRune ? "picked" : ""}" data-rw-rune="${r}" title="Runewords with ${r}">${r}${have[r] > 1 ? ` ×${have[r]}` : ""}</button>`).join("")}</div>
          <p class="notes">${total} rune${total === 1 ? "" : "s"}. Add or remove runes on the Stash tab (Gear type: Rune).</p>`
        : `<p class="notes">No runes in your stash yet. Add them on the Stash tab (Gear type: Rune) and this page shows what you can make.</p>`}
        <div class="seg" role="group" aria-label="Which runewords">
          <button class="btn small ${rwFilter === "all" ? "" : "ghost"}" data-rwf="all">All runewords</button>
          <button class="btn small ${rwFilter === "build" ? "" : "ghost"}" data-rwf="build" ${b ? "" : "disabled"}>${b ? `Only ${esc(b.name)}` : "No build picked"}</button>
        </div>
      </div>
      ${gearCard()}
      ${runeCard()}
      ${cubeCard}
      ${planCard}
      <div class="card" style="margin-top:12px">
        <h3>Ready to make (${ready.length})</h3>
        <p class="notes" style="margin-top:4px">You have every rune and a fitting socketed base in your stash.</p>
        ${ready.length ? ready.map(card).join("") : `<p class="notes">${total ? (needBase.length ? "Nothing yet. You have the runes for some, but no base for them (see below)." : "Nothing complete yet — see what you're close to below.") : "Add runes to see what you can make."}</p>`}
      </div>
      ${needBase.length ? `<div class="card" style="margin-top:12px">
        <h3>Have the runes, need a base (${needBase.length})</h3>
        <p class="notes" style="margin-top:4px">Add a base with the right socket count on the Stash tab under Base and these move up to Ready to make.</p>
        ${needBase.map(card).join("")}
      </div>` : ""}
      <div class="card" style="margin-top:12px">
        <h3>Almost there (${close.length})</h3>
        <p class="notes" style="margin-top:4px">Missing one or two runes, with at least half the recipe in your stash. Easiest to finish first.</p>
        ${close.length ? close.map(card).join("") : `<p class="notes">Nothing within two runes yet.</p>`}
      </div>`;
    body.querySelectorAll("[data-rwf]").forEach((btn) => (btn.onclick = () => { rwFilter = btn.dataset.rwf; render(); }));
    body.addEventListener("click", (e) => {
      const t = e.target.closest("[data-rw-rune]"); if (!t) return;
      rwRune = t.dataset.rwRune; render();
      requestAnimationFrame(() => document.querySelector(".rw-by-rune")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    });
    const rp = body.querySelector("#rwRunePick"); if (rp) rp.onchange = () => { rwRune = rp.value || null; render(); };
    const rc = body.querySelector("#rwRuneClear"); if (rc) rc.onclick = () => { rwRune = null; render(); };
    const gt = body.querySelector("#rwGearType"); if (gt) gt.onchange = () => { rwGear = { type: gt.value, base: "", sock: rwGear.sock }; render(); };
    const gb = body.querySelector("#rwGearBase"); if (gb) gb.onchange = () => { rwGear.base = gb.value; render(); };
    const gs = body.querySelector("#rwGearSock"); if (gs) gs.onchange = () => { rwGear.sock = Number(gs.value) || 0; render(); };
    const gc = body.querySelector("#rwGearClear"); if (gc) gc.onclick = () => { rwGear = { type: "", base: "", sock: 0 }; render(); };
    const cr = body.querySelector("#rwCubeRune"); if (cr) cr.onchange = () => { rwCubeRune = cr.value; render(); };
    body.querySelectorAll("[data-cube-rune]").forEach((b) => (b.onclick = () => { rwCubeRune = b.dataset.cubeRune; render(); body.querySelector(".rw-cube")?.scrollIntoView({ behavior: "smooth", block: "start" }); }));
    const setTarget = (name) => { if (name) c.rwTarget = name; else delete c.rwTarget; save(); render(); };
    const inp = body.querySelector("#rwTarget");
    const pick = () => { const g = rwByName.get(inp.value.trim().toLowerCase()); if (g && g !== target) setTarget(g.name); };
    inp.addEventListener("change", pick);
    inp.addEventListener("input", () => { if (rwByName.has(inp.value.trim().toLowerCase())) pick(); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(); });
    body.querySelector("#rwClear")?.addEventListener("click", () => setTarget(null));
    body.querySelectorAll("[data-plan]").forEach((btn) => (btn.onclick = () => { setTarget(btn.dataset.plan); body.querySelector(".rw-plan")?.scrollIntoView({ behavior: "smooth", block: "start" }); }));
  }

  // ---------- gems & Horadric Cube upgrades ----------
  const GEM_TYPES = ["Topaz", "Amethyst", "Sapphire", "Ruby", "Emerald", "Diamond", "Skull"];
  const GEM_GRADES = ["Chipped", "Flawed", "", "Flawless", "Perfect"];
  const gemName = (grade, type) => (grade ? `${grade} ${type}` : type);
  const gradeLabel = (g) => g || "Normal";
  // Game cube recipes: El–Ort take 3 runes; Thul–Lem 3 runes + a gem; Pul–Cham 2 runes + a gem.
  // The gem cycles Topaz, Amethyst, Sapphire, Ruby, Emerald, Diamond and steps up a grade every six runes.
  function runeRecipe(i) {
    const from = RUNE_ORDER[i], to = RUNE_ORDER[i + 1];
    if (!to) return null;
    const qty = i >= RUNE_ORDER.indexOf("Pul") ? 2 : 3;
    const k = i - RUNE_ORDER.indexOf("Thul");
    const gem = k >= 0 ? gemName(GEM_GRADES[Math.floor(k / 6)], GEM_TYPES[k % 6]) : null;
    return { from, to, qty, gem };
  }
  function stashCounts(slot) {
    const have = {};
    for (const e of state.stash) if (byName.get(e.item)?.slot === slot) have[e.item] = (have[e.item] || 0) + qtyOf(e);
    return have;
  }
  function renderCube(body, c) {
    const runes = stashRunes();
    const gems = stashCounts("gem");
    const gemTotal = Object.values(gems).reduce((a, b) => a + b, 0);
    const now = [], needGem = [];
    for (let i = 0; i < RUNE_ORDER.length - 1; i++) {
      const r = runeRecipe(i);
      const n = Math.floor((runes[r.from] || 0) / r.qty);
      if (!n) continue;
      if (!r.gem) { now.push({ ...r, times: n }); continue; }
      const g = gems[r.gem] || 0;
      if (g) now.push({ ...r, times: Math.min(n, g) });
      else {
        // Could the missing gem be cubed from three of the grade below?
        const [grade, type] = (() => { for (const gr of GEM_GRADES) for (const t of GEM_TYPES) if (gemName(gr, t) === r.gem) return [gr, t]; return ["", ""]; })();
        const lower = GEM_GRADES.indexOf(grade) > 0 ? gemName(GEM_GRADES[GEM_GRADES.indexOf(grade) - 1], type) : null;
        needGem.push({ ...r, times: n, lower, lowerHave: lower ? gems[lower] || 0 : 0 });
      }
    }
    now.sort((a, b) => runeRank(b.to) - runeRank(a.to));
    needGem.sort((a, b) => runeRank(b.to) - runeRank(a.to));
    const gemUps = [];
    for (const t of GEM_TYPES) for (let gi = 0; gi < GEM_GRADES.length - 1; gi++) {
      const from = gemName(GEM_GRADES[gi], t), to = gemName(GEM_GRADES[gi + 1], t);
      const n = Math.floor((gems[from] || 0) / 3);
      if (n) gemUps.push({ from, to, times: n });
    }
    const runeChip = (r, cls = "have") => `<span class="rune-chip ${cls}">${esc(r)}</span>`;
    const gemChip = (g, cls) => `<span class="gem-chip ${cls} gem-${(g.split(" ").pop() || "").toLowerCase()}">${esc(g)}</span>`;
    const recipeRow = (r, extra = "") => `<div class="cube-row">
        <div class="cube-recipe">${r.qty} × ${runeChip(r.from)}${r.gem ? ` + ${gemChip(r.gem, extra ? "need" : "have")}` : ""} <span class="arrow">→</span> ${runeChip(r.to, "out")}</div>
        <div class="cube-meta">${extra || `<span class="rw-qty">×${r.times} <small>can do</small></span>`}</div>
      </div>`;
    const gemGrid = gemTotal ? `<div class="gem-grid" role="table" aria-label="Gems in your stash">
        <div class="gg-h" role="row"><span></span>${GEM_GRADES.map((g) => `<span role="columnheader">${gradeLabel(g)}</span>`).join("")}</div>
        ${GEM_TYPES.filter((t) => GEM_GRADES.some((g) => gems[gemName(g, t)])).map((t) => `<div class="gg-r" role="row"><span class="gem-name gem-${t.toLowerCase()}" role="rowheader">${t}</span>${GEM_GRADES.map((g) => { const n = gems[gemName(g, t)] || 0; return `<span class="${n ? "n" : "z"}" role="cell">${n || "·"}</span>`; }).join("")}</div>`).join("")}
      </div>` : `<p class="notes">No gems in your stash yet. Add them on the Stash tab (Gear type: Gem).</p>`;
    // ---- Rune upgrade checker: can I cube up to a target rune? ----
    const tRune = RUNE_ORDER.includes(c.runeTarget) ? c.runeTarget : "Ist";
    const tWant = Math.min(5, Math.max(1, Number(c.runeTargetQty) || 1));
    const ti = runeRank(tRune);
    const held = runes[tRune] || 0;
    const t = { pool: { ...runes }, steps: {}, gems: {} };
    const usedHeld = Math.min(held, tWant);
    t.pool[tRune] = held - usedHeld;
    let made = 0;
    for (let k = usedHeld; k < tWant; k++) { const tr = { pool: { ...t.pool }, steps: { ...t.steps }, gems: { ...t.gems } }; if (!cubeOne(ti, tr)) break; Object.assign(t, tr); made++; }
    const short = tWant - usedHeld - made;
    const maxN = maxMakeable(runes, ti);
    const steps = Object.entries(t.steps).map(([i, times]) => ({ ...runeRecipe(+i), times })).sort((a, b) => runeRank(a.from) - runeRank(b.from));
    const gemNeed = Object.entries(t.gems).map(([gem, n]) => ({ gem, n, have: gems[gem] || 0 }));
    const gemShort = gemNeed.filter((x) => x.have < x.n);
    const below = ti > 0 ? runeRecipe(ti - 1) : null;
    const status = !short && !made ? `<span class="rw-qty">In your stash</span>`
      : !short ? `<span class="rw-qty">${gemShort.length ? "Can cube — gems short" : "Can cube it"}</span>`
      : `<span class="badge">${short} short</span>`;
    // Crafting: what each recipe takes and makes, with what the stash already holds.
    const jewels = state.stash.filter((e) => byName.get(e.item)?.slot === "jewel").reduce((n, e) => n + qtyOf(e), 0);
    const craftCard = () => {
      const t = CRAFT_TYPES.find((x) => x.name === craftType) || CRAFT_TYPES[0];
      const gemHave = gems[t.gem] || 0;
      const rows = t.recipes.map((r) => {
        const ready = (runes[r.rune] || 0) > 0 && gemHave > 0 && jewels > 0;
        return `<div class="craft-row">
          <div class="craft-head"><b>${esc(t.name)} ${esc(r.slot.toLowerCase())}</b>${ready ? `<span class="rw-qty">Have the rune, gem and jewel</span>` : ""}</div>
          <div class="craft-base">Magic ${esc(r.base.replace(/^Any /, "any "))}</div>
          <div class="cube-recipe">+ <span class="rune-chip ${(runes[r.rune] || 0) ? "have" : "need"}">${esc(r.rune)}</span> + ${gemChip(t.gem, gemHave ? "have" : "need")} + <span class="rune-chip ${jewels ? "have" : "need"}">any Jewel</span></div>
          <div class="notes craft-mods">${esc(r.mods)}</div>
        </div>`;
      }).join("");
      return `<div class="card craft-card" style="margin-top:12px">
        <h3>Crafting recipes</h3>
        <p class="notes" style="margin-top:4px">Cube a <b>magic</b> (blue) base of the listed type with the rune, the perfect gem and any jewel. Normal, exceptional or elite bases all work. The result keeps its base and gets these fixed mods plus 1-4 random ones.</p>
        <div class="seg craft-tabs" role="group" aria-label="Crafting type">${CRAFT_TYPES.map((x) => `<button class="btn small ${x.name === t.name ? "" : "ghost"}" data-craft="${esc(x.name)}">${esc(x.name)}</button>`).join("")}</div>
        <p class="notes"><b>${esc(t.name)}</b> · ${gemChip(t.gem, gemHave ? "have" : "need")} · ${esc(t.use)}. In your stash: ${gemHave} ${esc(t.gem)}, ${jewels} jewel${jewels === 1 ? "" : "s"}.</p>
        ${rows}
        <p class="notes" style="margin-top:10px">Item level of the result = half your character level + half the base's item level (each rounded down). A higher result level unlocks better random mods, so craft with a high-level character and a base from late Hell.</p>
      </div>`;
    };
    const checker = `<div class="card rune-check" style="margin-top:12px">
        <h3>Rune upgrade checker</h3>
        <div class="rc-pick">
          <div class="field"><label for="rcRune">Rune you want</label><select id="rcRune">${RUNE_ORDER.map((r) => `<option ${r === tRune ? "selected" : ""}>${r}</option>`).join("")}</select></div>
          <div class="field"><label for="rcQty">How many</label><select id="rcQty">${[1, 2, 3, 4, 5].map((n) => `<option ${n === tWant ? "selected" : ""}>${n}</option>`).join("")}</select></div>
        </div>
        <div class="rw-head" style="margin-top:10px">${runeChip(tRune, "out")}${tWant > 1 ? `<span class="notes">× ${tWant}</span>` : ""}${status}</div>
        <p class="notes rw-sum">In your stash: ${held}${made ? ` · Cube up: ${made}` : ""}${short ? ` · Still short: ${short}` : ""} · Most you could have by cubing everything below: ${maxN}</p>
        ${steps.length ? `<h4 class="rw-sub">Cube steps, in order</h4>${steps.map((r) => `<div class="cube-row"><div class="cube-recipe">${r.qty} × ${runeChip(r.from)}${r.gem ? ` + ${gemChip(r.gem, (gems[r.gem] || 0) ? "have" : "need")}` : ""} <span class="arrow">→</span> ${runeChip(r.to, "out")}</div><div class="cube-meta">${r.times > 1 ? `<span class="rw-qty">×${r.times}</span>` : ""}</div></div>`).join("")}` : ""}
        ${gemNeed.length ? `<h4 class="rw-sub">Gems for cubing</h4><div class="rw-runes">${gemNeed.map((x) => `${gemChip(x.gem, x.have >= x.n ? "have" : "need")}<span class="notes">${x.have} of ${x.n}</span>`).join(" ")}</div>
          ${gemShort.length ? `<p class="notes">Short on gems: ${gemShort.map((x) => `${x.n - x.have} ${esc(x.gem)}`).join(", ")}. 3 of a grade make the next grade (see Gem upgrades below).</p>` : ""}` : ""}
        ${short ? `<p class="notes">${below ? `Each ${esc(tRune)} takes ${below.qty} ${esc(below.from)}${below.gem ? ` + ${esc(below.gem)}` : ""}; you have ${runes[below.from] || 0} ${esc(below.from)} and not enough lower runes to make the rest.` : "El is the lowest rune — it can't be cubed."}</p>
          <div class="notes rw-miss">Trade: ${traderieA(tRune + " Rune", `${esc(tRune)} ↗`)}${below ? ` ${traderieA(below.from + " Rune", `${esc(below.from)} ↗`)}` : ""}</div>` : ""}
      </div>`;
    body.innerHTML = `
      <div class="card">
        <h3>Gems in your stash</h3>
        ${gemGrid}
      </div>
      ${checker}
      <div class="card" style="margin-top:12px">
        <h3>Rune upgrades you can cube now (${now.length})</h3>
        <p class="notes" style="margin-top:4px">From the runes and gems in your stash. Best result first. Each recipe is counted on its own, so two recipes can be counting the same gem.</p>
        ${now.length ? now.map((r) => recipeRow(r)).join("") : `<p class="notes">${Object.keys(runes).length ? "None yet — you need 3 of a rune (2 from Pul up), plus the right gem from Thul up." : "Add runes on the Stash tab to see upgrades."}</p>`}
      </div>
      ${needGem.length ? `<div class="card" style="margin-top:12px">
        <h3>Missing only the gem (${needGem.length})</h3>
        ${needGem.map((r) => recipeRow(r, `Need ${esc(r.gem)}${r.lower && r.lowerHave >= 3 ? ` — or cube 3 of your ${r.lowerHave} ${esc(r.lower)}` : r.lower ? ` <span class="notes">(3 ${esc(r.lower)} make one; you have ${r.lowerHave})</span>` : ""}`)).join("")}
      </div>` : ""}
      <div class="card" style="margin-top:12px">
        <h3>Gem upgrades (${gemUps.length})</h3>
        <p class="notes" style="margin-top:4px">3 gems of the same kind and grade make one of the next grade.</p>
        ${gemUps.length ? gemUps.map((g) => `<div class="cube-row"><div class="cube-recipe">3 × ${gemChip(g.from, "have")} <span class="arrow">→</span> ${gemChip(g.to, "out")}</div><div class="cube-meta"><span class="rw-qty">×${g.times} <small>can do</small></span></div></div>`).join("") : `<p class="notes">Nothing to combine — you need 3 of the same gem.</p>`}
      </div>
      ${craftCard()}
      <details class="card cube-ref" style="margin-top:12px">
        <summary>All rune recipes</summary>
        ${RUNE_ORDER.slice(0, -1).map((_, i) => { const r = runeRecipe(i); return `<div class="cube-ref-row">${r.qty} ${esc(r.from)}${r.gem ? ` + ${esc(r.gem)}` : ""} → <b>${esc(r.to)}</b></div>`; }).join("")}
      </details>`;
    body.querySelectorAll("[data-craft]").forEach((b) => (b.onclick = () => { craftType = b.dataset.craft; render(); }));
    const rcSet = () => { c.runeTarget = body.querySelector("#rcRune").value; c.runeTargetQty = Number(body.querySelector("#rcQty").value) || 1; save(); render(); };
    body.querySelector("#rcRune").onchange = rcSet;
    body.querySelector("#rcQty").onchange = rcSet;
  }

  // Bases in the stash that could hold a runeword (right type, right socket count).
  const stashBasesFor = (rwName) => state.stash.filter((e) => byName.get(e.item)?.slot === "base" && baseFitsRw(e.item, e.sock || 0, rwName));
  const baseLabel = (e) => `${e.eth ? "Eth " : ""}${e.item} ${e.sock || 0}os`;
  function baseRowHTML(e) {
    const b = ITEM_BASES[e.item]; if (!b) return "";
    const sock = Math.min(Number(e.sock) || 0, b.sock);
    let fits = "";
    if (!sock) fits = `<p class="notes">No sockets yet. Larzuk (Act 5 quest or his socket service) or the Horadric Cube can add them; this base can hold up to ${b.sock}.</p>`;
    else {
      const st = new Map(runewordStatus(stashRunes()).map((g) => [rwKey(g.name), g]));
      const list = [...new Set([...RW_FIT.keys()])].filter((k) => baseFitsRw(e.item, sock, k)).map((k) => st.get(k)).filter(Boolean)
        .sort((x, y) => x.missing.length - y.missing.length || (y.req || 0) - (x.req || 0));
      fits = list.length ? `<div class="base-fits"><span class="notes">Fits ${list.length} runeword${list.length === 1 ? "" : "s"}:</span> ${list.map((g) => `<button type="button" class="rune-chip ${g.missing.length ? "need" : "have"}" data-rw-info="${esc(g.name)}" title="${esc(g.runes.join(" "))}${g.missing.length ? ` · need ${esc(g.missing.join(" "))}` : " · you have the runes"} · tap for details">${esc(g.name)}${g.missing.length ? ` <small>−${g.missing.length}</small>` : " ✓"}</button>`).join(" ")}</div>
          <p class="notes">✓ = you have the runes · −N = runes still needed · tap a name for details</p>`
        : `<p class="notes">No runeword takes a ${sock}-socket ${esc(BASE_KIND[b.cat])} of this type.</p>`;
    }
    return `<div class="base-ctl">
        <label class="field"><span>Sockets</span><select class="base-sock">${Array.from({ length: b.sock + 1 }, (_, n) => `<option value="${n}" ${n === sock ? "selected" : ""}>${n === 0 ? "None yet" : n}</option>`).join("")}</select></label>
        <label class="check"><input type="checkbox" class="base-eth" ${e.eth ? "checked" : ""}> Ethereal</label>
      </div>${fits}`;
  }

  function renderStash(body, c) {
    if (mergeStacks()) save();
    const groups = Object.keys(SLOT_LABELS);
    if (!STASH_TYPES.some(([g]) => g === stashType)) stashType = "helm";
    const ups = new Map(stashUpgrades(c).map((u) => [u.entry.id, u]));
    const orderedGroups = groups.slice().sort((x, y) => latestAdded(state.stash.filter((e) => byName.get(e.item)?.slot === y)) - latestAdded(state.stash.filter((e) => byName.get(e.item)?.slot === x)));
    // Newest first (default): one list, most recent additions at the top. By type: grouped by gear type.
    const byKind = state.stashSort === "type";
    const rowFor = (e) => {
        const it = byName.get(e.item);
        const g = it.slot;
        const u = ups.get(e.id);
        const target = u ? u.slotKey : slotsFor(c, it)[0]?.key;
        const canEquip = it.slot === "charm" || target;
        const hay = [e.item, it.alias, it.runes, it.base, e.note, SLOT_LABELS[g], it.slot === "base" ? `${e.sock || 0}os ${e.sock || 0} socket ${e.eth ? "eth ethereal" : ""}` : ""].filter(Boolean).join(" ").toLowerCase();
        const loc = locOf(e);
        return `<div class="charm-row ${e.id === flashId ? "flash" : ""}" data-id="${e.id}" data-hay="${esc(hay)}" data-find="${esc((hay + " " + loc).toLowerCase())}">
          <div>
            ${byKind ? "" : `<div class="added-line">${esc(SLOT_LABELS[g] || "")}${e.added ? ` · added ${esc(fmtAdded(e.added))}` : ""}</div>`}
            ${u ? `<div class="ok up-flag">▲ Upgrade for ${esc(c.name)}: ${esc(u.label)} — ${esc(u.why)}</div>` : ""}
            ${entryHTML(e, it, { noteKey: e.id })}
            ${it.slot === "base" ? baseRowHTML(e) : ""}
            <div class="loc-wrap"><label class="loc-field"><span>📍 Location</span><input type="text" class="loc-in" value="${esc(loc)}" placeholder="Shared stash, mule name…" maxlength="60" autocomplete="off" enterkeyhint="done"></label><div class="loc-sugg" role="listbox" aria-label="Recent locations" hidden></div></div>
            <label class="loc-field realm-move"><span>Move to</span><select class="mv" aria-label="Move to another stash"><option value="">— keep here —</option>${REALMS.filter((r) => r !== realmOf(c)).map((r) => `<option value="${r}">${esc(REALM_LABEL[r])} stash</option>`).join("")}</select></label>
          </div>
          <div class="row-btns">
            ${stackable(e.item) || qtyOf(e) > 1 ? `<div class="qty" aria-label="Quantity"><button class="btn ghost small qminus" aria-label="One fewer">−</button><input class="qn" type="text" inputmode="numeric" pattern="[0-9]*" value="${qtyOf(e)}" aria-label="Quantity — tap to type a total"><button class="btn ghost small qplus" aria-label="One more">+</button></div>` : ""}
            ${canEquip ? `<button class="btn small eq" data-slot="${target || ""}">Equip</button>` : ""}
            <button class="btn ghost small rm" aria-label="Remove">✕</button>
          </div>
        </div>`;
    };
    const known = state.stash.filter((e) => byName.get(e.item));
    const sections = !known.length ? "" : byKind
      ? orderedGroups.map((g) => {
        const entries = newestFirst(known.filter((e) => byName.get(e.item).slot === g));
        return entries.length ? `<section class="sgrp"><h3 class="grp">${SLOT_LABELS[g]}</h3>${entries.map(rowFor).join("")}</section>` : "";
      }).join("")
      : `<section class="sgrp">${newestFirst(known).map(rowFor).join("")}</section>`;
    body.innerHTML = `
      <div class="card">
        <h3>Shared stash · ${esc(REALM_LABEL[realmOf(c)])}</h3>
        <p class="notes" style="margin-top:4px">Items here are shared by your ${esc(realmOf(c))} characters only; each Mode (Softcore, Hardcore, SC Ladder, HC Ladder, Offline SC, Offline HC) has its own stash, as in the game. Change ${esc(c.name)}'s Mode above to switch. Use <b>Move to</b> on an item that's in the wrong stash. Upgrades for ${esc(c.name)} are flagged, and the Upgrades tab checks them first. Equip swaps the worn item back into the stash. Type where each item is kept (a mule's name, say) in its Location box; Find searches locations too.</p>
        <div class="add-row">
          <div class="stack add-pick">
            ${searchHTML("Search any item…")}
            <label class="field"><span>Gear type</span><select id="addStashType">${STASH_TYPES.map(([g, l]) => `<option value="${g}" ${g === stashType ? "selected" : ""}>${l}</option>`).join("")}</select></label>
            <label class="field"><span>Item</span><select id="addStash">${itemsOfType(c, stashType)}</select></label>
            <div class="base-opts" id="baseOpts" ${stashType === "base" ? "" : "hidden"}>
              <label class="field"><span>Sockets</span><select id="addSock"></select></label>
              <label class="check eth-check"><input type="checkbox" id="addEth"> Ethereal</label>
            </div>
            <div class="field"><span>Qty</span><div class="qty add-qty"><button type="button" class="btn ghost small" id="addQtyMinus" aria-label="One fewer">−</button><input class="qn" id="addQty" type="text" inputmode="numeric" pattern="[0-9]*" value="1" aria-label="Quantity to add — tap to type a number"><button type="button" class="btn ghost small" id="addQtyPlus" aria-label="One more">+</button></div></div>
          </div>
          <button class="btn" id="addStashBtn">Add</button>
        </div>
        <details class="custom-add">
          <summary>Not in the list? Add a custom item</summary>
          <div class="stack">
            <label class="field"><span>Item name</span><input type="text" id="cuName" maxlength="60" placeholder="e.g. Hellfire Torch (Paladin), 15 IAS jewel, eth Thresher base"></label>
            <label class="field"><span>Gear type</span><select id="cuSlot">${STASH_TYPES.map(([g, l]) => `<option value="${g}" ${g === stashType ? "selected" : ""}>${l}</option>`).join("")}</select></label>
            <label class="field"><span>Rarity</span><select id="cuType">${[["unique", "Unique"], ["set", "Set"], ["runeword", "Runeword"], ["rare", "Rare / crafted"], ["magic", "Magic"], ["misc", "Normal / other"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>
            <label class="field"><span>Stats (optional, one per line)</span><textarea id="cuStats" rows="3"></textarea></label>
            <p class="err" id="cuErr"></p>
            <button class="btn" id="cuAdd" type="button">Add custom item to stash</button>
          </div>
        </details>
      </div>
      <div class="card" style="margin-top:12px">
        ${state.stash.length ? `<label class="field stash-find"><span>Find in your stash (${stashCount()} item${stashCount() === 1 ? "" : "s"})</span>
          <input type="search" id="stashFind" placeholder="Name, rune, base or stat…" value="${esc(stashFind)}" autocomplete="off"></label>
          <div class="seg stash-sort" role="group" aria-label="Sort the stash">
            <button class="btn small ${byKind ? "ghost" : ""}" data-ssort="new" aria-pressed="${!byKind}">Newest first</button>
            <button class="btn small ${byKind ? "" : "ghost"}" data-ssort="type" aria-pressed="${byKind}">By type</button>
          </div>
          <p class="notes" id="stashNone" hidden>Nothing in your stash matches.</p>` : ""}
        ${sections || `<p class="notes">Stash is empty. Add the items you're holding onto.</p>`}
        ${state.stash.length ? `<div class="run-clear"><span class="notes">Empties the ${esc(REALM_LABEL[realmOf(c)])} shared stash only. Other modes' stashes, worn gear and custom item definitions stay.</span>
          <button class="btn ghost small danger" id="stashClear">Clear stash…</button></div>` : ""}</div>`;
    const applyFind = () => {
      const q = stashFind.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      body.querySelectorAll(".sgrp").forEach((sec) => {
        let n = 0;
        sec.querySelectorAll(".charm-row").forEach((row) => {
          const hit = q.every((w) => row.dataset.find.includes(w));
          row.hidden = !hit; if (hit) n++;
        });
        sec.hidden = !n; shown += n;
      });
      const none = $("#stashNone", body); if (none) none.hidden = shown > 0 || !q.length;
    };
    body.querySelectorAll("[data-ssort]").forEach((b) => (b.onclick = () => { state.stashSort = b.dataset.ssort; save(); render(); }));
    const findBox = $("#stashFind", body);
    if (findBox) { findBox.oninput = () => { stashFind = findBox.value; applyFind(); }; applyFind(); }
    const clr = $("#stashClear", body);
    if (clr) clr.onclick = () => {
      const n = stashCount();
      if (!confirm(`Clear the ${REALM_LABEL[realmOf(c)]} shared stash? That removes ${n} item${n === 1 ? "" : "s"} for every ${realmOf(c)} character. This can't be undone (a backup export keeps a copy).`)) return;
      state.stash = []; stashFind = ""; save(); render();
    };
    const sockOpts = () => {
      const b = ITEM_BASES[$("#addStash").value];
      $("#baseOpts").hidden = stashType !== "base";
      if (!b) return;
      $("#addSock").innerHTML = Array.from({ length: b.sock + 1 }, (_, n) => `<option value="${n}" ${n === b.sock ? "selected" : ""}>${n === 0 ? "None yet" : n}</option>`).join("");
    };
    $("#addStashType").onchange = (ev) => { stashType = ev.target.value; $("#addStash").innerHTML = itemsOfType(c, stashType); sockOpts(); };
    $("#addStash").addEventListener("change", sockOpts);
    sockOpts();
    wireSearch($(".add-pick .isearch", body), null, (it) => {
      stashType = it.slot;
      $("#addStashType").value = stashType;
      $("#addStash").innerHTML = itemsOfType(c, stashType);
      $("#addStash").value = it.name;
      sockOpts();
      $("#addStashBtn").focus();
    });
    const addQty = wireQtyInput($("#addQty"), (n, how) => { if (how === "enter") $("#addStashBtn").click(); });
    $("#addQtyMinus").onclick = () => addQty.step(-1);
    $("#addQtyPlus").onclick = () => addQty.step(1);
    $("#addStashBtn").onclick = () => {
      if (stashType === "base") {
        // Each base is its own row (sockets and ethereal differ), so add them one at a time.
        for (let k = 0; k < addQty.value(); k++) {
          const id = uid(); flashId = id;
          state.stash.push({ id, added: Date.now(), item: $("#addStash").value, note: "", sock: Number($("#addSock").value) || 0, eth: $("#addEth").checked || undefined });
        }
      } else flashId = addToStash($("#addStash").value, "", addQty.value());
      save(); render();
    };
    $("#cuAdd").onclick = () => {
      let name = $("#cuName").value.trim().replace(/\s+/g, " ");
      if (!name) { $("#cuErr").textContent = "Give the item a name."; return; }
      const existing = byName.get(name);
      if (existing && !existing.custom) { $("#cuErr").textContent = `"${name}" is already in the list — use the search box above.`; return; }
      const slot = $("#cuSlot").value;
      if (!existing) state.custom.push({ name, slot, type: $("#cuType").value, stats: "" });
      registerCustom();
      const nid = uid(); flashId = nid;
      state.stash.push({ id: nid, added: Date.now(), item: name, note: $("#cuStats").value.trim() });
      stashType = slot;
      save(); render();
    };
    body.querySelectorAll(".charm-row").forEach((row) => {
      const e = state.stash.find((x) => x.id === row.dataset.id);
      $(".rm", row).onclick = () => { state.stash = state.stash.filter((x) => x !== e); pruneCustom(); save(); render(); };
      const mv = $(".mv", row);
      if (mv) mv.onchange = () => {
        const to = mv.value;
        if (!REALMS.includes(to)) return;
        state.stash = state.stash.filter((x) => x !== e);
        state.stashes[to].push(e);
        save(); render();
      };
      const qm = $(".qminus", row), qp = $(".qplus", row);
      if (qp) qp.onclick = () => { e.qty = qtyOf(e) + 1; save(); render(); };
      const qn = $("input.qn", row);
      if (qn) wireQtyInput(qn, (n, how) => {
        const done = how !== "step";
        if (n <= 0) { if (done) { state.stash = state.stash.filter((x) => x !== e); pruneCustom(); save(); render(); } return; }
        e.qty = n; save();
        if (done) render();
        else { const t = document.querySelector('.tab[data-tab="stash"]'); if (t) t.textContent = `Stash (${stashCount()})`; }
      }, 0);
      if (qm) qm.onclick = () => {
        if (qtyOf(e) > 1) e.qty = qtyOf(e) - 1;
        else { state.stash = state.stash.filter((x) => x !== e); pruneCustom(); }
        save(); render();
      };
      const eq = $(".eq", row);
      if (eq) eq.onclick = () => equipFromStash(c, e, eq.dataset.slot);
      const bs = $(".base-sock", row);
      if (bs) bs.onchange = () => { e.sock = Number(bs.value) || 0; save(); render(); };
      const be = $(".base-eth", row);
      if (be) be.onchange = () => { e.eth = be.checked || undefined; save(); render(); };
      const li = $(".loc-in", row);
      if (li) {
        const box = $(".loc-sugg", row);
        const setLoc = (v) => {
          v = v.slice(0, 60);
          if (v.trim()) e.loc = v; else delete e.loc;
          row.dataset.find = (row.dataset.hay + " " + v.trim()).toLowerCase();
        };
        const commit = () => {
          if (e.loc) { e.loc = e.loc.trim(); rememberLoc(e.loc); }
          if (mergeStacks()) { save(); render(); } else save();
        };
        // On tap: the 5 most recent (other than what's in the box). While typing: the 5 most recent that match.
        const showSugg = (typing) => {
          const list = locChoices(typing ? li.value : "", li.value);
          box.innerHTML = list.map((l) => `<button type="button" class="loc-opt" role="option">${esc(l)}</button>`).join("");
          box.hidden = !list.length;
          box.querySelectorAll(".loc-opt").forEach((b, i) => {
            // pointerdown, so the pick lands before the box loses focus
            b.onpointerdown = (ev) => { ev.preventDefault(); li.value = list[i]; setLoc(list[i]); box.hidden = true; commit(); li.blur(); };
          });
        };
        li.onfocus = () => showSugg(false);
        li.oninput = () => { setLoc(li.value); save(); showSugg(true); };
        li.onkeydown = (ev) => { if (ev.key === "Enter") li.blur(); if (ev.key === "Escape") box.hidden = true; };
        li.onblur = () => setTimeout(() => { box.hidden = true; }, 150);
        li.onchange = commit;
      }
    });
    wireEntries(body, (k) => state.stash.find((x) => x.id === k));
    showFlash(body);
  }

  // ---------- skill plan ----------
  const ptsMin = (p) => (p === "rest" ? 0 : Number(String(p).match(/\d+/)?.[0] || 0));
  // ---------- Paladin aura guide ----------
  // What each aura looks like on the ground under whoever carries it (a Paladin, a merc, or a
  // monster), and what it does. Drawings are simple and the app's own, not game art.
  const AURAS = [
    ["Defensive", "Prayer", ["#4a8cff"], "swirl", "Blue swirl at the feet", "Heals you and your party a little every couple of seconds."],
    ["Defensive", "Cleansing", ["#c9f3c4"], "sparkle", "Pale sparkles circling the body", "Shortens poison and curses on you and your party."],
    ["Defensive", "Meditation", ["#e6eef5"], "mist", "White mist rising around the legs", "Faster mana regeneration for the party."],
    ["Defensive", "Defiance", ["#3f7dff"], "segments", "Blue ring in segments, like shields", "More defense for the party."],
    ["Defensive", "Vigor", ["#ff9a2a"], "dots", "Ring of orange dots", "Faster walk and run speed, more stamina."],
    ["Defensive", "Redemption", ["#ff3b30"], "swirl", "Red streaks swirling outward", "Turns nearby corpses into life and mana for you."],
    ["Defensive", "Resist Fire", ["#ffb21f"], "ring", "Orange-gold flame ring", "Raises fire resistance for the party."],
    ["Defensive", "Resist Cold", ["#2f6bff"], "ring", "Solid blue ring", "Raises cold resistance for the party."],
    ["Defensive", "Resist Lightning", ["#f2f2f2"], "ring", "Bright white ring", "Raises lightning resistance for the party."],
    ["Defensive", "Salvation", ["#ff4b3a", "#3f7dff", "#ffd23f"], "multi", "Many-colored ring (red, blue, gold)", "Raises fire, cold and lightning resistance together."],
    ["Offensive", "Might", ["#ffd23f"], "rays", "Short yellow rays under the feet", "More damage for the party."],
    ["Offensive", "Blessed Aim", ["#ff6a2a"], "dashes", "Orange-red dashes in a circle", "Higher attack rating for the party."],
    ["Offensive", "Concentration", ["#8fd6c0"], "swirl", "Pale teal swirl", "More damage, and attacks can't be interrupted."],
    ["Offensive", "Fanaticism", ["#ff6a00"], "fire", "Bright orange fiery ring", "Faster attacks, more damage and attack rating."],
    ["Offensive", "Holy Fire", ["#ffcf2a"], "rays", "Yellow flame spikes all around", "Burns nearby enemies with fire damage."],
    ["Offensive", "Holy Freeze", ["#9fc4ff"], "shards", "Pale blue icy shards", "Cold damage to nearby enemies, and slows them."],
    ["Offensive", "Holy Shock", ["#dfe8ff"], "sparks", "White-blue electric sparks", "Lightning damage to nearby enemies."],
    ["Offensive", "Thorns", ["#ffd23f"], "spikes", "Long yellow thorny spikes", "Melee attackers take back part of their damage."],
    ["Offensive", "Sanctuary", ["#ffffff"], "star", "White star-burst", "Extra damage to undead, knocks them back."],
    ["Offensive", "Conviction", ["#35e05a"], "ring", "Green ring", "Lowers nearby enemies' defense and resistances."],
  ];
  // Items in the catalog that give each aura ("Level N <Aura> Aura When Equipped").
  const AURA_ITEMS = (() => {
    const m = new Map();
    for (const it of ITEMS) for (const x of String(it.stats || "").matchAll(/Level\s+\S+\s+([A-Z][A-Za-z ]+?)\s+Aura When Equipped/gi)) {
      const k = x[1].trim(), n = it.name.replace(/ \((sword|shield|helm|weapon|armor)\)$/, "");
      if (!m.has(k)) m.set(k, []);
      if (!m.get(k).includes(n)) m.get(k).push(n);
    }
    return m;
  })();
  function auraGlow(cols, kind) {
    const c = cols[0], E = (rx, ry, extra = "") => `<ellipse cx="40" cy="30" rx="${rx}" ry="${ry}" ${extra}/>`;
    const around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2)).join("");
    const pt = (a, r = 1) => [40 + Math.cos(a) * 30 * r, 30 + Math.sin(a) * 10 * r];
    let g = "";
    if (kind === "ring") g = E(30, 10, `fill="none" stroke="${c}" stroke-width="3"`);
    else if (kind === "segments") g = E(30, 10, `fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="14 5"`);
    else if (kind === "dashes") g = E(30, 10, `fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="6 6"`);
    else if (kind === "multi") g = cols.map((k, i) => E(30 - i * 5, 10 - i * 1.6, `fill="none" stroke="${k}" stroke-width="2.4" stroke-dasharray="9 4"`)).join("");
    else if (kind === "dots") g = around(10, (a) => { const [x, y] = pt(a); return `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/>`; });
    else if (kind === "sparkle") g = around(9, (a) => { const [x, y] = pt(a, 0.6 + (Math.sin(a * 3) + 1) * 0.25); return `<circle cx="${x}" cy="${y - 8}" r="1.6" fill="${c}"/>`; });
    else if (kind === "mist") g = `${E(30, 11, `fill="${c}" opacity=".35" filter="url(#aublur)"`)}${E(18, 7, `fill="${c}" opacity=".5" filter="url(#aublur)"`)}`;
    else if (kind === "swirl") g = `${E(28, 9, `fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="22 10"`)}${E(16, 5, `fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="12 8" opacity=".8"`)}`;
    else if (kind === "fire") g = `${E(28, 9, `fill="none" stroke="${c}" stroke-width="6" opacity=".55" filter="url(#aublur)"`)}${E(28, 9, `fill="none" stroke="#ffd27a" stroke-width="2"`)}`;
    else if (kind === "rays" || kind === "spikes" || kind === "star") {
      const n = kind === "star" ? 8 : kind === "spikes" ? 10 : 14, r0 = kind === "star" ? 0.1 : 0.45, r1 = kind === "spikes" ? 1.15 : 1;
      g = around(n, (a) => { const [x0, y0] = pt(a, r0), [x1, y1] = pt(a, r1); return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${c}" stroke-width="${kind === "star" ? 2.4 : 2}" stroke-linecap="round"/>`; });
    } else if (kind === "shards") g = around(9, (a) => { const [x, y] = pt(a, 0.85); return `<path d="M${x} ${y - 7} l3 7 -3 3 -3 -3z" fill="${c}"/>`; });
    else if (kind === "sparks") g = around(7, (a) => { const [x, y] = pt(a, 0.75); return `<path d="M${x} ${y - 9} l-3 5 h4 l-3 5" fill="none" stroke="${c}" stroke-width="1.6"/>`; });
    return `<svg class="aura-glow" viewBox="0 0 80 44" aria-hidden="true"><defs><filter id="aublur"><feGaussianBlur stdDeviation="2.2"/></filter></defs>
      <ellipse cx="40" cy="30" rx="34" ry="12" fill="#13241a"/>${g}<rect x="37" y="6" width="6" height="22" rx="3" fill="#6b5a48"/><circle cx="40" cy="6" r="4" fill="#6b5a48"/></svg>`;
  }
  function auraGuideHTML() {
    const group = (gname) => AURAS.filter((a) => a[0] === gname).map(([, name, cols, kind, look, does]) => {
      const items = AURA_ITEMS.get(name) || [];
      return `<div class="aura-row">${auraGlow(cols, kind)}<div class="aura-txt"><div class="aura-name">${esc(name)}</div>
        <div class="notes"><b>Looks like:</b> ${esc(look)}</div><div class="notes">${esc(does)}</div>
        ${items.length ? `<div class="notes aura-items">From: ${items.map((n) => byName.get(n)?.type === "runeword" || RW_FIT.has(rwKey(n)) ? `<button type="button" class="link" data-rw-info="${esc(n)}">${esc(n)}</button>` : esc(n)).join(", ")}</div>` : ""}</div></div>`;
    }).join("");
    return `<div class="card aura-guide" style="margin-top:12px">
      <h3>Paladin aura guide</h3>
      <p class="notes">Spot an aura by the glow on the ground under a Paladin, a merc or a monster. Items listed under each aura give it when equipped; tap a runeword for its details.</p>
      <details class="run-more" open><summary>Defensive auras</summary>${group("Defensive")}</details>
      <details class="run-more"><summary>Offensive auras</summary>${group("Offensive")}</details>
    </div>`;
  }

  function renderSkills(body, c) {
    const b = buildOf(c);
    const plan = b && SKILL_PLANS[b.id];
    if (!plan) { body.innerHTML = `<div class="card"><p class="notes">No skill plan for this build yet.</p></div>${auraGuideHTML()}`; return; }
    const lvl = Number(c.level) || 1;
    const quest = lvl >= 75 ? 12 : lvl >= 40 ? 8 : lvl >= 8 ? 4 : 0; // Den of Evil, Radament, Izual ×3 difficulties (rough)
    const have = Math.max(0, lvl - 1) + quest;
    const fixed = plan.skills.reduce((n, [name, p]) => n + (name === "Prerequisites" ? 0 : ptsMin(p)), 0);
    const rows = plan.skills.map(([name, p, note], i) => {
      const n = ptsMin(p), w = p === "rest" ? 100 : Math.min(100, (n / 20) * 100);
      return `<li class="sk-row ${name === "Prerequisites" ? "sk-pre" : ""}">
        <span class="sk-n">${name === "Prerequisites" ? "•" : i}</span>
        <div class="sk-main"><div class="sk-name">${esc(name)}</div>${note ? `<div class="sk-note">${esc(note)}</div>` : ""}
          <div class="sk-bar"><i style="width:${w}%" class="${p === "rest" ? "rest" : ""}"></i></div></div>
        <span class="sk-pts">${p === "rest" ? "rest" : esc(p)}</span>
      </li>`;
    }).join("");
    const st = plan.stats;
    body.innerHTML = `
      <div class="card">
        <h3>${esc(b.name)} — skill points</h3>
        <p class="notes">Max them in this order. At level ${lvl} you have about <b>${have}</b> points (${Math.max(0, lvl - 1)} from levels + ${quest} from quests: Den of Evil, Radament and Izual in each difficulty). This plan places about ${fixed} points plus prerequisites; "rest" takes whatever is left.</p>
        ${plan.note ? `<p class="notes" style="color:var(--text)">${esc(plan.note)}</p>` : ""}
        <ol class="sk-list">${rows}</ol>
        <p class="notes sk-src">${plan.src === "lvl" ? "Leveling order — follow it as you level, then respec into an endgame build once your gear is ready (Akara gives one free respec after Den of Evil each difficulty; a Token of Absolution gives more)." : plan.src === "iv" ? "Matches the current Icy Veins skill guide for this build." : "Long-standing community allocation for this build — if a patch changed its synergies, check a current guide."} These are the points you spend yourself — +skills from gear add on top.</p>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>Stat points</h3>
        <dl class="stat-plan">
          <dt>Strength</dt><dd>${esc(st.str)}</dd>
          <dt>Dexterity</dt><dd>${esc(st.dex)}</dd>
          <dt>Vitality</dt><dd>${esc(st.vit)}</dd>
          <dt>Energy</dt><dd>${esc(st.enr)}</dd>
        </dl>
      </div>
      ${auraGuideHTML()}`;
  }


  // ---------- stat & resist summary ----------
  // Reads stat lines in either game tooltip form ("Fire Resist +30%") or the short
  // typical form ("+20-30 all res"). Ranges count at their low end.
  const SUM_E = "(?:fire|cold|lightning|light|poison)";
  const SUM_EL = `(${SUM_E}(?:\\s*(?:/|&|,|and)\\s*${SUM_E})*)`;
  const SUM_N = "([+-]?\\d+)(?:\\s*-\\s*\\d+)?";
  const elemKey = (e) => (e.startsWith("light") ? "light" : e);
  const elemsIn = (txt) => (txt.match(new RegExp(SUM_E, "g")) || []).map(elemKey);
  function parseStatLine(line) {
    let l = String(line).toLowerCase().replace(/\s*\(check\)$/, "");
    const out = [];
    const add = (k, v) => { const n = Number(v); if (n) out.push([k, n]); };
    if (/enemy|target|monster|pierce|sunder|skill damage|\bvs\b/.test(l)) return out;
    l = l.replace(new RegExp(SUM_N + "%\\s*(?:to\\s+)?max(?:imum)?\\s+" + SUM_EL + "\\s+res\\w*", "g"), (m, n, el) => { elemsIn(el).forEach((e) => add("max_" + e, n)); return " "; });
    l = l.replace(new RegExp(SUM_N + "%?\\s*(?:to\\s+)?all res\\w*", "g"), (m, n) => { add("allres", n); return " "; });
    l = l.replace(/all res\w*\s*[:.]?\s*\+?(\d+)%?/g, (m, n) => { add("allres", n); return " "; });
    l = l.replace(new RegExp(SUM_EL + "\\s+res\\w*\\s*[:.]?\\s*" + SUM_N + "%?", "g"), (m, el, n) => { elemsIn(el).forEach((e) => add(e, n)); return " "; });
    l = l.replace(new RegExp(SUM_N + "%?\\s*(?:to\\s+)?" + SUM_EL + "\\s+res\\w*", "g"), (m, n, el) => { elemsIn(el).forEach((e) => add(e, n)); return " "; });
    let m;
    if ((m = l.match(new RegExp(SUM_N + "\\s*(?:to\\s+)?all skills")))) add("skills", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:faster hit recovery|fhr)\\b")))) add("fhr", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:faster cast rate|fcr)\\b")))) add("fcr", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:faster run/walk|frw)\\b")))) add("frw", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:increased attack speed|ias)\\b")))) add("ias", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:better chance of (?:getting )?magic items|mf|magic find)\\b")))) add("mf", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:life stolen per hit|ll)\\b")))) add("ll", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:chance of crushing blow|cb)\\b")))) add("cb", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "%\\s*(?:deadly strike|ds)\\b")))) add("ds", m[1]);
    if ((m = l.match(/(?:level|lvl)\s*(\d+)(?:\s*-\s*\d+)?\s+([a-z][a-z ]*?)\s+aura/))) out.push(["aura:" + m[2].replace(/\b[a-z]/g, (x) => x.toUpperCase()), Number(m[1])]);
    if ((m = l.match(/damage reduced by (\d+)%/)) || (m = l.match(new RegExp(SUM_N + "%\\s*(?:dr|damage reduction|physical damage reduction)\\b")))) add("dr", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "\\s*(?:to\\s+)?all attributes")))) ["str", "dex", "vit", "enr"].forEach((k) => add(k, m[1]));
    else {
      const ATT = { strength: "str", str: "str", dexterity: "dex", dex: "dex", vitality: "vit", vit: "vit", energy: "enr" };
      for (const mm of l.matchAll(new RegExp(SUM_N + "\\s*(?:to\\s+)?(strength|dexterity|vitality|energy|str|dex|vit)\\b", "g"))) add(ATT[mm[2]], mm[1]);
    }
    if (!/replenish life/.test(l) && (m = l.match(new RegExp(SUM_N + "\\s*(?:to\\s+)?life\\b(?!\\s*(?:after|stolen|per|tap|leech|&))")))) add("life", m[1]);
    if ((m = l.match(new RegExp(SUM_N + "\\s*(?:to\\s+)?mana\\b(?!\\s*(?:after|stolen|per|leech|&))")))) add("mana", m[1]);
    return out;
  }
  const SUM_OTHER = [["skills", "All skills", ""], ["life", "Life", ""], ["mana", "Mana", ""], ["fhr", "FHR", "%"], ["frw", "FRW", "%"], ["ias", "IAS", "%"], ["ll", "Life leech", "%"], ["cb", "Crushing blow", "%"], ["ds", "Deadly strike", "%"], ["mf", "Magic find", "%"], ["dr", "Phys. dmg reduced", "%"], ["str", "Strength", ""], ["dex", "Dexterity", ""], ["vit", "Vitality", ""], ["enr", "Energy", ""]];
  const SUM_LABEL = { allres: "all res", fire: "fire res", cold: "cold res", light: "light res", poison: "poison res", max_fire: "max fire", max_cold: "max cold", max_light: "max light", max_poison: "max poison", skills: "skills", life: "life", mana: "mana", fhr: "% FHR", frw: "% FRW", ias: "% IAS", mf: "% MF", dr: "% DR", fcr: "% FCR", ll: "% LL", cb: "% CB", ds: "% DS", str: "str", dex: "dex", vit: "vit", enr: "energy" };
  const fmtGot = (k, v) => k.startsWith("aura:") ? `${k.slice(5)} aura lvl ${v}` : `${v > 0 ? "+" : ""}${v}${String(SUM_LABEL[k] || k).startsWith("%") ? "" : " "}${SUM_LABEL[k] || k}`;
  const auraList = (totals) => Object.keys(totals).filter((k) => k.startsWith("aura:")).map((k) => `${k.slice(5)} (lvl ${totals[k]})`);
  const otherStatsHTML = (totals) => { const o = SUM_OTHER.filter(([k]) => totals[k]); return o.length ? `<dl class="ss-other">${o.map(([k, l, u]) => `<div><dt>${l}</dt><dd>${totals[k] > 0 ? "+" : ""}${totals[k]}${u}</dd></div>`).join("")}</dl>` : ""; };
  const sourcesHTML = (sources) => `<ul>${sources.filter((x) => Object.keys(x.got).length).map((x) => `<li><b>${esc(x.label)}</b> ${esc(x.it.name)}${x.actual ? "" : ` <span class="badge">typical</span>`}<div class="notes">${Object.entries(x.got).map(([k, v]) => esc(fmtGot(k, v))).join(" · ")}</div></li>`).join("") || `<li class="notes">No stats found on worn gear yet.</li>`}</ul>`;
  const RES_PENALTY = { Normal: 0, Nightmare: 40, Hell: 100 };
  function statSummary(c, slots = GEAR_SLOTS.filter((s) => !s.key.startsWith("swap")), withCharms = true) {
    const totals = {}, sources = [];
    const take = (label, entry) => {
      const it = byName.get(entry?.item); if (!it) return;
      const mine = noteLines(entry.note);
      const lines = [...(mine.length ? mine : statLines(it.stats)), ...socketLines(entry, it)];
      const got = {};
      for (const ln of lines) for (const [k, v] of parseStatLine(ln)) {
        if (k.startsWith("aura:")) { got[k] = Math.max(got[k] || 0, v); totals[k] = Math.max(totals[k] || 0, v); continue; }
        got[k] = (got[k] || 0) + v; totals[k] = (totals[k] || 0) + v;
      }
      if (!mine.length && it.fcr && !got.fcr) { got.fcr = it.fcr; totals.fcr = (totals.fcr || 0) + it.fcr; }
      sources.push({ label, it, actual: !!mine.length, got });
    };
    for (const s of slots) take(s.label, c.gear[s.key]);
    if (withCharms) for (const ch of c.charms) take("Charm", ch);
    const diff = RES_PENALTY[c.resDiff] !== undefined ? c.resDiff : "Hell";
    const anya = c.anya === undefined ? 3 : Math.min(3, Math.max(0, Number(c.anya) || 0));
    const res = ["fire", "cold", "light", "poison"].map((e) => {
      const raw = (totals[e] || 0) + (totals.allres || 0) + anya * 10 - RES_PENALTY[diff];
      const cap = Math.min(95, 75 + (totals["max_" + e] || 0));
      return { e, raw, cap, val: Math.min(raw, cap) };
    });
    return { totals, sources, res, diff, anya };
  }
  // ---------- breakpoints ----------
  // Weapon base for the attack-speed check: the item's own base, or the one the player picked for a runeword.
  function weaponBaseOf(c) {
    const it = byName.get(c.gear.weapon?.item);
    if (!it) return null;
    const name = WEAPON_BASES[it.base] ? it.base : WEAPON_BASES[c.iasBase] ? c.iasBase : null;
    return { it, name, wb: name ? WEAPON_BASES[name] : null };
  }
  function fhrTable(c) {
    const t = FHR_BREAKPOINTS[c.cls];
    if (!t) return null;
    const wb = weaponBaseOf(c)?.wb;
    let key = "";
    if (c.cls === "Druid" && wb && wb.wc === "1hs" && !wb.th) key = "1-handed swinging weapon";
    if (c.cls === "Paladin" && wb && ["spea", "aspe", "staf"].includes(wb.type)) key = "spear or staff";
    return { key, data: t[key] };
  }
  // [{ v: breakpoint, frames }] and the frames at value x.
  function bpRows([f0, bps]) { return bps.map((v, i) => ({ v, frames: f0 - i })); }
  const framesAt = (rows, x) => rows.filter((r) => r.v <= x).pop()?.frames;
  const bpChips = (rows, x, unit = "") => `<div class="bps">${rows.map((r) => `<span class="${r.v <= x ? "hit" : ""}" title="${r.frames} frames">${r.v}${unit}<small>·${r.frames}f</small></span>`).join("")}</div>`;
  const bpNext = (rows, x, what) => { const n = rows.find((r) => r.v > x); return n ? `next: ${n.v}% (${n.frames} frames), ${n.v - x}% more ${what}` : "top breakpoint reached"; };
  // Normal-attack frames: ceil(256 × (frames − start) / floor(speed × (100 + EIAS) / 100)) − 1.
  function attackFrames(anim, eias) {
    const [fpd, sf, sp = 256] = anim;
    const e = Math.max(-85, Math.min(75, eias));
    return Math.ceil((256 * (fpd - sf)) / Math.floor((sp * (100 + e)) / 100)) - 1;
  }
  const eiasFrom = (ias, sias, wsm) => Math.floor((120 * ias) / (120 + ias)) + sias - wsm;

  function renderUpgrades(body, c) {
    const b = buildOf(c);
    if (!b) { body.innerHTML = `<div class="card"><p>No build guide for ${esc(c.cls)} yet — gear tracking still works.</p></div>`; return; }
    const target = targetTier(c);
    const TIER_NAMES = tierNamesOf(c);
    const allSlots = [...GEAR_SLOTS, ...mercSlots(c)];
    const recs = allSlots.map((s) => ({ s, r: recommendations(c, s.key) })).filter((x) => x.r.status !== "none");
    // Priority: bigger gap first; main gear before weapon swap before merc.
    const prio = ({ s, r }) => (r.gap ?? 3) * 10 - (s.key.startsWith("merc") ? 4 : s.key.startsWith("swap") ? 6 : 0);
    const done = recs.filter((x) => x.r.status === "ok").length;
    const pct = recs.length ? Math.round((done / recs.length) * 100) : 0;
    const todo = recs.filter((x) => x.r.status !== "ok").sort((a, z) => prio(z) - prio(a));

    // FCR panel
    let fcrHtml = "";
    if (b.caster) {
      const fcr = fcrTotal(c);
      const bps = FCR_BREAKPOINTS[c.cls] || [];
      const next = bps.find((v) => v > fcr);
      fcrHtml = `<div class="card">
        <h3>Faster Cast Rate</h3>
        <div class="stat-big">${fcr}%</div>
        <div class="notes">Target ${b.fcrTarget}% · ${fcr >= b.fcrTarget ? `<span class="ok">target reached</span>` : `${b.fcrTarget - fcr}% short`}${next !== undefined ? ` · next breakpoint ${next}%` : ""}</div>
        <div class="bps">${bps.map((v) => `<span class="${v <= fcr ? "hit" : ""} ${v === b.fcrTarget ? "target" : ""}">${v}</span>`).join("")}</div>
        <div class="field" style="margin-top:10px"><label>Extra FCR not on your items' stats (e.g. jewels)</label><input type="number" id="extraFcr" min="0" max="200" value="${esc(c.extraFcr || 0)}"></div>
      </div>`;
    }

    // stat & resist summary
    const sum = statSummary(c);
    const RES_NAME = { fire: "Fire", cold: "Cold", light: "Lightning", poison: "Poison" };
    const typicalCount = sum.sources.filter((x) => !x.actual && Object.keys(x.got).length).length;
    const statsHtml = `<div class="card stat-sum">
        <h3>Stats &amp; resists</h3>
        <div class="ss-ctl">
          <div class="field"><label for="resDiff">Difficulty</label><select id="resDiff">${Object.keys(RES_PENALTY).map((d) => `<option ${d === sum.diff ? "selected" : ""}>${d}</option>`).join("")}</select></div>
          <div class="field"><label for="anya">Anya scrolls used</label><select id="anya">${[0, 1, 2, 3].map((n) => `<option ${n === sum.anya ? "selected" : ""}>${n}</option>`).join("")}</select></div>
        </div>
        <div class="res-grid">${sum.res.map((r) => `<div class="res-tile res-${r.e} ${r.raw < 0 ? "bad" : r.raw < r.cap ? "low" : "ok"}">
            <span class="rt-name">${RES_NAME[r.e]}</span>
            <span class="rt-val">${r.val}%</span>
            <span class="rt-cap">${r.raw >= r.cap ? (r.raw > r.cap ? `max ${r.cap} · ${r.raw - r.cap} over` : `max ${r.cap}`) : `need +${r.cap - r.raw}`}</span>
          </div>`).join("")}</div>
        <p class="notes">${esc(sum.diff)} penalty −${RES_PENALTY[sum.diff]}%${sum.anya ? `, Anya +${sum.anya * 10}%` : ""}. Worn gear and charms; weapon swap and merc not counted.</p>
        ${otherStatsHTML(sum.totals)}
        ${auraList(sum.totals).length ? `<p class="notes">Auras from gear: ${auraList(sum.totals).map(esc).join(", ")}</p>` : ""}
        ${typicalCount ? `<p class="notes">${typicalCount} item${typicalCount === 1 ? " has" : "s have"} no actual stats, so ${typicalCount === 1 ? "its" : "their"} lowest typical roll is used. Add actual stats (Scan or Type stats on the Gear tab) for exact numbers.</p>` : ""}
        <details class="ss-src"><summary>Where it comes from</summary>
          ${sourcesHTML(sum.sources)}
          <p class="notes">Socketed jewels, runes and set bonuses count only if you type them into an item's actual stats.</p>
        </details>
      </div>`;

    // FHR panel
    const fhrT = fhrTable(c);
    const fhrNow = sum.totals.fhr || 0;
    let fhrHtml;
    if (fhrT) {
      const rows = bpRows(fhrT.data);
      fhrHtml = `<div class="card"><h3>Faster Hit Recovery</h3>
        <div class="stat-big">${fhrNow}% <small class="frames">${framesAt(rows, fhrNow)} frames</small></div>
        <div class="notes">${bpNext(rows, fhrNow, "FHR")}${fhrT.key ? ` · ${esc(c.cls)} with a ${esc(fhrT.key)}` : ""}</div>
        ${bpChips(rows, fhrNow, "%")}</div>`;
    } else fhrHtml = `<div class="card"><h3>Faster Hit Recovery</h3><div class="stat-big">${fhrNow}%</div><div class="notes">${esc(c.cls)} FHR breakpoints aren't published yet.</div></div>`;

    // IAS panel: normal attack with the equipped weapon
    let iasHtml = "";
    if (!b.caster) {
      const wpn = weaponBaseOf(c);
      const anims = ATTACK_ANIM[c.cls];
      const sias = Number(c.sias) || 0;
      const gearIas = sum.totals.ias || 0;
      let inner;
      if (!anims) inner = `<p class="notes">${esc(c.cls)} attack animations aren't published yet.</p>`;
      else if (!wpn) inner = `<p class="notes">Equip a weapon on the Gear tab to check attack speed.</p>`;
      else if (!wpn.wb) inner = `<p class="notes">Pick the base item your ${esc(wpn.it.name)} is made in:</p>`;
      else {
        const wc = wpn.wb.th && !(c.cls === "Barbarian" && wpn.wb.oot) ? wpn.wb.wc2 : wpn.wb.wc;
        const anim = anims[wc];
        if (!anim) inner = `<p class="notes">${esc(c.cls)} can't attack normally with a ${esc(wpn.name)}.</p>`;
        else {
          const cur = attackFrames(anim, eiasFrom(gearIas, sias, wpn.wb.wsm));
          const rows = [];
          let prev = null;
          for (let ias = 0; ias <= 400; ias++) {
            const f = attackFrames(anim, eiasFrom(ias, sias, wpn.wb.wsm));
            if (f !== prev) { rows.push({ v: ias, frames: f }); prev = f; }
            if (eiasFrom(ias, sias, wpn.wb.wsm) >= 75) break;
          }
          inner = `<div class="stat-big">${cur} <small class="frames">frames · ${(25 / cur).toFixed(2)} attacks/s</small></div>
            <div class="notes">${gearIas}% IAS from gear${sias ? ` + ${sias} skill IAS` : ""} · ${esc(wpn.name)} speed ${wpn.wb.wsm > 0 ? "+" : ""}${wpn.wb.wsm} · ${bpNext(rows, gearIas, "IAS")}</div>
            ${bpChips(rows, gearIas, "%")}`;
        }
      }
      const baseList = Object.keys(WEAPON_BASES).sort();
      const needBase = wpn && !WEAPON_BASES[wpn.it.base];
      iasHtml = `<div class="card ias-card"><h3>Attack speed (IAS)</h3>${inner}
        <div class="ias-ctl">
          ${needBase ? `<div class="field"><label for="iasBase">Base item</label><input type="search" id="iasBase" list="iasBases" value="${esc(c.iasBase || "")}" placeholder="e.g. Phase Blade"><datalist id="iasBases">${baseList.map((n) => `<option value="${esc(n)}">`).join("")}</datalist></div>` : ""}
          <div class="field"><label for="sias">Skill IAS</label><input type="number" id="sias" min="0" max="200" inputmode="numeric" value="${esc(c.sias || 0)}"></div>
        </div>
        <p class="notes">Skill IAS is from Fanaticism, Burst of Speed, Frenzy and the like. This checks the normal attack and skills that use it. Skills with their own animation (Zeal, Fury, Whirlwind, Strafe, Jab, martial arts, wereforms) and dual wielding aren't modeled.</p>
      </div>`;
    }

    // charm checklist
    const have = new Set(c.charms.map((ch) => ch.item));
    const missingCharms = b.charms.filter((n) => !have.has(n));

    body.innerHTML = `
      <div class="summary">
        <div class="card">
          <h3>${esc(b.name)}</h3>
          <div class="stat-big">${done}/${recs.length}</div>
          <div class="notes">slots at ${TIER_NAMES[target]} target</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
        ${fcrHtml}
        ${fhrHtml}
        ${iasHtml}
        <div class="card">
          <h3>Charms</h3>
          ${missingCharms.length ? `<div class="notes">Still to get:</div><ul class="sugg">${missingCharms.map((n) => `<li><span>${itemLine(byName.get(n))}</span><span class="runes">lvl ${byName.get(n)?.req ?? "?"}</span></li>`).join("")}</ul>` : `<p class="ok">All recommended charms in inventory.</p>`}
          <div class="notes">${cellsUsed(c)}/${INV_CELLS} cells used</div>
        </div>
      </div>
      ${(() => {
        const su = stashUpgrades(c);
        if (!su.length) return "";
        return `<div class="card up stash-card"><h3>From your stash</h3><div class="now">Already yours — free upgrades for ${esc(c.name)}</div>
          <ul class="sugg">${su.map((u) => `<li data-id="${u.entry.id}" data-slot="${u.slotKey || ""}"><div>${itemLine(u.it)}<div class="s-stats">${esc(u.label)} · ${esc(u.why)}</div>${locOf(u.entry) ? `<div class="s-stats loc-tag">📍 ${esc(locOf(u.entry))}</div>` : ""}</div><button class="btn small eq">Equip</button></li>`).join("")}</ul></div>`;
      })()}
      ${statsHtml}
      <div class="card notes" style="margin-bottom:12px">${esc(b.notes)}</div>
      ${todo.length ? todo.map(({ s, r }) => {
        const curIt = byName.get(c.gear[s.key]?.item);
        const now = r.status === "empty" ? "Empty slot" : r.status === "off" ? `Has ${curIt ? esc(curIt.name) : "item"} — not on this build's list` : `Has ${esc(curIt.name)} (${TIER_NAMES[r.tier]})`;
        return `<div class="card up">
          <h3>${s.label}</h3>
          <div class="now">${now}</div>
          <ul class="sugg">${r.items.slice(0, 4).map((x) => `<li><div>${itemLine(x.item)}<div class="s-stats">${esc(x.item.stats)}</div>${x.stash ? "" : traderieLink(x.item)}</div><div class="badges">${x.stash ? `<span class="badge stash">In stash</span>` : ""}<span class="badge t${x.tier}">${x.gated ? `lvl ${x.item.req}` : TIER_NAMES[x.tier]}</span></div></li>`).join("")}</ul>
        </div>`;
      }).join("") : `<div class="card"><p class="ok">Every slot meets your ${TIER_NAMES[target]} target. ${b.leveling ? "Level up (or pick an endgame build) to see the next step." : "Raise the budget target to see the next step."}</p></div>`}`;

    body.querySelectorAll(".stash-card li").forEach((li) => {
      const e = state.stash.find((x) => x.id === li.dataset.id);
      $(".eq", li).onclick = () => equipFromStash(c, e, li.dataset.slot);
    });
    const sx = $("#sias"); if (sx) sx.onchange = (e) => { c.sias = Math.max(0, Number(e.target.value) || 0); save(); render(); };
    const ib = $("#iasBase"); if (ib) ib.onchange = (e) => { const v = e.target.value.trim(); const k = Object.keys(WEAPON_BASES).find((n) => n.toLowerCase() === v.toLowerCase()); if (k || !v) { c.iasBase = k || undefined; save(); render(); } };
    $("#resDiff").onchange = (e) => { c.resDiff = e.target.value; save(); render(); };
    $("#anya").onchange = (e) => { c.anya = Number(e.target.value); save(); render(); };
    const ef = $("#extraFcr");
    if (ef) ef.onchange = (e) => { c.extraFcr = Number(e.target.value) || 0; save(); render(); };
  }

  // ---------- add gear from photos (on-device OCR) ----------
  // Tesseract.js is loaded from the CDN on first use; photos never leave the device
  // and aren't stored — only the matched item and its stat lines are saved.
  const TESS_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
  let ocrWorkerP = null;               // the text reader, loaded once and shared
  let ocrProgress = () => {};          // where its progress messages go right now

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("load failed"));
      document.head.appendChild(s);
    });
  }
  // One shared load: a second caller (the warm-up, then the scan) waits for the same one.
  // Two readers are loaded so the two readings of a photo run side by side on separate cores
  // (about twice as fast on a phone); devices with two cores or fewer share one reader.
  function getWorker(progress) {
    if (progress) ocrProgress = progress;
    if (!ocrWorkerP) {
      ocrWorkerP = (async () => {
        if (!window.Tesseract) await loadScript(TESS_URL);
        ocrProgress("Loading text reader (first time only)…");
        const make = async () => {
          const w = await Tesseract.createWorker("eng", 1, {
            logger: (m) => { if (m.status === "recognizing text") ocrProgress(`Reading text… ${Math.round(m.progress * 100)}%`); },
          });
          // Only characters that appear in tooltips — cuts most of the noise.
          await w.setParameters({ tessedit_pageseg_mode: "6", tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-%.,:()'/ Øø" });
          return w;
        };
        const two = (navigator.hardwareConcurrency || 4) > 2;
        const a = await make();
        let b = a;
        if (two) { try { b = await make(); } catch (err) { b = a; } }
        return [a, b];
      })().catch((err) => { ocrWorkerP = null; throw err; });
    }
    return ocrWorkerP;
  }
  // Start loading the reader the moment a photo button is tapped, so it loads while the camera
  // is open instead of after the photo comes back. Quiet: the scan shows its own progress.
  document.addEventListener("pointerdown", (e) => {
    const lbl = e.target.closest && e.target.closest("label");
    if (lbl && lbl.querySelector('input[type=file][accept*="image"]')) getWorker().catch(() => {});
  }, true);

  // Grayscale, invert (tooltips are light text on black) and stretch contrast.
  // Two readings of each photo, combined: the usual one (good for gold/green item names) and one that
  // keeps only the game's blue and white text, which survives see-through tooltips over busy backgrounds.
  // The photo is decoded and shrunk ONCE (a phone photo can be 12-50 megapixels); both
  // readings work from that one copy of the pixels.
  let lastScanSecs = 0;                // how long the last photo took to read, shown with the read text
  let lastScanHow = "";
  // Browser engine version (the app runs in Android System WebView, the site in Chrome).
  const engineVersion = () => ((navigator.userAgent.match(/Chrome\/([\d.]+)/) || [])[1] || "?");                // what was read: the tooltip, or the whole photo (and why)
  // Read a photo. Most of a photo of the screen is game background, so first find the dark
  // tooltip box and read only that, at full sharpness (several times faster). If that read
  // doesn't pass `accept` (e.g. no item name found), fall back to reading the whole photo.
  async function readPhoto(worker, file, accept) {
    const t0 = performance.now();
    const bmp = await createImageBitmap(file);
    try {
      const tf = performance.now();
      const box = findTooltip(bmp);
      const findSecs = (performance.now() - tf) / 1000;
      const readers = worker[0] === worker[1] ? 1 : 2;
      let text = "", how = box ? "tooltip" : "whole photo (no tooltip found)";
      if (box) {
        const crop = drawRegion(bmp, box, 1000, 2);
        if (glareShare(crop) > 0.25) {
          how = "whole photo (glare on the tooltip)"; // glare hides part of the box, so the crop would cut lines off
        } else {
          text = await readPixels(worker, crop);
          if (accept && !accept(text)) { text = ""; how = "tooltip, then whole photo"; }
        }
      }
      // Whole photo: one glare-proof reading plus the plain one, which together cope with
      // reflections and busy backgrounds.
      if (!text) text = await readPixels(worker, drawRegion(bmp, null, 1600, 1), ["glare", undefined]);
      lastScanHow = `${how} · ${bmp.width}×${bmp.height} photo · ${readers} reader${readers > 1 ? "s" : ""} · finding ${findSecs.toFixed(1)} s, reading ${((performance.now() - tf) / 1000 - findSecs).toFixed(1)} s · engine ${engineVersion()}`;
      return text;
    } finally {
      if (bmp.close) bmp.close(); // free the full-size decode
      lastScanSecs = (performance.now() - t0) / 1000;
    }
  }
  // Two readings, side by side when there are two readers (see prepImage).
  async function readPixels(worker, src, modes = [undefined, "text"]) {
    const [wa, wb] = worker;
    const ia = prepImage(src, modes[0]), ib = prepImage(src, modes[1]);
    const [a, b] = wa === wb
      ? [await wa.recognize(ia), await wb.recognize(ib)]
      : await Promise.all([wa.recognize(ia), wb.recognize(ib)]);
    return (a.data.text || "") + "\n" + (b.data.text || "");
  }
  // Pixels of `box` (or the whole bitmap), scaled so the longer side is at most `max`
  // (and enlarged at most `up` times).
  function drawRegion(bmp, box, max, up) {
    const [x, y, bw, bh] = box || [0, 0, bmp.width, bmp.height];
    const scale = Math.min(up, max / Math.max(bw, bh));
    const w = Math.max(1, Math.round(bw * scale)), h = Math.max(1, Math.round(bh * scale));
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, x, y, bw, bh, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }
  // Find the item tooltip: the patch of thin bright strokes (text) on a dark box.
  // Works on a 1000 px copy, in 8 px cells. Returns [x, y, w, h] in photo pixels, or null
  // when there's no clear tooltip or it already fills most of the photo.
  function findTooltip(bmp) {
    const src = drawRegion(bmp, null, 1000, 1), w = src.width, h = src.height, d = src.data;
    const s = w / bmp.width, n = w * h;
    const L = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) L[i] = Math.max(d[j], d[j + 1], d[j + 2]);
    // separable min / max filters of radius r
    const filt = (a, r, horiz, isMin) => {
      const o = new Uint8Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let v = isMin ? 255 : 0;
        for (let k = -r; k <= r; k++) {
          const xx = horiz ? x + k : x, yy = horiz ? y : y + k;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const t = a[yy * w + xx];
          v = isMin ? (t < v ? t : v) : (t > v ? t : v);
        }
        o[y * w + x] = v;
      }
      return o;
    };
    const min7 = filt(filt(L, 3, true, true), 3, false, true);          // darkest nearby
    const ero5 = filt(filt(L, 2, true, true), 2, false, true);
    const open5 = filt(filt(ero5, 2, true, false), 2, false, false);     // big bright areas only
    const B = 8, gw = Math.floor(w / B), gh = Math.floor(h / B);
    const cnt = new Uint16Array(gw * gh), dark = new Float32Array(gw * gh);
    for (let y = 0; y < gh * B; y++) for (let x = 0; x < gw * B; x++) {
      const i = y * w + x, c = ((y / B) | 0) * gw + ((x / B) | 0);
      if (L[i] > 100 && min7[i] < 50 && L[i] - open5[i] > 60) cnt[c]++;   // a thin stroke beside dark
      if (L[i] < 60) dark[c] += 1 / (B * B);
    }
    const seen = new Uint8Array(gw * gh);
    let best = null;
    for (let c0 = 0; c0 < gw * gh; c0++) {
      if (cnt[c0] < 2 || seen[c0]) continue;
      const q = [c0]; seen[c0] = 1;
      let x0 = gw, y0 = gh, x1 = 0, y1 = 0, text = 0, cells = 0;
      while (q.length) {
        const c = q.pop(), cy = (c / gw) | 0, cx = c % gw;
        cells++; text += cnt[c];
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) {
          const ny = cy + dy, nx = cx + dx;
          if (ny < 0 || nx < 0 || ny >= gh || nx >= gw) continue;
          const nc = ny * gw + nx;
          if (cnt[nc] >= 2 && !seen[nc]) { seen[nc] = 1; q.push(nc); }
        }
      }
      let dk = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) dk += dark[y * gw + x];
      dk /= (x1 - x0 + 1) * (y1 - y0 + 1);
      const score = text * dk * dk;
      if (!best || score > best.score) best = { score, x0, y0, x1, y1, cells };
    }
    if (!best || best.cells < 6) return null;
    const m = 2, X0 = Math.max(0, best.x0 - m), Y0 = Math.max(0, best.y0 - m);
    const X1 = Math.min(gw - 1, best.x1 + m), Y1 = Math.min(gh - 1, best.y1 + m);
    if ((X1 - X0 + 1) * (Y1 - Y0 + 1) > 0.7 * gw * gh) return null;
    const x = X0 * B / s, y = Y0 * B / s;
    return [x, y, Math.min(bmp.width - x, (X1 + 1) * B / s - x), Math.min(bmp.height - y, (Y1 + 1) * B / s - y)];
  }
  function prepImage(src, mode) {
    const w = src.width, h = src.height;
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    const img = new ImageData(new Uint8ClampedArray(src.data), w, h), d = img.data;
    if (mode === "text") {
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const text = (b > 140 && b - Math.max(r, g) > 45) || (mn > 165 && mx - mn < 45); // magic blue or white
        d[i] = d[i + 1] = d[i + 2] = text ? 0 : 255;
      }
      ctx.putImageData(img, 0, 0);
      return cv;
    }
    if (mode === "glare") {
      // Glare-proof: subtract the local background so text stands out even where a lamp or window
      // reflection washes the tooltip out. Background = an "opening" of the brightest channel,
      // worked out at quarter size (fast), which removes thin text strokes but keeps glare.
      const n = w * h, L = new Uint8Array(n);
      for (let i = 0, j = 0; i < n; i++, j += 4) L[i] = Math.max(d[j], d[j + 1], d[j + 2]);
      const bg = glareBackground(L, w, h);
      const t = new Uint8Array(n), hist = new Uint32Array(256);
      for (let i = 0; i < n; i++) { const v = Math.max(0, L[i] - bg[i]); t[i] = v; hist[v]++; }
      let hi = 255, acc = 0;                      // stretch so the 99.5th percentile is full contrast
      for (let v = 255; v > 0; v--) { acc += hist[v]; if (acc > n * 0.005) { hi = v; break; } }
      const k = 255 / Math.max(1, hi);
      for (let i = 0, j = 0; i < n; i++, j += 4) d[j] = d[j + 1] = d[j + 2] = 255 - Math.min(255, t[i] * k);
      ctx.putImageData(img, 0, 0);
      return cv;
    }
    // Brightest channel, so blue magic-property text stays as strong as white and gold text.
    for (let i = 0; i < d.length; i += 4) {
      const g = Math.max(d[i], d[i + 1], d[i + 2]);
      const v = Math.max(0, Math.min(255, (255 - g - 30) * 1.5));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  // Local background brightness of a w×h luminance image (see prepImage "glare").
  function glareBackground(L, w, h) {
    const w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2);
    let sm = new Uint8Array(w4 * h4).fill(255);
    for (let y = 0; y < h4 * 4 && y < h; y++) for (let x = 0; x < w4 * 4 && x < w; x++) {
      const c = (y >> 2) * w4 + (x >> 2), v = L[y * w + x];
      if (v < sm[c]) sm[c] = v;
    }
    const r = Math.max(1, Math.ceil(Math.max(9, Math.round(Math.max(w, h) / 75)) / 8));
    const pass = (a, horiz, isMin) => {
      const o = new Uint8Array(a.length);
      for (let y = 0; y < h4; y++) for (let x = 0; x < w4; x++) {
        let v = isMin ? 255 : 0;
        for (let k = -r; k <= r; k++) {
          const xx = horiz ? x + k : x, yy = horiz ? y : y + k;
          if (xx < 0 || yy < 0 || xx >= w4 || yy >= h4) continue;
          const t = a[yy * w4 + xx];
          v = isMin ? (t < v ? t : v) : (t > v ? t : v);
        }
        o[y * w4 + x] = v;
      }
      return o;
    };
    sm = pass(pass(pass(pass(sm, true, true), false, true), true, false), false, false);
    const bg = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) bg[y * w + x] = sm[Math.min(h4 - 1, y >> 2) * w4 + Math.min(w4 - 1, x >> 2)];
    return bg;
  }
  // Share of an image whose local background is bright: glare across the tooltip.
  function glareShare(src) {
    const { width: w, height: h, data: d } = src, n = w * h, L = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) L[i] = Math.max(d[j], d[j + 1], d[j + 2]);
    const bg = glareBackground(L, w, h);
    let c = 0; for (let i = 0; i < n; i++) if (bg[i] > 110) c++;
    return c / n;
  }

  const norm = (s) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m || !n) return m || n;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const row = [i];
      for (let j = 1; j <= n; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row;
    }
    return prev[n];
  }
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length);

  // Generic rare/crafted fallbacks by base-type words in the tooltip.
  const BASE_HINTS = [
    [/\b(small charm)\b/, (t) => /hit recovery/.test(t) ? "Small charm — FHR" : /magic items/.test(t) ? "Small charm — MF" : "Small charm — life/res"],
    [/\b(large charm)\b/, () => "Large charm"],
    [/\b(grand charm)\b/, (t) => /\+1 to .*skills/.test(t) ? "Skiller grand charm" : "Grand charm (other)"],
    [/\b(circlet|coronet|tiara|diadem)\b/, () => "Rare caster circlet"],
    [/\bring\b/, (t) => /cast rate/.test(t) ? "Rare/Crafted FCR ring" : "Rare melee ring"],
    [/\bamulet\b/, (t) => /cast rate/.test(t) && /\+2 to/.test(t) ? "2/20 caster amulet" : /\+3 to/.test(t) ? "Rare +3 skill-tree amulet" : "Rare amulet"],
    [/\b(boots|greaves|shoes|treads)\b/, () => "Rare tri-res boots"],
    [/\b(sash|belt|girdle)\b/, () => "Rare/Crafted belt"],
    [/\b(claws?|katar|talons?|scissors|blade talons|runic talons)\b/, () => "Rare trap claw"],
    [/\b(dagger|kris|dirk|blade|poignard|mithril point|stiletto)\b/, () => "Rare Warlock dagger"],
    [/\b(pelt|hawk helm|antlers|totem|wolf head|spirit mask)\b/, (t) => /shape shifting/.test(t) ? "Rare Shape Shifting pelt" : "Rare druid pelt"],
    [/\b(gauntlets|gloves|vambraces|bracers)\b/, (t) => /javelin/.test(t) ? "Rare javelin gloves" : /bow and crossbow/.test(t) ? "Rare bow gloves" : "Crafted Blood gloves"],
    [/\b(head|preserved head|zombie head|fetish trophy|hierophant trophy)\b/, () => "Rare necro head"],
  ];

  function matchItems(text) {
    // Name lines never contain digits; stat lines ("+15 to Strength") must not pose as names.
    // Also skip lines that read like stats even when OCR dropped the digit ("+l to Strength",
    // "Defense: ..."). The game's font draws o as ⊕, often read as e, so o and e are treated alike.
    const oe = (s) => s.replace(/o/g, "e");
    const lines = text.split(/\n+/)
      .filter((l) => !/\d/.test(l) && !/^\W*[+\-]/.test(l.trim()) && !/:/.test(l) && !/^\W*\S{1,3} t[oe] /i.test(l.trim()))
      .map(norm).filter((l) => l.length >= 3).map(oe);
    const flat = oe(norm(text).replace(/[ ']/g, ""));
    // Each line squashed (no spaces/quotes), to spot a runeword's rune line ('VexVexLoJah') even when a letter is misread.
    const squashed = text.split(/\n+/).map((l) => oe(norm(l).replace(/[ ']/g, ""))).filter((l) => l.length >= 4);
    const scored = [];
    for (const it of ITEMS) {
      if (it.type === "rare" || (it.type === "charm" && !it.unique1)) continue;
      const names = [it.name.replace(/ \((sword|shield|helm|weapon)\)$/, ""), it.alias].filter(Boolean).map(norm).map(oe);
      let best = 0;
      for (const nm of names) for (const l of lines) {
        if (nm.length >= 6 && l.includes(nm) && l.length <= nm.length + 6) best = Math.max(best, 1);
        else best = Math.max(best, sim(l, nm));
      }
      if (it.runes) {
        // A runeword's tooltip shows its runes; without them, a name like "Strength" is probably a stat word.
        const recipe = oe(norm(it.runes).replace(/ /g, ""));
        if (flat.includes(recipe) || squashed.some((l) => Math.abs(l.length - recipe.length) <= 3 && sim(l, recipe) >= 0.75)) {
          best = Math.max(best, 0.97) + 0.03; // rune recipe line: a runeword, ahead of its base
        } else best = Math.min(best, 0.7);
      }
      if (it.type === "base") best -= 0.02; // a unique/set/runeword with the same name match comes first
      if (best >= 0.6) scored.push({ it, score: best });
    }
    // Spirit / Dream / Fortitude share a name: prefer the one matching the base type.
    const shieldy = new RegExp(oe("(shield|monarch|targe|aegis|ward|pavise|buckler|grimoire|tome|codex|trophy|head)")).test(oe(norm(text)));
    scored.forEach((s) => {
      if (/\((shield)\)$/.test(s.it.name)) s.score += shieldy ? 0.01 : -0.01;
      if (/\((sword|weapon)\)$/.test(s.it.name)) s.score += shieldy ? -0.01 : 0.01;
    });
    scored.sort((a, z) => z.score - a.score);
    const out = scored.slice(0, 4);
    if (!out.length || out[0].score < 0.8) {
      // Weak name match: probably a rare/magic item — lead with a base-type guess.
      const t = text.toLowerCase().replace(/\s+/g, " ");
      for (const [re, pick] of BASE_HINTS) if (re.test(t)) { const it = byName.get(pick(t)); if (it && !out.some((o) => o.it === it)) out.unshift({ it, score: 0.5, guess: true }); break; }
    }
    return out;
  }

  // Only real item properties from the photo, with OCR slips fixed (see statclean.js).
  const STAT_VOCAB = ITEMS.map((i) => i.stats).join(" ");
  function statNotes(text, it) {
    const skip = new Set(it ? [it.name, it.alias].filter(Boolean).map((n) => n.toLowerCase()) : []);
    // Known unique/set/runeword: match against its own stat lines; otherwise the general parser.
    const known = it && it.stats && !["rare", "magic", "misc", "rune", "gem", "jewel"].includes(it.type) && !it.custom && !/Sunder/.test(it.stats)
      && !(it.type === "charm" && !it.unique1);
    // Magic charms/jewels: the name ("Cobalt Small Charm of Vita") says which stats to look for.
    const affix = !known && StatClean.affixTemplates(text);
    const lines = known ? StatClean.cleanStatsForItem(text, it.stats)
      : affix ? StatClean.cleanStatsForItem(text, affix, true)
      : StatClean.cleanStats(text, STAT_VOCAB);
    // The photo is read twice, so the general parser can see a stat twice: keep the first of each kind.
    const seen = new Set();
    return lines.filter((l) => {
      const k = l.toLowerCase().replace(/[+\-]?\d+(?:\.\d+)?/g, "#");
      if (skip.has(l.toLowerCase()) || seen.has(k)) return false;
      seen.add(k); return true;
    }).slice(0, 18).join("\n");
  }

  function destinations(c, it) {
    const opts = [];
    if (it.slot === "charm") opts.push({ v: "charms", l: `${c.name}'s charms` });
    else for (const s of slotsFor(c, it)) {
      const curIt = c.gear[s.key]?.item;
      opts.push({ v: s.key, l: `${s.label}${curIt ? ` (replaces ${curIt})` : " (empty)"}` });
    }
    opts.push({ v: "stash", l: "Shared stash" });
    return opts;
  }
  function defaultDest(c, it) {
    if (it.slot === "charm") return "charms";
    const slots = slotsFor(c, it).filter((s) => !s.key.startsWith("swap") && !s.key.startsWith("merc"));
    const pool = slots.length ? slots : slotsFor(c, it);
    if (tab === "merc") { const m = slotsFor(c, it).find((s) => s.key.startsWith("merc")); if (m) return m.key; }
    if (tab === "stash") return "stash";
    return (pool.find((s) => !c.gear[s.key]?.item) || pool[0])?.key || "stash";
  }

  const GEAR_TYPES = [["helm", "Helm"], ["armor", "Armor"], ["weapon", "Weapon"], ["offhand", "Shield / off-hand"], ["gloves", "Gloves"], ["belt", "Belt"], ["boots", "Boots"], ["amulet", "Amulet"], ["ring", "Ring"], ["charm", "Charm"]];
  const STASH_TYPES = [...GEAR_TYPES, ["base", "Base (for runewords)"], ["rune", "Rune"], ["gem", "Gem"], ["jewel", "Jewel / facet"], ["misc", "Key, organ, token & other"]];
  const TYPE_WORDS = [
    ["charm", /\b(small|large|grand) charm\b/], ["ring", /\bring\b/], ["amulet", /\bamulet\b/],
    ["helm", /\b(helm|cap|crown|mask|circlet|coronet|tiara|diadem|shako|pelt|hawk|antlers|totem|wolf head|spirit mask|demonhead|death mask|bone visage|sallet|casque|armet)\b/],
    ["boots", /\b(boots|greaves|shoes|treads)\b/], ["belt", /\b(belt|sash|girdle|coil)\b/],
    ["gloves", /\b(gloves|gauntlets|vambraces|bracers)\b/],
    ["offhand", /\b(shield|monarch|targe|aegis|ward|pavise|buckler|grimoire|tome|codex|compendium|text|trophy|preserved head|zombie head)\b/],
    ["armor", /\b(armor|plate|mail|robe|wyrmhide|dusk shroud|sacred armor|archon plate|mage plate|hellforge|shroud|cuirass|breast plate)\b/],
    ["weapon", /\b(sword|blade|axe|mace|hammer|maul|flail|scepter|staff|wand|orb|bow|crossbow|javelin|spear|pike|polearm|claw|katar|dagger|kris|knife|scythe|thresher|war pike)\b/],
  ];
  // Pre-pick the gear type: best candidate, else base-type words, else the current tab.
  function guessType(c, text, cands) {
    if (cands[0]) return cands[0].it.slot;
    const t = text.toLowerCase();
    for (const [g, re] of TYPE_WORDS) if (re.test(t)) return g;
    return tab === "charms" ? "charm" : "helm";
  }
  // Items of one gear type: this build's picks first, then by kind; other classes last.
  function itemsOfType(c, type) {
    if (type === "base") {
      let html = "";
      for (const cat of ["Body armor", "Helms", "Shields", "Weapons"]) for (const t of ["e", "x", "n"]) {
        const list = Object.entries(ITEM_BASES).filter(([, b]) => b.cat === cat && b.tier === t).sort((a, z) => a[0].localeCompare(z[0]));
        if (list.length) html += `<optgroup label="${cat} — ${TIER_WORD[t]}">${list.map(([n, b]) => `<option value="${esc(n)}">${esc(n)} · up to ${b.sock} os${b.lvl ? ` · lvl ${b.lvl}` : ""}</option>`).join("")}</optgroup>`;
      }
      return html;
    }
    const b = buildOf(c);
    const list = ITEMS.filter((i) => i.slot === type);
    const mine = list.filter((i) => !i.cls || i.cls === c.cls);
    const others = list.filter((i) => i.cls && i.cls !== c.cls);
    const opt = (i) => `<option value="${esc(i.name)}">${esc(i.name)}${i.alias ? ` (${esc(i.alias)})` : ""}${i.cls && i.cls !== c.cls ? ` — ${i.cls}` : ""}</option>`;
    const rec = new Set();
    if (b) {
      const keys = type === "ring" ? ["ring"] : type === "charm" ? [] : [type, ...(type === "weapon" ? ["swap", "merc_weapon"] : type === "offhand" ? ["swap_offhand"] : type === "helm" ? ["merc_helm"] : type === "armor" ? ["merc_armor"] : [])];
      keys.forEach((k) => (b.tiers[k] || []).flat().forEach((n) => rec.add(n)));
      if (type === "charm") b.charms.forEach((n) => rec.add(n));
    }
    const recItems = mine.filter((i) => rec.has(i.name));
    let html = recItems.length ? `<optgroup label="Recommended for ${esc(b.name)}">${recItems.map(opt).join("")}</optgroup>` : "";
    const customs = mine.filter((i) => i.custom);
    if (customs.length) html += `<optgroup label="Your custom items">${customs.map(opt).join("")}</optgroup>`;
    for (const [k, l] of [["unique", "Uniques"], ["set", "Set items"], ["runeword", "Runewords"], ["rare", "Rare / crafted"], ["magic", "Magic"], ["charm", "Charms"], ["rune", "Runes"], ["gem", "Gems"], ["jewel", "Jewels"], ["misc", "Other"]]) {
      const g = mine.filter((i) => i.type === k && !rec.has(i.name) && !i.custom).sort((x, y) => (k === "rune" ? 0 : x.name.localeCompare(y.name)));
      if (g.length) html += `<optgroup label="${l}">${g.map(opt).join("")}</optgroup>`;
    }
    if (others.length) html += `<optgroup label="Other classes">${others.map(opt).join("")}</optgroup>`;
    return html;
  }

  function reviewDialog(c, file, text, cands, idx, total) {
    return new Promise((resolve) => {
      const d = $("#scanDialog");
      const url = URL.createObjectURL(file);
      const typeOpts = STASH_TYPES.map(([g, l]) => `<option value="${g}">${l}</option>`).join("");
      d.innerHTML = `<form method="dialog" class="stack">
        <h2>Photo ${idx + 1} of ${total}</h2>
        <img class="scan-thumb" src="${url}" alt="Your photo">
        ${cands.length ? `<div class="field"><span>Best match${cands.length > 1 ? "es" : ""}</span>
          <div class="cands">${cands.map((x, i) => `<label class="cand"><input type="radio" name="cand" value="${esc(x.it.name)}" ${i === 0 ? "checked" : ""}> ${itemLine(x.it)} <span class="runes">${x.guess ? "best guess from base type" : Math.round(Math.min(1, x.score) * 100) + "% match"}</span></label>`).join("")}
          <label class="cand"><input type="radio" name="cand" value=""> Something else…</label></div></div>`
          : `<p class="err">Couldn't recognise the item name. Pick it below — retaking the photo closer and straight on usually helps.</p>`}
        <div id="otherWrap" class="stack" ${cands.length ? "hidden" : ""}>
          ${searchHTML("Search any item…")}
          <label class="field"><span>Gear type</span><select id="scanType">${typeOpts}</select></label>
          <label class="field"><span>Item</span><select id="scanOther"></select></label>
        </div>
        <label class="field"><span>Put it in</span><select id="scanDest"></select></label>
        <label class="check" id="moveWrap"><input type="checkbox" id="scanMove" checked> Move the replaced item to the shared stash</label>
        <label class="field"><span>Actual stats (read from the photo — one per line, edit as needed)</span><textarea id="scanNote" rows="6"></textarea></label>
        <details class="raw"><summary>Text read from photo (${lastScanSecs.toFixed(1)} s)</summary><p class="notes">Read: ${esc(lastScanHow)}</p><pre>${esc(text.trim()) || "(nothing)"}</pre></details>
        <div class="row-btns end">
          <button class="btn ghost" value="skip" formnovalidate>Skip</button>
          ${idx + 1 < total ? `<button class="btn ghost" value="stop" formnovalidate>Stop</button>` : ""}
          <button class="btn" value="ok">Save</button>
        </div>
      </form>`;
      const chosen = () => {
        const r = $('input[name="cand"]:checked', d);
        return byName.get(r && r.value ? r.value : $("#scanOther").value);
      };
      const refresh = (resetNote) => {
        const it = chosen();
        $("#otherWrap").hidden = !!(cands.length && $('input[name="cand"]:checked', d)?.value);
        const dest = defaultDest(c, it);
        $("#scanDest").innerHTML = destinations(c, it).map((o) => `<option value="${o.v}" ${o.v === dest ? "selected" : ""}>${esc(o.l)}</option>`).join("");
        refreshMove();
        if (resetNote) $("#scanNote").value = statNotes(text, it);
      };
      const refreshMove = () => {
        const v = $("#scanDest").value;
        $("#moveWrap").hidden = !(v !== "stash" && v !== "charms" && c.gear[v]?.item);
      };
      d.querySelectorAll('input[name="cand"]').forEach((r) => (r.onchange = () => refresh(true)));
      $("#scanOther").onchange = () => refresh(true);
      $("#scanType").value = guessType(c, text, cands);
      $("#scanOther").innerHTML = itemsOfType(c, $("#scanType").value);
      $("#scanType").onchange = () => { $("#scanOther").innerHTML = itemsOfType(c, $("#scanType").value); refresh(true); };
      wireSearch($("#otherWrap .isearch", d), null, (it) => {
        $("#scanType").value = it.slot;
        $("#scanOther").innerHTML = itemsOfType(c, it.slot);
        $("#scanOther").value = it.name;
        refresh(true);
      });
      $("#scanDest").onchange = refreshMove;
      refresh(true);
      d.showModal();
      $("form", d).onsubmit = (e) => {
        e.preventDefault();
        const action = e.submitter?.value || "ok";
        d.close(); URL.revokeObjectURL(url);
        if (action !== "ok") return resolve(action);
        resolve({ item: chosen(), dest: $("#scanDest").value, note: $("#scanNote").value.trim(), move: $("#scanMove").checked });
      };
      d.oncancel = () => { URL.revokeObjectURL(url); resolve("stop"); };
    });
  }

  async function applyScan(c, r, file) {
    const it = r.item;
    if (!it) return;
    const entry = { item: it.name, note: r.note };
    if (r.dest === "stash") addToStash(entry.item, entry.note);
    else if (r.dest === "charms") c.charms.push({ id: uid(), added: Date.now(), ...entry });
    else {
      const old = c.gear[r.dest];
      if (old?.item && r.move) addToStash(old.item, old.note || "");
      c.gear[r.dest] = entry;
    }
    save();
  }

  async function scanPhotos(c, files) {
    if (!files.length) return;
    const status = $("#scanStatus");
    const progress = (msg) => { status.textContent = msg; status.hidden = false; };
    let added = 0;
    try {
      const worker = await getWorker(progress);
      for (let i = 0; i < files.length; i++) {
        progress(`Reading photo ${i + 1} of ${files.length}…`);
        const text = await readPhoto(worker, files[i], (t) => matchItems(t).some((x) => !x.guess && x.score >= 0.8));
        status.hidden = true;
        const res = await reviewDialog(c, files[i], text, matchItems(text), i, files.length);
        if (res === "stop") break;
        if (res !== "skip") { await applyScan(c, res, files[i]); added++; render(); }
      }
    } catch (err) {
      alert("Couldn't read photos — the text reader needs an internet connection the first time it loads.");
    }
    status.hidden = true;
    if (added) render();
  }

  // ---------- header actions ----------
  $("#charSelect").onchange = (e) => { state.current = e.target.value; save(); render(); };
  $("#newChar").onclick = newChar;
  $("#deleteChar").onclick = () => {
    const c = cur();
    if (!c || !confirm(`Delete ${c.name}? This can't be undone.`)) return;
    state.chars = state.chars.filter((x) => x !== c);
    state.current = state.chars[0]?.id || null;
    save(); render();
    $(".menu").open = false;
  };
  // What's new: shown once per version after unlocking; reopen from the ⋯ menu.
  const WHATS_NEW = {
    "1.7.16": [
      "<b>Skills → Paladin aura guide</b>: all 20 auras, what each one's glow looks like on the ground, what it does, and which runewords and items give it.",
    ],
    "1.7.15": [
      "<b>Runewords → Runewords by gear</b>: pick a gear type (or an exact base, like Monarch) and a socket count to see every runeword that fits it, grouped by how close you are to making each.",
    ],
    "1.7.14": [
      "Upgradeable items now show what they cube into and the recipe right under the name, e.g. \"Cube to Hellforge Plate (elite): Ko + Lem + Perfect Diamond\".",
    ],
    "1.7.13": [
      "Perfect Roll is now completely free: the tip jar has been removed, and the app no longer uses Google Play purchases.",
    ],
    "1.7.12": [
      "Gear, merc and stash items show <b>Upgradeable</b> in green under their picture when a unique or set item can be cubed to its exceptional or elite version. Tap it for the runes and gem.",
    ],
    "1.7.11": [
      "<b>Runs</b>: Worldstone Shards can now be logged as drops, from the list or from a photo.",
    ],
    "1.7.10": [
      "<b>Runs</b>: gems can now be logged as drops too, from the list or from a photo.",
    ],
    "1.7.9": [
      "<b>Runs</b>: runes and base items can now be logged as drops (picked from the list or from a photo), next to uniques, sets, essences, keys and statues. Bases keep their Eth and socket options.",
    ],
    "1.7.8": [
      "Photo scans cope with glare: when a lamp or window reflection washes out part of the tooltip, the app now reads the whole photo with a glare-proof pass instead of returning garbled lines.",
    ],
    "1.7.7": [
      "Photo scans of runewords pick the runeword (e.g. Phoenix) instead of its base (Monarch), even when a letter of the rune line is misread.",
    ],
    "1.7.6": [
      "Photo scans pick the right item more often: the game's ⊕-style o no longer throws off names like Toothrow, and stat lines such as \"+1 to Strength\" are no longer mistaken for the Strength runeword.",
      "The scan details also show how long finding the tooltip and reading it took.",
    ],
    "1.7.5": [
      "Photo scans now show what was read (the tooltip, or the whole photo) under <b>Text read from photo</b>, to help track down slow scans.",
    ],
    "1.7.4": [
      "<b>Much faster photo scans</b>: the app finds the item's tooltip in the photo and reads only that, at full sharpness, which also reads small text better. If it can't find an item there, it reads the whole photo as before.",
    ],
    "1.7.3": [
      "<b>Photo scans about twice as fast</b>: the two readings of each photo now run at the same time. The time each scan took is shown next to <b>Text read from photo</b>.",
      "The version number is now shown next to the title.",
    ],
    "1.7.2": [
      "<b>Faster photo scans</b>: the text reader starts loading as soon as you tap 📷, while the camera is open, and each photo is processed once instead of twice.",
      "Fixed: <b>Export runs / drops (CSV)</b> now opens the Save window in the app (it did nothing before).",
      "Fixed: the backup reminder's <b>Export backup</b> button now saves in the app.",
    ],
    "1.7.1": [
      "Fixed: <b>Export runs / drops (CSV)</b> now opens the Save window in the app (it did nothing before).",
      "Fixed: the backup reminder's <b>Export backup</b> button now saves in the app.",
      "Also in 1.7: crafting recipes, Off-hand swap slot, Google Drive backups and all tabs on one screen.",
    ],
    "1.7.0": [
      "<b>Crafting recipes</b> on the Gems & Cube tab: every Blood, Caster, Hit Power and Safety craft with its base, rune, gem and fixed mods, marking what your stash already has.",
      "<b>Off-hand swap</b> slot on the Gear tab, next to Weapon swap (for example Call to Arms with Spirit).",
      "<b>Back up to Google Drive</b>: Export backup now asks where to save, Google Drive (or any folder) or Downloads. Import backup can open a file straight from Drive.",
      "<b>All tabs on one screen</b>: the tab row wraps into a grid instead of scrolling sideways.",
      "Spreadsheet (CSV) exports open the Save window, so they can go to Drive too.",
    ],
    "1.6.0": [
      "<b>Runs tab</b> (first tab): time your Mephisto, Baal, Cows and other runs. Each gets a number, start and end time, and your Magic Find (filled in from your gear).",
      "<b>Drops</b>: pick uniques, set items, essences, keys and statues from a list (type to narrow it), or tap 📷 to add one from a photo of its tooltip. Send them to your stash and check prices on Traderie.",
      "<b>Big End / Next run buttons</b> at the bottom, a <b>Pause</b> button for town trips, and the screen stays on during runs.",
      "<b>Stats</b>: average and fastest times, runs per drop, drops per hour, best run types and every item you've found.",
      "<b>Run notes</b> (died, chickened, lag…), <b>Undo</b> for deletes, <b>share a session</b>, and <b>export runs to a spreadsheet</b> (CSV).",
      "Runewords only count as ready when the right base is in your stash. New <b>Clear stash</b> and <b>Clear runs</b> buttons.",
    ],
  };
  const WN_KEY = "perfectRoll.whatsNewSeen";
  const inNativeApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  // The link goes into the page before the click, so the Android app's outside-link handler sees it.
  function openLink(url) { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.hidden = true; document.body.appendChild(a); a.click(); a.remove(); }
  function sendFeedback() {
    const body = [
      "**What happened?**", "", "", "**What did you expect instead?**", "", "", "**Steps to make it happen again (if you know them)**", "", "",
      "---", `App: Perfect Roll ${APP_VERSION} (${inNativeApp() ? "Android app" : "website"})`,
      `Screen: ${window.innerWidth}×${window.innerHeight}`, `Device: ${navigator.userAgent}`,
    ].join("\n");
    openLink(`https://github.com/jlyle/D2r-gear/issues/new?title=${encodeURIComponent(`Feedback (${APP_VERSION}): `)}&body=${encodeURIComponent(body)}`);
  }
  function showWhatsNew(force) {
    const items = WHATS_NEW[APP_VERSION];
    let seen = null; try { seen = localStorage.getItem(WN_KEY); } catch (err) { /* ignore */ }
    if (!items || (!force && seen === APP_VERSION)) return;
    let dlg = document.getElementById("whatsNew");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "whatsNew"; dlg.className = "whats-new"; document.body.appendChild(dlg); }
    dlg.innerHTML = `<h2>What's new in ${esc(APP_VERSION)}</h2><ul>${items.map((t) => `<li>${t}</li>`).join("")}</ul>
      <p class="notes">Found a bug or have an idea? Feedback opens a pre-filled report on GitHub (free account needed).</p>
      <div class="row-btns end"><button type="button" class="btn ghost" id="wnFeedback">Send feedback</button><button type="button" class="btn" id="wnOk">Got it</button></div>`;
    const done = () => { try { localStorage.setItem(WN_KEY, APP_VERSION); } catch (err) { /* ignore */ } dlg.close(); };
    $("#wnOk", dlg).onclick = done;
    $("#wnFeedback", dlg).onclick = () => { done(); sendFeedback(); };
    dlg.addEventListener("cancel", done, { once: true });
    if (!dlg.open) dlg.showModal();
  }
  // ---------- runeword details ----------
  // Tap a runeword name (stash base chips, Runewords tab cards) for its full description.
  function showRunewordInfo(name) {
    const have = stashRunes();
    const g = runewordStatus(have).find((x) => rwKey(x.name) === rwKey(name));
    if (!g) return;
    const c = cur();
    const bases = stashBasesFor(g.name);
    const used = {};
    const chips = g.runes.map((r) => { used[r] = (used[r] || 0) + 1; return `<span class="rune-chip ${used[r] <= (have[r] || 0) ? "have" : "need"}">${esc(r)}</span>`; }).join("");
    const status = !g.missing.length ? (bases.length ? `<span class="rw-qty">Ready to make</span>` : `<span class="badge">Have the runes, need a base</span>`)
      : `<span class="badge">Need ${g.missing.length} rune${g.missing.length === 1 ? "" : "s"}</span>`;
    let dlg = document.getElementById("rwInfo");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "rwInfo"; dlg.className = "whats-new rw-info"; document.body.appendChild(dlg); }
    dlg.innerHTML = `<h2 class="n-runeword">${esc(g.name)}</h2>
      <div class="rw-head">${status}${g.req ? `<span class="notes">Level ${g.req}</span>` : ""}</div>
      <div class="rw-runes">${chips}</div>
      <p class="notes">Runes in this order: ${esc(g.runes.join(" + "))}</p>
      ${g.items.map((it) => `<div class="rw-info-item">
        <p class="notes"><b>${esc(it.bases || [...g.bases].join(" · "))}</b></p>
        <ul class="tip-stats">${statLines(it.stats).map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>`).join("")}
      <p class="notes rw-base ${bases.length ? "ok" : ""}">${bases.length ? `Base in stash: ${bases.slice(0, 3).map((e) => `${esc(baseLabel(e))}${locOf(e) ? ` (📍 ${esc(locOf(e))})` : ""}`).join(", ")}` : `No ${g.runes.length}-socket base for it in your stash.`}</p>
      ${g.missing.length ? `<p class="notes rw-miss">Need: ${g.missing.map((r) => traderieA(r + " Rune", `${esc(r)} ↗`)).join(" ")}</p>` : ""}
      <div class="row-btns end"><button type="button" class="btn ghost" id="rwInfoPlan">Plan it</button><button type="button" class="btn" id="rwInfoClose">Close</button></div>`;
    $("#rwInfoClose", dlg).onclick = () => dlg.close();
    $("#rwInfoPlan", dlg).onclick = () => {
      dlg.close();
      if (c) { c.rwTarget = g.name; save(); }
      tab = "runewords"; render();
      requestAnimationFrame(() => document.querySelector(".rw-plan")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
    if (!dlg.open) dlg.showModal();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-rw-info]");
    if (t && session) { e.preventDefault(); e.stopPropagation(); showRunewordInfo(t.dataset.rwInfo); }
  }, true);
  // ---------- ladder season end ----------
  // As in the game: ladder characters become non-ladder, and each ladder stash joins the
  // matching non-ladder stash (stacks of the same rune, gem or key combine). Runs keep their mode.
  function endLadderSeason() {
    $(".menu").open = false;
    const moves = [["SC Ladder", "Softcore"], ["HC Ladder", "Hardcore"]];
    const chars = state.chars.filter((c) => moves.some(([from]) => realmOf(c) === from));
    const items = moves.reduce((n, [from]) => n + state.stashes[from].reduce((k, e) => k + qtyOf(e), 0), 0);
    if (!chars.length && !items) { alert("You have no ladder characters or ladder stash items to move."); return; }
    const over = moves.map(([from, to]) => {
      const n = state.chars.filter((c) => realmOf(c) === to || realmOf(c) === from).length;
      return n > ONLINE_SLOTS ? `${REALM_LABEL[to]} will have ${n} characters (the game allows ${ONLINE_SLOTS}).` : "";
    }).filter(Boolean);
    if (!confirm(`Ladder season ended?\n\nThis moves ${chars.length} ladder character${chars.length === 1 ? "" : "s"} to non-ladder and adds ${items} ladder stash item${items === 1 ? "" : "s"} to the non-ladder stashes, the way the game does.${over.length ? "\n\n" + over.join("\n") : ""}\n\nRun history keeps each run's mode.`)) return;
    const before = JSON.parse(JSON.stringify({ modes: state.chars.map((c) => [c.id, c.mode]), stashes: state.stashes }));
    for (const [from, to] of moves) {
      state.chars.forEach((c) => { if (realmOf(c) === from) c.mode = to; });
      const dest = state.stashes[to];
      for (const e of state.stashes[from]) {
        const same = stackable(e.item) && !(e.note || "") && !locOf(e) && dest.find((x) => x.item === e.item && !(x.note || "") && !locOf(x));
        if (same) same.qty = qtyOf(same) + qtyOf(e); else dest.push(e);
      }
      state.stashes[from] = [];
    }
    save(); render();
    showBar(`Moved ${chars.length} character${chars.length === 1 ? "" : "s"} and ${items} item${items === 1 ? "" : "s"} to non-ladder.`, "Undo", () => {
      const modes = new Map(before.modes);
      state.chars.forEach((c) => { if (modes.has(c.id)) c.mode = modes.get(c.id); });
      Object.keys(before.stashes).forEach((k) => (state.stashes[k] = before.stashes[k]));
      save(); render();
    }, 10000);
  }
  $("#ladderEndBtn").onclick = endLadderSeason;
  $("#whatsNewBtn").onclick = () => { $(".menu").open = false; showWhatsNew(true); };
  // Version next to the title, so it is easy to check which build is running.
  $("#appVer").textContent = `v${APP_VERSION}`;
  $("#feedbackBtn").onclick = () => { $(".menu").open = false; sendFeedback(); };
  // ---------- backups ----------
  // Due 7 days after the last export, or after 50 new runs; "Later" snoozes it for 3 days.
  const BACKUP_DAYS = 7, BACKUP_RUNS = 50;
  function backupDue() {
    if (!state || !state.chars.length) return "";
    if (state.backupSnooze && Date.now() < state.backupSnooze) return "";
    const last = state.lastBackup || 0;
    const newRuns = state.runs.filter((r) => r.start > last).length;
    // Never backed up: wait until there's something worth saving (10 runs or 5 stash items).
    if (!last) return state.runs.length >= 10 || REALMS.reduce((n, r) => n + state.stashes[r].length, 0) >= 5 ? "You haven't exported a backup yet." : "";
    const days = Math.floor((Date.now() - last) / 86400000);
    if (newRuns >= BACKUP_RUNS) return `${newRuns} new runs since your last backup.`;
    if (days >= BACKUP_DAYS) return `Last backup was ${days} days ago.`;
    return "";
  }
  // In the Android app a due backup is saved on its own after unlocking (it lands in Downloads).
  async function autoBackup() {
    if (!inNativeApp() || !backupDue() || (state.backupSnooze && Date.now() < state.backupSnooze)) return;
    // Tells the app's save code this is the automatic backup: Downloads, no "where to?" question.
    window.PR_AUTO_BACKUP = true;
    try { await exportBackup(true); } finally { window.PR_AUTO_BACKUP = false; }
  }
  // Export = the encrypted account record; still needs the password to open.
  $("#exportBtn").onclick = () => exportBackup();
  // The Android app runs the ⋯ menu's Export itself (straight to Downloads) and stops this page's
  // handler, so note the backup here first (this listener is added before the app's own).
  document.addEventListener("click", (e) => {
    if (!inNativeApp() || !state || !(e.target.closest && e.target.closest("#exportBtn"))) return;
    state.lastBackup = Date.now(); delete state.backupSnooze; save();
    setTimeout(render, 500);
  }, true);
  async function exportBackup(quiet) {
    $(".menu").open = false;
    await saveChain;
    const done = () => { state.lastBackup = Date.now(); delete state.backupSnooze; save(); render(); };
    const { name, salt, iv, data } = session.acct;
    const blob = new Blob([JSON.stringify({ format: "gear-ledger-account", v: 2, name, salt, iv, data })], { type: "application/json" });
    const fileName = `perfect-roll-${name.replace(/[^\w-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}-v${APP_VERSION}.json`;
    // Browsers that can show a "Save as" window (Chrome/Edge on a computer) let you pick the folder.
    if (window.showSaveFilePicker && !quiet && !inNativeApp()) { // see saveBlob: hangs in the Android app
      try {
        const fh = await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: "Perfect Roll backup", accept: { "application/json": [".json"] } }] });
        const w = await fh.createWritable(); await w.write(blob); await w.close();
        done(); return;
      } catch (err) {
        if (err && err.name === "AbortError") return; // closed the window without saving
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    done();
  }
  $("#importFile").onchange = (e) => importFile(e);
  $("#lockBtn").onclick = async () => { await saveChain; lock(); };
  $("#changePw").onclick = async () => {
    $(".menu").open = false;
    const pw = await pwDialog();
    if (!pw) return;
    await saveChain;
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(pw, salt);
    session.acct.salt = b64(salt);
    await sealInto(session.acct, key, state);
    session.key = key;
    writeAccounts();
    alert("Password changed. Backups exported before now still use the old password.");
  };
  $("#deleteAcct").onclick = async () => {
    $(".menu").open = false;
    const a = session.acct;
    const typed = prompt(`This permanently deletes the account "${a.name}", its ${state.chars.length} character(s) and its stash from this device.\n\nType the account name to confirm:`);
    if (typed === null) return;
    // Phone keyboards capitalise the first letter, so compare without case.
    if (typed.trim().toLowerCase() !== a.name.trim().toLowerCase()) {
      alert(`"${typed.trim()}" doesn't match "${a.name}", so nothing was deleted.`);
      return;
    }
    await saveChain;
    accounts = accounts.filter((x) => x.id !== a.id);
    writeAccounts();
    try { purgePhotos(); } catch (e) { /* ignore */ }
    lock();
    alert(`Account "${a.name}" was deleted from this device.`);
  };

  render();
})();
