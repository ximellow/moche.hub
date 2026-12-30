
export default async function handler(req, res) {
  const apiKey = process.env.RULE34_API_KEY;
  const userId = process.env.RULE34_USER_ID;

  if (!apiKey || !userId) {
    return res.status(500).json({
      error: "API-Zugangsdaten fehlen"
    });
  }

  const tags = String(req.query.tags || "")
    .replace(/[^a-zA-Z0-9_ ]/g, "")
    .slice(0, 150);

  const url = new URL("https://api.rule34.xxx/index.php");
  url.searchParams.set("page", "dapi");
  url.searchParams.set("s", "post");
  url.searchParams.set("q", "index");
  url.searchParams.set("json", "1");
  url.searchParams.set("limit", "20");
  url.searchParams.set("tags", tags);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("user_id", userId);

  try {
    const response = await fetch(url);
    if (!response.ok) {
      return res.status(502).json({ error: "Rule34 API nicht erreichbar" });
    }

    const data = await response.json();
    return res.status(200).json(
      Array.isArray(data) ? data : []
    );
  } catch {
    return res.status(500).json({ error: "Abruf fehlgeschlagen" });
  }
}
