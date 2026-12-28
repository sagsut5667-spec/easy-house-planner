import { createClient } from "@supabase/supabase-js";

// Supabase connection
const SUPABASE_URL = "https://djmrpmxhqtxgcsoeanbv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_d83M_j0OX8ZQBQtUb9775g_zqyGjRfz";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Elements
const $ = (id) => document.getElementById(id);

let currentUser = null;
let currentProjectId = null;
let currentTool = "wall";
let drawings = [];
let canvasOpened = false;
let autoMade = false;
let floors = 1;
let floorNow = 0;
let lastPaymentMeta = null;
const onFloor = (d, f = floorNow) => d.fl === undefined || d.fl === f;
const floorCount = () => drawings.find((d) => d.floors)?.floors || 1;
let viewOnly = null;
let closeSheets = () => {};
let undoStack = [];
let canvas = null;
let ctx = null;

// Language
const translations = {
  mr: {
    login: "लॉगिन",
    signup: "नवीन खाते तयार करा",
    logout: "बाहेर पडा",
    email: "ईमेल",
    password: "पासवर्ड",
    name: "पूर्ण नाव",
    loginButton: "लॉगिन करा",
    signupButton: "खाते तयार करा",
    forgot: "पासवर्ड विसरलात?",
    planner: "घराचा नकाशा तयार करा",
    createPlot: "प्लॉट तयार करा",
    drawing: "नकाशा काढा",
    wall: "भिंत",
    door: "दरवाजा",
    window: "खिडकी",
    room: "खोली",
    undo: "मागील कृती रद्द करा",
    save: "नकाशा जतन करा",
    front: "समोरील रुंदी (फूट)",
    back: "मागील रुंदी (फूट)",
    left: "डावी बाजू (फूट)",
    right: "उजवी बाजू (फूट)",
    road: "रस्ता कोणत्या बाजूला?",
    shape: "प्लॉटचा आकार",
    message: "कृपया माहिती भरा."
  },
  hi: {
    login: "लॉगिन",
    signup: "नया खाता बनाएं",
    logout: "लॉगआउट",
    email: "ईमेल",
    password: "पासवर्ड",
    name: "पूरा नाम",
    loginButton: "लॉगिन करें",
    signupButton: "खाता बनाएं",
    forgot: "पासवर्ड भूल गए?",
    planner: "घर का नक्शा बनाएं",
    createPlot: "प्लॉट बनाएं",
    drawing: "नक्शा बनाएं",
    wall: "दीवार",
    door: "दरवाजा",
    window: "खिड़की",
    room: "कमरा",
    undo: "पिछला काम हटाएं",
    save: "नक्शा सेव करें",
    front: "सामने की चौड़ाई (फुट)",
    back: "पीछे की चौड़ाई (फुट)",
    left: "बाईं लंबाई (फुट)",
    right: "दाईं लंबाई (फुट)",
    road: "सड़क किस तरफ है?",
    shape: "प्लॉट का आकार",
    message: "कृपया जानकारी भरें।"
  },
  en: {
    login: "Login",
    signup: "Create Account",
    logout: "Logout",
    email: "Email",
    password: "Password",
    name: "Full Name",
    loginButton: "Login",
    signupButton: "Create Account",
    forgot: "Forgot Password?",
    planner: "Create House Plan",
    createPlot: "Create Plot",
    drawing: "Draw Plan",
    wall: "Wall",
    door: "Door",
    window: "Window",
    room: "Room",
    undo: "Undo",
    save: "Save Plan",
    front: "Front Width (ft)",
    back: "Back Width (ft)",
    left: "Left Side (ft)",
    right: "Right Side (ft)",
    road: "Road Side",
    shape: "Plot Shape",
    message: "Please enter the details."
  }
};

function showMessage(message, isError = false) {
  const element = $("message");
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#c62828" : "#16803c";
}

function applyLanguage() {
  const selector = $("language-select");
  const language = selector?.value || localStorage.getItem("ehp-language") || "mr";

  localStorage.setItem("ehp-language", language);

  const t = translations[language] || translations.mr;

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (t[key]) element.textContent = t[key];
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    const key = element.dataset.i18nPlaceholder;
    if (t[key]) element.placeholder = t[key];
  });
}

// Authentication
async function signUp(event) {
  event.preventDefault();

  const name = $("signup-name")?.value.trim();
  const email = $("signup-email")?.value.trim();
  const password = $("signup-password")?.value;

  if (!email || !password) {
    showMessage("ईमेल आणि पासवर्ड भरा.", true);
    return;
  }

  if (password.length < 6) {
    showMessage("पासवर्ड किमान 6 अक्षरांचा असावा.", true);
    return;
  }

  const button = $("signup-button");
  if (button) button.disabled = true;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name || "" }
    }
  });

  if (button) button.disabled = false;

  if (error) {
    showMessage(error.message, true);
    return;
  }

  showMessage("नोंदणी झाली. ईमेल तपासून खाते सत्यापित करा.");
}

async function login(event) {
  event.preventDefault();

  const email = $("login-email")?.value.trim();
  const password = $("login-password")?.value;

  if (!email || !password) {
    showMessage("ईमेल आणि पासवर्ड भरा.", true);
    return;
  }

  const button = $("login-button");
  if (button) button.disabled = true;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (button) button.disabled = false;

  if (error) {
    showMessage(error.message, true);
    return;
  }

  currentUser = data.user;
  showMessage("लॉगिन यशस्वी झाले.");
  updateUserScreen();
}

async function logout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    showMessage(error.message, true);
    return;
  }

  currentUser = null;
  updateUserScreen();
  showMessage("तुम्ही बाहेर पडलात.");
}

async function resetPassword() {
  const email = $("login-email")?.value.trim();

  if (!email) {
    showMessage("आधी ईमेल टाका.", true);
    return;
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) {
    showMessage(error.message, true);
    return;
  }

  showMessage("पासवर्ड बदलण्यासाठी ईमेल पाठवला आहे.");
}

function removeMousePad() {
  $("mouse-pad-widget")?.remove();
}

function updateUserScreen() {
  const authCard = $("auth-card");
  const userCard = $("user-card");
  const userEmail = $("user-email");

  if (authCard) authCard.hidden = !!currentUser;
  if (userCard) userCard.hidden = !currentUser;
  if (userEmail && currentUser) userEmail.textContent = currentUser.email;

  const planner = $("planner");
  if (planner) {
    const wasHidden = planner.hidden;
    planner.hidden = !currentUser;
    if (currentUser && (wasHidden || !canvasOpened)) setTimeout(() => {
      canvasOpened = true;
      const fs = $("fs-btn");
      if (fs && !document.querySelector(".fs-mode")) fs.click();
      resizeCanvas();
    }, 50);
    if (!currentUser) { canvasOpened = false; closeSheets(); }
    if (!currentUser && document.querySelector(".fs-mode")) $("fs-btn")?.click();
  }

  if (currentUser) {
    refreshMaps();
    ensureMousePad();
  } else {
    removeMousePad();
  }
}

function showAuthTab(tab) {
  const loginForm = $("login-form");
  const signupForm = $("signup-form");

  if (loginForm) loginForm.hidden = tab !== "login";
  if (signupForm) signupForm.hidden = tab !== "signup";
}

// Drawing
function setupCanvas() {
  canvas = $("plan-canvas");
  if (!canvas) return;

  ctx = canvas.getContext("2d");
  resizeCanvas();

  canvas.addEventListener("pointerdown", startDrawing);
  canvas.addEventListener("pointerup", stopDrawing);
  canvas.addEventListener("pointercancel", stopDrawing);
  canvas.addEventListener("pointermove", drawOnCanvas);
}

function resizeCanvas() {
  if (!canvas || !ctx) return;

  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;

  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  fitPlot();
  redraw();
  if (currentUser) ensureMousePad();
  else removeMousePad();
}

// ===== Drawing: real feet, AutoCAD-style but simple =====
const PLAN_VERSION = 2;
const COLORS = {
  plot: "#111111",
  wall: "#795548",
  door: "#ef6c00",
  window: "#1e88e5",
  room: "#8e24aa",
  hall: "#00897b",
  living: "#5e35b1",
  column: "#d32f2f",
  beam: "#2e7d32",
  footing: "#c49000",
  foundation: "#616161",
  stairs: "#5d4037",
  bath: "#0288d1",
  toilet: "#455a64",
  kitchen: "#e65100",
  pooja: "#fbc02d",
  parking: "#37474f",
  garden: "#2e7d32",
  pool: "#00acc1",
  balcony: "#8d6e63",
  tank: "#0277bd",
  septic: "#6d4c41"
};
const EDIT_TOOLS = { move: "हलवा", erase: "पुसा", copy: "कॉपी", rotate: "फिरवा", offset: "ऑफसेट" };
const EXTRA_TOOLS = [
  ["hall", "हॉल"],
  ["living", "लिव्हिंग रूम"],
  ["stairs", "जिना"],
  ["bath", "बाथरूम"],
  ["toilet", "टॉयलेट"],
  ["kitchen", "किचन"],
  ["pooja", "देवघर"],
  ["parking", "पार्किंग"],
  ["garden", "गार्डन"],
  ["pool", "पूल"],
  ["balcony", "बाल्कनी"],
  ["tank", "टाकी"],
  ["septic", "सेप्टिक"]
];

let autoAngle = true;
const SNAP = 0.25;
const ORIGIN = { x: 40, y: 34 };
let pxPerFt = 15;
let isDrawing = false;
let startPoint = null;
let cornerLock = false;
let hoverPt = null;

// कोपऱ्यातील गोल माउस व कर्सर (फक्त लॉगिननंतर)
let cursorPt = { x: 0, y: 0 };
let cursorAnchor = { x: 0, y: 0 };
let cursorDelta = { dx: 0, dy: 0, dist: 0 };
let cursorStartPt = null;
let cursorPadOn = true;
let cursorEnabled = true;
let inchSnapFt = 0.25; // 3" default; 0 = off
let padSide = "right";

const TOOL_SIZES = {
  wall: { label: "भिंत जाडी", def: 1, opts: [[0.375, '4.5"'], [0.5, '6"'], [0.75, '9"']] },
  door: { label: "दरवाजा", def: 1, opts: [[2.5, "2.5'"], [3, "3'"], [3.5, "3.5'"]] },
  window: { label: "खिडकी", def: 1, opts: [[3, "3'"], [4, "4'"], [5, "5'"]] },
  room: { label: "खोली", def: 0, opts: [[0, "आकारानुसार"]] },
  hall: { label: "हॉल (फूट)", def: 0, opts: [[[12, 16], "12'x16'"], [[14, 20], "14'x20'"], [[16, 22], "16'x22'"]] },
  living: { label: "लिव्हिंग (फूट)", def: 0, opts: [[[12, 14], "12'x14'"], [[15, 18], "15'x18'"]] },
  column: { label: "कॉलम (इंच)", def: 1, opts: [[[9, 9], "9x9"], [[9, 12], "9x12"], [[12, 12], "12x12"], [[12, 15], "12x15"]] },
  beam: { label: "बीम (इंच)", def: 0, opts: [[[9, 12], "9x12"], [[9, 15], "9x15"], [[9, 18], "9x18"]] },
  footing: { label: "फुटिंग (फूट)", def: 1, opts: [[[3, 3], "3x3"], [[4, 4], "4x4"], [[5, 5], "5x5"], [[6, 6], "6x6"]] },
  foundation: { label: "फाउंडेशन रुंदी", def: 1, opts: [[1.5, "1.5'"], [2, "2'"], [3, "3'"]] },
  stairs: { label: "जिना (फूट)", def: 0, opts: [[[3.5, 10], "3.5'x10'"], [[4, 12], "4'x12'"], [[6, 10], "6'x10'"]] },
  bath: { label: "बाथरूम (फूट)", def: 0, opts: [[[4, 7], "4'x7'"], [[5, 7], "5'x7'"], [[6, 6], "6'x6'"]] },
  toilet: { label: "टॉयलेट (फूट)", def: 0, opts: [[[3.5, 4.5], "3.5'x4.5'"], [[4, 4.5], "4'x4.5'"], [[4, 5], "4'x5'"]] },
  kitchen: { label: "किचन (फूट)", def: 0, opts: [[[8, 10], "8'x10'"], [[10, 10], "10'x10'"], [[10, 12], "10'x12'"]] },
  pooja: { label: "देवघर (फूट)", def: 0, opts: [[[3, 4], "3'x4'"], [[4, 5], "4'x5'"], [[5, 5], "5'x5'"]] },
  parking: { label: "पार्किंग (फूट)", def: 0, opts: [[[9, 16], "9'x16'"], [[10, 18], "10'x18'"], [[12, 20], "12'x20'"]] },
  garden: { label: "गार्डन (फूट)", def: 0, opts: [[[8, 12], "8'x12'"], [[12, 16], "12'x16'"], [[15, 20], "15'x20'"]] },
  pool: { label: "पूल (फूट)", def: 0, opts: [[[10, 16], "10'x16'"], [[12, 20], "12'x20'"]] },
  balcony: { label: "बाल्कनी (फूट)", def: 0, opts: [[[4, 10], "4'x10'"], [[5, 12], "5'x12'"]] },
  tank: { label: "टाकी (फूट)", def: 0, opts: [[[4, 4], "4'x4'"], [[5, 5], "5'x5'"]] },
  septic: { label: "सेप्टिक (फूट)", def: 0, opts: [[[5, 8], "5'x8'"], [[6, 10], "6'x10'"]] }
};

const BLOCK_TOOLS = new Set(Object.keys(TOOL_SIZES).filter((k) => !["wall", "door", "window", "column", "footing", "foundation"].includes(k)));

const snap = (v, step = inchSnapFt) => (step > 0 ? Math.round(v / step) * step : Math.round(v * 12) / 12);
const toPx = (x, y) => ({ x: ORIGIN.x + x * pxPerFt, y: ORIGIN.y + y * pxPerFt });

function fmt(ft) {
  const totalIn = Math.round(ft * 12);
  const f = Math.floor(totalIn / 12);
  const i = totalIn % 12;
  return i ? `${f}'${i}"` : `${f}'`;
}

function fmtExact(ft) {
  const totalIn = Math.round(ft * 12);
  const sign = totalIn < 0 ? "-" : "";
  const absIn = Math.abs(totalIn);
  const f = Math.floor(absIn / 12);
  const i = absIn % 12;
  return `${sign}${f}'${i}" (${sign}${absIn}")`;
}

function currentSize() {
  const cfg = TOOL_SIZES[currentTool] || TOOL_SIZES.wall;
  const idx = Number($("size-select")?.value ?? cfg.def);
  return (cfg.opts[idx] || cfg.opts[cfg.def])[0];
}

function applyCornerLock(pt) {
  const xIn = $("pin-x")?.value;
  const yIn = $("pin-y")?.value;
  if (cornerLock && xIn !== "" && yIn !== "" && Number.isFinite(Number(xIn)) && Number.isFinite(Number(yIn))) {
    return { x: snap(Number(xIn)), y: snap(Number(yIn)) };
  }
  return pt;
}

function getCanvasPoint(event) {
  const r = canvas.getBoundingClientRect();
  let pt;
  if (!EDIT_TOOLS[currentTool]) {
    const px = (event.clientX - r.left - ORIGIN.x) / pxPerFt;
    const py = (event.clientY - r.top - ORIGIN.y) / pxPerFt;
    let hit = null;
    let min = 12 / pxPerFt;
    drawings.filter((d) => d.tool !== "label" && onFloor(d)).forEach((d) => {
      [[d.x1, d.y1], [d.x2, d.y2]].forEach(([x, y]) => {
        const dist = Math.hypot(x - px, y - py);
        if (dist < min) { min = dist; hit = { x, y }; }
      });
    });
    pt = hit || {
      x: snap((event.clientX - r.left - ORIGIN.x) / pxPerFt),
      y: snap((event.clientY - r.top - ORIGIN.y) / pxPerFt)
    };
  } else {
    pt = {
      x: snap((event.clientX - r.left - ORIGIN.x) / pxPerFt),
      y: snap((event.clientY - r.top - ORIGIN.y) / pxPerFt)
    };
  }
  return cornerLock ? applyCornerLock(pt) : pt;
}

function endPoint(a, raw, tool, size) {
  let vx = raw.x - a.x;
  let vy = raw.y - a.y;
  if (tool === "room") return { x: a.x + vx, y: a.y + vy };
  const typed = $("angle-input")?.value;
  const drag = Math.hypot(vx, vy);
  let ang = null;
  if (autoAngle) ang = plotAngle(Math.atan2(vy, vx));
  else if (typed) ang = (Number(typed) * Math.PI) / 180;
  if (ang !== null) {
    const along = typed && !autoAngle ? drag : Math.abs(vx * Math.cos(ang) + vy * Math.sin(ang));
    vx = along * Math.cos(ang);
    vy = along * Math.sin(ang);
  }
  const fixed = tool === "door" || tool === "window" ? size : Number($("exact-length")?.value) || 0;
  let len = Math.hypot(vx, vy);
  if (!len) {
    if (!fixed) return a;
    vx = 1;
    len = 1;
  }
  const k = fixed ? fixed / len : 1;
  return { x: a.x + vx * k, y: a.y + vy * k };
}

function buildItem(a, raw) {
  const tool = currentTool;
  const size = currentSize();
  if (BLOCK_TOOLS.has(tool) && tool !== "room") {
    const [w, h] = Array.isArray(size) ? size : [6, 6];
    const ang = autoAngle ? plotAngle(0) : ((Number($("angle-input")?.value) || 0) * Math.PI) / 180;
    const p = cornerLock ? applyCornerLock(a) : a;
    return { tool, x1: p.x, y1: p.y, x2: p.x + w, y2: p.y + h, w, h, size, ang };
  }
  if (tool === "column" || tool === "footing") {
    const ang = autoAngle ? plotAngle(0) : (Number($("angle-input")?.value) || 0) * Math.PI / 180;
    return { tool, x1: a.x, y1: a.y, x2: a.x, y2: a.y, size, ang };
  }
  const b = endPoint(a, raw, tool, size);
  if (Math.hypot(b.x - a.x, b.y - a.y) < 0.08) return null;
  return { tool, x1: a.x, y1: a.y, x2: b.x, y2: b.y, size };
}

