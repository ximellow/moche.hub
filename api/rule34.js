
export default async function handler(req, res) {
  const apiKey = process.env.RULE34_API_KEY;
  const userId = process.env.RULE34_USER_ID;

  if (!apiKey || !userId) {
    return res.status(500).json({
      error: "API-Zugangsdaten fehlen"
    });
  }

  const tags = String(req.query.tags || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(tag => tag.replace(/[^a-zA-Z0-9_]/g, ""))
    .filter(Boolean)
    .slice(0, 8)
    .join(" ");

  const limit = Math.min(
    Math.max(Number(req.query.limit) || 100, 1),
    100
  );

  const url = new URL(
    "https://api.rule34.xxx/index.php"
  );

  url.searchParams.set("page", "dapi");
  url.searchParams.set("s", "post");
  url.searchParams.set("q", "index");
  url.searchParams.set("json", "1");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("pid", "0");

  if (tags) {
    url.searchParams.set("tags", tags);
  }

  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("user_id", userId);

  try {
    const response = await fetch(url.toString(), {
      headers: {
        Accept: "application/json"
      }
    });

    const body = await response.text();

    if (!response.ok) {
      return res.status(502).json({
        error: "Rule34 API Fehler",
        upstreamStatus: response.status
      });
    }

    let posts;

    try {
      posts = JSON.parse(body);
    } catch {
      return res.status(502).json({
        error: "Ungültige JSON-Antwort"
      });
    }

    if (!Array.isArray(posts)) {
      posts = [];
    }

    function isVideo(fileUrl) {
      if (!fileUrl) return false;

      try {
        const pathname = new URL(
          fileUrl.startsWith("//")
            ? "https:" + fileUrl
            : fileUrl
        ).pathname;

        return /\.(mp4|webm|ogv|ogg|m4v)$/i.test(pathname);
      } catch {
        return /\.(mp4|webm|ogv|ogg|m4v)(?:$|[?#])/i.test(fileUrl);
      }
    }

    const videos = posts
      .filter(post => isVideo(post.file_url))
      .map(post => ({
        id: post.id,
        url: post.file_url.startsWith("//")
          ? "https:" + post.file_url
          : post.file_url,
        tags: post.tags || "",
        score: post.score ?? null
      }));

    const extensions = {};

    for (const post of posts) {
      if (!post.file_url) continue;

      const match = post.file_url.match(
        /\.([a-z0-9]+)(?:[?#]|$)/i
      );

      const ext = match
        ? match[1].toLowerCase()
        : "unknown";

      extensions[ext] = (extensions[ext] || 0) + 1;
    }

    return res.status(200).json({
      searchedTags: tags || "(keine Tags)",
      postsReceived: posts.length,
      count: videos.length,
      extensionsFound: extensions,
      videos
    });

  } catch {
    return res.status(500).json({
      error: "Verbindungsfehler"
    });
  }
}
