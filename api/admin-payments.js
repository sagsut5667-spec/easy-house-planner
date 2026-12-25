import { admin, getUser } from "./_lib.js";

// फक्त मालक (ADMIN_EMAIL, सत्यापित ईमेल) वापरू शकतो.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!adminEmail) {
    return res.status(500).json({ error: "ADMIN_EMAIL कॉन्फिगर केलेला नाही" });
  }

  const user = await getUser(req);
  const isOwner =
    Boolean(user?.email_confirmed_at) &&
    user?.email?.trim().toLowerCase() === adminEmail;
  if (!isOwner) return res.status(403).json({ error: "परवानगी नाही" });

  const { action, id } = req.body || {};

  if (action === "list") {
    const { data, error } = await admin
      .from("manual_payments")
      .select("id, utr, amount_paise, credits, created_at")
      .eq("status", "pending")
      .order("created_at");

    if (error) {
      return res.status(500).json({ error: "यादी वाचता आली नाही" });
    }
    return res.json({ items: data || [] });
  }

  if (action === "approve" || action === "reject") {
    if (!id) {
      return res.status(400).json({ error: "id आवश्यक आहे" });
    }

    const status = action === "approve" ? "approved" : "rejected";
    const { data: p, error: updErr } = await admin
      .from("manual_payments")
      .update({ status, decided_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pending")
      .select("user_id, credits")
      .maybeSingle();

    if (updErr) {
      return res.status(500).json({ error: "स्थिती बदलता आली नाही" });
    }
    if (!p) {
      return res.status(409).json({ error: "पेमेंट pending स्थितीत नाही किंवा सापडले नाही" });
    }

    if (status === "approved") {
      const { error: rpcErr } = await admin.rpc("add_credits", {
        p_user: p.user_id,
        p_n: p.credits,
      });
      if (rpcErr) {
        return res.status(500).json({ error: "क्रेडिट जोडण्यात अडचण आली" });
      }
    }

    return res.json({ ok: true, status });
  }

  return res.status(400).json({ error: "चुकीची क्रिया" });
}
