import { admin, getUser } from "./_lib.js";

// फक्त मालक (ADMIN_EMAIL) प्रोफाइल मंजूर/नाकारू शकतो.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const user = await getUser(req);
  const isOwner = user?.email_confirmed_at &&
    user.email?.toLowerCase() === String(process.env.ADMIN_EMAIL || "").toLowerCase();
  if (!isOwner) return res.status(403).json({ error: "परवानगी नाही" });

  const { action, id, reason, stamp } = req.body || {};
  if (action === "list") {
    const { data, error } = await admin.from("directory")
      .select("user_id, role, name, city, phone, verify_code, updated_at")
      .eq("status", "pending").order("updated_at");
    return error ? res.status(500).json({ error: error.message }) : res.json({ items: data });
  }
  if (action === "approve" || action === "reject") {
    // तपासल्यानंतर प्रोफाइल बदलले असेल तर मंजुरी लागू होत नाही
    const { data, error } = await admin.from("directory")
      .update({ status: action === "approve" ? "approved" : "rejected", reject_reason: action === "reject" ? String(reason || "").slice(0, 200) : null })
      .eq("user_id", id).eq("updated_at", stamp).eq("status", "pending").select("user_id");
    return error ? res.status(500).json({ error: error.message }) : res.json({ ok: data.length > 0 });
  }
  res.status(400).json({ error: "चुकीची क्रिया" });
}
