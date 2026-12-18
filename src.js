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

let isDrawing = false;
let startPoint = null;

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

function startDrawing(event) {
  if (!currentUser || !canvas) return;

  isDrawing = true;
  startPoint = getCanvasPoint(event);
  canvas.setPointerCapture(event.pointerId);
}

function stopDrawing(event) {
  if (!isDrawing || !canvas) return;

  const endPoint = getCanvasPoint(event);

  if (startPoint) {
    undoStack.push([...drawings]);

    drawings.push({
      tool: currentTool,
      x1: startPoint.x,
      y1: startPoint.y,
      x2: endPoint.x,
      y2: endPoint.y
    });
  }

  isDrawing = false;
  startPoint = null;
  redraw();
}

function drawOnCanvas(event) {
  if (!isDrawing || !startPoint) return;

  const point = getCanvasPoint(event);
  redraw();

  ctx.save();
  ctx.strokeStyle = "#1976d2";
  ctx.lineWidth = 3;

  ctx.beginPath();

  if (currentTool === "wall") {
    ctx.moveTo(startPoint.x, startPoint.y);
    ctx.lineTo(point.x, point.y);
  } else if (currentTool === "door") {
    ctx.arc(startPoint.x, startPoint.y, 18, 0, Math.PI / 2);
  } else if (currentTool === "window") {
    ctx.moveTo(startPoint.x, startPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.moveTo(startPoint.x, startPoint.y + 5);
    ctx.lineTo(point.x, point.y + 5);
  } else {
    ctx.rect(
      startPoint.x,
      startPoint.y,
      point.x - startPoint.x,
      point.y - startPoint.y
    );
  }

  ctx.stroke();
  ctx.restore();
}

function redraw() {
  if (!ctx || !canvas) return;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = "#dddddd";
  ctx.lineWidth = 1;

  for (let x = 0; x < width; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y < height; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  drawings.forEach((item) => {
    ctx.strokeStyle = "#202020";
    ctx.lineWidth = item.tool === "wall" ? 4 : 2;
    ctx.beginPath();

    if (item.tool === "wall") {
      ctx.moveTo(item.x1, item.y1);
      ctx.lineTo(item.x2, item.y2);
    } else if (item.tool === "door") {
      ctx.arc(item.x1, item.y1, 18, 0, Math.PI / 2);
    } else if (item.tool === "window") {
      ctx.moveTo(item.x1, item.y1);
      ctx.lineTo(item.x2, item.y2);
      ctx.moveTo(item.x1, item.y1 + 5);
      ctx.lineTo(item.x2, item.y2 + 5);
    } else {
      ctx.rect(
        item.x1,
        item.y1,
        item.x2 - item.x1,
        item.y2 - item.y1
      );
    }

    ctx.stroke();
  });
}

function chooseTool(tool) {
  currentTool = tool;

  document.querySelectorAll(".tool-button").forEach((button) => {
    button.classList.remove("active");
  });

  const selected = $(`draw-${tool}`);
  if (selected) selected.classList.add("active");
}

function undoDrawing() {
  if (!undoStack.length) return;

  drawings = undoStack.pop();
  redraw();
}// Create plot outline
function createPlot() {
  if (!currentUser) {
    showMessage("नकाशा तयार करण्यासाठी आधी लॉगिन करा.", true);
    return;
  }

  const front = Number($("plot-front")?.value);
  const back = Number($("plot-back")?.value);
  const left = Number($("plot-left")?.value);
  const right = Number($("plot-right")?.value);

  if (![front, back, left, right].every((value) => value > 0)) {
    showMessage("प्लॉटची चारही मापे योग्य भरा.", true);
    return;
  }

  if (!canvas || !ctx) setupCanvas();

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const scale = Math.min(
    (width - 60) / Math.max(front, back),
    (height - 60) / Math.max(left, right)
  );

  const topWidth = front * scale;
  const bottomWidth = back * scale;
  const sideHeight = Math.min(left, right) * scale;

  const center = width / 2;

  undoStack.push([...drawings]);

  drawings = [
    {
      tool: "wall",
      x1: center - topWidth / 2,
      y1: 30,
      x2: center + topWidth / 2,
      y2: 30
    },
    {
      tool: "wall",
      x1: center - bottomWidth / 2,
      y1: 30 + sideHeight,
      x2: center + bottomWidth / 2,
      y2: 30 + sideHeight
    },
    {
      tool: "wall",
      x1: center - topWidth / 2,
      y1: 30,
      x2: center - bottomWidth / 2,
      y2: 30 + sideHeight
    },
    {
      tool: "wall",
      x1: center + topWidth / 2,
      y1: 30,
      x2: center + bottomWidth / 2,
      y2: 30 + sideHeight
    }
  ];

  redraw();
  showMessage("प्लॉटचा प्राथमिक आराखडा तयार झाला.");
}

// Save to Supabase (RLS: only own maps)
async function savePlan() {
  if (!currentUser) {
    showMessage("आधी लॉगिन करा.", true);
    return;
  }

  const plan_data = { drawings };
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
    drawings = Array.isArray(data.plan_data?.drawings)
      ? data.plan_data.drawings
      : [];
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
  drawings = data.plan_data?.drawings || [];
  redraw();
}

// Download (limit checked on the server)
async function downloadPng() {
  if (!currentProjectId) return showMessage("आधी नकाशा जतन करा.", true);

  try {
    const r = await api("/api/download", { projectId: currentProjectId });
    drawings = r.plan?.drawings || [];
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
