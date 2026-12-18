import { admin, getUser } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "लॉगिन आवश्यक आहे" });

  const { projectId } = req.body || {};
  const { data: project } = await admin
    .from("projects")
    .select("id, plan_data")
    .eq("id", projectId)
    .eq("user_id", user.id) // फक्त स्वतःचा नकाशा
    .maybeSingle();
  if (!project) return res.status(404).json({ error: "नकाशा सापडला नाही" });

  // मर्यादा सर्व्हरवर तपासली जाते आणि एकाच वेळी कमी होते.
  const { data: left, error } = await admin.rpc("consume_download", {
    p_user: user.id,
    p_project: project.id
  });
  if (error) return res.status(500).json({ error: "तपासणी अयशस्वी" });
  if (left < 0) return res.status(402).json({ error: "डाउनलोड मर्यादा संपली" });

  res.json({ plan: project.plan_data, creditsLeft: left });
}
