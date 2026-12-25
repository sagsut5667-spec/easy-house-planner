import { admin, getUser } from "./_lib.js";

// फक्त मालक (ADMIN_EMAIL) प्रोफाइल मंजूर/नाकारू शकतो.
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

  const { action, id, reason, stamp } = req.body || {};

  if (action === "list") {
    const { data, error } = await admin
      .from("directory")
      .select("user_id, role, name, city, phone, verify_code, updated_at")
      .eq("status", "pending")
      .order("updated_at");

    if (error) {
      return res.status(500).json({ error: "यादी वाचता आली नाही" });
    }
    return res.json({ items: data || [] });
  }

  if (action === "approve" || action === "reject") {
    const userId = String(id || "").trim();
    const expectedStamp = String(stamp || "").trim();
    if (!userId || !expectedStamp) {
      return res.status(400).json({ error: "id आणि stamp आवश्यक आहेत" });
    }

    const nextStatus = action === "approve" ? "approved" : "rejected";
    const rejectReason =
      action === "reject" ? String(reason || "").trim().slice(0, 200) || null : null;

    // तपासल्यानंतर प्रोफाइल बदलले असेल तर मंजुरी लागू होत नाही
    const { data, error } = await admin
      .from("directory")
      .update({
        status: nextStatus,
        reject_reason: rejectReason,
      })
      .eq("user_id", userId)
      .eq("updated_at", expectedStamp)
      .eq("status", "pending")
      .select("user_id");

    if (error) {
      return res.status(500).json({ error: "स्थिती बदलता आली नाही" });
    }
    if (!data || data.length === 0) {
      return res.status(409).json({
        ok: false,
        error: "प्रोफाइल आधीच बदलले आहे किंवा pending स्थितीत नाही",
      });
    }

    return res.json({ ok: true, status: nextStatus });
  }

  return res.status(400).json({ error: "चुकीची क्रिया" });
}
