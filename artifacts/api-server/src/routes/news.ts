import { Router } from "express";
import { XMLParser } from "fast-xml-parser";

const router = Router();

const RSS_URL =
  "https://news.google.com/rss/search?q=FIFA+Coupe+du+Monde+2026&hl=fr&gl=FR&ceid=FR:fr";

const CACHE_TTL = 10 * 60 * 1000; // 10 min
let cache: NewsItem[] | null = null;
let cacheAt = 0;

export interface NewsItem {
  titre: string;
  source: string;
  url: string;
  date: string;
  dateISO: string;
}

function parseRss(xml: string): NewsItem[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  const result = parser.parse(xml) as any;
  const items: any[] = result?.rss?.channel?.item ?? [];

  return items
    .slice(0, 20)
    .map((item: any) => {
      const rawUrl: string = item.link ?? item.guid ?? "";
      // Google News wraps the real URL in a redirect — extract the original URL from
      // the <source> tag or fall back to the Google News link directly.
      const sourceUrl: string =
        typeof item.source === "object"
          ? (item.source["@_url"] ?? "")
          : "";
      const sourceLabel: string =
        typeof item.source === "object"
          ? (item.source["#text"] ?? "")
          : (String(item.source ?? "").trim());

      const pubDate: string = item.pubDate ?? "";
      const dateISO = pubDate ? new Date(pubDate).toISOString() : new Date().toISOString();
      const date = pubDate
        ? new Date(pubDate).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "";

      // Clean up HTML entities in title
      const titre = String(item.title ?? "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s*-\s*[^-]+$/, "") // strip " - Source" suffix Google appends
        .trim();

      return {
        titre,
        source: sourceLabel || new URL(sourceUrl || rawUrl || "https://news.google.com").hostname.replace("www.", ""),
        url: rawUrl,
        date,
        dateISO,
      };
    })
    .filter((n) => n.titre.length > 0 && n.url.length > 0);
}

router.get("/wc/news", async (req, res) => {
  const now = Date.now();

  if (cache && now - cacheAt < CACHE_TTL) {
    res.json(cache);
    return;
  }

  try {
    const rssRes = await fetch(RSS_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; WorldCupApp/1.0)",
        "Accept": "application/rss+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!rssRes.ok) {
      req.log.warn({ status: rssRes.status }, "News RSS fetch failed");
      res.json(cache ?? []);
      return;
    }

    const xml = await rssRes.text();
    const items = parseRss(xml);
    cache = items;
    cacheAt = now;
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch news");
    res.json(cache ?? []);
  }
});

export default router;
