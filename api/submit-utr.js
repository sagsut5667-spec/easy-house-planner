import { admin, getUser } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "लॉगिन आवश्यक आहे" });

  const utr = String(req.body?.utr || "").trim();
  if (!/^\d{12}$/.test(utr)) {
    return res.status(400).json({ error: "UTR १२ अंकी असावा" });
  }

  const { count, error: countErr } = await admin
    .from("manual_payments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "pending");

  if (countErr) {
    return res.status(500).json({ error: "प्रलंबित नोंदी तपासता आल्या नाहीत" });
  }
  if ((count ?? 0) >= 3) {
    return res.status(429).json({ error: "आधीच ३ पेमेंट मंजुरीसाठी प्रलंबित आहेत" });
  }

  const pricePaise = Number(process.env.PRICE_PAISE ?? 4900);
  const credits = Number(process.env.CREDITS_PER_PURCHASE ?? 3);

  if (!Number.isFinite(pricePaise) || pricePaise <= 0 || !Number.isInteger(credits) || credits <= 0) {
    return res.status(500).json({ error: "किंमत किंवा क्रेडिट कॉन्फिगरेशन चुकीचे आहे" });
  }

  // रक्कम आणि क्रेडिट्स सर्व्हर ठरवतो, वापरकर्ता नाही.
  const { error } = await admin.from("manual_payments").insert({
    user_id: user.id,
    utr,
    amount_paise: pricePaise,
    credits,
    status: "pending",
  });

  if (error?.code === "23505") {
    return res.status(409).json({ error: "हा UTR आधीच वापरला आहे" });
  }
  if (error) {
    return res.status(500).json({ error: "नोंद करता आली नाही" });
  }

  return res.json({ ok: true });
}
