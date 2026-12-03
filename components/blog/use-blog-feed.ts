import { useEffect, useRef, useState } from "react"
import {
  BlogQueryError,
  fetchBlogPage,
  type BlogCategory,
  type BlogPage,
} from "@/data/blog/api"

type Result =
  | { status: "loading" | "error" | "invalid-query" }
  | { status: "ready"; page: BlogPage; more?: "loading" | "error" }

export function useBlogFeed(initialPage: BlogPage | null) {
  const [filters, setFilters] = useState<{
    query: string
    category: BlogCategory
    revision: number
    delay: number
  }>({
    query: "",
    category: "all",
    revision: 0,
    delay: 0,
  })
  const [result, setResult] = useState<Result>(
    initialPage ? { status: "ready", page: initialPage } : { status: "error" }
  )
  const firstRequest = useRef<AbortController | null>(null)
  const moreRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!filters.revision) return
    const request = new AbortController()
    firstRequest.current = request
    async function load() {
      try {
        const page = await fetchBlogPage(filters, request.signal)
        if (!request.signal.aborted) setResult({ status: "ready", page })
      } catch (error) {
        if (!request.signal.aborted)
          setResult({
            status: error instanceof BlogQueryError ? "invalid-query" : "error",
          })
      }
    }
    const timer = setTimeout(load, filters.delay)
    return () => {
      clearTimeout(timer)
      request.abort()
      if (firstRequest.current === request) firstRequest.current = null
    }
  }, [filters])

  useEffect(
    () => () => {
      moreRequest.current?.abort()
    },
    []
  )

  function change(query: string, category: BlogCategory, delay = 0) {
    firstRequest.current?.abort()
    moreRequest.current?.abort()
    moreRequest.current = null
    setFilters((previous) => ({
      query,
      category,
      revision: previous.revision + 1,
      delay,
    }))
    setResult({ status: "loading" })
  }

  async function loadMore() {
    if (
      result.status !== "ready" ||
      !result.page.nextCursor ||
      moreRequest.current
    )
      return
    const cursor = result.page.nextCursor
    const current = result.page
    const request = new AbortController()
    moreRequest.current = request
    setResult({ status: "ready", page: current, more: "loading" })
    try {
      const next = await fetchBlogPage({ ...filters, cursor }, request.signal)
      if (request.signal.aborted) return
      if (next.nextCursor === cursor)
        throw new Error("Public feed cursor did not advance")
      const seen = new Set(current.items.map(({ slug }) => slug))
      const items = [
        ...current.items,
        ...next.items.filter(({ slug }) => !seen.has(slug)),
      ]
      setResult({ status: "ready", page: { ...next, items } })
    } catch {
      if (!request.signal.aborted)
        setResult({ status: "ready", page: current, more: "error" })
    } finally {
      if (moreRequest.current === request) moreRequest.current = null
    }
  }

  return { filters, result, change, loadMore }
}
