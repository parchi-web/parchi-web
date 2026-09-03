import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { ExtractionUnavailable, renderPage } from "@/server/extraction";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; index: string }> },
) {
  const { id, index } = await params;
  const pageIndex = Number.parseInt(index, 10);

  if (!Number.isInteger(pageIndex) || pageIndex < 0) {
    return NextResponse.json({ error: "not a page" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "sign in first" }, { status: 401 });
  }

  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path, content_type, input_class")
    .eq("id", id)
    .maybeSingle();

  if (!doc) {
    return NextResponse.json({ error: "no such document" }, { status: 404 });
  }
  const { data: blob } = await supabase.storage.from("records").download(doc.storage_path);
  if (!blob) {
    return NextResponse.json({ error: "the original could not be read" }, { status: 404 });
  }

  try {
    const flatten = doc.input_class === "photo" || doc.input_class === "scan";
    const png = await renderPage(blob, id, doc.content_type, pageIndex, flatten);
    return new NextResponse(png, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    const status = err instanceof ExtractionUnavailable ? 503 : 422;
    const message = err instanceof Error ? err.message : "That page could not be rendered.";
    return NextResponse.json({ error: message }, { status });
  }
}
