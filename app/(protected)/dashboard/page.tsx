"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "sonner"
import { Copy, Trash2, LogOut } from "lucide-react"
import { truncateUrl } from "@/lib/utils/url-shortener"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface ShortenedURL {
  id: string
  original_url: string
  short_code: string
  clicks: number
  created_at: string
}

const FREE_LIMIT = 100

export default function DashboardPage() {
  const [urls, setUrls] = useState<ShortenedURL[]>([])
  const [originalUrl, setOriginalUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [fetchingUrls, setFetchingUrls] = useState(true)
  const [user, setUser] = useState<{ email?: string } | null>(null)
  const [showUpgrade, setShowUpgrade] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push("/auth/login")
      return
    }

    setUser(user)
    fetchUrls()
  }

  const fetchUrls = async () => {
    try {
      const response = await fetch("/api/urls")
      if (!response.ok) throw new Error("Failed to fetch URLs")
      const data = await response.json()
      setUrls(data)
    } catch {
      toast.error("Failed to load URLs")
    } finally {
      setFetchingUrls(false)
    }
  }

  const handleCreateUrl = async (e: React.FormEvent) => {
    e.preventDefault()

    if (urls.length >= FREE_LIMIT) {
      setShowUpgrade(true)
      return
    }

    setLoading(true)

    try {
      const response = await fetch("/api/urls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalUrl }),
      })

      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || "Failed to create short URL")
        return
      }

      setUrls([data, ...urls])
      setOriginalUrl("")
      toast.success("Short URL created!")
    } catch {
      toast.error("Server error")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUrl = async (id: string) => {
    if (!confirm("Are you sure you want to delete this URL?")) return

    try {
      const response = await fetch(`/api/urls/${id}`, {
        method: "DELETE",
      })

      if (!response.ok) throw new Error()

      setUrls(urls.filter((u) => u.id !== id))
      toast.success("URL deleted")
    } catch {
      toast.error("Failed to delete URL")
    }
  }

  const handleCopyUrl = (code: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/r/${code}`)
    toast.success("Copied!")
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between">
          <div>
            <h1 className="text-xl font-bold">Dashboard</h1>
            <p className="text-sm text-gray-500">{user?.email}</p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Create */}
        <Card className="p-6 mb-6">
          <h2 className="text-lg font-bold mb-4">Create Short URL</h2>
          <form onSubmit={handleCreateUrl} className="flex gap-2">
            <Input
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://example.com"
              required
            />
            <Button disabled={loading}>
              {loading ? "Creating..." : "Shorten"}
            </Button>
          </form>

          <p className="text-sm text-gray-500 mt-2">
            {urls.length}/{FREE_LIMIT} URLs used
          </p>
        </Card>

        {/* Table */}
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Original</TableHead>
                <TableHead>Short</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fetchingUrls ? (
                <TableRow>
                  <TableCell colSpan={4}>Loading...</TableCell>
                </TableRow>
              ) : (
                urls.map((url) => (
                  <TableRow key={url.id}>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {truncateUrl(url.original_url)}
                          </TooltipTrigger>
                          <TooltipContent>
                            {url.original_url}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <a
                        href={`/r/${url.short_code}`}
                        target="_blank"
                        className="text-blue-600"
                      >
                        /r/{url.short_code}
                      </a>
                    </TableCell>
                    <TableCell>{url.clicks}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <button onClick={() => handleCopyUrl(url.short_code)}>
                          <Copy className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteUrl(url.id)}>
                          {/*<Trash2 className="w-4 h-4 text-red-500" />*/}
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Upgrade Modal */}
      {showUpgrade && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-2">Upgrade Required 🚀</h2>
            <p className="text-gray-600 mb-4">
              You’ve reached the free limit of 100 URLs. Upgrade to continue.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowUpgrade(false)}>
                Cancel
              </Button>
              <Button onClick={() => router.push("/pricing")}>
                Upgrade Now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