function buildManualItemFromInputs() {
  const tool = currentTool;
  const x = snap(Number($("man-x")?.value ?? cursorPt.x) || 0);
  const y = snap(Number($("man-y")?.value ?? cursorPt.y) || 0);
  const len = Math.max(0.25, Number($("man-len")?.value) || 10);
  const wid = Math.max(0.25, Number($("man-wid")?.value) || 8);
  const ang = ((Number($("man-ang")?.value) || 0) * Math.PI) / 180;
  const thickIn = Number($("man-thick")?.value) || 6;

  if (BLOCK_TOOLS.has(tool) && tool !== "room") {
    return { tool, x1: x, y1: y, x2: x + len, y2: y + wid, w: len, h: wid, size: [len, wid], ang };
  }
  if (tool === "room") {
    return { tool, x1: x, y1: y, x2: x + len, y2: y + wid, size: 0, ang };
  }
  if (tool === "column") {
    return { tool, x1: x, y1: y, x2: x, y2: y, size: [thickIn, Number($("man-col2")?.value) || thickIn], ang };
  }
  if (tool === "footing") {
    return { tool, x1: x, y1: y, x2: x, y2: y, size: [len, wid], ang };
  }
  if (tool === "beam") {
    return {
      tool,
      x1: x,
      y1: y,
      x2: x + len * Math.cos(ang),
      y2: y + len * Math.sin(ang),
      size: [thickIn, Number($("man-col2")?.value) || 12]
    };
  }
  const sz = tool === "wall" || tool === "foundation" ? thickIn / 12 : len;
  return {
    tool,
    x1: x,
    y1: y,
    x2: x + len * Math.cos(ang),
    y2: y + len * Math.sin(ang),
    size: sz
  };
}

function startDrawing(event) {
  if (!currentUser || !canvas) return;
  isDrawing = true;
  startPoint = getCanvasPoint(event);
  if (EDIT_TOOLS[currentTool]) {
    picked = pickItem(startPoint);
    if (picked < 0) { isDrawing = false; return; }
  }
  canvas.setPointerCapture(event.pointerId);
}

function stopDrawing(event) {
  if (!isDrawing || !canvas) return;
  if (EDIT_TOOLS[currentTool]) {
    if (event.type !== "pointercancel") applyEdit(getCanvasPoint(event));
  }
  const item = startPoint && !EDIT_TOOLS[currentTool] ? buildItem(startPoint, getCanvasPoint(event)) : null;
  if (item) {
    if (floorCount() > 1) { item.fl = floorNow; item.floors = floorCount(); }
    undoStack.push([...drawings]);
    drawings.push(item);
  }
  isDrawing = false;
  startPoint = null;
  redraw();
  updateSummary();
}

function drawOnCanvas(event) {
  if (!isDrawing || !startPoint) return;
  redraw();
  if (EDIT_TOOLS[currentTool]) {
    const e = editedItem(getCanvasPoint(event));
    if (e) drawItem(e, true);
    return;
  }
  const item = buildItem(startPoint, getCanvasPoint(event));
  if (item) drawItem(item, true);
}

function plotAngle(raw) {
  const edges = drawings.filter((d) => d.tool === "plot");
  const bases = edges.length ? edges.map((d) => Math.atan2(d.y2 - d.y1, d.x2 - d.x1)) : [0];
  const q = Math.PI / 2;
  let best = 0;
  let diff = Infinity;
  bases.forEach((base) => {
    const c = base + Math.round((raw - base) / q) * q;
    if (Math.abs(c - raw) < diff) { diff = Math.abs(c - raw); best = c; }
  });
  return best;
}

let picked = -1;

function turn(p, c, t) {
  const x = p.x - c.x;
  const y = p.y - c.y;
  return { x: c.x + x * Math.cos(t) - y * Math.sin(t), y: c.y + x * Math.sin(t) + y * Math.cos(t) };
}

function segDist(p, a, b) {
  const x = b.x - a.x;
  const y = b.y - a.y;
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)));
  return Math.hypot(p.x - a.x - k * x, p.y - a.y - k * y);
}

function pickItem(p) {
  let best = -1;
  let min = 16 / pxPerFt;
  drawings.forEach((d, i) => {
    if (d.tool === "plot" || !onFloor(d)) return;
    let dist = segDist(p, { x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 });
    if (d.tool === "room" || BLOCK_TOOLS.has(d.tool)) {
      const w = d.w ?? Math.abs(d.x2 - d.x1);
      const h = d.h ?? Math.abs(d.y2 - d.y1);
      const c = [{ x: d.x1, y: d.y1 }, { x: d.x1 + w, y: d.y1 }, { x: d.x1 + w, y: d.y1 + h }, { x: d.x1, y: d.y1 + h }];
      dist = Math.min(...c.map((a, j) => segDist(p, a, c[(j + 1) % 4])));
    }
    if (dist <= min) { min = dist; best = i; }
  });
  return best;
}

function editedItem(end) {
  const d = drawings[picked];
  if (!d) return null;
  const shift = (x, y) => ({ ...d, x1: d.x1 + x, y1: d.y1 + y, x2: d.x2 + x, y2: d.y2 + y });
  const dx = end.x - startPoint.x;
  const dy = end.y - startPoint.y;
  if (currentTool === "move" || currentTool === "copy") return dx || dy ? shift(dx, dy) : null;
  if (currentTool === "rotate") {
    const t = ((Number($("angle-input")?.value) || 90) * Math.PI) / 180;
    if (d.tool === "room" || d.tool === "column" || d.tool === "footing" || BLOCK_TOOLS.has(d.tool)) return { ...d, ang: (d.ang || 0) + t };
    const c = { x: (d.x1 + d.x2) / 2, y: (d.y1 + d.y2) / 2 };
    const a = turn({ x: d.x1, y: d.y1 }, c, t);
    const b = turn({ x: d.x2, y: d.y2 }, c, t);
    return { ...d, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  }
  if (currentTool === "offset") {
    const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
    if (!len || d.tool === "room" || BLOCK_TOOLS.has(d.tool)) return null;
    const nx = -(d.y2 - d.y1) / len;
    const ny = (d.x2 - d.x1) / len;
    const side = dx * nx + dy * ny;
    const typedFt = Number($("exact-length")?.value) || 0;
    const thickIn = Number($("man-thick")?.value) || 0;
    const dist = typedFt || (thickIn ? thickIn / 12 : Math.abs(side));
    if (!side || !dist) return null;
    return shift(nx * dist * Math.sign(side), ny * dist * Math.sign(side));
  }
  return null;
}

function applyEdit(end) {
  if (picked < 0) return;
  const next = [...drawings];
  if (currentTool === "erase") next.splice(picked, 1);
  else {
    const e = editedItem(end);
    if (!e) return;
    if (currentTool === "copy" || currentTool === "offset") next.push(e);
    else next[picked] = e;
  }
  undoStack.push([...drawings]);
  drawings = next;
  picked = -1;
}

function lineBetween(a, b) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function label(x, y, text) {
  if (hideText) return;
  ctx.save();
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#fff";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#222";
  ctx.fillText(text, x, y);
  ctx.restore();
}

const faded = (it) => viewOnly && it.tool !== "plot" && it.tool !== viewOnly;

let hideText = false;
function drawItem(it, preview) {
  if (!preview && !onFloor(it)) return;
  if (!preview && it.auto && !viewOnly && ["beam", "footing", "foundation"].includes(it.tool)) return;
  hideText = !preview && !["label", "garden", "pool"].includes(it.tool) && (!!faded(it) || !!(it.auto && !viewOnly));

  if (BLOCK_TOOLS.has(it.tool) && it.tool !== "room") {
    const p = toPx(it.x1, it.y1);
    const w = (it.w ?? Math.abs(it.x2 - it.x1)) * pxPerFt;
    const h = (it.h ?? Math.abs(it.y2 - it.y1)) * pxPerFt;
    ctx.save();
    if (preview) ctx.globalAlpha = 0.65;
    if (faded(it)) ctx.globalAlpha = 0.15;
    ctx.translate(p.x, p.y);
    if (it.ang) ctx.rotate(it.ang);
    ctx.fillStyle = (COLORS[it.tool] || "#666") + "26";
    ctx.strokeStyle = COLORS[it.tool] || "#333";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeRect(0, 0, w, h);
    if (it.tool === "stairs") {
      ctx.beginPath();
      for (let i = 1; i < 10; i++) {
        const y = (h * i) / 10;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }
    const labelMap = {
      hall: "हॉल", living: "लिव्हिंग रूम", stairs: "जिना", bath: "बाथरूम", toilet: "टॉयलेट",
      kitchen: "किचन", pooja: "देवघर", parking: "पार्किंग", garden: "गार्डन", pool: "पूल",
      balcony: "बाल्कनी", tank: "टाकी", septic: "सेप्टिक"
    };
    ctx.fillStyle = "#1b2622";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tr(labelMap[it.tool] || it.tool), w / 2, h / 2 - 7);
    ctx.font = "10px sans-serif";
    ctx.fillText(`${fmt(w / pxPerFt)}×${fmt(h / pxPerFt)}`, w / 2, h / 2 + 7);
    ctx.restore();
    return;
  }

  if (it.tool === "garden" || it.tool === "pool") {
    const p = toPx(it.x1, it.y1);
    const q = toPx(it.x2, it.y2);
    ctx.save();
    ctx.fillStyle = it.tool === "pool" ? "#4fc3f7" : "#a5d6a7";
    ctx.fillRect(p.x, p.y, q.x - p.x, q.y - p.y);
    ctx.restore();
    label((p.x + q.x) / 2, (p.y + q.y) / 2, tr(it.tool === "pool" ? "स्विमिंग पूल" : "गार्डन"));
    return;
  }
  if (it.tool === "label") {
    const p = toPx(it.x1, it.y1);
    if (viewOnly && viewOnly !== "room") return;
    if (viewOnly === "room") {
      ctx.save();
      ctx.fillStyle = "rgba(142,36,170,0.18)";
      ctx.fillRect(p.x - (it.w / 2) * pxPerFt, p.y - (it.h / 2) * pxPerFt, it.w * pxPerFt, it.h * pxPerFt);
      ctx.restore();
    }
    if (it.name === "जिना") {
      ctx.save();
      ctx.strokeStyle = "#616161";
      for (let i = 0; i <= 10; i++) {
        const y = p.y - (it.h / 2) * pxPerFt + (it.h * pxPerFt * i) / 10;
        lineBetween({ x: p.x - (it.w / 4) * pxPerFt, y }, { x: p.x + (it.w / 4) * pxPerFt, y });
      }
      ctx.restore();
    }
    label(p.x, p.y - 7, tr(it.name));
    label(p.x, p.y + 7, it.dim);
    return;
  }
  const a = toPx(it.x1, it.y1);
  const b = toPx(it.x2, it.y2);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const len = Math.hypot(it.x2 - it.x1, it.y2 - it.y1);
  const color = COLORS[it.tool] || "#222";
  ctx.save();
  ctx.setLineDash([]);
  if (preview) ctx.globalAlpha = 0.6;
  if (faded(it)) ctx.globalAlpha = 0.12;
  if (it.ang) {
    ctx.translate(mid.x, mid.y);
    ctx.rotate(it.ang);
    ctx.translate(-mid.x, -mid.y);
  }

  if (it.tool === "wall") {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, it.size * pxPerFt);
    lineBetween(a, b);
    label(mid.x, mid.y - 12, fmt(len));
  } else if (it.tool === "foundation") {
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, it.size * pxPerFt);
    lineBetween(a, b);
    ctx.globalAlpha = 1;
    label(mid.x, mid.y - 12, `${fmt(len)} (F ${fmt(it.size)})`);
  } else if (it.tool === "beam") {
    ctx.strokeStyle = color;
    ctx.globalAlpha = faded(it) ? 0.08 : preview ? 0.35 : 0.55;
    ctx.lineWidth = Math.max(3, (it.size[0] / 12) * pxPerFt);
    lineBetween(a, b);
    ctx.globalAlpha = faded(it) ? 0.12 : 1;
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
    const h = ctx.lineWidth / 2;
    const at = (d, side) => ({ x: a.x + u.x * d - u.y * side, y: a.y + u.y * d + u.x * side });
    ctx.lineWidth = 1.5;
    lineBetween(at(0, h), at(L, h));
    lineBetween(at(0, -h), at(L, -h));
    lineBetween(at(0, h), at(0, -h));
    lineBetween(at(L, h), at(L, -h));
    for (let d = 0; d + h <= L; d += 8) lineBetween(at(d, -h), at(d + h, h));
    const deg = Math.round((Math.atan2(it.y2 - it.y1, it.x2 - it.x1) * 180) / Math.PI);
    label(mid.x, mid.y - 12, `${fmt(len)} (${it.size[0]}"x${it.size[1]}") ${deg}°`);
  } else if (it.tool === "plot") {
    ctx.setLineDash([10, 5]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    lineBetween(a, b);
    label(mid.x, mid.y - 12, it.text || fmt(len));
  } else if (it.tool === "door") {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    lineBetween(a, b);
    ctx.beginPath();
    ctx.arc(a.x, a.y, L, ang, ang + Math.PI / 2);
    ctx.stroke();
    lineBetween(a, { x: a.x + L * Math.cos(ang + Math.PI / 2), y: a.y + L * Math.sin(ang + Math.PI / 2) });
    label(mid.x, mid.y - 12, fmt(len));
  } else if (it.tool === "window") {
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / L) * 3;
    const ny = ((b.x - a.x) / L) * 3;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    lineBetween({ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny });
    lineBetween({ x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny });
    label(mid.x, mid.y - 12, fmt(len));
  } else if (it.tool === "room") {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    label(mid.x, mid.y, `${fmt(Math.abs(it.x2 - it.x1))} x ${fmt(Math.abs(it.y2 - it.y1))}`);
  } else if (it.tool === "column") {
    const w = Math.max(6, (it.size[0] / 12) * pxPerFt);
    const h = Math.max(6, (it.size[1] / 12) * pxPerFt);
    ctx.fillStyle = color;
    ctx.fillRect(a.x - w / 2, a.y - h / 2, w, h);
    label(a.x, a.y - h / 2 - 8, `${it.size[0]}x${it.size[1]}`);
  } else if (it.tool === "footing") {
    const w = it.size[0] * pxPerFt;
    const h = it.size[1] * pxPerFt;
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x - w / 2, a.y - h / 2, w, h);
    label(a.x, a.y + h / 2 + 9, `${it.size[0]}'x${it.size[1]}'`);
  }
  ctx.restore();
}

const HOME = { ...ORIGIN };
function fitPlot() {
  const plot = drawings.filter((d) => d.tool === "plot");
  if (!plot.length || !canvas?.clientWidth) return;
  ORIGIN.x = HOME.x;
  ORIGIN.y = HOME.y;
  const mx = Math.max(...plot.flatMap((d) => [d.x1, d.x2]));
  const my = Math.max(...plot.flatMap((d) => [d.y1, d.y2]));
  pxPerFt = Math.max(3, Math.min((canvas.clientWidth - ORIGIN.x - 45) / mx, (canvas.clientHeight - ORIGIN.y - 36) / my));
}

let dimsOn = true;

