import { admin, getUser } from "./_lib.js";

// QR फक्त लॉगिन केलेल्यांना, 2 मिनिटांच्या private लिंकने दिसतो.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "लॉगिन आवश्यक आहे" });

  const { data, error } = await admin.storage
    .from("private-assets")
    .createSignedUrl("upi-qr.jpg", 120);
  if (error) return res.status(500).json({ error: "QR मिळाला नाही" });

  res.json({
    url: data.signedUrl,
    amount: Number(process.env.PRICE_PAISE || 4900),
    credits: Number(process.env.CREDITS_PER_PURCHASE || 3)
  });
}
