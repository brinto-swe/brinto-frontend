import { useEffect, useMemo, useState } from "react"

export function useProjectQuery<T>(
  path: string | null,
  read: (path: string, signal: AbortSignal) => Promise<T>,
  delay = 0
) {
  const [revision, refresh] = useState(0)
  const key = useMemo(
    () => (path ? { path, revision } : null),
    [path, revision]
  )
  const [result, setResult] = useState<{
    key: NonNullable<typeof key>
    data?: T
    error?: Error
  }>()
  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const data = await read(key.path, controller.signal)
        if (!controller.signal.aborted) setResult({ key, data })
      } catch (error) {
        if (!controller.signal.aborted)
          setResult({
            key,
            error:
              error instanceof Error
                ? error
                : new Error("Projects are temporarily unavailable."),
          })
      }
    }, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, read, delay])
  const current = result?.key === key ? result : undefined
  return {
    data: current?.data,
    error: current?.error,
    loading: !!key && !current,
    retry: () => refresh((value) => value + 1),
  }
}