function dimensionLines(list) {
  const walls = list.filter((d) => d.tool === "wall");
  if (!walls.length) return [];
  const xs = walls.flatMap((d) => [d.x1, d.x2]);
  const ys = walls.flatMap((d) => [d.y1, d.y2]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x9 = Math.max(...xs), y9 = Math.max(...ys);
  const stops = (values) => [...new Set(values.map((v) => Math.round(v * 4) / 4))].sort((a, b) => a - b);
  const out = [];
  const chain = (values, axis, off) => {
    for (let i = 1; i < values.length; i++) {
      const [a, b] = [values[i - 1], values[i]];
      out.push(axis ? { x1: off, y1: a, x2: off, y2: b, text: fmt(b - a) } : { x1: a, y1: off, x2: b, y2: off, text: fmt(b - a) });
    }
  };
  const near = walls.filter((d) => Math.min(d.y1, d.y2) <= y0 + 0.1).flatMap((d) => [d.x1, d.x2]);
  const side = walls.filter((d) => Math.min(d.x1, d.x2) <= x0 + 0.1).flatMap((d) => [d.y1, d.y2]);
  const inner = walls.filter((d) => d.size < 0.6);
  chain(stops([...near, ...inner.map((d) => d.x1)]), 0, y0 - 1);
  chain(stops([x0, x9]), 0, y0 - 3.5);
  chain(stops([...side, ...inner.map((d) => d.y1)]), 1, x0 - 1);
  chain(stops([y0, y9]), 1, x0 - 3.5);
  return out;
}

function drawDimensions(list) {
  dimensionLines(list).forEach((d) => {
    const a = toPx(d.x1, d.y1);
    const b = toPx(d.x2, d.y2);
    ctx.save();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#0d47a1";
    ctx.lineWidth = 1;
    lineBetween(a, b);
    const flat = d.y1 === d.y2;
    [a, b].forEach((p) => lineBetween({ x: p.x - (flat ? 0 : 4), y: p.y - (flat ? 4 : 0) }, { x: p.x + (flat ? 0 : 4), y: p.y + (flat ? 4 : 0) }));
    hideText = false;
    label((a.x + b.x) / 2, (a.y + b.y) / 2, d.text);
    ctx.restore();
  });
}

function drawGridLabels(W, H) {
  ctx.save();
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const drawBadge = (text, x, y) => {
    const padX = 4;
    const w = ctx.measureText(text).width + padX * 2;
    const h = 16;
    const bx = Math.max(2, Math.min(W - w - 2, x - w / 2));
    const by = Math.max(2, Math.min(H - h - 2, y - h / 2));

    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = "#146c50";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#111827";
    ctx.fillText(text, bx + w / 2, by + h / 2 + 0.5);
  };

  for (let i = 0; ORIGIN.x + i * pxPerFt < W; i++) {
    if (i % 5 !== 0) continue;
    const x = ORIGIN.x + i * pxPerFt;
    const labelTxt = `${i}'`;
    drawBadge(labelTxt, x, 12);
    drawBadge(labelTxt, x, H - 12);
  }

  for (let j = 0; ORIGIN.y + j * pxPerFt < H; j++) {
    if (j % 5 !== 0) continue;
    const y = ORIGIN.y + j * pxPerFt;
    const labelTxt = `${j}'`;
    drawBadge(labelTxt, 20, y);
    drawBadge(labelTxt, W - 20, y);
  }

  ctx.restore();
}

function drawCursorOverlay() {
  if (!currentUser || !ctx || !canvas) return;
  const p = toPx(cursorPt.x, cursorPt.y);

  if (cursorDelta.dist > 0.01) {
    const a = toPx(cursorAnchor.x, cursorAnchor.y);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#0d47a1";
    ctx.lineWidth = 1.5;
    lineBetween(a, p);
    label((a.x + p.x) / 2, (a.y + p.y) / 2 - 10, `Δ ${fmtExact(cursorDelta.dist)}`);
    ctx.restore();
  }

  if (cursorStartPt) {
    const s = toPx(cursorStartPt.x, cursorStartPt.y);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#146c50";
    ctx.lineWidth = 2;
    lineBetween(s, p);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#146c50";
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = cursorEnabled ? (COLORS[currentTool] || "#d32f2f") : "#64748b";
  ctx.lineWidth = 1.8;
  lineBetween({ x: p.x - 16, y: p.y }, { x: p.x + 16, y: p.y });
  lineBetween({ x: p.x, y: p.y - 16 }, { x: p.x, y: p.y + 16 });
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
  ctx.stroke();

  label(p.x + 54, p.y - 14, `⊕ (${fmt(cursorPt.x)}, ${fmt(cursorPt.y)})`);
  ctx.restore();
}

function redraw() {
  if (!ctx || !canvas) return;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);
  ctx.lineWidth = 1;
  for (let i = 0; ORIGIN.x + i * pxPerFt < W; i++) {
    const x = ORIGIN.x + i * pxPerFt;
    ctx.strokeStyle = i % 5 === 0 ? "#c4c4c4" : "#ececec";
    lineBetween({ x, y: 0 }, { x, y: H });
  }
  for (let j = 0; ORIGIN.y + j * pxPerFt < H; j++) {
    const y = ORIGIN.y + j * pxPerFt;
    ctx.strokeStyle = j % 5 === 0 ? "#c4c4c4" : "#ececec";
    lineBetween({ x: 0, y }, { x: W, y });
  }
  drawPhoto();
  openingsLast(drawings).forEach((it) => drawItem(it, false));
  if (dimsOn && !viewOnly) drawDimensions(drawings.filter((d) => onFloor(d)));
  drawGridLabels(W, H);

  if (cornerLock) {
    const pt = hoverPt || applyCornerLock({ x: 0, y: 0 });
    const px = toPx(pt.x, pt.y);
    ctx.save();
    ctx.strokeStyle = "#d32f2f";
    ctx.lineWidth = 1.5;
    lineBetween({ x: px.x - 14, y: px.y }, { x: px.x + 14, y: px.y });
    lineBetween({ x: px.x, y: px.y - 14 }, { x: px.x, y: px.y + 14 });
    ctx.beginPath();
    ctx.arc(px.x, px.y, 5, 0, Math.PI * 2);
    ctx.stroke();
    label(px.x + 36, px.y - 10, `(${fmt(pt.x)}, ${fmt(pt.y)})`);
    ctx.restore();
  }

  drawCursorOverlay();
}

function commitItem(item) {
  if (floorCount() > 1) {
    item.fl = floorNow;
    item.floors = floorCount();
  }
  undoStack.push([...drawings]);
  drawings.push(item);
  redraw();
  updateSummary();
  showMessage(`${tr(currentTool)} (${fmt(cursorPt.x)}, ${fmt(cursorPt.y)}) वर ठेवले.`);
}

function placeAtCursor() {
  if (!currentUser) return showMessage("आधी लॉगिन करा.", true);
  const tool = currentTool;
  const isLineTool = ["wall", "beam", "foundation", "door", "window"].includes(tool);

  if (isLineTool) {
    if (!cursorStartPt) {
      cursorStartPt = { ...cursorPt };
      redraw();
      showMessage(`सुरुवात सेट (${fmt(cursorPt.x)}, ${fmt(cursorPt.y)}). आता शेवटच्या जागी कर्सर नेऊन 'ठेवा' दाबा.`);
      return;
    }
    const item = buildItem(cursorStartPt, cursorPt);
    cursorStartPt = null;
    if (!item) return showMessage("अंतर खूप कमी आहे.", true);
    commitItem(item);
    return;
  }

  const item = buildItem(cursorPt, cursorPt);
  if (!item) return;
  commitItem(item);
}

function setupManualDimsBar() {
  const holder = document.querySelector(".canvas-container");
  if (!holder || $("manual-dims-bar")) return;

  const bar = document.createElement("div");
  bar.id = "manual-dims-bar";
  bar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;padding:6px;background:#f4f8f6;border:1px solid #cbd5e1;border-radius:8px;font-size:12px";
  bar.innerHTML = `
    <label>X <input id="man-x" type="number" step="0.25" value="0" style="width:64px"></label>
    <label>Y <input id="man-y" type="number" step="0.25" value="0" style="width:64px"></label>
    <label>लांबी <input id="man-len" type="number" step="0.25" value="10" style="width:68px"></label>
    <label>रुंदी <input id="man-wid" type="number" step="0.25" value="8" style="width:68px"></label>
    <label>कोन° <input id="man-ang" type="number" step="1" value="0" style="width:60px"></label>
    <label>जाडी" <input id="man-thick" type="number" step="0.5" value="6" style="width:58px"></label>
    <label>B" <input id="man-col2" type="number" step="0.5" value="12" style="width:58px"></label>
    <button type="button" id="man-place" style="background:#146c50;color:#fff;font-weight:700">मापावर ठेवा</button>
  `;
  holder.before(bar);

  $("man-place").onclick = () => {
    if (!currentUser) return showMessage("आधी लॉगिन करा.", true);
    const item = buildManualItemFromInputs();
    if (!item) return;
    commitItem(item);
  };
}

function applyMousePadLayout(wrap) {
  if (!wrap) return;
  if (!currentUser) {
    wrap.hidden = true;
    wrap.style.display = "none";
    return;
  }
  const target = document.fullscreenElement || document.body;
  if (wrap.parentElement !== target) target.appendChild(wrap);
  wrap.hidden = false;
  wrap.style.position = "fixed";
  wrap.style.left = padSide === "left" ? "12px" : "auto";
  wrap.style.right = padSide === "right" ? "12px" : "auto";
  wrap.style.bottom = "12px";
  wrap.style.top = "auto";
  wrap.style.zIndex = "2147483647";
  wrap.style.display = "flex";
  wrap.style.pointerEvents = "auto";
  const body = wrap.querySelector("#pad-body");
  if (body) body.hidden = !cursorPadOn;
}

function ensureMousePad() {
  if (!currentUser) {
    removeMousePad();
    return;
  }
  const wrap = $("mouse-pad-widget");
  if (!wrap) {
    setupCornerMousePad();
    return;
  }
  applyMousePadLayout(wrap);
}

function setupCornerMousePad() {
  removeMousePad();
  if (!currentUser) return;

  const wrap = document.createElement("div");
  wrap.id = "mouse-pad-widget";
  wrap.style.cssText = [
    "position:fixed",
    padSide === "left" ? "left:12px" : "right:12px",
    "bottom:12px",
    "z-index:2147483647",
    "background:rgba(255,255,255,0.96)",
    "border:1.5px solid #146c50",
    "border-radius:14px",
    "padding:8px",
    "box-shadow:0 6px 18px rgba(0,0,0,0.18)",
    "display:flex",
    "flex-direction:column",
    "align-items:center",
    "gap:6px",
    "user-select:none",
    "touch-action:none",
    "max-width:170px"
  ].join(";");

  wrap.innerHTML = `
    <div style="display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#146c50;width:100%;justify-content:space-between">
      <span id="cursor-coords">⊕ 0', 0'</span>
      <div style="display:flex;gap:3px">
        <button type="button" id="pad-side" style="padding:2px 5px;font-size:10px">↔</button>
        <button type="button" id="pad-toggle" style="padding:2px 6px;font-size:10px">−</button>
      </div>
    </div>
    <div id="pad-delta" style="font-size:10px;color:#0d47a1;font-weight:700;text-align:center">Δ 0'0" (0")</div>
    <div id="pad-body" style="display:flex;flex-direction:column;align-items:center;gap:6px">
      <div style="display:flex;gap:4px">
        <button type="button" id="pad-lock" style="padding:2px 8px;font-size:10px;background:#146c50;color:#fff;border-radius:6px">कर्सर: चालू</button>
        <button type="button" id="pad-inch" style="padding:2px 7px;font-size:10px;background:#0d47a1;color:#fff;border-radius:6px">Inch: 3"</button>
      </div>
      <div id="trackpad" style="width:124px;height:124px;border-radius:50%;background:radial-gradient(circle,#eef6f2 0%,#d7ece3 100%);border:2px solid #146c50;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:#1b3a30;text-align:center">
        🖱️ गोल माउस<br>बोट फिरवा
      </div>
      <div style="display:flex;gap:4px;font-size:11px">
        <button type="button" id="pad-reset-delta">0-Δ</button>
        <button type="button" id="pad-place" style="background:#146c50;color:#fff;font-weight:700">ठेवा</button>
        <button type="button" id="pad-cancel">✕</button>
      </div>
    </div>
  `;
  applyMousePadLayout(wrap);

  const syncInputs = () => {
    if ($("cursor-coords")) $("cursor-coords").textContent = `⊕ ${fmt(cursorPt.x)}, ${fmt(cursorPt.y)}`;
    if ($("pad-delta")) {
      $("pad-delta").textContent = `Δ ${fmtExact(cursorDelta.dist)} | X:${fmtExact(cursorDelta.dx)} Y:${fmtExact(cursorDelta.dy)}`;
    }
    if ($("man-x")) $("man-x").value = cursorPt.x;
    if ($("man-y")) $("man-y").value = cursorPt.y;
    if ($("pin-x")) $("pin-x").value = cursorPt.x;
    if ($("pin-y")) $("pin-y").value = cursorPt.y;
  };

  const pad = $("trackpad");
  let dragging = false;
  let last = null;

  pad.addEventListener("pointerdown", (e) => {
    if (!cursorEnabled) return;
    dragging = true;
    cursorAnchor = { ...cursorPt };
    cursorDelta = { dx: 0, dy: 0, dist: 0 };
    last = { x: e.clientX, y: e.clientY };
    pad.setPointerCapture(e.pointerId);
    syncInputs();
    redraw();
  });

  pad.addEventListener("pointermove", (e) => {
    if (!cursorEnabled || !dragging || !last) return;
    const dx = (e.clientX - last.x) / (pxPerFt * 0.65);
    const dy = (e.clientY - last.y) / (pxPerFt * 0.65);
    last = { x: e.clientX, y: e.clientY };
    cursorPt = {
      x: Math.max(0, snap(cursorPt.x + dx)),
      y: Math.max(0, snap(cursorPt.y + dy))
    };
    const ddx = cursorPt.x - cursorAnchor.x;
    const ddy = cursorPt.y - cursorAnchor.y;
    cursorDelta = { dx: ddx, dy: ddy, dist: Math.hypot(ddx, ddy) };
    syncInputs();
    redraw();
  });

  const stopPad = () => { dragging = false; last = null; };
  pad.addEventListener("pointerup", stopPad);
  pad.addEventListener("pointercancel", stopPad);

  $("pad-lock").onclick = () => {
    cursorEnabled = !cursorEnabled;
    $("pad-lock").textContent = cursorEnabled ? "कर्सर: चालू" : "कर्सर: बंद";
    $("pad-lock").style.background = cursorEnabled ? "#146c50" : "#64748b";
    pad.style.opacity = cursorEnabled ? "1" : "0.55";
    redraw();
  };

  $("pad-inch").onclick = () => {
    const modes = [
      [1 / 12, '1"'],
      [0.25, '3"'],
      [0.5, '6"'],
      [1, "1'"],
      [0, "Off"]
    ];
    const idx = modes.findIndex(([v]) => Math.abs(v - inchSnapFt) < 0.001);
    const next = modes[(idx + 1) % modes.length];
    inchSnapFt = next[0];
    $("pad-inch").textContent = `Inch: ${next[1]}`;
    showMessage(`Inch स्नॅप: ${next[1]}`);
  };

  $("pad-reset-delta").onclick = () => {
    cursorAnchor = { ...cursorPt };
    cursorDelta = { dx: 0, dy: 0, dist: 0 };
    syncInputs();
    redraw();
  };

  $("pad-side").onclick = () => {
    padSide = padSide === "right" ? "left" : "right";
    applyMousePadLayout(wrap);
  };

  $("pad-place").onclick = () => {
    if (!cursorEnabled) return showMessage("कर्सर बंद आहे; आधी 'कर्सर: चालू' करा.", true);
    placeAtCursor();
  };

  $("pad-cancel").onclick = () => {
    cursorStartPt = null;
    redraw();
    showMessage("सुरुवातीचा पॉईंट रद्द केला.");
  };

  $("pad-toggle").onclick = () => {
    cursorPadOn = !cursorPadOn;
    $("pad-body").hidden = !cursorPadOn;
    $("pad-toggle").textContent = cursorPadOn ? "−" : "+";
  };

  syncInputs();
}

function fillSizes() {
  const s = $("size-select");
  if (!s) return;
  const cfg = TOOL_SIZES[currentTool];
  if (!cfg) { s.hidden = true; return; }
  s.hidden = false;
  s.innerHTML = cfg.opts.map((o, i) => `<option value="${i}">${cfg.label}: ${o[1]}</option>`).join("");
  s.value = String(cfg.def);
}

function chooseTool(tool) {
  currentTool = tool;
  document.querySelectorAll(".tool-button").forEach((b) => b.classList.remove("active"));
  $(`draw-${tool}`)?.classList.add("active");
  fillSizes();
  redraw();
}

function undoDrawing() {
  if (!undoStack.length) return;
  drawings = undoStack.pop();
  redraw();
  updateSummary();
}

function updateSummary() {
  renderSizeList();
  const el = $("plan-summary");
  if (!el) return;
  const list = (t) => drawings.filter((d) => d.tool === t);
  const total = (t) => list(t).reduce((s, d) => s + Math.hypot(d.x2 - d.x1, d.y2 - d.y1), 0);
  el.textContent = `भिंत: ${fmt(total("wall"))} | कॉलम: ${list("column").length} | बीम: ${fmt(total("beam"))} | फुटिंग: ${list("footing").length} | फाउंडेशन: ${fmt(total("foundation"))}`;
}

function planDrawings(pd) {
  return pd?.v === PLAN_VERSION && Array.isArray(pd.drawings) ? pd.drawings : [];
}

function setDrawings(list) {
  drawings = list;
  undoStack = [];
  if (canvas && list.length) {
    let mx = 1;
    let my = 1;
    list.forEach((d) => {
      mx = Math.max(mx, d.x1, d.x2);
      my = Math.max(my, d.y1, d.y2);
    });
    pxPerFt = Math.max(6, Math.min(40, (canvas.clientWidth - 60) / mx, (canvas.clientHeight - 60) / my));
  }
  redraw();
  updateSummary();
}

function injectDrawingTools() {
  if (!canvas || $("size-select")) return;
  canvas.style.touchAction = "none";
  const holder = canvas.closest(".canvas-container") || canvas.parentElement;
  const toolRow = $("draw-room")?.parentElement;
  [["column", "कॉलम"], ["beam", "बीम"], ["footing", "फुटिंग"], ["foundation", "फाउंडेशन"], ...EXTRA_TOOLS].forEach(([tool, name]) => {
    if ($(`draw-${tool}`)) return;
    const b = document.createElement("button");
    b.type = "button";
    b.id = `draw-${tool}`;
    b.className = "tool-button";
    b.textContent = name;
    b.onclick = () => chooseTool(tool);
    toolRow?.appendChild(b);
  });
  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin:8px 0";
  bar.innerHTML = `<select id="size-select"></select>
    <input id="exact-length" type="number" min="0" step="0.25" inputmode="decimal" placeholder="अचूक लांबी / ऑफसेट (फूट)">
    <button type="button" id="ortho-btn">कोन: ऑटो</button>
    <input id="angle-input" type="number" step="1" inputmode="numeric" placeholder="कोन (अंश)">
    <button type="button" id="zoom-out">−</button><button type="button" id="zoom-in">＋</button>`;
  holder.before(bar);

  const lockBar = document.createElement("div");
  lockBar.id = "corner-lock-bar";
  lockBar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;font-size:12px";
  lockBar.innerHTML = `
    <button type="button" id="toggle-corner-lock">🎯 लॉक: बंद</button>
    <input id="pin-x" type="number" step="0.25" placeholder="X (फूट)" style="width:76px">
    <input id="pin-y" type="number" step="0.25" placeholder="Y (फूट)" style="width:76px">
    <button type="button" id="place-at-pin">ठेवा</button>`;
  holder.before(lockBar);

  $("toggle-corner-lock").onclick = () => {
    cornerLock = !cornerLock;
    $("toggle-corner-lock").textContent = cornerLock ? "🎯 लॉक: चालू" : "🎯 लॉक: बंद";
    redraw();
  };

  $("place-at-pin").onclick = () => {
    const x = snap(Number($("pin-x").value) || 0);
    const y = snap(Number($("pin-y").value) || 0);
    const item = buildItem({ x, y }, { x, y });
    if (!item) return;
    if (floorCount() > 1) { item.fl = floorNow; item.floors = floorCount(); }
    undoStack.push([...drawings]);
    drawings.push(item);
    redraw();
    updateSummary();
  };

  canvas.addEventListener("pointermove", (e) => {
    if (!cornerLock) return;
    const r = canvas.getBoundingClientRect();
    hoverPt = {
      x: snap((e.clientX - r.left - ORIGIN.x) / pxPerFt),
      y: snap((e.clientY - r.top - ORIGIN.y) / pxPerFt)
    };
    redraw();
  });

  Object.entries(EDIT_TOOLS).forEach(([tool, name]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = `draw-${tool}`;
    b.className = "tool-button";
    b.textContent = name;
    b.onclick = () => chooseTool(tool);
    toolRow?.appendChild(b);
  });
  Object.keys(COLORS).forEach((t) => {
    const b = $(`draw-${t}`);
    if (b) {
      b.style.borderLeft = `6px solid ${COLORS[t]}`;
      b.style.borderBottom = `4px solid ${COLORS[t]}`;
      b.style.background = `${COLORS[t]}18`;
    }
  });
  const summary = document.createElement("p");
  summary.id = "plan-summary";
  holder.after(summary);
  $("ortho-btn").onclick = () => {
    autoAngle = !autoAngle;
    $("ortho-btn").textContent = `कोन: ${autoAngle ? "ऑटो" : "मॅन्युअल"}`;
  };
  $("zoom-in").onclick = () => { pxPerFt = Math.min(200, pxPerFt * 1.5); redraw(); };
  $("zoom-out").onclick = () => { pxPerFt = Math.max(5, pxPerFt / 1.25); redraw(); };
  fillSizes();
  updateSummary();
  setupManualDimsBar();
  if (currentUser) setupCornerMousePad();
  else removeMousePad();
}

function circleCross(p, r, q, t) {
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  if (!d || d > r + t || d < Math.abs(r - t)) return [];
  const a = (r * r - t * t + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r * r - a * a));
  const ux = (q.x - p.x) / d;
  const uy = (q.y - p.y) / d;
  return [1, -1].map((k) => ({ x: p.x + a * ux - k * h * uy, y: p.y + a * uy + k * h * ux }));
}

