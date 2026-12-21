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
    if (currentUser && wasHidden) setTimeout(resizeCanvas, 50);
  }

    if (currentUser) refreshMaps();
}

// Authentication tabs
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
  redraw();
}

// ===== Drawing: real feet, AutoCAD-style but simple =====
const PLAN_VERSION = 2;
const SNAP = 0.25; // फूट = 3 इंच
const ORIGIN = { x: 30, y: 30 };
let pxPerFt = 15;
let orthoOn = true;
let isDrawing = false;
let startPoint = null;

// opts: [मूल्य, नाव]. wall/foundation/door/window = फूट, column/beam = इंच (रुंदी, खोली), footing = फूट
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
  const t = Math.round(ft * 4) * 3; // जवळच्या 3 इंचांपर्यंत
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
  return {
    x: snap((event.clientX - r.left - ORIGIN.x) / pxPerFt),
    y: snap((event.clientY - r.top - ORIGIN.y) / pxPerFt)
  };
}

function endPoint(a, raw, tool, size) {
  let vx = raw.x - a.x;
  let vy = raw.y - a.y;
  if (tool === "room") return { x: a.x + vx, y: a.y + vy };
  if (orthoOn) {
    if (Math.abs(vx) >= Math.abs(vy)) vy = 0;
    else vx = 0;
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
    return { tool, x1: a.x, y1: a.y, x2: a.x, y2: a.y, size };
  }
  const b = endPoint(a, raw, tool, size);
  if (Math.hypot(b.x - a.x, b.y - a.y) < SNAP) return null;
  return { tool, x1: a.x, y1: a.y, x2: b.x, y2: b.y, size };
}

function startDrawing(event) {
  if (!currentUser || !canvas) return;
  isDrawing = true;
  startPoint = getCanvasPoint(event);
  canvas.setPointerCapture(event.pointerId);
}

function stopDrawing(event) {
  if (!isDrawing || !canvas) return;
  const item = startPoint ? buildItem(startPoint, getCanvasPoint(event)) : null;
  if (item) {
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
  const item = buildItem(startPoint, getCanvasPoint(event));
  if (item) drawItem(item, true);
}

function lineBetween(a, b) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function label(x, y, text) {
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

function drawItem(it, preview) {
  const a = toPx(it.x1, it.y1);
  const b = toPx(it.x2, it.y2);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const len = Math.hypot(it.x2 - it.x1, it.y2 - it.y1);
  const blue = "#1976d2";
  ctx.save();
  ctx.setLineDash([]);

  if (it.tool === "wall") {
    ctx.strokeStyle = preview ? blue : "#202020";
    ctx.lineWidth = Math.max(2, it.size * pxPerFt);
    lineBetween(a, b);
    label(mid.x, mid.y - 12, fmt(len));
  } else if (it.tool === "foundation") {
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = preview ? blue : "#8d6e63";
    ctx.lineWidth = Math.max(2, it.size * pxPerFt);
    lineBetween(a, b);
    ctx.globalAlpha = 1;
    label(mid.x, mid.y - 12, `${fmt(len)} (F ${fmt(it.size)})`);
  } else if (it.tool === "beam") {
    ctx.setLineDash([7, 4]);
    ctx.strokeStyle = preview ? blue : "#1565c0";
    ctx.lineWidth = 2;
    lineBetween(a, b);
    label(mid.x, mid.y - 12, `${fmt(len)} (${it.size[0]}x${it.size[1]})`);
  } else if (it.tool === "plot") {
    ctx.setLineDash([10, 5]);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 2;
    lineBetween(a, b);
    label(mid.x, mid.y - 12, it.text || fmt(len));
  } else if (it.tool === "door") {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.strokeStyle = preview ? blue : "#6d4c41";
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
    ctx.strokeStyle = preview ? blue : "#0288d1";
    ctx.lineWidth = 2;
    lineBetween({ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny });
    lineBetween({ x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny });
    label(mid.x, mid.y - 12, fmt(len));
  } else if (it.tool === "room") {
    ctx.strokeStyle = preview ? blue : "#555";
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    label(mid.x, mid.y, `${fmt(Math.abs(it.x2 - it.x1))} x ${fmt(Math.abs(it.y2 - it.y1))}`);
  } else if (it.tool === "column") {
    const w = Math.max(6, (it.size[0] / 12) * pxPerFt);
    const h = Math.max(6, (it.size[1] / 12) * pxPerFt);
    ctx.fillStyle = preview ? blue : "#d32f2f";
    ctx.fillRect(a.x - w / 2, a.y - h / 2, w, h);
    label(a.x, a.y - h / 2 - 8, `${it.size[0]}x${it.size[1]}`);
  } else if (it.tool === "footing") {
    const w = it.size[0] * pxPerFt;
    const h = it.size[1] * pxPerFt;
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = preview ? blue : "#2e7d32";
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x - w / 2, a.y - h / 2, w, h);
    label(a.x, a.y + h / 2 + 9, `${it.size[0]}'x${it.size[1]}'`);
  }
  ctx.restore();
}

function redraw() {
  if (!ctx || !canvas) return;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);
  ctx.lineWidth = 1;
  ctx.font = "9px sans-serif";
  ctx.fillStyle = "#999";
  for (let i = 0; ORIGIN.x + i * pxPerFt < W; i++) {
    const x = ORIGIN.x + i * pxPerFt;
    ctx.strokeStyle = i % 5 === 0 ? "#c4c4c4" : "#ececec";
    lineBetween({ x, y: 0 }, { x, y: H });
    if (i % 5 === 0) ctx.fillText(`${i}'`, x + 2, 10);
  }
  for (let j = 0; ORIGIN.y + j * pxPerFt < H; j++) {
    const y = ORIGIN.y + j * pxPerFt;
    ctx.strokeStyle = j % 5 === 0 ? "#c4c4c4" : "#ececec";
    lineBetween({ x: 0, y }, { x: W, y });
    if (j % 5 === 0 && j) ctx.fillText(`${j}'`, 2, y - 2);
  }
  drawings.forEach((it) => drawItem(it, false));
}

