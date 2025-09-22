"use client"

import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Image from "next/image"

interface TestResult {
  ok: boolean;
  version?: string;
  latency?: string;
  host?: string;
  port?: number;
  dbname?: string;
  username?: string;
  error?: string;
}

interface AddResult {
  ok: boolean;
  message?: string;
  error?: string;
  connection?: any;
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [connectionString, setConnectionString] = useState('')
  const [isTestingConnection, setIsTestingConnection] = useState(false)
  const [isSavingConnection, setIsSavingConnection] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [addResult, setAddResult] = useState<AddResult | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  const handleTestConnection = async () => {
    if (!connectionString.trim()) {
      setTestResult({ ok: false, error: 'Please enter a connection string' })
      return
    }

    setIsTestingConnection(true)
    setTestResult(null)
    setAddResult(null)

    try {
      const response = await fetch('/api/db/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ connectionString }),
      })

      const result = await response.json()
      setTestResult(result)
    } catch (error) {
      setTestResult({ ok: false, error: 'Failed to test connection' })
    } finally {
      setIsTestingConnection(false)
    }
  }

  const handleSaveConnection = async () => {
    if (!testResult?.ok) {
      return
    }

    setIsSavingConnection(true)
    setAddResult(null)

    try {
      const response = await fetch('/api/db/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ connectionString }),
      })

      const result = await response.json()
      setAddResult(result)
      
      if (result.ok) {
        setConnectionString('')
        setTestResult(null)
      }
    } catch (error) {
      setAddResult({ ok: false, error: 'Failed to save connection' })
    } finally {
      setIsSavingConnection(false)
    }
  }

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">
                Welcome, {session.user?.name || session.user?.email}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="border-4 border-dashed border-gray-200 rounded-lg p-8">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-green-100">
                <svg
                  className="h-6 w-6 text-green-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                Authentication Successful!
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                You have successfully signed in with GitHub.
              </p>
              <div className="mt-6">
                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="px-4 py-5 sm:p-6">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      User Information
                    </h4>
                    <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Name</dt>
                        <dd className="mt-1 text-sm text-gray-900">
                          {session.user?.name || "Not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Email</dt>
                        <dd className="mt-1 text-sm text-gray-900">
                          {session.user?.email || "Not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Avatar</dt>
                        <dd className="mt-1">
                          {session.user?.image ? (
                            <Image
                              className="h-10 w-10 rounded-full"
                              src={session.user.image}
                              alt="User avatar"
                              width={40}
                              height={40}
                            />
                          ) : (
                            <span className="text-sm text-gray-900">Not provided</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">User ID</dt>
                        <dd className="mt-1 text-sm text-gray-900 font-mono">
                          {(session.user as User)?.id || "Not available"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}


interface User {
  id?: string;
  email?: string;
  name?: string;
}