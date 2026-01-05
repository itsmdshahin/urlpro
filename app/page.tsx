import { redirect } from "next/navigation"
import { createServerComponentClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function HomePage() {
  const supabase = await createServerComponentClient()

  //  READ-ONLY (NO COOKIE MUTATION)
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <div className="text-center max-w-2xl">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6">
            URL PRO
          </h1>

          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Create short, shareable links in seconds. Track clicks, manage URLs, and grow your audience.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/login">
              <Button size="lg">Sign In</Button>
            </Link>

            <Link href="/auth/register">
              <Button size="lg" variant="outline" className="bg-transparent">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
