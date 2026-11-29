import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, addDoc, setDoc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, LIST_ID } from "./config.js";

(() => {
  /* ---------- text ---------- */
  const T = {
    it: {
      title: "Spesa di Casa", placeholder: "Cosa serve? es. latte x2",
      toBuy: n => n === 1 ? "1 cosa da prendere" : `${n} cose da prendere`,
      allDone: "Tutto preso!", loading: "Carico la lista…",
      emptyH: "La lista è vuota", emptyP: "Scrivi qui sopra cosa manca a casa. Tutta la famiglia lo vede subito.",
      bought: n => `Preso (${n})`, clear: "Svuota presi", clearQ: n => `Togliere ${n} cose già prese?`,
      clearP: "Spariscono dalla lista per tutti. Restano come suggerimenti veloci.", yesClear: "Sì, togli",
      cancel: "Annulla", save: "Salva", del: "Elimina", edit: "Modifica",
      name: "Nome", qty: "Quantità", cat: "Reparto",
      youAre: "Chi sei?", youAreP: "Così gli altri vedono chi ha aggiunto cosa.", yourName: "Il tuo nome",
      namePh: "es. Mamma, Asim, Sara", ok: "Fatto",
      addedBy: (who, when) => `${who} · ${when}`, boughtBy: (who) => `preso da ${who}`,
      will: c => `Andrà in <b>${c}</b>`, removed: "Eliminato", undo: "Annulla",
      readOnly: "Puoi vedere la lista ma non modificarla. Chiedi ad Asim di invitarti come Editor.",
      offline: "Non riesco a raggiungere la lista. Controlla la connessione: si aggiorna da sola.",
      noDb: "Non riesco a collegarmi alla lista. Controlla internet e riapri l'app.",
      saveErr: "Non salvato. Riprova tra un attimo.", install: "Installa", iosTitle: "Mettila sulla schermata Home", iosP: "In Safari tocca il pulsante Condividi (il quadrato con la freccia), poi «Aggiungi alla schermata Home».", androidP: "Nel menu di Chrome (⋮) tocca «Installa app» o «Aggiungi a schermata Home».",
      ago: { now: "ora", m: n => `${n} min fa`, h: n => `${n} h fa`, d: n => n === 1 ? "ieri" : `${n} giorni fa` },
      cats: { produce: "Frutta e verdura", bakery: "Pane e dolci", dairy: "Latte, uova, formaggi", meat: "Carne e pesce", pantry: "Dispensa", frozen: "Surgelati", drinks: "Bevande", household: "Casa e pulizia", personal: "Igiene e bimbi", other: "Altro" },
    },
    en: {
      title: "Spesa di Casa", placeholder: "What do we need? e.g. milk x2",
      toBuy: n => n === 1 ? "1 thing to get" : `${n} things to get`,
      allDone: "All done!", loading: "Loading the list…",
      emptyH: "The list is empty", emptyP: "Type above what the house needs. The whole family sees it right away.",
      bought: n => `Bought (${n})`, clear: "Clear bought", clearQ: n => `Remove ${n} bought items?`,
      clearP: "They leave the list for everyone and stay as quick suggestions.", yesClear: "Yes, remove",
      cancel: "Cancel", save: "Save", del: "Delete", edit: "Edit",
      name: "Name", qty: "Quantity", cat: "Aisle",
      youAre: "Who are you?", youAreP: "So everyone can see who added what.", yourName: "Your name",
      namePh: "e.g. Mum, Asim, Sara", ok: "Done",
      addedBy: (who, when) => `${who} · ${when}`, boughtBy: (who) => `bought by ${who}`,
      will: c => `Goes in <b>${c}</b>`, removed: "Deleted", undo: "Undo",
      readOnly: "You can see the list but not change it. Ask Asim to invite you as an Editor.",
      offline: "Can't reach the list right now. Check your connection; it will update by itself.",
      noDb: "Can't connect to the list. Check your internet and reopen the app.",
      saveErr: "Not saved. Try again in a moment.", install: "Install", iosTitle: "Add it to your Home Screen", iosP: "In Safari tap the Share button (the square with the arrow), then “Add to Home Screen”.", androidP: "In Chrome's menu (⋮) tap “Install app” or “Add to Home screen”.",
      ago: { now: "just now", m: n => `${n} min ago`, h: n => `${n}h ago`, d: n => n === 1 ? "yesterday" : `${n} days ago` },
      cats: { produce: "Fruit & veg", bakery: "Bread & bakery", dairy: "Milk, eggs, cheese", meat: "Meat & fish", pantry: "Pantry", frozen: "Frozen", drinks: "Drinks", household: "Home & cleaning", personal: "Personal & baby", other: "Other" },
    },
  };
  const CAT_ORDER = ["produce", "bakery", "dairy", "meat", "pantry", "frozen", "drinks", "household", "personal", "other"];
  const CAT_COLOR = { produce: "#4c9a52", bakery: "#c98a3a", dairy: "#6aa6d6", meat: "#c45a4f", pantry: "#b08a5a", frozen: "#5bb7c4", drinks: "#8a72c8", household: "#7f8c86", personal: "#d07aa6", other: "#9aa39d" };
  const KW = {
    produce: "frutt verdur mela mele banan pomodor insalat lattug patat cipoll aglio limon aranc carot zucchin spinac peperon melanzan coriandol prezzemol basilic zenzer peperoncin menta uva pere pera fragol cetriol funghi broccol cavol avocado apple tomato onion potato garlic lemon orange carrot salad spinach pepper coriander parsley ginger chili mint grape pear strawberr cucumber mushroom fruit veg dhania pyaz aloo adrak sabzi mango kiwi",
    bakery: "pane bread roti naan cornett brioche focacc biscott crackers grissin torta cake croissant fette biscotti piadin tortill pita",
    dairy: "latte milk yogurt yoghurt burro butter formagg cheese mozzarell parmigian grana ricotta mascarpone panna cream uova uovo eggs egg dahi paneer ghee kefir stracchin",
    meat: "steak pollo chicken carne meat beef manzo vitell agnell lamb mutton pesce fish salmon tonno fresco gamber prawn shrimp macinat mince keema halal tacchin turkey prosciut salam wurstel bresaola",
    pantry: "pasta spaghett riso rice basmati farina flour atta zucchero sugar sale salt olio oil aceto vinegar lenticch lentil dal daal ceci chickpea fagiol beans passata pelati tonno tea chai caffè caffe coffee spezie spice masala haldi curcuma turmeric cumin cumino jeera besan miele honey marmellat jam nutella cereali cereal corn biscuits pepe semi noci nuts mandorl almond dates datteri lievito yeast",
    frozen: "surgelat frozen gelato ice ghiacc",
    drinks: "acqua water succo juice coca cola fanta sprite bibit soda aranciata birra beer vino wine lassi",
    household: "detersiv detergent carta paper scottex sacchett bags bag spugn sponge candeggin bleach ammorbident piatti dish lavatrice pile batteri lampadin bulb alluminio foil pellicol scopa",
    personal: "shampoo sapone soap dentifric toothpaste spazzolin deodorant assorbent pannolin diaper nappy rasoi razor crema bagnoschium salviett wipes cotone cotton medicin tachipirin",
  };
  const guessCat = (name) => {
    const n = " " + name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
    for (const c of CAT_ORDER) {
      const words = KW[c]; if (!words) continue;
      for (const w of words.split(" ")) if (w && n.includes(" " + w)) return c;
    }
    return "other";
  };
  /* "latte x2", "2 latte", "uova 6" -> name + qty */
  const parseEntry = (raw) => {
    let s = raw.trim().replace(/\s+/g, " "), qty = "";
    let m = s.match(/^(.*?)[\s]*[x×]\s*(\d+[\w.,]*)$/i) || s.match(/^(.*?)\s+(\d+(?:[.,]\d+)?\s?(?:kg|g|gr|l|lt|ml|pz|pcs|pack|conf)?)$/i);
    if (m && m[1]) { s = m[1]; qty = m[2]; }
    else if ((m = s.match(/^(\d+(?:[.,]\d+)?\s?(?:kg|g|gr|l|lt|ml|pz|pcs|x)?)\s+(.+)$/i))) { qty = m[1].replace(/x$/i, "").trim(); s = m[2]; }
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return { name: s.slice(0, 80), qty: qty.slice(0, 20) };
  };

  /* ---------- local prefs ---------- */
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  let lang = ls.get("spesa.lang", (navigator.language || "it").toLowerCase().startsWith("en") ? "en" : "it");
  let nick = ls.get("spesa.nick", "");
  const L = () => T[lang];

  /* ---------- state ---------- */
  const $ = (id) => document.getElementById(id);
  let itemsCol = null, recentRef = null, db = null, items = [], recent = [], loaded = false, offline = false, canWrite = true, noDb = false;

  /* ---------- helpers ---------- */
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const k of kids) if (k != null) e.append(k);
    return e;
  };
  const ago = (t) => {
    const a = L().ago, s = (Date.now() - (t || 0)) / 1000;
    if (s < 60) return a.now; if (s < 3600) return a.m(Math.floor(s / 60));
    if (s < 86400) return a.h(Math.floor(s / 3600)); return a.d(Math.floor(s / 86400));
  };
  const str = (v, max) => (typeof v === "string" ? v : "").slice(0, max);
  const tickSvg = () => {
    const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 16 16"); p.setAttribute("d", "M3 8.5l3.2 3L13 4.5");
    p.setAttribute("stroke", "var(--basil-ink)"); p.setAttribute("stroke-width", "2.4"); p.setAttribute("fill", "none");
    p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); s.append(p); return s;
  };

  let toastTimer = 0;
  const toast = (msg, actionLabel, action) => {
    const root = $("toastRoot"); root.replaceChildren(); clearTimeout(toastTimer);
    const t = el("div", { class: "toast", role: "status" }, el("span", { text: msg }));
    if (actionLabel) t.append(el("button", { type: "button", text: actionLabel, onclick: () => { root.replaceChildren(); action(); } }));
    root.append(t); toastTimer = setTimeout(() => root.replaceChildren(), 4500);
  };
  const guard = async (p) => { try { await p; return true; } catch (e) { console.error(e); toast(L().saveErr); return false; } };

  /* ---------- sheets ---------- */
  const closeSheet = () => $("sheetRoot").replaceChildren();
  const openSheet = (content) => {
    const scrim = el("div", { class: "scrim", onclick: (e) => { if (e.target === scrim) closeSheet(); } }, el("div", { class: "sheet", role: "dialog", "aria-modal": "true" }, ...content));
    $("sheetRoot").replaceChildren(scrim);
    const first = scrim.querySelector("input"); if (first) setTimeout(() => first.focus(), 30);
  };
  const keyEsc = (e) => { if (e.key === "Escape") closeSheet(); };
  document.addEventListener("keydown", keyEsc);

  const askName = (then) => {
    const input = el("input", { id: "nickInput", type: "text", maxlength: "24", placeholder: L().namePh, value: nick });
    const done = () => { const v = input.value.trim(); if (!v) { input.focus(); return; } nick = v; ls.set("spesa.nick", v); closeSheet(); renderHeader(); if (then) then(); };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") done(); });
    openSheet([el("h3", { text: L().youAre }), el("p", { text: L().youAreP }),
      el("div", { class: "field" }, el("label", { for: "nickInput", text: L().yourName }), input),
      el("div", { class: "row" }, el("button", { class: "btn primary", type: "button", text: L().ok, onclick: done }))]);
  };

  const catPicker = (current, onPick) => {
    const wrap = el("div", { class: "cats", role: "group" });
    const draw = (sel) => {
      wrap.replaceChildren(...CAT_ORDER.map(c => el("button", { class: "cat", type: "button", "aria-pressed": String(c === sel), onclick: () => { onPick(c); draw(c); } },
        el("span", { class: "sw", style: `background:${CAT_COLOR[c]}` }), L().cats[c])));
    };
    draw(current); return wrap;
  };

  const editItem = (it) => {
    let cat = it.cat;
    const nameI = el("input", { id: "editName", type: "text", maxlength: "80", value: it.name });
    const qtyI = el("input", { id: "editQty", type: "text", maxlength: "20", value: it.qty, inputmode: "text", placeholder: "1" });
    const bump = (d) => { const n = parseInt(qtyI.value, 10); const unit = qtyI.value.replace(/^\d+\s*/, ""); const next = Math.max(0, (isNaN(n) ? (d > 0 ? 1 : 0) : n) + d); qtyI.value = next ? (next + (unit ? " " + unit : "")) : ""; };
    const save = async () => {
      const name = nameI.value.trim(); if (!name) { nameI.focus(); return; }
      closeSheet();
      await guard(updateDoc(doc(itemsCol, it.id), { name: name.slice(0, 80), qty: qtyI.value.trim().slice(0, 20), cat }));
    };
    const remove = async () => { closeSheet(); await deleteItem(it); };
    openSheet([el("h3", { text: L().edit }),
      el("div", { class: "field" }, el("label", { for: "editName", text: L().name }), nameI),
      el("div", { class: "field" }, el("label", { for: "editQty", text: L().qty }),
        el("div", { class: "qtyrow" }, el("button", { class: "step", type: "button", text: "−", "aria-label": "-1", onclick: () => bump(-1) }), qtyI,
          el("button", { class: "step", type: "button", text: "+", "aria-label": "+1", onclick: () => bump(1) }))),
      el("div", { class: "field" }, el("label", { text: L().cat }), catPicker(cat, (c) => { cat = c; })),
      el("div", { class: "row" }, el("button", { class: "btn danger", type: "button", text: L().del, onclick: remove }), el("button", { class: "btn primary", type: "button", text: L().save, onclick: save }))]);
  };

  const confirmClear = () => {
    const done = items.filter(i => i.done);
    openSheet([el("h3", { text: L().clearQ(done.length) }), el("p", { text: L().clearP }),
      el("div", { class: "row" }, el("button", { class: "btn", type: "button", text: L().cancel, onclick: closeSheet }),
        el("button", { class: "btn danger solid", type: "button", text: L().yesClear, onclick: async () => { closeSheet(); await clearBought(done); } }))]);
  };

  /* ---------- actions ---------- */
  const addItem = async (raw, catOverride) => {
    if (!db || !canWrite) return;
    const { name, qty } = parseEntry(raw); if (!name) return;
    if (!nick) { askName(() => addItem(raw, catOverride)); return; }
    const dupe = items.find(i => !i.done && i.name.toLowerCase() === name.toLowerCase());
    if (dupe && !qty) { toast(`${dupe.name} ✓`); return; }
    await guard(addDoc(itemsCol, { name, qty, cat: catOverride || guessCat(name), done: false, by: nick, at: Date.now() }));
  };
  const toggle = async (it) => {
    if (!canWrite) return;
    const done = !it.done;
    await guard(updateDoc(doc(itemsCol, it.id), done ? { done: true, doneBy: nick || "", doneAt: Date.now() } : { done: false, doneBy: "", doneAt: 0 }));
  };
  const deleteItem = async (it) => {
    const copy = { name: it.name, qty: it.qty, cat: it.cat, done: it.done, by: it.by, at: it.at, doneBy: it.doneBy || "", doneAt: it.doneAt || 0 };
    if (await guard(deleteDoc(doc(itemsCol, it.id)))) toast(L().removed, L().undo, () => guard(setDoc(doc(itemsCol, it.id), copy)));
  };
  const clearBought = async (done) => {
    const names = [...done.map(i => i.name), ...recent];
    const seen = new Set(), next = [];
    for (const n of names) { const k = n.toLowerCase(); if (!seen.has(k)) { seen.add(k); next.push(n); } if (next.length >= 30) break; }
    await guard(setDoc(recentRef, { names: next }));
    for (const it of done) await guard(deleteDoc(doc(itemsCol, it.id)));
  };

  /* ---------- render ---------- */
  const renderHeader = () => {
    document.documentElement.lang = lang;
    $("t-title").textContent = L().title; $("t-install").textContent = L().install;
    $("addInput").placeholder = L().placeholder;
    $("whoName").textContent = nick || L().youAre;
    $("lang-it").setAttribute("aria-pressed", String(lang === "it"));
    $("lang-en").setAttribute("aria-pressed", String(lang === "en"));
    const left = items.filter(i => !i.done).length;
    $("summary").textContent = !loaded ? L().loading : left ? L().toBuy(left) : (items.length ? L().allDone : L().emptyH);
    const disabled = !db || !canWrite;
    $("addInput").disabled = disabled; $("addBtn").disabled = disabled;
    updateHint();
  };
  const updateHint = () => {
    const v = $("addInput").value.trim();
    if (!v) { $("hint").textContent = ""; return; }
    const c = guessCat(parseEntry(v).name);
    $("hint").innerHTML = L().will(L().cats[c].replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])));
  };
  const renderChips = () => {
    const onList = new Set(items.filter(i => !i.done).map(i => i.name.toLowerCase()));
    const list = recent.filter(n => !onList.has(n.toLowerCase())).slice(0, 14);
    $("chips").replaceChildren(...(canWrite && db ? list : []).map(n => el("button", { class: "chip", type: "button", text: n, onclick: () => addItem(n) })));
    $("chips").hidden = !list.length || !canWrite || !db;
  };
  const itemRow = (it) => {
    const meta = it.done && it.doneBy ? L().boughtBy(it.doneBy) : L().addedBy(it.by || "?", ago(it.at));
    return el("li", { class: "item" + (it.done ? " done" : "") },
      el("button", { class: "tick", type: "button", "aria-label": it.name, "aria-pressed": String(it.done), onclick: () => toggle(it) }, el("span", {}, tickSvg())),
      el("button", { class: "body", type: "button", onclick: () => canWrite && editItem(it) },
        el("div", { class: "name" }, it.name, it.qty ? el("span", { class: "qty", text: it.qty }) : null),
        el("div", { class: "meta", text: meta })));
  };
  const render = () => {
    renderHeader(); renderChips();
    const main = $("main"), out = [];
    if (noDb) out.push(el("div", { class: "banner", text: L().noDb }));
    else if (!canWrite) out.push(el("div", { class: "banner", text: L().readOnly }));
    if (offline) out.push(el("div", { class: "banner", text: L().offline }));
    if (!loaded && !noDb) out.push(el("div", { class: "empty" }, el("div", { class: "basket", text: L().loading })));
    else if (loaded && !items.length) out.push(el("div", { class: "empty" }, el("div", { class: "basket", text: L().emptyH }), el("div", { text: L().emptyP })));
    const open = items.filter(i => !i.done), done = items.filter(i => i.done);
    for (const c of CAT_ORDER) {
      const g = open.filter(i => i.cat === c).sort((a, b) => a.at - b.at);
      if (!g.length) continue;
      out.push(el("section", { class: "group" },
        el("h2", {}, el("span", { class: "sw", style: `background:${CAT_COLOR[c]}` }), L().cats[c]),
        el("ul", { class: "list" }, ...g.map(itemRow))));
    }
    if (done.length) {
      done.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
      out.push(el("section", { class: "group" },
        el("div", { class: "donehead" }, el("h2", { text: L().bought(done.length) }),
          canWrite ? el("button", { class: "textbtn", type: "button", text: L().clear, onclick: confirmClear }) : null),
        el("ul", { class: "list" }, ...done.map(itemRow))));
    }
    main.replaceChildren(...out);
  };

  /* ---------- wiring ---------- */
  $("addForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("addInput").value.trim(); if (!v) return;
    $("addInput").value = ""; updateHint(); addItem(v);
  });
  $("addInput").addEventListener("input", updateHint);
  $("who").addEventListener("click", () => askName());
  $("lang-it").addEventListener("click", () => { lang = "it"; ls.set("spesa.lang", lang); render(); });
  $("lang-en").addEventListener("click", () => { lang = "en"; ls.set("spesa.lang", lang); render(); });
  setInterval(() => { if (loaded && !document.querySelector(".scrim")) render(); }, 60000);
  render();

  /* ---------- install ---------- */
  let deferredPrompt = null;
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredPrompt = e; });
  const installBtn = $("install");
  installBtn.hidden = standalone;
  installBtn.addEventListener("click", async () => {
    if (deferredPrompt) { deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch {} deferredPrompt = null; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    openSheet([el("h3", { text: L().iosTitle }), el("p", { text: ios ? L().iosP : L().androidP }),
      el("div", { class: "row" }, el("button", { class: "btn primary", type: "button", text: L().ok, onclick: closeSheet }))]);
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

  /* ---------- connect ---------- */
  (async () => {
    try {
      const app = initializeApp(firebaseConfig);
      const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
      await signInAnonymously(getAuth(app));
      itemsCol = collection(fs, "lists", LIST_ID, "items");
      recentRef = doc(fs, "lists", LIST_ID, "meta", "recent");
      db = fs;
    } catch (e) { console.error(e); noDb = true; loaded = true; render(); return; }
    render();
    let timer = setTimeout(() => { offline = true; render(); }, 10000);
    onSnapshot(itemsCol, { includeMetadataChanges: true }, (snap) => {
      items = snap.docs.map(s => { const x = s.data() || {}; return {
        id: s.id, name: str(x.name, 80) || "?", qty: str(x.qty, 20), cat: CAT_ORDER.includes(x.cat) ? x.cat : "other",
        done: !!x.done, by: str(x.by, 24), at: +x.at || 0, doneBy: str(x.doneBy, 24), doneAt: +x.doneAt || 0 }; });
      loaded = true;
      if (!snap.metadata.fromCache) { clearTimeout(timer); offline = false; }
      render();
    }, (e) => { console.error(e); clearTimeout(timer); offline = true; loaded = true; render(); });
    onSnapshot(recentRef, (s) => {
      const n = s.exists() ? (s.data().names || []) : [];
      recent = Array.isArray(n) ? n.filter(x => typeof x === "string").map(x => x.slice(0, 80)) : [];
      renderChips();
    }, () => {});
  })();
})();
