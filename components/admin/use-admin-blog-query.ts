import { useEffect, useMemo, useState } from "react"
import { AdminBlogError } from "./admin-blog-api"

export function useAdminBlogQuery<T>(
  path: string | null,
  read: (path: string, signal: AbortSignal) => Promise<T>,
  delay = 0
) {
  const [revision, setRevision] = useState(0)
  const key = useMemo(
    () => (path ? { path, revision } : null),
    [path, revision]
  )
  const [result, setResult] = useState<{
    key: NonNullable<typeof key>
    data?: T
    error?: AdminBlogError
  }>()
  useEffect(() => {
    if (!path || !key) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const data = await read(path, controller.signal)
        if (!controller.signal.aborted) setResult({ key, data })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({
            key,
            error:
              error instanceof AdminBlogError ? error : new AdminBlogError(0),
          })
        }
      }
    }, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [path, key, read, delay])
  const current = result?.key === key ? result : undefined
  return {
    data: current?.data,
    error: current?.error,
    loading: !!path && !current,
    retry: () => setRevision((value) => value + 1),
  }
}