function plotPoints(front, back, left, right, diag) {
  const A = { x: 0, y: 0 };
  const B = { x: front, y: 0 };
  let C;
  let D;
  if (diag) {
    C = circleCross(A, diag, B, right).find((p) => p.y > 0);
    D = C && circleCross(A, left, C, back).find((p) => C.x * p.y - C.y * p.x > 0);
  } else {
    D = { x: 0, y: left };
    C = circleCross(D, back, B, right).sort((p, q) => q.x + q.y - p.x - p.y)[0];
  }
  if (!C || !D) return null;
  const min = Math.min(0, C.x, D.x);
  return [A, B, C, D].map((p) => ({ x: p.x - min, y: p.y }));
}

function createPlot() {
  if (!currentUser) {
    showMessage("नकाशा तयार करण्यासाठी आधी लॉगिन करा.", true);
    return;
  }
  const front = Number($("plot-front")?.value);
  const back = Number($("plot-back")?.value);
  const left = Number($("plot-left")?.value);
  const right = Number($("plot-right")?.value);
  if (![front, back, left, right].every((v) => v > 0)) {
    showMessage("प्लॉटची चारही मापे योग्य भरा.", true);
    return;
  }
  if (!canvas || !ctx) setupCanvas();

  const P = plotPoints(front, back, left, right, Number($("plot-diagonal")?.value) || 0);
  if (!P) {
    showMessage("ही मापे जुळत नाहीत. बाजू आणि कर्ण पुन्हा तपासा.", true);
    alert("ही मापे जुळत नाहीत. बाजू आणि कर्ण पुन्हा तपासा.");
    return;
  }
  const names = [fmt(front), fmt(right), fmt(back), fmt(left)];
  undoStack.push([...drawings]);
  drawings = P.map((p, i) => {
    const q = P[(i + 1) % 4];
    return { tool: "plot", x1: p.x, y1: p.y, x2: q.x, y2: q.y, size: 0, text: names[i] };
  });
  redraw();
  updateSummary();
  ensureMousePad();
  setTimeout(ensureMousePad, 160);
  showMessage("प्लॉटचा आराखडा तयार झाला. मापे फुटांत आहेत.");
}

async function savePlan() {
  if (!currentUser) {
    showMessage("आधी लॉगिन करा.", true);
    return;
  }

  const typedTitle = prompt("नकाशाचे नाव (ऐच्छिक):", "")?.trim();
  const plan_data = { v: PLAN_VERSION, drawings };
  const updated_at = new Date().toISOString();

  const payload = currentProjectId
    ? { plan_data, updated_at, ...(typedTitle ? { title: typedTitle } : {}) }
    : {
        user_id: currentUser.id,
        title: typedTitle || `नकाशा ${new Date().toLocaleTimeString("mr-IN")}`,
        plan_data
      };

  const query = currentProjectId
    ? supabase.from("projects").update(payload).eq("id", currentProjectId)
    : supabase.from("projects").insert(payload);

  const { data, error } = await query.select("id, title").single();

  if (error) {
    showMessage(error.message, true);
    return;
  }

  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });

  currentProjectId = data.id;
  localStorage.removeItem("ehp-skip-autoload");
  showMessage(`नकाशा जतन झाला: ${data.title || data.id.slice(0, 6)} (एकूण: ${count ?? "?"})`);
  refreshMaps();
}

async function loadPlan() {
  if (!currentUser) return;
  if (localStorage.getItem("ehp-skip-autoload") === "1") return;

  const { data, error } = await supabase
    .from("projects")
    .select("id, plan_data")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    showMessage("जतन केलेला नकाशा उघडता आला नाही.", true);
    return;
  }

  if (data) {
    currentProjectId = data.id;
    setDrawings(planDrawings(data.plan_data));
    redraw();
  }
}

async function api(path, body = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("आधी लॉगिन करा.");

  const r = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`
    },
    body: JSON.stringify(body)
  });

  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "त्रुटी आली.");
  return j;
}

async function sendOtp() {
  const phone = $("phone-input").value.trim();
  const { error } = await supabase.auth.signInWithOtp({ phone });
  showMessage(error ? error.message : "OTP पाठवला आहे.", !!error);
}

async function verifyOtp() {
  const phone = $("phone-input").value.trim();
  const token = $("otp-input").value.trim();
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
  if (error) return showMessage(error.message, true);
  currentUser = data.user;
  updateUserScreen();
}

async function refreshMaps() {
  const select = $("maps-select");
  if (!select) return;

  const { data } = await supabase
    .from("projects")
    .select("id, title, updated_at")
    .order("updated_at", { ascending: false });

  select.innerHTML = "";
  (data || []).forEach((p, i) => {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = `${p.title || "नकाशा"} ${i + 1} – ${new Date(p.updated_at).toLocaleDateString()}`;
    select.appendChild(o);
  });

  const { data: c } = await supabase
    .from("download_credits")
    .select("credits")
    .maybeSingle();
  $("credits-label").textContent = `डाउनलोड शिल्लक: ${c?.credits ?? 0}`;

  loadAdminPanel();
}

async function openSelectedMap() {
  const id = $("maps-select").value;
  if (!id) return;

  const { data, error } = await supabase
    .from("projects")
    .select("id, title, plan_data")
    .eq("id", id)
    .single();
  if (error) return showMessage(error.message, true);

  currentProjectId = data.id;
  localStorage.removeItem("ehp-skip-autoload");
  setDrawings(planDrawings(data.plan_data));
  redraw();
  showMessage(`नकाशा उघडला: ${data.title || data.id.slice(0, 6)}`);
}

async function downloadPng() {
  if (!currentProjectId) return showMessage("आधी नकाशा जतन करा.", true);

  try {
    const r = await api("/api/download", { projectId: currentProjectId });
    setDrawings(planDrawings(r.plan));
    redraw();
    canvas.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "house-plan.png";
      a.click();
    });
    showMessage(`डाउनलोड झाला. शिल्लक: ${r.creditsLeft}`);
    refreshMaps();
  } catch (e) {
    showMessage(e.message, true);
  }
}

function box(id) {
  let el = $(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    $("user-card").appendChild(el);
  }
  return el;
}

async function buyCredits() {
  try {
    const q = await api("/api/qr");
    const realUpiId = "9975401708@kotakbank";
    const refCode = `EHP${Date.now().toString().slice(-6)}`;
    const displayAlias = `${refCode.toLowerCase()}@kotakbank`;
    lastPaymentMeta = { refCode, displayAlias };
    const amt = (q.amount / 100).toFixed(2);
    const qrSrc = `${q.url}${q.url.includes("?") ? "&" : "?"}v=${Date.now()}`;
    const upiUrl = `upi://pay?pa=${encodeURIComponent(realUpiId)}&pn=${encodeURIComponent("Easy House Planner")}&am=${amt}&cu=INR`;

    box("pay-box").innerHTML = `
      <p>₹${amt} भरा (${q.credits} डाउनलोड). पैसे भरल्यावर १२ अंकी UTR / Ref No. टाका.</p>
      <p style="font-size:12px;color:#334740;margin:4px 0">ऑर्डर कोड: <b>${refCode}</b> | डिस्प्ले UPI: <b>${displayAlias}</b> (पेमेंट थेट तुमच्या Kotak खात्यावर)</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">
        <a href="${upiUrl}" style="padding:8px 12px;background:#146c50;color:#fff;border-radius:6px;text-decoration:none">📲 UPI अ‍ॅप उघडा</a>
        <button type="button" id="copy-upi">UPI ID कॉपी</button>
        <button type="button" id="share-qr">QR शेअर करा</button>
      </div>
      <img id="qr-img" src="${qrSrc}" alt="UPI QR" style="max-width:260px;width:100%;border-radius:10px;border:1px solid #ccc">
      <input id="utr-input" placeholder="UTR (१२ अंक)" inputmode="numeric" maxlength="12">
      <button id="submit-utr" type="button">UTR सादर करा</button>`;

    const adminEl = $("admin-box");
    if (adminEl) $("user-card")?.appendChild(adminEl);

    $("copy-upi").onclick = async () => {
      try {
        await navigator.clipboard.writeText(realUpiId);
        showMessage(`UPI ID कॉपी झाला (${refCode}).`);
      } catch {
        prompt("हा UPI ID कॉपी करा:", realUpiId);
      }
    };

    $("share-qr").onclick = async () => {
      try {
        const res = await fetch(qrSrc);
        const blob = await res.blob();
        const file = new File([blob], "upi-qr.png", { type: blob.type || "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: `UPI QR (${refCode})` });
          return;
        }
      } catch {}
      window.open(qrSrc, "_blank", "noopener");
    };

    $("submit-utr").onclick = submitUtr;
  } catch (e) {
    showMessage(e.message, true);
  }
}

async function submitUtr() {
  try {
    const utr = $("utr-input")?.value?.trim() || "";
    if (!utr) return showMessage("कृपया १२ अंकी UTR टाका.", true);
    await api("/api/submit-utr", {
      utr,
      refCode: lastPaymentMeta?.refCode || "",
      displayAlias: lastPaymentMeta?.displayAlias || ""
    });
    box("pay-box").textContent = "UTR मिळाला. मंजुरी झाल्यावर डाउनलोड मिळतील.";
    loadAdminPanel();
  } catch (e) {
    showMessage(e.message, true);
  }
}

async function loadAdminPanel() {
  try {
    const { items } = await api("/api/admin-payments", { action: "list" });
    const el = box("admin-box");
    el.innerHTML = `<h4>प्रलंबित पेमेंट (${items.length})</h4>`;
    items.forEach((p) => {
      const row = document.createElement("div");
      const refTxt = p.ref_code ? ` [${p.ref_code}]` : "";
      row.textContent = `UTR ${p.utr}${refTxt} – ₹${p.amount_paise / 100} `;
      ["approve", "reject"].forEach((action) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = action === "approve" ? "मंजूर" : "नाकारा";
        b.onclick = async () => {
          await api("/api/admin-payments", { action, id: p.id });
          loadAdminPanel();
          refreshMaps();
        };
        row.appendChild(b);
      });
      el.appendChild(row);
    });
  } catch {
    const old = $("admin-box");
    if (old) old.innerHTML = "";
  }
}

function injectExtras() {
  const auth = $("auth-card");
  const user = $("user-card");
  if (!auth || !user || $("maps-select")) return;

  auth.insertAdjacentHTML(
    "beforeend",
    `<div><input id="phone-input" placeholder="+91 मोबाइल नंबर" inputmode="tel">
     <button id="send-otp" type="button">OTP पाठवा</button>
     <input id="otp-input" placeholder="OTP" inputmode="numeric">
     <button id="verify-otp" type="button">OTP तपासा</button></div>`
  );

  user.insertAdjacentHTML(
    "beforeend",
    `<div><select id="maps-select"></select>
     <button id="open-map" type="button">नकाशा उघडा</button>
     <p id="credits-label"></p>
     <button id="buy-credits" type="button">डाउनलोड खरेदी करा</button>
     <button id="download-png" type="button">नकाशा डाउनलोड करा</button></div>`
  );

  $("send-otp").onclick = sendOtp;
  $("verify-otp").onclick = verifyOtp;
  $("open-map").onclick = openSelectedMap;
  $("buy-credits").onclick = buyCredits;
  $("download-png").onclick = downloadPng;

  const newMapButton = document.createElement("button");
  newMapButton.type = "button";
  newMapButton.textContent = "नवीन नकाशा";
  newMapButton.onclick = () => {
    currentProjectId = null;
    localStorage.setItem("ehp-skip-autoload", "1");
    drawings = [];
    undoStack = [];
    redraw();
    showMessage("नवीन रिकामा नकाशा तयार. जतन केल्यावर तो वेगळा नकाशा म्हणून साठेल.");
  };
  $("open-map").after(newMapButton);
  injectDrawingTools();
}

function setupEvents() {
  $("signup-form")?.addEventListener("submit", signUp);
  $("login-form")?.addEventListener("submit", login);
  $("logout")?.addEventListener("click", logout);
  $("forgot-password")?.addEventListener("click", resetPassword);
  $("show-login")?.addEventListener("click", () => showAuthTab("login"));
  $("show-signup")?.addEventListener("click", () => showAuthTab("signup"));
  $("language-select")?.addEventListener("change", applyLanguage);
  $("create-plot")?.addEventListener("click", createPlot);
  $("save-plan")?.addEventListener("click", savePlan);
  $("undo-drawing")?.addEventListener("click", undoDrawing);
  $("draw-wall")?.addEventListener("click", () => chooseTool("wall"));
  $("draw-door")?.addEventListener("click", () => chooseTool("door"));
  $("draw-window")?.addEventListener("click", () => chooseTool("window"));
  $("draw-room")?.addEventListener("click", () => chooseTool("room"));
  window.addEventListener("resize", resizeCanvas);
}

async function startApp() {
  setupEvents();
  applyLanguage();
  setupCanvas();
  injectExtras();

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    showMessage(error.message, true);
    return;
  }

  currentUser = data.session?.user || null;
  updateUserScreen();
  if (currentUser) loadPlan();

  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    updateUserScreen();
    if (currentUser) loadPlan();
    else {
      currentProjectId = null;
      drawings = [];
      redraw();
    }
  });
}

startApp();

// ===== पूर्ण स्क्रीन + उभा/आडवा =====
function setupFullscreen() {
  const holder = document.querySelector(".canvas-container");
  const card = holder?.parentElement;
  if (!card || document.getElementById("fs-btn")) return;

  const row = document.createElement("div");
  row.className = "fs-row";
  row.innerHTML = `<button type="button" id="fs-btn">⛶ पूर्ण स्क्रीन</button>
    <button type="button" id="rotate-btn" hidden>⟳ उभा / आडवा</button>`;
  holder.before(row);
  const fsBtn = row.querySelector("#fs-btn");
  const rotBtn = row.querySelector("#rotate-btn");

  const setFull = async (on) => {
    card.classList.toggle("fs-mode", on);
    document.body.classList.toggle("fs-lock", on);
    fsBtn.textContent = on ? "✕ बंद करा" : "⛶ पूर्ण स्क्रीन";
    rotBtn.hidden = !on;
    try {
      if (on) await document.documentElement.requestFullscreen?.();
      else {
        screen.orientation?.unlock?.();
        if (document.fullscreenElement) await document.exitFullscreen();
      }
    } catch (e) {}
    setTimeout(() => {
      resizeCanvas();
      if (currentUser) ensureMousePad();
      else removeMousePad();
    }, 100);
  };

  fsBtn.onclick = () => setFull(!card.classList.contains("fs-mode"));
  rotBtn.onclick = async () => {
    const next = screen.orientation?.type.startsWith("portrait") ? "landscape" : "portrait";
    try {
      await screen.orientation.lock(next);
    } catch (e) {
      alert("फोनचे Auto-rotate चालू करून फोन आडवा/उभा धरा.");
    }
  };
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && card.classList.contains("fs-mode")) setFull(false);
    setTimeout(() => {
      if (currentUser) ensureMousePad();
      else removeMousePad();
    }, 80);
  });
  new ResizeObserver(() => resizeCanvas()).observe(holder);
}
setupFullscreen();

// ===== व्यावसायिक प्रोफाइल =====
const ROLES = ["आर्किटेक्ट","इंजिनियर","इंटिरियर डिझायनर","सर्व्हेअर","वास्तु सल्लागार","कॉन्ट्रॅक्टर","गवंडी","मजूर","बिगारी","पाया खोदणारे","JCB मालक","सेंट्रिंग","स्टील फिटर","बोअरवेल","सुतार","फर्निचर","पेंटर","POP / सीलिंग","टाइल्स / ग्रॅनाइट","वेल्डर / फॅब्रिकेटर","काच / अॅल्युमिनियम","वॉटरप्रूफिंग","इलेक्ट्रिशियन","प्लंबर","सोलर","CCTV","AC","लिफ्ट","पेस्ट कंट्रोल","साफसफाई","दुकानदार","सिमेंट / स्टील दुकान","वीट / वाळू / खडी","हार्डवेअर","सॅनिटरी","इलेक्ट्रिकल दुकान","रंग दुकान","पाणी टँकर","मालवाहतूक","सर्व्हिस","इतर काम"];
function setupDirectory() {
  const planner = $("planner");
  if (!planner || $("dir-card")) return;
  const opts = ROLES.map((r) => `<option value="${r}">${r}</option>`).join("");
  const card = document.createElement("div");
  card.id = "dir-card";
  card.className = "card";
  card.innerHTML = `<h2>माझे व्यावसायिक प्रोफाइल</h2>
    <form id="dir-form" style="display:grid;gap:8px">
      <select name="role">${opts}</select>
      <input name="name" placeholder="नाव / दुकानाचे नाव" required minlength="2" maxlength="80">
      <input name="city" placeholder="गाव / शहर" required maxlength="60">
      <input name="phone" type="tel" placeholder="१० अंकी मोबाईल" required pattern="[0-9]{10}">
      <textarea name="about" placeholder="कामाची माहिती" maxlength="300"></textarea>
      <label><input type="checkbox" name="is_public"> माझे नाव, गाव, माहिती व मोबाईल इतर लॉगिन युजर्सना दाखवा</label>
      <button type="submit">प्रोफाइल जतन करा</button>
    </form>
    <p id="dir-status"></p>
    <button type="button" id="dir-wa" hidden>WhatsApp वर कोड पाठवा</button>
    <h2>शोधा</h2>
    <select id="dir-role">${opts}</select>
    <button type="button" id="dir-search">शोधा</button>
    <div id="dir-list" data-noi18n></div>`;
  planner.appendChild(card);
  const form = card.querySelector("#dir-form");

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const f = new FormData(form);
    const row = Object.fromEntries(["role", "name", "city", "phone", "about"].map((k) => [k, f.get(k).trim()]));
    const { error } = await supabase.from("directory").upsert({
      ...row, user_id: currentUser.id, is_public: f.has("is_public"), updated_at: new Date().toISOString()
    });
    showMessage(error ? error.message : "प्रोफाइल जतन झाले.", !!error);
    if (!error) alert("प्रोफाइल जतन झाले.");
    else alert(error.message);
    if (!error) form.dispatchEvent(new Event("saved"));
  };

  card.querySelector("#dir-search").onclick = async () => {
    const list = card.querySelector("#dir-list");
    const { data, error } = await supabase.from("directory").select("name,city,phone,about")
      .eq("role", card.querySelector("#dir-role").value).eq("is_public", true).limit(50);
    list.textContent = error ? error.message : data?.length ? "" : "कोणी सापडले नाही.";
    (data || []).forEach((p) => {
      const item = document.createElement("p");
      item.textContent = `${p.name} (${p.city}) ${p.about || ""} `;
      const call = document.createElement("a");
      call.href = `tel:${p.phone}`;
      call.textContent = p.phone;
      item.appendChild(call);
      list.appendChild(item);
    });
  };

  const state = card.querySelector("#dir-status");
  const wa = card.querySelector("#dir-wa");
  const showStatus = (d) => {
    const text = { pending: "⏳ प्रतीक्षेत", approved: "✔ Verified", rejected: "✖ नाकारले" }[d?.status];
    state.textContent = text ? tr(text) + (d.reject_reason ? `: ${d.reject_reason}` : "") : "";
    wa.hidden = d?.status !== "pending";
    wa.onclick = () => openWhatsApp(`EHP verification ${d.verify_code}`);
  };
  form.addEventListener("saved", async () => {
    const { data } = await supabase.from("directory").select("*").eq("user_id", currentUser.id).maybeSingle();
    showStatus(data);
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    form.reset();
    showStatus(null);
    card.querySelector("#dir-list").textContent = "";
    if (!session) return;
    setTimeout(async () => {
      const { data } = await supabase.from("directory").select("*").eq("user_id", session.user.id).maybeSingle();
      if (!data) return;
      showStatus(data);
      ["role", "name", "city", "phone", "about"].forEach((k) => { form.elements[k].value = data[k] || ""; });
      form.elements.is_public.checked = data.is_public;
    }, 0);
  });

  const go = document.createElement("button");
  go.type = "button";
  go.textContent = "👤 प्रोफाइल";
  go.onclick = () => {
    if (document.querySelector(".fs-mode")) $("fs-btn").click();
    setTimeout(() => card.scrollIntoView({ behavior: "smooth" }), 150);
  };
  document.querySelector(".fs-row")?.appendChild(go);
}
setupDirectory();

