import { authenticateAdmin } from "@/lib/auth";
import { errorResponse, json, readBody, unauthorized } from "@/lib/api";
import { ContentError } from "@/lib/content";
import { correctPublishedNews } from "@/lib/news-correction";
import { newsCorrectionSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  if (!authenticateAdmin(req)) return unauthorized();
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return json({ error: "يتطلب التصحيح طلب JSON." }, 415);
  }
  const body = await readBody(req, newsCorrectionSchema);
  if (!body.ok) return body.response;
  try {
    return json({ ok: true, ...await correctPublishedNews(body.data) });
  } catch (error) {
    if (error instanceof ContentError) return errorResponse(error);
    // Drizzle errors include the complete parameter list, including private excerpts.
    console.error("[admin] correction failed", body.data.articleId, body.data.version);
    return json({ error: "تعذّر حفظ التصحيح." }, 500);
  }
}
