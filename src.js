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

  if (currentUser) refreshMaps();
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
}

// ===== Drawing: real feet, AutoCAD-style but simple =====
const PLAN_VERSION = 2;
const COLORS = { plot: "#111111", wall: "#795548", door: "#ef6c00", window: "#1e88e5", room: "#8e24aa", column: "#d32f2f", beam: "#2e7d32", footing: "#c49000", foundation: "#757575" };
const EDIT_TOOLS = { move: "हलवा", erase: "पुसा", copy: "कॉपी", rotate: "फिरवा", offset: "ऑफसेट" };
let autoAngle = true;
const SNAP = 0.25;
const ORIGIN = { x: 30, y: 30 };
let pxPerFt = 15;
let isDrawing = false;
let startPoint = null;

const TOOL_SIZES = {
  wall: { label: "भिंत जाडी", def: 2, opts: [[0.375, '4.5"'], [0.5, '6"'], [0.75, '9"']] },
  door: { label: "दरवाजा", def: 1, opts: [[2.5, "2.5'"], [3, "3'"], [3.5, "3.5'"]] },
  window: { label: "खिडकी", def: 1, opts: [[3, "3'"], [4, "4'"], [5, "5'"]] },
  room: { label: "खोली", def: 0, opts: [[0, "आकारानुसार"]] },
  column: { label: "कॉलम (इंच)", def: 1, opts: [[[9, 9], "9x9"], [[9, 12], "9x12"], [[12, 12], "12x12"], [[12, 15], "12x15"]] },
  beam: { label: "बीम (इंच)", def: 0, opts: [[[9, 12], "9x12"], [[9, 15], "9x15"], [[9, 18], "9x18"]] },
  footing: { label: "फुटिंग (फूट)", def: 1, opts: [[[3, 3], "3x3"], [[4, 4], "4x4"], [[5, 5], "5x5"], [[6, 6], "6x6"]] },
  foundation: { label: "फाउंडेशन रुंदी", def: 1, opts: [[1.5, "1.5'"], [2, "2'"], [3, "3'"]] }
};

const snap = (v) => Math.round(v / SNAP) * SNAP;
const toPx = (x, y) => ({ x: ORIGIN.x + x * pxPerFt, y: ORIGIN.y + y * pxPerFt });

function fmt(ft) {
  const t = Math.round(ft * 4) * 3;
  const f = Math.floor(t / 12);
  const i = t % 12;
  return i ? `${f}'${i}"` : `${f}'`;
}

function currentSize() {
  const cfg = TOOL_SIZES[currentTool];
  const idx = Number($("size-select")?.value ?? cfg.def);
  return (cfg.opts[idx] || cfg.opts[cfg.def])[0];
}

function getCanvasPoint(event) {
  const r = canvas.getBoundingClientRect();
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
    if (hit) return hit;
  }
  return {
    x: snap((event.clientX - r.left - ORIGIN.x) / pxPerFt),
    y: snap((event.clientY - r.top - ORIGIN.y) / pxPerFt)
  };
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
  if (tool === "column" || tool === "footing") {
    const ang = autoAngle ? plotAngle(0) : (Number($("angle-input")?.value) || 0) * Math.PI / 180;
    return { tool, x1: a.x, y1: a.y, x2: a.x, y2: a.y, size, ang };
  }
  const b = endPoint(a, raw, tool, size);
  if (Math.hypot(b.x - a.x, b.y - a.y) < SNAP) return null;
  return { tool, x1: a.x, y1: a.y, x2: b.x, y2: b.y, size };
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
    if (["plot", "garden", "pool"].includes(d.tool) || !onFloor(d)) return;
    let dist = segDist(p, { x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 });
    if (d.tool === "room") {
      const q = turn(p, { x: (d.x1 + d.x2) / 2, y: (d.y1 + d.y2) / 2 }, -(d.ang || 0));
      const c = [{ x: d.x1, y: d.y1 }, { x: d.x2, y: d.y1 }, { x: d.x2, y: d.y2 }, { x: d.x1, y: d.y2 }];
      dist = Math.min(...c.map((a, j) => segDist(q, a, c[(j + 1) % 4])));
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
    if (d.tool === "room" || d.tool === "column" || d.tool === "footing") return { ...d, ang: (d.ang || 0) + t };
    const c = { x: (d.x1 + d.x2) / 2, y: (d.y1 + d.y2) / 2 };
    const a = turn({ x: d.x1, y: d.y1 }, c, t);
    const b = turn({ x: d.x2, y: d.y2 }, c, t);
    return { ...d, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  }
  if (currentTool === "offset") {
    const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
    if (!len || d.tool === "room") return null;
    const nx = -(d.y2 - d.y1) / len;
    const ny = (d.x2 - d.x1) / len;
    const side = dx * nx + dy * ny;
    const dist = Number($("exact-length")?.value) || Math.abs(side);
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
  pxPerFt = Math.max(3, Math.min((canvas.clientWidth - ORIGIN.x - 20) / mx, (canvas.clientHeight - ORIGIN.y - 20) / my));
}

let dimsOn = true;

function dimensionLines(list) {
  const walls = list.filter((d) => d.tool === "wall");
  if (!walls.length) return [];
  const xs = walls.flatMap((d) => [d.x
