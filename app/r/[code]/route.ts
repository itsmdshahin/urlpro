import { createRouteHandlerClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const supabase = await createRouteHandlerClient()
    const { code } = await params

    // 1️⃣ Find short URL
    const { data: url, error } = await supabase
      .from("shortened_urls")
      .select("id, original_url, clicks")
      .eq("short_code", code)
      .single()

    if (error || !url) {
      return NextResponse.redirect(new URL("/", request.url))
    }

    // 2️⃣ Track click in url_clicks table (PUBLIC INSERT ALLOWED)
    await supabase.from("url_clicks").insert({
      url_id: url.id,
    })

    // 3️⃣ Increment clicks count in shortened_urls table
    await supabase
      .from("shortened_urls")
      .update({ clicks: (url.clicks || 0) + 1 })
      .eq("id", url.id)

    // 4️⃣ Redirect to original URL
    return NextResponse.redirect(url.original_url)
  } catch (error) {
    return NextResponse.redirect(new URL("/", request.url))
  }
}