// ===== बांधकाम: कामांची यादी आणि साहित्य अंदाज =====
const STAGES = {
  "पाया": ["खोदकाम", "PCC", "फुटिंग", "प्लिंथ बीम"],
  "ढाचा": ["कॉलम", "बीम", "स्लॅब", "जिना", "लिंटल", "छज्जा"],
  "भिंती": ["वीट/ब्लॉक काम", "प्लास्टर", "वॉटरप्रूफिंग"],
  "सेवा": ["प्लंबिंग", "इलेक्ट्रिकल", "ड्रेनेज", "सेप्टिक टँक", "पाण्याची टाकी"],
  "फिनिशिंग": ["फरशी", "दरवाजे-खिडक्या", "रंगकाम", "ग्रिल"]
};
const RATES = [["brick", "वीट (प्रति नग)"], ["cement", "सिमेंट (प्रति गोणी)"], ["sand", "वाळू (प्रति घनफूट)"], ["agg", "खडी (प्रति घनफूट)"], ["steel", "स्टील (प्रति kg)"], ["labour", "मजुरी (एकूण)"], ["other", "सेवा व फिनिशिंग (एकूण)"]];

function estimate(wallHt, colHt) {
  const M = 35.315;
  const times = (d) => (d.fl === undefined && d.tool !== "footing" ? floorCount() : 1);
  const sum = (tool, fn) => drawings.filter((d) => d.tool === tool)
    .reduce((t, d) => t + times(d) * fn(d, Math.hypot(d.x2 - d.x1, d.y2 - d.y1)), 0);
  const thick = drawings.find((d) => d.tool === "wall")?.size || 0.75;
  const openings = sum("door", (d, L) => L * 7) + sum("window", (d, L) => L * 4);
  const face = Math.max(0, sum("wall", (d, L) => L * wallHt) - openings);
  const brickwork = Math.max(0, sum("wall", (d, L) => L * wallHt * d.size) - openings * thick) / M;
  const concrete = (sum("column", (d) => (d.size[0] * d.size[1] / 144) * colHt)
    + sum("beam", (d, L) => (d.size[0] * d.size[1] / 144) * L)
    + sum("footing", (d) => d.size[0] * d.size[1] * 1)) / M;
  const plaster = (face * 2) / 10.764;
  return {
    brick: brickwork * 500,
    cement: brickwork * 1.26 + plaster * 0.092 + concrete * 8,
    sand: (brickwork * 0.27 + plaster * 0.0128 + concrete * 0.43) * M,
    agg: concrete * 0.85 * M,
    steel: concrete * 100
  };
}

function setupConstruction() {
  const planner = $("planner");
  if (!planner || $("work-card")) return;
  const card = document.createElement("div");
  card.id = "work-card";
  card.className = "card";
  card.innerHTML = `<h2>साहित्य आणि खर्च अंदाज</h2>
    <label>भिंतीची उंची (फूट) <input id="wall-ht" type="number" value="10" min="1"></label>
    <label>कॉलमची उंची (फूट) <input id="col-ht" type="number" value="10" min="1"></label>
    ${RATES.map(([k, n]) => `<label>${n} ₹ <input data-rate="${k}" type="number" min="0"></label>`).join("")}
    <button type="button" id="calc-btn">अंदाज काढा</button>
    <p id="calc-out" style="white-space:pre-line"></p>
    <h2>कामांची यादी</h2>
    ${Object.entries(STAGES).map(([g, list]) => `<h3>${g}</h3>${list.map((t) => `<label style="display:block"><input type="checkbox" data-stage="${t}"> ${t}</label>`).join("")}`).join("")}`;
  planner.appendChild(card);

  card.querySelector("#calc-btn").onclick = () => {
    const q = estimate(Number($("wall-ht").value) || 10, Number($("col-ht").value) || 10);
    const rate = (k) => Number(card.querySelector(`[data-rate="${k}"]`).value) || 0;
    const total = Object.keys(q).reduce((t, k) => t + Math.ceil(q[k]) * rate(k), rate("labour") + rate("other"));
    const n = (k) => Math.ceil(q[k]).toLocaleString("en-IN");
    card.querySelector("#calc-out").textContent = `${tr("विटा")}: ${n("brick")}\n${tr("सिमेंट")}: ${n("cement")} ${tr("गोणी")}\n${tr("वाळू")}: ${n("sand")} ft³\n${tr("खडी")}: ${n("agg")} ft³\n${tr("स्टील")}: ${n("steel")} kg\n${tr("एकूण खर्च")}: ₹${total.toLocaleString("en-IN")}\n${tr("ढोबळ अंदाज. स्लॅब, जिना, PCC धरलेले नाहीत.")}`;
  };

  let done = {};
  try { done = JSON.parse(localStorage.getItem("ehp-stages")) || {}; } catch (e) { done = {}; }
  card.querySelectorAll("[data-stage]").forEach((c) => {
    c.checked = !!done[c.dataset.stage];
    c.onchange = () => {
      done[c.dataset.stage] = c.checked;
      try { localStorage.setItem("ehp-stages", JSON.stringify(done)); } catch (e) {}
    };
  });

  const go = document.createElement("button");
  go.type = "button";
  go.textContent = "🧮 अंदाज";
  go.onclick = () => {
    if (document.querySelector(".fs-mode")) $("fs-btn").click();
    setTimeout(() => card.scrollIntoView({ behavior: "smooth" }), 150);
  };
  document.querySelector(".fs-row")?.appendChild(go);
}
setupConstruction();

// ===== कॅनवासवरील पट्टी =====
function setupSheets() {
  const holder = document.querySelector(".canvas-container");
  const card = holder?.parentElement;
  if (!card || $("app-nav")) return;
  card.querySelectorAll(".fs-row button:not(#fs-btn):not(#rotate-btn)").forEach((b) => b.remove());

  const sheets = {
    "📐 प्लॉट": document.querySelector("#planner > .card"),
    "👤 प्रोफाइल": $("dir-card"),
    "🧮 अंदाज": $("work-card"),
    "⚙️ खाते": $("user-card")
  };
  const nav = document.createElement("div");
  nav.id = "app-nav";
  card.prepend(nav);
  const button = (text) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    nav.appendChild(b);
    return b;
  };
  closeSheets = () => Object.values(sheets).forEach((el) => el?.classList.remove("sheet"));

  button("✏️ साधने").onclick = () => {
    closeSheets();
    card.classList.toggle("tools-open");
  };
  Object.entries(sheets).forEach(([name, el]) => {
    button(name).onclick = () => {
      const open = el?.classList.contains("sheet");
      closeSheets();
      card.classList.remove("tools-open");
      if (el && !open) {
        el.style.setProperty("--top", `${nav.getBoundingClientRect().bottom + 6}px`);
        el.classList.add("sheet");
      }
    };
  });
  card.addEventListener("click", (e) => {
    if (e.target.closest(".tool-button")) card.classList.remove("tools-open");
  });
  $("create-plot")?.addEventListener("click", () => {
    if (!drawings.some((d) => d.tool === "plot")) return;
    closeSheets();
    card.classList.remove("tools-open");
    if (!card.classList.contains("fs-mode")) $("fs-btn").click();
    setTimeout(() => {
      resizeCanvas();
      if (currentUser) ensureMousePad();
    }, 150);
  });
  $("fs-btn").addEventListener("click", () => {
    closeSheets();
    if (currentUser) ensureMousePad();
    else removeMousePad();
  });
  if (currentUser) ensureMousePad();
  else removeMousePad();
}
setupSheets();

(() => {
  const right = $("plot-right");
  if (!right || $("plot-diagonal")) return;
  const box = document.createElement("label");
  box.style.cssText = "display:block;margin:8px 0";
  box.innerHTML = `कर्ण: समोरचा डावा ते मागचा उजवा कोपरा (फूट)
    <input id="plot-diagonal" type="number" min="0.1" step="0.1" placeholder="उदा. 38">`;
  (right.closest(".measurement-grid") || right.parentElement).after(box);
})();

// ===== भाषा: नवीन मजकूर =====
const WORDS = Object.fromEntries(`भिंत|दीवार|Wall
दरवाजा|दरवाजा|Door
खिडकी|खिड़की|Window
खोली|कमरा|Room
हॉल|हॉल|Hall
लिव्हिंग रूम|लिविंग रूम|Living room
कॉलम|कॉलम|Column
बीम|बीम|Beam
फुटिंग|फुटिंग|Footing
फाउंडेशन|फाउंडेशन|Foundation
जिना|सीढ़ी|Stairs
बाथरूम|बाथरूम|Bath
टॉयलेट|टॉयलेट|Toilet
किचन|रसोई|Kitchen
देवघर|पूजा घर|Pooja
पार्किंग|पार्किंग|Parking
गार्डन|बगीचा|Garden
पूल|पूल|Pool
बाल्कनी|बालकनी|Balcony
टाकी|टंकी|Tank
सेप्टिक|सेप्टिक|Septic
हलवा|खिसकाएं|Move
पुसा|मिटाएं|Erase
कॉपी|कॉपी|Copy
फिरवा|घुमाएं|Rotate
ऑफसेट|ऑफसेट|Offset
🏠 ऑटो|🏠 ऑटो|🏠 Auto
ऑटो नकाशा|ऑटो नक्शा|Auto plan
दुकान|दुकान|Shop
मोकळी जागा (फूट)|खाली जगह (फुट)|Setback (ft)
रस्त्याची दिशा (वास्तू)|सड़क की दिशा (वास्तु)|Road direction (Vastu)
उत्तर|उत्तर|North
पूर्व|पूर्व|East
दक्षिण|दक्षिण|South
पश्चिम|पश्चिम|West
वास्तू नको|वास्तु नहीं|No Vastu
पर्याय 1|विकल्प 1|Option 1
पर्याय 2|विकल्प 2|Option 2
पर्याय 3|विकल्प 3|Option 3
आधी प्लॉट तयार करा.|पहले प्लॉट बनाएं।|Create the plot first.
या प्लॉटमध्ये सर्व खोल्या बसत नाहीत. पर्याय कमी करा.|इस प्लॉट में सभी कमरे नहीं आते। विकल्प घटाएं।|Rooms do not fit this plot. Choose fewer.
सध्याचे रेखाटन बदलायचे? (Undo ने परत मिळेल)|मौजूदा नक्शा बदलें? (Undo से वापस)|Replace current drawing? (Undo restores it)`.split("\n").map((l) => { const [mr, hi, en] = l.split("|"); return [mr, { hi, en }]; }));

function tr(text) {
  const lang = $("language-select")?.value || "mr";
  const key = String(text).trim();
  const cut = key.indexOf(": ");
  const hit = WORDS[key]?.[lang] || (cut > 0 && WORDS[key.slice(0, cut)]?.[lang] ? WORDS[key.slice(0, cut)][lang] + key.slice(cut) : null);
  return hit ? String(text).replace(key, hit) : String(text);
}

const seen = new WeakMap();
function put(node, prop, lang) {
  let store = seen.get(node);
  if (!store) seen.set(node, (store = {}));
  const now = node[prop];
  if (!store[prop] || store[prop].out !== now) store[prop] = { src: now, out: now };
  const out = lang === "mr" ? store[prop].src : tr(store[prop].src);
  store[prop].out = out;
  if (out !== now) node[prop] = out;
}

function translateAll() {
  const lang = $("language-select")?.value || "mr";
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.parentElement.closest("[data-noi18n], script")) put(n, "nodeValue", lang);
  }
  document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((el) => put(el, "placeholder", lang));
}