function fillSizes() {
  const s = $("size-select");
  if (!s) return;
  const cfg = TOOL_SIZES[currentTool];
  s.innerHTML = cfg.opts.map((o, i) => `<option value="${i}">${cfg.label}: ${o[1]}</option>`).join("");
  s.value = String(cfg.def);
}

function chooseTool(tool) {
  currentTool = tool;
  document.querySelectorAll(".tool-button").forEach((b) => b.classList.remove("active"));
  $(`draw-${tool}`)?.classList.add("active");
  fillSizes();
}

function undoDrawing() {
  if (!undoStack.length) return;
  drawings = undoStack.pop();
  redraw();
  updateSummary();
}

function updateSummary() {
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
  [["column", "कॉलम"], ["beam", "बीम"], ["footing", "फुटिंग"], ["foundation", "फाउंडेशन"]].forEach(([tool, name]) => {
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
    <input id="exact-length" type="number" min="0" step="0.25" inputmode="decimal" placeholder="अचूक लांबी (फूट)">
    <button type="button" id="ortho-btn">सरळ रेषा: चालू</button>
    <button type="button" id="zoom-out">−</button><button type="button" id="zoom-in">＋</button>`;
  holder.before(bar);
  const summary = document.createElement("p");
  summary.id = "plan-summary";
  holder.after(summary);
  $("ortho-btn").onclick = () => {
    orthoOn = !orthoOn;
    $("ortho-btn").textContent = `सरळ रेषा: ${orthoOn ? "चालू" : "बंद"}`;
  };
  $("zoom-in").onclick = () => { pxPerFt = Math.min(60, pxPerFt * 1.25); redraw(); };
  $("zoom-out").onclick = () => { pxPerFt = Math.max(5, pxPerFt / 1.25); redraw(); };
  fillSizes();
  updateSummary();
}

// Create plot outline (खऱ्या फुटांत)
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

  const H = Math.min(left, right);
  const cx = Math.max(front, back) / 2;
  pxPerFt = Math.max(6, Math.min(40, (canvas.clientWidth - 60) / Math.max(front, back), (canvas.clientHeight - 60) / H));
  const P = [
    { x: cx - front / 2, y: 0 },
    { x: cx + front / 2, y: 0 },
    { x: cx + back / 2, y: H },
    { x: cx - back / 2, y: H }
  ];
  const names = [fmt(front), fmt(right), fmt(back), fmt(left)];
  undoStack.push([...drawings]);
  drawings = P.map((p, i) => {
    const q = P[(i + 1) % 4];
    return { tool: "plot", x1: p.x, y1: p.y, x2: q.x, y2: q.y, size: 0, text: names[i] };
  });
  redraw();
  updateSummary();
  showMessage("प्लॉटचा आराखडा तयार झाला. मापे फुटांत आहेत.");
}

// Save to Supabase (RLS: only own maps)
async function savePlan() {
  if (!currentUser) {
    showMessage("आधी लॉगिन करा.", true);
    return;
  }

  const plan_data = { v: PLAN_VERSION, drawings };
  const updated_at = new Date().toISOString();

  const query = currentProjectId
    ? supabase
        .from("projects")
        .update({ plan_data, updated_at })
        .eq("id", currentProjectId)
    : supabase
        .from("projects")
        .insert({ user_id: currentUser.id, plan_data });

  const { data, error } = await query.select("id").single();

  if (error) {
    showMessage(error.message, true);
    return;
  }

  currentProjectId = data.id;
  showMessage("नकाशा सुरक्षितपणे जतन झाला.");
  refreshMaps();
}

async function loadPlan() {
  if (!currentUser) return;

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

// Server API helper
async function api(path, body = {}) {
  const {
    data: { session }
  } = await supabase.auth.getSession();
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

// SMS login (SMS gateway keys stay in Supabase dashboard)
async function sendOtp() {
  const phone = $("phone-input").value.trim();
  const { error } = await supabase.auth.signInWithOtp({ phone });
  showMessage(error ? error.message : "OTP पाठवला आहे.", !!error);
}

async function verifyOtp() {
  const phone = $("phone-input").value.trim();
  const token = $("otp-input").value.trim();
  const { data, error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: "sms"
  });
  if (error) return showMessage(error.message, true);
  currentUser = data.user;
  updateUserScreen();
}// My maps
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
    o.textContent = `${p.title || "नकाशा"} ${i + 1} – ${new Date(
      p.updated_at
    ).toLocaleDateString()}`;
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
    .select("id, plan_data")
    .eq("id", id)
    .single();
  if (error) return showMessage(error.message, true);

  currentProjectId = data.id;
  setDrawings(planDrawings(data.plan_data));
  redraw();
}

// Download (limit checked on the server)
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

// Payment by UPI QR + manual approval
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
    box("pay-box").innerHTML = `<p>₹${q.amount / 100} भरा (${
      q.credits
    } डाउनलोड). पैसे भरल्यावर १२ अंकी UTR / Ref No. टाका.</p>
      <img src="${q.url}" alt="UPI QR" style="max-width:260px;width:100%">
      <input id="utr-input" placeholder="UTR (१२ अंक)" inputmode="numeric" maxlength="12">
      <button id="submit-utr" type="button">UTR सादर करा</button>`;
    $("submit-utr").onclick = submitUtr;
  } catch (e) {
    showMessage(e.message, true);
  }
}

async function submitUtr() {
  try {
    await api("/api/submit-utr", { utr: $("utr-input").value });
    box("pay-box").textContent =
      "UTR मिळाला. मंजुरी झाल्यावर डाउनलोड मिळतील.";
  } catch (e) {
    showMessage(e.message, true);
  }
}

// Owner only: pending payments (others get 403 and see nothing)
async function loadAdminPanel() {
  try {
    const { items } = await api("/api/admin-payments", { action: "list" });
    const el = box("admin-box");
    el.innerHTML = `<h4>प्रलंबित पेमेंट (${items.length})</h4>`;
    items.forEach((p) => {
      const row = document.createElement("div");
      row.textContent = `UTR ${p.utr} – ₹${p.amount_paise / 100} `;
      ["approve", "reject"].forEach((action) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = action === "approve" ? "मंजूर" : "नाकारा";
        b.onclick = async () => {
          await api("/api/admin-payments", { action, id: p.id });
          loadAdminPanel();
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
    drawings = [];
    undoStack = [];
    redraw();
    showMessage("नवीन रिकामा नकाशा तयार. जतन केल्यावर तो वेगळा नकाशा म्हणून साठेल.");
  };
  $("open-map").after(newMapButton);
  injectDrawingTools();
}

// Events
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

// Start app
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
