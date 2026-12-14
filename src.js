import { createClient } from "@supabase/supabase-js";

// Supabase Dashboard → Project Settings → API येथे हे दोन public values मिळतात.
// Anon/publishable key frontend मध्ये वापरता येतो; service_role key कधीही इथे ठेवू नका.
const SUPABASE_URL = "https://djmrpmxhqtxgcsoeanbv.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_d83M_j0OX8ZQBQtUb9775g_zqyGjRfz";

const $ = (id) => document.getElementById(id);
const message = $("message");
let supabase = null;

function showMessage(text, type = "info") {
  message.textContent = text;
  message.className = `message ${type}`;
}
function setTab(mode) {
  const login = mode === "login";
  $("login-form").hidden = !login;
  $("signup-form").hidden = login;
  $("show-login").classList.toggle("active", login);
  $("show-signup").classList.toggle("active", !login);
  showMessage("");
}
function showUser(user) {
  $("auth-card").hidden = !!user;
  $("user-card").hidden = !user;
  if (user) $("user-email").textContent = user.email || "";
}
function ready() {
  return supabase && !SUPABASE_URL.startsWith("PASTE_") &&
    !SUPABASE_ANON_KEY.startsWith("PASTE_");
}

if (ready()) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  supabase.auth.getSession().then(({ data }) => showUser(data.session?.user ?? null));
  supabase.auth.onAuthStateChange((_event, session) => showUser(session?.user ?? null));
} else {
  showMessage("सेटअप बाकी आहे: src.js मध्ये Supabase Project URL आणि Publishable/Anon Key भरा.", "warning");
}

$("show-login").addEventListener("click", () => setTab("login"));
$("show-signup").addEventListener("click", () => setTab("signup"));

$("signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!ready()) return showMessage("आधी Supabase सेटअप पूर्ण करा.", "error");
  const name = $("signup-name").value.trim();
  const email = $("signup-email").value.trim();
  const password = $("signup-password").value;
  if (password.length < 8) return showMessage("Password किमान 8 अक्षरांचा असावा.", "error");

  const button = $("signup-form").querySelector("button[type=submit]");
  button.disabled = true;
  showMessage("खाते तयार होत आहे...");
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { full_name: name } }
  });
  button.disabled = false;
  if (error) return showMessage(error.message, "error");
  if (data.session) showMessage("खाते तयार झाले. तुम्ही Login झाला आहात.", "success");
  else showMessage("खाते तयार झाले. तुमच्या ई-मेलमधील verification link उघडा; त्यानंतर Login करा.", "success");
  $("signup-form").reset();
});

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!ready()) return showMessage("आधी Supabase सेटअप पूर्ण करा.", "error");
  const email = $("login-email").value.trim();
  const password = $("login-password").value;
  const button = $("login-form").querySelector("button[type=submit]");
  button.disabled = true;
  showMessage("Login तपासत आहोत...");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  button.disabled = false;
  if (error) showMessage(error.message, "error");
  else showMessage("Login यशस्वी.", "success");
});

$("forgot-password").addEventListener("click", async () => {
  if (!ready()) return showMessage("आधी Supabase सेटअप पूर्ण करा.", "error");
  const email = $("login-email").value.trim();
  if (!email) return showMessage("आधी Login मधील Email भरा.", "warning");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/`
  });
  if (error) showMessage(error.message, "error");
  else showMessage("Password reset करण्याची लिंक ई-मेलवर पाठवली आहे.", "success");
});

$("logout").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showMessage(error.message, "error");
  else showMessage("Logout झाले.", "success");
});