const OWNER_WA = "9975401708";
function openWhatsApp(message) {
  if (!OWNER_WA) return alert("WhatsApp नंबर अजून जोडलेला नाही.");
  window.open(`https://wa.me/91${OWNER_WA}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
}

function renderSizeList() {
  const el = $("size-list");
  if (!el) return;
  const count = {};
  drawings.forEach((d) => {
    if (["plot", "label"].includes(d.tool)) return;
    const size = Array.isArray(d.size) ? ` ${d.size[0]}x${d.size[1]}` : "";
    const key = `${d.tool}|${size}`;
    count[key] ??= { n: 0, len: 0 };
    count[key].n += 1;
    count[key].len += Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
  });
  const names = {
    wall: "भिंत", door: "दरवाजा", window: "खिडकी", room: "खोली", hall: "हॉल", living: "लिव्हिंग रूम",
    column: "कॉलम", beam: "बीम", footing: "फुटिंग", foundation: "फाउंडेशन", stairs: "जिना",
    bath: "बाथरूम", toilet: "टॉयलेट", kitchen: "किचन", pooja: "देवघर",
    parking: "पार्किंग", garden: "गार्डन", pool: "पूल", balcony: "बाल्कनी",
    tank: "टाकी", septic: "सेप्टिक"
  };
  el.textContent = "";
  Object.entries(count).forEach(([key, v]) => {
    const [tool, size] = key.split("|");
    const line = document.createElement("p");
    const amount = ["wall", "beam", "foundation"].includes(tool) ? fmt(v.len) : `× ${v.n}`;
    line.textContent = `${tr(names[tool] || tool)}${size} ${amount}`;
    line.style.borderLeft = `5px solid ${COLORS[tool] || "#555"}`;
    line.style.background = `${COLORS[tool] || "#555"}14`;
    el.appendChild(line);
  });
}

(function setupWorkspace() {
  const holder = document.querySelector(".canvas-container");
  const tools = $("draw-wall")?.parentElement;
  const nav = $("app-nav");
  if (!holder || !tools || !nav) return;
  const space = document.createElement("div");
  space.className = "workspace";
  holder.before(space);
  const list = document.createElement("div");
  list.id = "size-list";
  list.setAttribute("data-noi18n", "");
  space.append(tools, holder, list);
  nav.firstElementChild.textContent = "📏 साईज";

  const add = (text, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = fn;
    nav.appendChild(b);
  };
  add("📋 यादी", () => { list.hidden = !list.hidden; });
  add("💬 मदत", () => openWhatsApp("Easy House Planner help"));

  const main = $("language-select");
  if (main) {
    const pick = main.cloneNode(true);
    pick.removeAttribute("id");
    pick.value = main.value;
    pick.setAttribute("data-noi18n", "");
    pick.onchange = () => { main.value = pick.value; main.dispatchEvent(new Event("change")); };
    main.addEventListener("change", () => {
      pick.value = main.value;
      translateAll();
      renderSizeList();
      if ($("calc-out")) $("calc-out").textContent = "";
    });
    nav.appendChild(pick);
  }
  const rawAlert = window.alert.bind(window);
  window.alert = (m) => rawAlert(tr(m));
  new MutationObserver(translateAll).observe(document.body, { childList: true, subtree: true, characterData: true });
  translateAll();
  renderSizeList();
})();

async function loadPendingProfiles() {
  const host = $("user-card");
  if (!host) return;
  $("admin-profiles")?.remove();
  if (!currentUser) return;
  let items;
  try {
    ({ items } = await api("/api/admin-profiles", { action: "list" }));
  } catch (e) { return; }
  if (!items) return;
  $("admin-profiles")?.remove();
  const box = document.createElement("div");
  box.id = "admin-profiles";
  box.textContent = `प्रतीक्षेतील प्रोफाइल (${items.length})`;
  items.forEach((p) => {
    const row = document.createElement("p");
    row.setAttribute("data-noi18n", "");
    row.textContent = `${p.name}, ${p.role}, ${p.city}, ${p.phone}, ${p.verify_code} `;
    [["approve", "मंजूर"], ["reject", "नाकारा"]].forEach(([action, name]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.onclick = async () => {
        const reason = action === "reject" ? prompt("कारण") : "";
        if (reason === null) return;
        await api("/api/admin-profiles", { action, reason, id: p.user_id, stamp: p.updated_at });
        loadPendingProfiles();
      };
      row.appendChild(b);
    });
    box.appendChild(row);
  });
  host.appendChild(box);
}
supabase.auth.onAuthStateChange(() => setTimeout(loadPendingProfiles, 0));

(function restoreLanguage() {
  const main = $("language-select");
  if (!main) return;
  main.value = localStorage.getItem("ehp-language") || "mr";
  main.dispatchEvent(new Event("change"));
})();

// ===== ऑटो नकाशा =====
function planBox() {
  const e = drawings.filter((d) => d.tool === "plot");
  if (e.length !== 4) return null;
  const [A, B, C, D] = e.map((d) => ({ x: d.x1, y: d.y1 }));
  return { x1: Math.max(A.x, D.x), x2: Math.min(B.x, C.x), y1: Math.max(A.y, B.y), y2: Math.min(C.y, D.y) };
}

function planBands(o, swap) {
  const front = [];
  if (o.shop) front.push(["दुकान", 8, 3]);
  if (o.parking) front.push(["पार्किंग", 8, 3]);
  if (o.stair) front.push(["जिना", 6, 2]);
  const hall = [["हॉल", 9, 4]];
  if (o.god) hall.push(["देवघर", 4, 1]);
  const service = [["किचन", 6, 3]];
  if (o.bath) service.push(["बाथ-WC", 4, 2]);
  const beds = Array.from({ length: o.bhk }, () => ["बेडरूम", 8, 1]);
  const rows = [];
  for (let i = 0; i < beds.length; i += 2) rows.push({ min: 9, w: 3, rooms: beds.slice(i, i + 2) });
  const top = front.length ? [{ min: 9, w: 3, rooms: front }] : [];
  const kit = { min: 7, w: 2.2, rooms: service };
  return [...top, { min: 9, w: 3.2, rooms: hall }, ...(swap ? [...rows, kit] : [kit, ...rows])];
}

function makePlan(box, bands, mirror) {
  const W = box.x2 - box.x1;
  const H = box.y2 - box.y1;
  const need = bands.reduce((t, b) => t + b.min, 0);
  if (need > H + 0.1 || bands.some((b) => b.rooms.reduce((t, r) => t + r[1], 0) > W)) return null;
  const items = [];
  const rooms = [];
  const cols = new Set();
  const line = (tool, x1, y1, x2, y2, size) => items.push({ tool, x1, y1, x2, y2, size });
  const col = (x, y) => cols.add(`${x.toFixed(2)},${y.toFixed(2)}`);
  const total = bands.reduce((t, b) => t + b.w, 0);
  let y = box.y1;
  bands.forEach((b, i) => {
    const h = b.min + ((H - need) * b.w) / total;
    const least = b.rooms.reduce((t, r) => t + r[1], 0);
    const weight = b.rooms.reduce((t, r) => t + r[2], 0);
    let x = box.x1;
    const list = mirror ? [...b.rooms].reverse() : b.rooms;
    list.forEach(([name, min, w], k) => {
      const width = min + ((W - least) * w) / weight;
      const mx = x + width / 2;
      rooms.push({ name, x: mx, y: y + h / 2, w: width, h });
      items.push({ tool: "label", name, dim: `${fmt(width)} x ${fmt(h)}`, x1: mx, y1: y + h / 2, x2: mx, y2: y + h / 2, w: width, h });
      if (k) line("wall", x, y, x, y + h, 0.375);
      const door = name === "दुकान" || name === "पार्किंग" ? 6 : name === "बाथ-WC" || name === "देवघर" ? 2.5 : 3;
      if (name !== "पार्किंग") line("door", mx - door / 2, y, mx + door / 2, y, 0.375);
      if (k === 0 && name !== "पार्किंग") line("window", box.x1, y + h / 2 - 1.5, box.x1, y + h / 2 + 1.5, 0.75);
      if (k === list.length - 1 && name !== "पार्किंग") line("window", box.x2, y + h / 2 - 1.5, box.x2, y + h / 2 + 1.5, 0.75);
      col(x, y); col(x, y + h);
      x += width;
    });
    col(box.x2, y); col(box.x2, y + h);
    if (i) line("wall", box.x1, y, box.x2, y, 0.375);
    y += h;
  });
  line("wall", box.x1, box.y1, box.x2, box.y1, 0.75);
  line("wall", box.x2, box.y1, box.x2, box.y2, 0.75);
  line("wall", box.x2, box.y2, box.x1, box.y2, 0.75);
  line("wall", box.x1, box.y2, box.x1, box.y1, 0.75);
  cols.forEach((key) => {
    const [x, cy] = key.split(",").map(Number);
    items.push({ tool: "column", x1: x, y1: cy, x2: x, y2: cy, size: [9, 12], ang: 0 });
  });
  const points = [...cols].map((k) => k.split(",").map(Number));
  points.forEach(([x, cy]) => items.push({ tool: "footing", x1: x, y1: cy, x2: x, y2: cy, size: [3, 3], ang: 0 }));
  [0, 1].forEach((axis) => {
    const rows = {};
    points.forEach((p) => (rows[p[1 - axis]] ??= []).push(p));
    Object.values(rows).forEach((row) => {
      row.sort((a, b) => a[axis] - b[axis]);
      const outer = axis === 1 && row[0][0] !== box.x1 && row[0][0] !== box.x2;
      if (outer) return;
      for (let i = 1; i < row.length; i++) line("beam", ...row[i - 1], ...row[i], [9, 12]);
    });
  });
  items.filter((d) => d.tool === "wall" && d.size === 0.75).forEach((d) => line("foundation", d.x1, d.y1, d.x2, d.y2, 1.5));
  return { items, rooms };
}

function vastuScore(plan, box, facing) {
  const dir = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const goal = { "किचन": [1, -1], "देवघर": [1, 1], "बेडरूम": [-1, -1] };
  return plan.rooms.reduce((t, r) => {
    if (!goal[r.name]) return t;
    const u = (r.x - (box.x1 + box.x2) / 2) / (box.x2 - box.x1);
    const v = ((box.y1 + box.y2) / 2 - r.y) / (box.y2 - box.y1);
    const east = u * dir[(facing + 1) % 4][0] + v * dir[facing][0];
    const north = u * dir[(facing + 1) % 4][1] + v * dir[facing][1];
    return t + east * goal[r.name][0] + north * goal[r.name][1];
  }, 0);
}

(function setupAutoPlan() {
  const planner = $("planner");
  const nav = $("app-nav");
  if (!planner || !nav || $("auto-card")) return;
  const card = document.createElement("div");
  card.id = "auto-card";
  card.className = "card";
  card.hidden = true;
  const check = (id, name, on) => `<label style="display:block"><input type="checkbox" id="ap-${id}" ${on ? "checked" : ""}> ${name}</label>`;
  card.innerHTML = `<h2>ऑटो नकाशा</h2>
    <select id="ap-bhk"><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK</option></select>
    ${check("bath", "बाथ-WC", true)}${check("god", "देवघर")}${check("stair", "जिना")}${check("parking", "पार्किंग")}${check("shop", "दुकान")}
    <label>मजले <select id="ap-floors"><option value="1">तळमजला</option><option value="2">G+1</option><option value="3">G+2</option><option value="4">G+3</option></select></label>
    ${check("garden", "मागे गार्डन")}${check("pool", "स्विमिंग पूल")}
    <label>मोकळी जागा (फूट) <input id="ap-gap" type="number" min="0" value="2"></label>
    <label>रस्त्याची दिशा (वास्तू) <select id="ap-face"><option value="-1">वास्तू नको</option><option value="0">उत्तर</option><option value="1">पूर्व</option><option value="2">दक्षिण</option><option value="3">पश्चिम</option></select></label>
    ${[0, 1, 2].map((n) => `<button type="button" data-option="${n}">पर्याय ${n + 1}</button>`).join(" ")}`;
  planner.appendChild(card);

  const open = document.createElement("button");
  open.type = "button";
  open.textContent = "🏠 ऑटो";
  open.onclick = () => {
    const show = card.hidden;
    closeSheets();
    card.hidden = !show;
    card.style.setProperty("--top", `${nav.getBoundingClientRect().bottom + 6}px`);
    card.classList.toggle("sheet", show);
  };
  nav.appendChild(open);
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "BUTTON" && e.target !== open) { card.hidden = true; card.classList.remove("sheet"); }
  });

  card.querySelectorAll("[data-option]").forEach((button) => {
    button.onclick = () => {
      const full = planBox();
      if (!full) return alert("आधी प्लॉट तयार करा.");
      const gap = Math.max(0, Number($("ap-gap").value) || 0);
      const box = { x1: full.x1 + gap, x2: full.x2 - gap, y1: full.y1 + gap, y2: full.y2 - gap };
      const o = { bhk: Number($("ap-bhk").value) };
      ["bath", "god", "stair", "parking", "shop"].forEach((k) => { o[k] = $(`ap-${k}`).checked; });
      floors = Number($("ap-floors").value);
      if (floors > 1) o.stair = true;
      const extra = [];
      [["pool", 12], ["garden", 8]].forEach(([tool, depth]) => {
        if (!$(`ap-${tool}`).checked) return;
        extra.push({ tool, x1: box.x1, y1: box.y2 - depth, x2: box.x2, y2: box.y2 });
        box.y2 -= depth + 1;
      });
      const variants = [[false, false], [false, true], [true, false], [true, true]];
      let plans = [];
      let small = false;
      for (const scale of [1, 0.85, 0.7]) {
        plans = variants.map(([mirror, swap]) => makePlan(box, planBands(o, swap).map((r) => ({
          ...r, min: r.min * scale, rooms: r.rooms.map(([name, min, w]) => [name, min * scale, w])
        })), mirror)).filter(Boolean);
        small = scale < 1;
        if (plans.length) break;
      }
      if (!plans.length) {
        const bands = planBands(o, false);
        const deep = Math.ceil(bands.reduce((t, r) => t + r.min, 0) * 0.7);
        const wide = Math.ceil(Math.max(...bands.map((r) => r.rooms.reduce((t, x) => t + x[1], 0))) * 0.7);
        const have = `${Math.max(0, Math.floor(box.x2 - box.x1))} x ${Math.max(0, Math.floor(box.y2 - box.y1))}`;
        return alert(`${tr("खोल्या बसत नाहीत. उपलब्ध जागा (फूट)")}: ${have}\n${tr("किमान लागणारी जागा (फूट)")}: ${wide} x ${deep}\n${tr("BHK, पार्किंग, गार्डन, पूल किंवा मोकळी जागा कमी करा.")}`);
      }
      const face = Number($("ap-face").value);
      if (face >= 0) plans.sort((a, b) => vastuScore(b, box, face) - vastuScore(a, box, face));
      if (drawings.some((d) => d.tool !== "plot") && !confirm(tr("सध्याचे रेखाटन बदलायचे? (Undo ने परत मिळेल)"))) return;
      if (small) alert("जागा कमी असल्याने खोल्या लहान केल्या आहेत.");
      const plan = plans[Number(button.dataset.option) % plans.length];
      undoStack.push([...drawings]);
      const made = [];
      plan.items.forEach((d) => { d.auto = true; });
      const up = { "दुकान": "बेडरूम", "पार्किंग": "बाल्कनी" };
      plan.items.forEach((d) => {
        const room = d.tool === "label" ? d : plan.items.find((r) => r.tool === "label" && d.tool === "door" && Math.abs(r.x1 - (d.x1 + d.x2) / 2) < 0.01 && Math.abs(r.y1 - r.h / 2 - d.y1) < 0.01);
        const changes = floors > 1 && ((d.tool === "label" && up[d.name]) || (d.tool === "door" && room && up[room.name]));
        if (!changes) return made.push({ ...d, floors });
        made.push({ ...d, floors, fl: 0 });
        for (let f = 1; f < floors; f++) {
          const copy = { ...d, floors, fl: f };
          if (d.tool === "label") copy.name = up[d.name];
          else { const m = (d.x1 + d.x2) / 2; copy.x1 = m - 1.5; copy.x2 = m + 1.5; }
          made.push(copy);
        }
      });
      plan.items.filter((r) => r.tool === "label" && r.name === "पार्किंग").forEach((r) => {
        for (let f = 1; f < floors; f++) made.push({ tool: "door", x1: r.x1 - 1.5, y1: r.y1 - r.h / 2, x2: r.x1 + 1.5, y2: r.y1 - r.h / 2, size: 0.375, floors, fl: f });
      });
      floorNow = 0;
      drawings = [...drawings.filter((d) => d.tool === "plot"), ...extra, ...made];
      card.hidden = true;
      card.classList.remove("sheet");
      autoMade = true;
      viewOnly = null;
      updateSummary();
      resizeCanvas();
    };
  });
})();

document.addEventListener("click", (e) => {
  const button = e.target.closest(".tool-button");
  if (!button || !(autoMade || drawings.some((d) => d.tool === "label"))) return;
  const tool = button.id.replace("draw-", "");
  viewOnly = !COLORS[tool] || viewOnly === tool ? null : tool;
  redraw();
});

// ===== दोन बोटांनी झूम आणि सरकवणे =====
(function setupPinch() {
  const holder = document.querySelector(".canvas-container");
  if (!holder) return;
  holder.style.touchAction = "none";
  const fingers = new Map();
  let last = null;
  let pinching = false;
  const state = () => {
    const [a, b] = [...fingers.values()];
    const r = canvas.getBoundingClientRect();
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
  };
  holder.addEventListener("pointerdown", (e) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size < 2) return;
    pinching = true;
    isDrawing = false;
    last = state();
    e.stopPropagation();
    redraw();
  }, true);
  holder.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!pinching) return;
    e.stopPropagation();
    if (fingers.size < 2) return;
    const now = state();
    const next = Math.max(3, Math.min(200, pxPerFt * (now.d / (last.d || 1))));
    const k = next / pxPerFt;
    ORIGIN.x = now.x - (last.x - ORIGIN.x) * k;
    ORIGIN.y = now.y - (last.y - ORIGIN.y) * k;
    pxPerFt = next;
    last = now;
    redraw();
  }, true);
  const lift = (e) => {
    fingers.delete(e.pointerId);
    if (pinching) e.stopPropagation();
    if (!fingers.size) pinching = false;
  };
  holder.addEventListener("pointerup", lift, true);
  holder.addEventListener("pointercancel", lift, true);
})();

// ===== 3D नकाशा (कॉलम, बीम, किचन, हॉल/लिव्हिंग स्पष्ट) =====
(function setup3D() {
  const nav = $("app-nav");
  if (!nav) return;

  const open = document.createElement("button");
  open.type = "button";
  open.textContent = "🧊 3D";
  nav.appendChild(open);

  const view = document.createElement("div");
  view.id = "view3d";
  view.hidden = true;
  view.innerHTML = `
    <div id="v3d-controls">
      <button type="button" data-act="close">✕ 3D बंद करा</button>
      <button type="button" data-act="out">−</button>
      <button type="button" data-act="in">+</button>
      <button type="button" data-act="roof">छत</button>
      <button type="button" data-act="labels">नावे</button>
      <button type="button" data-act="left">⟲</button>
      <button type="button" data-act="right">⟳</button>
      <button type="button" data-act="top">वरून</button>
    </div>
    <div id="v3d-floors" style="margin-top:4px;"></div>
    <div id="v3d-layers" style="margin-top:4px;"></div>
    <p id="v3d-hint"></p>
    <canvas></canvas>
    <div id="v3d-info" style="display:none;background:#fff;border:1px solid #b9d7e8;border-radius:10px;padding:8px 12px;font-size:12px;color:#1e2925;box-shadow:0 2px 8px rgba(0,0,0,0.08);"></div>
  `;
  document.body.appendChild(view);

  const c = view.querySelector("canvas");
  const hint = view.querySelector("#v3d-hint");
  const floorsBar = view.querySelector("#v3d-floors");
  const layersBar = view.querySelector("#v3d-layers");
  const infoBox = view.querySelector("#v3d-info");

  let turnBy = -0.6;
  let tilt = 0.6;
  let zoom = 1;
  let roofOn = false;
  let labelsOn = true;
  let activeFloor = -1;
  let activeLayer = "all";

  const LAYER_META = {
    all: { name: "सर्व", note: "संपूर्ण नकाशा व स्ट्रक्चर." },
    wall: { name: "भिंत", note: "बाहेरील भिंती 9\" आणि आतील पार्टीशन 4.5\" किंवा 6\"." },
    column: { name: "कॉलम", note: "उभा RCC खांब (उदा. 9\"×12\")." },
    beam: { name: "बीम", note: "कॉलम्सना जोडणारा आडवा RCC भाग." },
    footing: { name: "फुटिंग", note: "कॉलमखालील काँक्रीट तळ." },
    foundation: { name: "फाउंडेशन", note: "भिंतीखालील पाया." },
    kitchen: { name: "किचन", note: "स्वयंपाकघर झोन." },
    hall: { name: "हॉल/लिव्हिंग", note: "हॉल आणि लिव्हिंग रूम झोन." },
    door: { name: "दरवाजा", note: "दरवाजा उंची साधारण 7'." },
    window: { name: "खिडकी", note: "सिल लेव्हल 3' वरून 4' उंची." }
  };

  function updateInfo() {
    if (activeLayer === "all") {
      infoBox.style.display = "none";
      return;
    }
    const meta = LAYER_META[activeLayer];
    const matchTool = (d) => activeLayer === "hall" ? ["hall", "living"].includes(d.tool) : d.tool === activeLayer;
    const items = drawings.filter((d) => matchTool(d) && (activeFloor === -1 || onFloor(d, activeFloor)));
    const count = items.length;
    const totalLen = items.reduce((s, d) => s + Math.hypot(d.x2 - d.x1, d.y2 - d.y1), 0);
    const floorText = activeFloor === -1 ? "सर्व मजले" : ["तळमजला", "पहिला मजला", "दुसरा मजला", "तिसरा मजला"][activeFloor];
    infoBox.style.display = "block";
    infoBox.innerHTML = `<strong>${meta.name}</strong> (${floorText}) — नग: <b>${count}</b>` +
      (["wall", "beam", "foundation", "door", "window"].includes(activeLayer) ? ` | एकूण लांबी: <b>${fmt(totalLen)}</b>` : "") +
      `<br><span style="color:#4a5e56;">${meta.note}</span>`;
  }

  function buildBars() {
    const n = floorCount();
    const fNames = ["तळमजला", "१ ला मजला", "२ रा मजला", "३ रा मजला"];
    floorsBar.innerHTML = "";
    const addFloorBtn = (label, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (activeFloor === idx) { b.style.background = "#146c50"; b.style.color = "#fff"; }
      b.onclick = () => { activeFloor = idx; buildBars(); updateInfo(); render(); };
      floorsBar.appendChild(b);
    };
    if (n > 1) {
      addFloorBtn("सर्व मजले", -1);
      for (let i = 0; i < n; i++) addFloorBtn(fNames[i] || `मजला ${i + 1}`, i);
    } else {
      activeFloor = 0;
    }

    layersBar.innerHTML = "";
    Object.entries(LAYER_META).forEach(([key, meta]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = meta.name;
      if (activeLayer === key) { b.style.background = "#146c50"; b.style.color = "#fff"; }
      b.onclick = () => { activeLayer = key; buildBars(); updateInfo(); render(); };
      layersBar.appendChild(b);
    });
  }

  view.querySelector("#v3d-controls").onclick = (e) => {
    const act = e.target.closest("button")?.dataset.act;
    if (!act) return;
    if (act === "close") view.hidden = true;
    else if (act === "out") { zoom = Math.max(0.5, zoom / 1.3); render(); }
    else if (act === "in") { zoom = Math.min(6, zoom * 1.3); render(); }
    else if (act === "roof") { roofOn = !roofOn; render(); }
    else if (act === "labels") { labelsOn = !labelsOn; render(); }
    else if (act === "left") { turnBy -= Math.PI / 8; render(); }
    else if (act === "right") { turnBy += Math.PI / 8; render(); }
    else if (act === "top") { tilt = tilt > 1.4 ? 0.6 : 1.55; render(); }
  };

  function prism(faces, x1, y1, x2, y2, wide, z1, z2, color) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (!len) return;
    const nx = (-(y2 - y1) / len) * wide / 2;
    const ny = ((x2 - x1) / len) * wide / 2;
    const n = Math.max(1, Math.ceil(len / 2));
    for (let i = 0; i < n; i++) {
      const at = (t, side, z) => [x1 + (x2 - x1) * t + nx * side, y1 + (y2 - y1) * t + ny * side, z];
      const a = i / n;
      const b = (i + 1) / n;
      faces.push({ color, p: [at(a, 1, z1), at(b, 1, z1), at(b, 1, z2), at(a, 1, z2)] });
      faces.push({ color, p: [at(a, -1, z1), at(b, -1, z1), at(b, -1, z2), at(a, -1, z2)] });
      faces.push({ color, p: [at(a, 1, z2), at(b, 1, z2), at(b, -1, z2), at(a, -1, z2)] });
      if (i === 0) faces.push({ color, p: [at(0, 1, z1), at(0, -1, z1), at(0, -1, z2), at(0, 1, z2)] });
      if (i === n - 1) faces.push({ color, p: [at(1, 1, z1), at(1, -1, z1), at(1, -1, z2), at(1, 1, z2)] });
    }
  }

  function render() {
    const W = (c.width = c.clientWidth);
    const H = (c.height = c.clientHeight);
    if (!W || !H) return;
    const g = c.getContext("2d");

    const n = floorCount();
    const startF = activeFloor === -1 ? 0 : activeFloor;
    const endF = activeFloor === -1 ? n - 1 : activeFloor;
    const ground = [];
    const faces = [];
    const roomLabels = [];

    const flat = (d, color) => ground.push({ color, p: [[d.x1, d.y1, 0], [d.x2, d.y1, 0], [d.x2, d.y2, 0], [d.x1, d.y2, 0]] });
    const plot = drawings.filter((d) => d.tool === "plot");
    if (plot.length) ground.push({ color: "#e8e0d0", p: plot.map((d) => [d.x1, d.y1, 0]) });
    drawings.forEach((d) => {
      if (d.tool === "garden") flat(d, "#81c784");
      if (d.tool === "pool") flat(d, "#29b6f6");
    });

    const colorFor = (tool, normal, highlight) => {
      if (activeLayer === "all") return normal;
      const match = activeLayer === "hall" ? ["hall", "living"].includes(tool) : tool === activeLayer;
      return match ? highlight : "rgba(180,190,185,0.22)";
    };

    const blockNames = {
      hall: "हॉल", living: "लिव्हिंग रूम", kitchen: "किचन", bath: "बाथरूम",
      toilet: "टॉयलेट", pooja: "देवघर", stairs: "जिना", parking: "पार्किंग",
      balcony: "बाल्कनी", tank: "टाकी", septic: "सेप्टिक"
    };

    for (let f = startF; f <= endF; f++) {
      const z = (activeFloor === -1 ? f : 0) * 10.5;
      drawings.filter((d) => onFloor(d, f)).forEach((d) => {
        if (BLOCK_TOOLS.has(d.tool) && d.tool !== "room") {
          const w = d.w ?? Math.abs(d.x2 - d.x1);
          const h = d.h ?? Math.abs(d.y2 - d.y1);
          ground.push({ color: (COLORS[d.tool] || "#999") + "88", p: [[d.x1, d.y1, z + 0.1], [d.x1 + w, d.y1, z + 0.1], [d.x1 + w, d.y1 + h, z + 0.1], [d.x1, d.y1 + h, z + 0.1]] });
          if (labelsOn) roomLabels.push({ x: d.x1 + w / 2, y: d.y1 + h / 2, z: z + 0.6, name: tr(blockNames[d.tool] || d.tool), dim: `${fmt(w)}×${fmt(h)}` });
        }
        if (d.tool === "label") roomLabels.push({ x: d.x1, y: d.y1, z: z + 0.5, name: tr(d.name), dim: d.dim || "" });
        if (d.tool === "room" && labelsOn) {
          roomLabels.push({ x: (d.x1 + d.x2) / 2, y: (d.y1 + d.y2) / 2, z: z + 0.5, name: tr("खोली"), dim: `${fmt(Math.abs(d.x2 - d.x1))}×${fmt(Math.abs(d.y2 - d.y1))}` });
        }
        if (d.tool === "wall") prism(faces, d.x1, d.y1, d.x2, d.y2, d.size || 0.5, z, z + 10, colorFor("wall", "#c98b6b", "#b84f2b"));
        if (d.tool === "door") prism(faces, d.x1, d.y1, d.x2, d.y2, 0.9, z, z + 7, colorFor("door", "#8d5524", "#e65100"));
        if (d.tool === "window") prism(faces, d.x1, d.y1, d.x2, d.y2, 0.9, z + 3, z + 7, colorFor("window", "#64b5f6", "#0d47a1"));
        if (d.tool === "column") {
          const cw = Array.isArray(d.size) ? d.size[0] / 12 : 0.75;
          const cd = Array.isArray(d.size) ? d.size[1] / 12 : 1;
          prism(faces, d.x1 - cw / 2, d.y1, d.x1 + cw / 2, d.y1, cd, z, z + 10.5, colorFor("column", "#d32f2f", "#b71c1c"));
        }
        if (d.tool === "beam") {
          const bw = Array.isArray(d.size) ? d.size[0] / 12 : 0.75;
          prism(faces, d.x1, d.y1, d.x2, d.y2, bw, z + 9.5, z + 10.5, colorFor("beam", "#2e7d32", "#1b5e20"));
        }
        if (d.tool === "footing" && f === startF) {
          const fw = Array.isArray(d.size) ? d.size[0] : 3;
          const fd = Array.isArray(d.size) ? d.size[1] : 3;
          prism(faces, d.x1 - fw / 2, d.y1, d.x1 + fw / 2, d.y1, fd, -1, 0, colorFor("footing", "#c49000", "#8d6e00"));
        }
        if (d.tool === "foundation" && f === startF) {
          prism(faces, d.x1, d.y1, d.x2, d.y2, d.size || 1.5, -1.5, 0, colorFor("foundation", "#757575", "#424242"));
        }
      });
    }

    if (roofOn) {
      const walls = drawings.filter((d) => d.tool === "wall" && (activeFloor === -1 || onFloor(d, endF)));
      if (walls.length) {
        const xs = walls.flatMap((d) => [d.x1, d.x2]);
        const ys = walls.flatMap((d) => [d.y1, d.y2]);
        const rz = (activeFloor === -1 ? n : 1) * 10.5;
        faces.push({
          color: "rgba(161,136,127,0.65)",
          p: [[Math.min(...xs), Math.min(...ys), rz], [Math.max(...xs), Math.min(...ys), rz], [Math.max(...xs), Math.max(...ys), rz], [Math.min(...xs), Math.max(...ys), rz]]
        });
      }
    }

    const all = [...ground, ...faces].flatMap((f) => f.p);
    if (!all.length) return;
    const mid = [0, 1].map((i) => (Math.min(...all.map((p) => p[i])) + Math.max(...all.map((p) => p[i]))) / 2);
    const floorsShown = activeFloor === -1 ? n : 1;
    const size = Math.max(...all.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1])), floorsShown * 8);
    const k = (Math.min(W, H) / (2.2 * size)) * zoom;

    const project = ([x, y, z]) => {
      const dx = x - mid[0];
      const dy = y - mid[1];
      const rx = dx * Math.cos(turnBy) - dy * Math.sin(turnBy);
      const ry = dx * Math.sin(turnBy) + dy * Math.cos(turnBy);
      const up = z - floorsShown * 5;
      return [W / 2 + rx * k, H / 2 + (ry * Math.sin(tilt) - up * Math.cos(tilt)) * k, ry * Math.cos(tilt) + up * Math.sin(tilt)];
    };

    g.clearRect(0, 0, W, H);
    const paint = (f) => {
      g.beginPath();
      f.q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = f.color;
      g.fill();
      if (!f.color.startsWith("rgba")) { g.strokeStyle = "rgba(0,0,0,0.16)"; g.stroke(); }
    };

    ground.forEach((f) => paint({ ...f, q: f.p.map(project) }));
    faces.map((f) => {
      const q = f.p.map(project);
      return { ...f, q, depth: q.reduce((t, p) => t + p[2], 0) / q.length };
    }).sort((a, b) => a.depth - b.depth).forEach(paint);

    if (labelsOn && roomLabels.length) {
      g.save();
      g.textAlign = "center";
      g.textBaseline = "middle";
      roomLabels.forEach((r) => {
        const [sx, sy] = project([r.x, r.y, r.z]);
        g.font = "bold 12px sans-serif";
        g.lineWidth = 3;
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.strokeText(r.name, sx, sy - 6);
        g.fillStyle = "#1a2621";
        g.fillText(r.name, sx, sy - 6);
        if (r.dim) {
          g.font = "10px sans-serif";
          g.strokeText(r.dim, sx, sy + 7);
          g.fillStyle = "#334740";
          g.fillText(r.dim, sx, sy + 7);
        }
      });
      g.restore();
    }
  }

  open.onclick = () => {
    view.hidden = false;
    activeFloor = floorCount() > 1 ? floorNow : 0;
    buildBars();
    updateInfo();
    hint.textContent = drawings.some((d) => d.tool === "wall")
      ? tr("एका बोटाने फिरवा, दोन बोटांनी झूम करा.")
      : tr("आधी 🏠 ऑटो मधून नकाशा तयार करा किंवा भिंती काढा.");
    requestAnimationFrame(render);
  };

  const fingers = new Map();
  const gap = () => { const [p, q] = [...fingers.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  c.onpointerdown = (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); };
  c.onpointerup = c.onpointercancel = (e) => { fingers.delete(e.pointerId); };
  c.onpointermove = (e) => {
    const from = fingers.get(e.pointerId);
    if (!from) return;
    const before = fingers.size > 1 ? gap() : 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (before) zoom = Math.max(0.5, Math.min(8, zoom * (gap() / before)));
    else {
      turnBy += (e.clientX - from[0]) * 0.01;
      tilt = Math.max(0.2, Math.min(1.55, tilt + (e.clientY - from[1]) * 0.005));
    }
    render();
  };
  window.addEventListener("resize", () => { if (!view.hidden) render(); });
  translateAll();
})();

// ===== मजला निवड =====
(function setupFloorPicker() {
  const nav = $("app-nav");
  if (!nav) return;
  const pick = document.createElement("select");
  pick.id = "floor-pick";
  nav.appendChild(pick);
  const names = ["तळमजला", "पहिला मजला", "दुसरा मजला", "तिसरा मजला"];
  const fill = () => {
    const n = floorCount();
    if (floorNow >= n) floorNow = 0;
    pick.hidden = n < 2;
    if (pick.options.length !== n) pick.innerHTML = names.slice(0, n).map((t, i) => `<option value="${i}">${t}</option>`).join("");
    pick.value = String(floorNow);
  };
  pick.onchange = () => { floorNow = Number(pick.value); redraw(); };
  if ($("size-list")) new MutationObserver(fill).observe($("size-list"), { childList: true });
  fill();
})();

// ===== मापानुसार PDF आणि DXF =====
function pageImage(list, floor) {
  const all = list.filter((d) => d.x1 !== undefined);
  const xs = all.flatMap((d) => [d.x1, d.x2]);
  const ys = all.flatMap((d) => [d.y1, d.y2]);
  const x0 = Math.min(...xs) - 5, y0 = Math.min(...ys) - 5;
  const wide = Math.max(...xs) + 3 - x0, deep = Math.max(...ys) + 3 - y0;
  const mmPerFt = (ratio) => 304.8 / ratio;
  let paper, ratio;
  for ([paper, ratio] of [[[210, 297], 50], [[210, 297], 100], [[297, 420], 100], [[210, 297], 200], [[297, 420], 200], [[297, 420], 500]]) {
    if (wide * mmPerFt(ratio) <= paper[0] - 16 && deep * mmPerFt(ratio) <= paper[1] - 30) break;
  }
  const dpi = 150;
  const page = document.createElement("canvas");
  page.width = Math.round((paper[0] / 25.4) * dpi);
  page.height = Math.round((paper[1] / 25.4) * dpi);
  const saved = { canvas, ctx, pxPerFt, x: ORIGIN.x, y: ORIGIN.y, floorNow, viewOnly };
  try {
    canvas = page;
    ctx = page.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, page.width, page.height);
    ctx.setTransform(dpi / 96, 0, 0, dpi / 96, 0, 0);
    const css = 96 / 25.4;
    pxPerFt = mmPerFt(ratio) * css;
    ORIGIN.x = 8 * css - x0 * pxPerFt;
    ORIGIN.y = 16 * css - y0 * pxPerFt;
    floorNow = floor;
    viewOnly = null;
    openingsLast(list.filter((d) => onFloor(d))).forEach((d) => drawItem(d));
    drawDimensions(list.filter((d) => onFloor(d)));
    ctx.fillStyle = "#000";
    ctx.font = "14px sans-serif";
    ctx.fillText(`Easy House Planner | ${tr(["तळमजला", "पहिला मजला", "दुसरा मजला", "तिसरा मजला"][floor])} | 1:${ratio} | A${paper[0] === 210 ? 4 : 3} (100%)`, 30, 30);
  } finally {
    ({ canvas, ctx, pxPerFt, floorNow, viewOnly } = saved);
    ORIGIN.x = saved.x;
    ORIGIN.y = saved.y;
  }
  const bytes = Uint8Array.from(atob(page.toDataURL("image/jpeg", 0.92).split(",")[1]), (c) => c.charCodeAt(0));
  return { bytes, w: page.width, h: page.height, pw: (paper[0] * 72) / 25.4, ph: (paper[1] * 72) / 25.4 };
}

function makePdf(pages) {
  const parts = [];
  const offsets = [];
  let size = 0;
  const push = (x) => { const b = typeof x === "string" ? new TextEncoder().encode(x) : x; parts.push(b); size += b.length; };
  const object = (id, ...body) => { offsets[id] = size; push(`${id} 0 obj\n`); body.forEach(push); push("\nendobj\n"); };
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pages.forEach((p, i) => {
    const id = 3 + i * 3;
    const draw = `q ${p.pw} 0 0 ${p.ph} 0 0 cm /Im Do Q`;
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.pw} ${p.ph}] /Contents ${id + 1} 0 R /Resources << /XObject << /Im ${id + 2} 0 R >> >> >>`);
    object(id + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`, p.bytes, "\nendstream");
  });
  const start = size;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (let i = 1; i < offsets.length; i++) push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

function makeDxf(list) {
  const items = Array.isArray(list) ? list : [];
  const n = items.find((d) => d.floors)?.floors || 1;
  const en = {
    "बेडरूम": "Bedroom", "हॉल": "Hall", "लिव्हिंग रूम": "Living Room", "किचन": "Kitchen", "बाथ-WC": "Bath-WC",
    "देवघर": "Pooja", "जिना": "Stairs", "पार्किंग": "Parking", "दुकान": "Shop", "बाल्कनी": "Balcony"
  };

  const coords = items.flatMap((d) => [d.x1, d.x2]).filter((v) => Number.isFinite(v));
  const maxX = coords.length ? Math.max(...coords) : 20;
  const spread = Math.max(20, maxX + 10);

  const layerColor = { PLOT: 7, WALL: 30, DOOR: 40, WINDOW: 5, ROOM: 6, COLUMN: 1, BEAM: 3, FOOTING: 2, FOUNDATION: 8, DIM: 4 };
  const cleanText = (v) => String(v ?? "").replace(/[^\x20-\x7E]/g, "").trim() || "Plan";
  const layerNames = new Set(["0"]);
  const entities = [];

  const pushLine = (layer, x1, y1, x2, y2) => {
    layerNames.add(layer);
    entities.push("0", "LINE", "8", layer, "10", Number(x1).toFixed(3), "20", Number(-y1).toFixed(3), "11", Number(x2).toFixed(3), "21", Number(-y2).toFixed(3));
  };
  const pushText = (layer, x, y, value, height = 0.6) => {
    layerNames.add(layer);
    entities.push("0", "TEXT", "8", layer, "10", Number(x).toFixed(3), "20", Number(-y).toFixed(3), "40", height, "1", cleanText(value));
  };
  const pushLoop = (layer, pts) => {
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      pushLine(layer, a[0], a[1], b[0], b[1]);
    });
  };

  for (let f = 0; f < n; f++) {
    const off = f * spread;
    const here = items.filter((d) => onFloor(d, f));
    here.forEach((d) => {
      const base = String(d.tool || "WALL").toUpperCase();
      const layer = `F${f}_${base}`;
      if (d.tool === "label") {
        pushText(`F${f}_ROOM`, d.x1 + off, d.y1, `${en[d.name] || cleanText(d.name)} ${cleanText(d.dim)}`, 0.65);
        return;
      }
      if (BLOCK_TOOLS.has(d.tool) && d.tool !== "room") {
        const w = d.w ?? Math.abs(d.x2 - d.x1);
        const h = d.h ?? Math.abs(d.y2 - d.y1);
        pushLoop(layer, [[d.x1 + off, d.y1], [d.x1 + off + w, d.y1], [d.x1 + off + w, d.y1 + h], [d.x1 + off, d.y1 + h]]);
        pushText(layer, d.x1 + off + w / 2, d.y1 + h / 2, base, 0.55);
        return;
      }
      if (d.tool === "column" || d.tool === "footing") {
        const unit = d.tool === "column" ? 12 : 1;
        const sw = Array.isArray(d.size) ? d.size[0] : 9;
        const sh = Array.isArray(d.size) ? d.size[1] : 9;
        const w = sw / unit / 2, h = sh / unit / 2, t = d.ang || 0;
        pushLoop(layer, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [d.x1 + off + (x * Math.cos(t) - y * Math.sin(t)), d.y1 + (x * Math.sin(t) + y * Math.cos(t))]));
        return;
      }
      if (["room", "garden", "pool"].includes(d.tool)) {
        pushLoop(layer, [[d.x1 + off, d.y1], [d.x2 + off, d.y1], [d.x2 + off, d.y2], [d.x1 + off, d.y2]]);
        return;
      }
      const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
      const thick = d.tool === "wall" || d.tool === "foundation" ? Number(d.size) || 0 : d.tool === "beam" && Array.isArray(d.size) ? d.size[0] / 12 : 0;
      if (!thick || !len) return pushLine(layer, d.x1 + off, d.y1, d.x2 + off, d.y2);
      const nx = (-(d.y2 - d.y1) / len) * (thick / 2), ny = ((d.x2 - d.x1) / len) * (thick / 2);
      pushLoop(layer, [[d.x1 + off + nx, d.y1 + ny], [d.x2 + off + nx, d.y2 + ny], [d.x2 + off - nx, d.y2 - ny], [d.x1 + off - nx, d.y1 - ny]]);
    });
    if (typeof dimensionLines === "function") {
      dimensionLines(here).forEach((d) => {
        const layer = `F${f}_DIM`;
        pushLine(layer, d.x1 + off, d.y1, d.x2 + off, d.y2);
        pushText(layer, (d.x1 + d.x2) / 2 + off, (d.y1 + d.y2) / 2, d.text, 0.45);
      });
    }
  }

  const layerTable = ["0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", String(layerNames.size)];
  layerNames.forEach((name) => {
    const match = name.match(/^F\d+_([A-Z]+)$/);
    const color = match ? (layerColor[match[1]] ?? 7) : 7;
    layerTable.push("0", "LAYER", "2", name, "70", "0", "62", String(color), "6", "CONTINUOUS");
  });
  layerTable.push("0", "ENDTAB", "0", "ENDSEC");

  return new Blob([
    "0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "1", "0", "ENDSEC",
    ...layerTable,
    "0", "SECTION", "2", "ENTITIES", ...entities, "0", "ENDSEC", "0", "EOF"
  ].join("\n"), { type: "application/dxf" });
}

async function exportPlan(kind) {
  if (!currentProjectId) return alert("आधी नकाशा जतन करा.");
  if (!confirm(tr("शेवटचा जतन केलेला नकाशा डाउनलोड होईल आणि 1 क्रेडिट वापरले जाईल. पुढे जायचे?"))) return;
  try {
    const r = await api("/api/download", { projectId: currentProjectId });
    const list = planDrawings(r.plan);
    const n = list.find((d) => d.floors)?.floors || 1;
    const blob = kind === "pdf" ? makePdf(Array.from({ length: n }, (_, f) => pageImage(list, f))) : makeDxf(list);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `house-plan.${kind}`;
    a.click();
    showMessage(`डाउनलोड झाला. शिल्लक: ${r.creditsLeft}`);
    redraw();
    refreshMaps();
  } catch (e) {
    alert(e.message);
  }
}

(function setupExports() {
  const host = $("user-card");
  if (!host) return;
  const row = document.createElement("div");
  [["📄 PDF डाउनलोड", () => exportPlan("pdf")], ["📐 DXF डाउनलोड", () => exportPlan("dxf")], ["↔ मापरेषा चालू/बंद", () => { dimsOn = !dimsOn; redraw(); }]].forEach(([name, fn]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.onclick = fn;
    row.appendChild(b);
  });
  host.appendChild(row);
})();

function openingsLast(list) {
  const rank = (d) => (d.tool === "window" || d.tool === "door" ? 1 : 0);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

// ===== कागदावरील नकाशाचा फोटो मागे ठेवून रेखाटन =====
var photo = null;
let marks = null;

function drawPhoto() {
  if (!photo) return;
  const p = toPx(photo.x, photo.y);
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.drawImage(photo.img, p.x, p.y, photo.w * pxPerFt, photo.h * pxPerFt);
  ctx.restore();
}

(function setupCamera() {
  const nav = $("app-nav");
  const holder = document.querySelector(".canvas-container");
  if (!nav || !holder) return;
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.setAttribute("capture", "environment");
  file.hidden = true;
  document.body.appendChild(file);

  const bar = document.createElement("div");
  bar.id = "photo-bar";
  bar.hidden = true;
  const hint = document.createElement("p");
  const add = (text, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = fn;
    bar.appendChild(b);
    return b;
  };
  add("📏 स्केल जुळवा", () => { marks = []; hint.textContent = tr("फोटोतील माप माहीत असलेल्या रेषेच्या दोन टोकांवर टॅप करा."); });
  add("फोटो काढून टाका", () => { photo = null; marks = null; bar.hidden = true; redraw(); });
  bar.appendChild(hint);
  nav.after(bar);

  const open = document.createElement("button");
  open.type = "button";
  open.textContent = "📷 फोटो";
  open.onclick = () => file.click();
  nav.appendChild(open);

  file.onchange = () => {
    const chosen = file.files[0];
    if (!chosen) return;
    const img = new Image();
    img.onload = () => {
      const wide = Math.max(10, (canvas.clientWidth - ORIGIN.x - 10) / pxPerFt);
      photo = { img, x: 0, y: 0, w: wide, h: (wide * img.height) / img.width };
      bar.hidden = false;
      hint.textContent = tr("आधी स्केल जुळवा, मग फोटोवर भिंती काढा.");
      URL.revokeObjectURL(img.src);
      redraw();
    };
    img.onerror = () => alert("फोटो उघडता आला नाही.");
    img.src = URL.createObjectURL(chosen);
    file.value = "";
  };

  holder.addEventListener("pointerdown", (e) => {
    if (!marks || !photo) return;
    e.stopPropagation();
    const r = canvas.getBoundingClientRect();
    marks.push({ x: (e.clientX - r.left - ORIGIN.x) / pxPerFt, y: (e.clientY - r.top - ORIGIN.y) / pxPerFt });
    if (marks.length < 2) return;
    const [a, b] = marks;
    marks = null;
    const now = Math.hypot(b.x - a.x, b.y - a.y);
    const real = Number(prompt(tr("या रेषेचे खरे माप (फूट):")));
    if (!(real > 0) || !(now > 0)) return;
    const k = real / now;
    const ax = Math.max(0, Math.round(a.x));
    const ay = Math.max(0, Math.round(a.y));
    photo = { img: photo.img, x: ax - (a.x - photo.x) * k, y: ay - (a.y - photo.y) * k, w: photo.w * k, h: photo.h * k };
    hint.textContent = tr("स्केल जुळले. आता भिंती काढा आणि 🧊 3D दाबा.");
    redraw();
  }, true);
})();

// ===== सर्व 5 अ‍ॅड-ऑन मॉड्यूल्स (BOQ+PDF, वास्तू, फर्निचर, अ‍ॅप/APK, कस्टम) =====
(function setupAllAddons() {
  const FURNITURE_PRESETS = [
    { name: "बेड", w: 6, h: 6.5 },
    { name: "सोफा", w: 7, h: 3 },
    { name: "किचन ट्रॉली", w: 8, h: 2 },
    { name: "कपाट", w: 6, h: 2 },
    { name: "टीव्ही युनिट", w: 5, h: 1.5 }
  ];

  const VASTU_RULES = [
    { key: "किचन", label: "किचन", want: [1, -1], tip: "आग्नेय (पूर्व-दक्षिण) दिशेला उत्तम." },
    { key: "देवघर", label: "देवघर", want: [1, -1], tip: "ईशान्य (पूर्व-उत्तर) दिशेला प्राधान्य." },
    { key: "बेडरूम", label: "बेडरूम", want: [-1, 1], tip: "नैऋत्य (दक्षिण-पश्चिम) दिशेला स्थिरता." },
    { key: "जिना", label: "जिना", want: [-1, 1], tip: "दक्षिण किंवा पश्चिम भागात योग्य." },
    { key: "पार्किंग", label: "पार्किंग", want: [1, 0], tip: "पुढील/पूर्व भागात सोयीचे." }
  ];

  let installPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installPrompt = e;
  });

  function calcBoq(rates) {
    const M = 35.315;
    const fCount = floorCount();
    const lenOf = (d) => Math.hypot((d.x2 || 0) - (d.x1 || 0), (d.y2 || 0) - (d.y1 || 0));
    const wallLen = drawings.filter((d) => d.tool === "wall").reduce((s, d) => s + lenOf(d), 0) * fCount;
    const colCount = drawings.filter((d) => d.tool === "column").length * fCount;
    const beamLen = drawings.filter((d) => d.tool === "beam").reduce((s, d) => s + lenOf(d), 0) * fCount;
    const footCount = drawings.filter((d) => d.tool === "footing").length;
    const doorLen = drawings.filter((d) => d.tool === "door").reduce((s, d) => s + lenOf(d), 0) * fCount;
    const winLen = drawings.filter((d) => d.tool === "window").reduce((s, d) => s + lenOf(d), 0) * fCount;

    const thick = drawings.find((d) => d.tool === "wall")?.size || 0.75;
    const openings = doorLen * 7 + winLen * 4;
    const brickVol = Math.max(0, wallLen * 10 * thick - openings * thick) / M;
    const concVol = (colCount * 0.75 * 10 + beamLen * 0.75 + footCount * 9) / M;

    const qty = {
      bricks: Math.ceil(brickVol * 500),
      cement: Math.ceil(brickVol * 1.26 + concVol * 8),
      sand: Math.ceil((brickVol * 0.27 + concVol * 0.43) * M),
      agg: Math.ceil(concVol * 0.85 * M),
      steel: Math.ceil(concVol * 100)
    };

    const r = {
      bricks: Number(rates.bricks) || 8,
      cement: Number(rates.cement) || 390,
      sand: Number(rates.sand) || 55,
      agg: Number(rates.agg) || 42,
      steel: Number(rates.steel) || 68,
      labour: Number(rates.labour) || 0
    };

    const amount =
      qty.bricks * r.bricks +
      qty.cement * r.cement +
      qty.sand * r.sand +
      qty.agg * r.agg +
      qty.steel * r.steel +
      r.labour;

    return { fCount, wallLen, colCount, beamLen, qty, amount };
  }

  function scoreVastu(roadDir) {
    const labels = drawings.filter((d) => d.tool === "label" && Number.isFinite(d.x1) && Number.isFinite(d.y1));
    if (!labels.length) return { score: 0, checks: ["आधी 🏠 ऑटो किंवा लेबल्ससह नकाशा तयार करा."] };

    const xs = labels.map((d) => d.x1);
    const ys = labels.map((d) => d.y1);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2 || 1;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2 || 1;
    const rot = ((Number(roadDir) || 0) * Math.PI) / 2;

    const checks = [];
    let sum = 0;
    let matched = 0;

    VASTU_RULES.forEach((rule) => {
      const found = labels.filter((d) => String(d.name || "").includes(rule.key));
      if (!found.length) return;
      matched += 1;

      const avg = found.reduce(
        (acc, d) => {
          const dx = d.x1 - cx;
          const dy = d.y1 - cy;
          return {
            x: acc.x + (dx * Math.cos(rot) - dy * Math.sin(rot)),
            y: acc.y + (dx * Math.sin(rot) + dy * Math.cos(rot))
          };
        },
        { x: 0, y: 0 }
      );
      const dot = Math.sign(avg.x / found.length) * rule.want[0] + Math.sign(avg.y / found.length) * rule.want[1];
      const ok = dot >= 1;
      sum += ok ? 100 : dot === 0 ? 60 : 25;
      checks.push(`${ok ? "✅" : "⚠️"} ${rule.label}: ${ok ? "योग्य दिशेला" : rule.tip}`);
    });

    return { score: matched ? Math.round(sum / matched) : 50, checks };
  }

  function makeCard(id, html) {
    const card = document.createElement("div");
    card.id = id;
    card.className = "card";
    card.hidden = true;
    card.innerHTML = html;
    $("planner").appendChild(card);
    return card;
  }

  function mount() {
    const planner = $("planner");
    const nav = $("app-nav");
    if (!planner || !nav || $("suite-ready")) return;

    const marker = document.createElement("span");
    marker.id = "suite-ready";
    marker.hidden = true;
    planner.appendChild(marker);

    const boqCard = makeCard("boq-card", `
      <h2>📋 BOQ आणि PDF कोटेशन</h2>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-size:12px">
        <label>वीट दर ₹ <input id="boq-r-bricks" type="number" value="8"></label>
        <label>सिमेंट दर ₹ <input id="boq-r-cement" type="number" value="390"></label>
        <label>वाळू दर ₹ <input id="boq-r-sand" type="number" value="55"></label>
        <label>खडी दर ₹ <input id="boq-r-agg" type="number" value="42"></label>
        <label>स्टील दर ₹ <input id="boq-r-steel" type="number" value="68"></label>
        <label>मजुरी ₹ <input id="boq-r-labour" type="number" value="0"></label>
      </div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" id="boq-calc">हिशेब</button>
        <button type="button" id="boq-print">PDF / प्रिंट</button>
        <button type="button" id="boq-txt">TXT</button>
        <button type="button" id="boq-wa">WhatsApp</button>
      </div>
      <pre id="boq-out" style="white-space:pre-wrap;font-size:12px;background:#f4f8f6;padding:8px;border-radius:8px;margin-top:8px"></pre>
    `);

    const vastuCard = makeCard("vastu-card", `
      <h2>🧭 वास्तु तपासणी</h2>
      <label>रस्ता कोणत्या दिशेला?
        <select id="vastu-dir">
          <option value="0">उत्तर</option>
          <option value="1">पूर्व</option>
          <option value="2">दक्षिण</option>
          <option value="3">पश्चिम</option>
        </select>
      </label>
      <button type="button" id="vastu-run" style="margin-top:6px">तपासा</button>
      <div id="vastu-out" style="font-size:12px;margin-top:8px;line-height:1.6"></div>
    `);

    const furnCard = makeCard("furn-card", `
      <h2>🛋️ फर्निचर लेआउट</h2>
      <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:12px">
        <label>X <input id="fn-x" type="number" step="0.5" value="2" style="width:68px"></label>
        <label>Y <input id="fn-y" type="number" step="0.5" value="2" style="width:68px"></label>
      </div>
      <select id="fn-preset" style="margin-top:6px">
        ${FURNITURE_PRESETS.map((p, i) => `<option value="${i}">${p.name} (${p.w}'×${p.h}')</option>`).join("")}
      </select>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" id="fn-add">नकाशात ठेवा</button>
        <button type="button" id="fn-undo">शेवटचे काढा</button>
      </div>
    `);

    const appCard = makeCard("app-card", `
      <h2>📱 अ‍ॅप / APK इंस्टॉल</h2>
      <p style="font-size:12px;color:#334740">Android वर Chrome मधून <b>Add to Home screen</b> किंवा PWA/APK बिल्डर वापरा.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" id="app-install">इंस्टॉल प्रॉम्प्ट</button>
        <button type="button" id="app-copy">लिंक कॉपी</button>
      </div>
      <p id="app-msg" style="font-size:12px;margin-top:6px"></p>
    `);

    const customCard = makeCard("custom-card", `
      <h2>🧩 कस्टम सॉफ्टवेअर जोडणी</h2>
      <input id="cs-url" placeholder="https://... (किंवा खाली HTML पेस्ट करा)">
      <textarea id="cs-html" rows="4" placeholder="ऐच्छिक HTML/JS कोड" style="margin-top:6px;width:100%"></textarea>
      <button type="button" id="cs-open" style="margin-top:6px">उघडा</button>
      <iframe id="cs-frame" sandbox="allow-scripts allow-forms" style="width:100%;height:280px;border:1px solid #cbd5e1;border-radius:8px;margin-top:8px"></iframe>
    `);

    const cards = [boqCard, vastuCard, furnCard, appCard, customCard];
    const toggleCard = (target) => {
      const show = target.hidden;
      closeSheets();
      cards.forEach((c) => { c.hidden = true; c.classList.remove("sheet"); });
      target.hidden = !show;
      if (show) {
        target.style.setProperty("--top", `${nav.getBoundingClientRect().bottom + 6}px`);
        target.classList.add("sheet");
      }
    };

    const addNavBtn = (label, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.onclick = fn;
      nav.appendChild(b);
    };

    addNavBtn("📋 BOQ", () => { toggleCard(boqCard); if (!boqCard.hidden) $("boq-calc").click(); });
    addNavBtn("🧭 वास्तू", () => { toggleCard(vastuCard); if (!vastuCard.hidden) $("vastu-run").click(); });
    addNavBtn("🛋️ फर्निचर", () => toggleCard(furnCard));
    addNavBtn("📱 अ‍ॅप", () => toggleCard(appCard));
    addNavBtn("🧩 कस्टम", () => toggleCard(customCard));

    const reportText = () => {
      const res = calcBoq({
        bricks: $("boq-r-bricks")?.value,
        cement: $("boq-r-cement")?.value,
        sand: $("boq-r-sand")?.value,
        agg: $("boq-r-agg")?.value,
        steel: $("boq-r-steel")?.value,
        labour: $("boq-r-labour")?.value
      });
      return [
        "Easy House Planner - BOQ कोटेशन",
        `मजले: ${res.fCount} | भिंत: ${fmt(res.wallLen)} | कॉलम: ${res.colCount} | बीम: ${fmt(res.beamLen)}`,
        `विटा: ${res.qty.bricks} | सिमेंट: ${res.qty.cement} गोणी`,
        `वाळू: ${res.qty.sand} ft³ | खडी: ${res.qty.agg} ft³ | स्टील: ${res.qty.steel} kg`,
        `अंदाजित एकूण: ₹${res.amount.toLocaleString("en-IN")}`
      ].join("\n");
    };

    $("boq-calc").onclick = () => { $("boq-out").textContent = reportText(); };
    $("boq-txt").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([reportText()], { type: "text/plain;charset=utf-8" }));
      a.download = "house-quotation.txt";
      a.click();
    };
    $("boq-wa").onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent(reportText())}`, "_blank", "noopener");
    $("boq-print").onclick = () => {
      const w = window.open("", "_blank");
      if (!w) return;
      w.document.write(`<pre style="font-family:sans-serif;font-size:16px;padding:20px">${reportText()}</pre>`);
      w.document.close();
      w.print();
    };

    $("vastu-run").onclick = () => {
      const out = scoreVastu($("vastu-dir")?.value);
      $("vastu-out").innerHTML = `<b>वास्तु स्कोअर: ${out.score}/100</b><br>${out.checks.join("<br>")}`;
    };

    $("fn-add").onclick = () => {
      const p = FURNITURE_PRESETS[Number($("fn-preset").value) || 0];
      const x = Number($("fn-x").value) || 0;
      const y = Number($("fn-y").value) || 0;
      undoStack.push([...drawings]);
      drawings.push({
        tool: "label",
        name: p.name,
        dim: `${p.w}'×${p.h}'`,
        x1: x + p.w / 2,
        y1: y + p.h / 2,
        x2: x + p.w / 2,
        y2: y + p.h / 2,
        w: p.w,
        h: p.h,
        fl: floorNow,
        floors: floorCount(),
        _addonFurn: true
      });
      redraw();
      updateSummary();
    };

    $("fn-undo").onclick = () => {
      const idx = [...drawings].map((d, i) => (d._addonFurn ? i : -1)).filter((i) => i >= 0).pop();
      if (idx !== undefined) {
        undoStack.push([...drawings]);
        drawings.splice(idx, 1);
        redraw();
        updateSummary();
      }
    };

    $("app-install").onclick = async () => {
      if (!installPrompt) {
        $("app-msg").textContent = "ब्राउझर मेनूमधून Install / Add to Home screen निवडा.";
        return;
      }
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
    };
    $("app-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        $("app-msg").textContent = "लिंक कॉपी झाली.";
      } catch {
        $("app-msg").textContent = location.href;
      }
    };

    $("cs-open").onclick = () => {
      const frame = $("cs-frame");
      const html = $("cs-html").value.trim();
      const url = $("cs-url").value.trim();
      if (html) frame.srcdoc = html;
      else if (url) frame.src = url;
    };
  }

  new MutationObserver(() => {
    if ($("app-nav") && !$("suite-ready")) mount();
  }).observe(document.body, { childList: true, subtree: true });
  mount();
})();

translateAll();
