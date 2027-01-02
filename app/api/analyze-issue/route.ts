import { supabase } from "../../../lib/supabase";
import { CIVIC_CATEGORIES } from "../../../lib/categories";

const URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only logged-in users may spend your API quota
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please log in", 401);
  const { data: auth } = await supabase.auth.getUser(token);
  if (!auth.user) return fail("Please log in", 401);

  const photo = (await request.formData()).get("photo");
  if (!(photo instanceof File) || !photo.type.startsWith("image/") || photo.size > 4 * 1024 * 1024) {
    return fail("Use an image under 4 MB", 400);
  }

  try {
    const res = await fetch(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY!,
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: `Classify this civic issue photo. Reply as JSON {"title","priority","category","subcategory","description"}. Use only these categories and their sub-categories: ${JSON.stringify(CIVIC_CATEGORIES)}. priority is "Emergency" (immediate danger to people), "High" or "Normal". The title must be under 80 characters. The description must be 2 clear sentences about what is visible. If no civic issue is visible, use empty strings.` },
            { inline_data: { mime_type: photo.type, data: Buffer.from(await photo.arrayBuffer()).toString("base64") } },
          ],
        }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) {
      console.error("Gemini error:", res.status, await res.text());
      return fail("AI is unavailable. Fill the form manually.", 502);
    }
    const data = await res.json();
    const out = JSON.parse(data.candidates[0].content.parts[0].text);
    if (!CIVIC_CATEGORIES[out.category]?.includes(out.subcategory)) {
      return fail("AI could not identify the issue. Fill the form manually.", 422);
    }
    return Response.json({
      title: String(out.title || "").slice(0, 100),
      priority: ["Emergency", "High"].includes(out.priority) ? out.priority : "Normal",
      category: out.category,
      subcategory: out.subcategory,
      description: String(out.description || "").slice(0, 2000),
    });
  } catch (error) {
    console.error(error);
    return fail("AI is unavailable. Fill the form manually.", 502);
  }
}
