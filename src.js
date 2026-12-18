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

  if (currentU
