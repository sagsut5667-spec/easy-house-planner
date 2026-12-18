import { admin, getUser } from "./_lib.js";

// फक्त मालक (ADMIN_EMAIL, सत्यापित ईमेल) वापरू शकतो.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const user = await getUser(req);
  const isOwner =
    user?.email_confirmed_at &&
    user.email?.toLowerCase() === String(process.env.ADMIN_EMAIL || "").toLowerCase();
  if (!isOwner) return res.status(403).json({ error: "परवानगी नाही" });

  const { action, id } = req.body || {};

  if (action === "list") {
    const { data } = await admin
      .from("manual_payments")
      .select("id, utr, amount_paise, credits, created_at")
      .eq("status", "pending")
      .order("created_at");
    return res.json({ items: data || [] });
  }

  if (action === "approve" || action === "reject") {
    const status = action === "approve" ? "approved" : "rejected";
    // pending असेल तरच बदलतो, म्हणजे क्रेडिट एकदाच मिळते.
    const { data: p } = await admin
      .from("manual_payments")
      .update({ status, decided_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pending")
      .select("user_id, credits")
      .maybeSingle();
    if (p && status === "approved")
      await admin.rpc("add_credits", { p_user: p.user_id, p_n: p.credits });
    return res.json({ ok: true });
  }

  res.status(400).json({ error: "चुकीची क्रिया" });
}
