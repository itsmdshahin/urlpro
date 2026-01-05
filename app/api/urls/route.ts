import { createRouteHandlerClient } from "@/lib/supabase/server"
import { generateShortCode, isValidUrl } from "@/lib/utils/url-shortener"
import { NextResponse } from "next/server"

const MAX_URLS_PER_USER = 100

export async function POST(request: Request) {
  const supabase = await createRouteHandlerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { originalUrl } = await request.json()
  if (!isValidUrl(originalUrl))
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 })

  const { count } = await supabase
    .from("shortened_urls")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)

  if (count && count >= MAX_URLS_PER_USER) {
    return NextResponse.json({ error: "Upgrade required" }, { status: 400 })
  }

  let shortCode = generateShortCode()
  while (true) {
    const { data } = await supabase
      .from("shortened_urls")
      .select("id")
      .eq("short_code", shortCode)
      .maybeSingle()
    if (!data) break
    shortCode = generateShortCode()
  }

  const { data } = await supabase
    .from("shortened_urls")
    .insert({
      user_id: user.id,
      original_url: originalUrl,
      short_code: shortCode,
    })
    .select()
    .single()

  return NextResponse.json(data, { status: 201 })
}

export async function GET() {
  const supabase = await createRouteHandlerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data } = await supabase
    .from("shortened_urls")
    .select(`id, original_url, short_code, created_at, url_clicks(id)`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  return NextResponse.json(
    data.map((u: any) => ({
      id: u.id,
      original_url: u.original_url,
      short_code: u.short_code,
      created_at: u.created_at,
      clicks: u.url_clicks.length,
    }))
  )
}
