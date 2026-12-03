import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { test } from "node:test"

const endpoint = new URL("../data/blog/api.ts", import.meta.url).href
const loader = registerHooks({
  resolve(specifier, context, next) {
    return next(
      context.parentURL === endpoint && specifier === "./schema"
        ? "./schema.ts"
        : specifier,
      context
    )
  },
})
const { BlogQueryError, fetchBlogPage, fetchBlogArticle } = await import(
  endpoint
)
loader.deregister()
const { copyArticleLink, shareArticle } =
  await import("../components/blog/article-sharing.ts")

const localized = (en, bn) => ({ en, bn })
const card = {
  slug: "seeded-article",
  title: localized("Search text", "শিরোনাম"),
  excerpt: localized("Excerpt", "সারাংশ"),
  author: localized("Author", "লেখক"),
  tags: localized(["AI"], ["এআই"]),
  minutes: localized(2, 3),
  publishedAt: "2026-11-10T00:00:00.000Z",
  categories: ["ai", "research"],
  featuredImage: { kind: "sprite", tile: 3 },
}
const facets = {
  all: 10,
  ai: 5,
  ml: 4,
  neuro: 1,
  agriculture: 2,
  web: 2,
  engineering: 3,
  research: 4,
  tutorial: 4,
}
const url = "https://example.test/blogs#seeded-article"

test("requests six body-free cards, preserving the backend cursor and pre-category facets", async (t) => {
  const requests = []
  t.mock.method(globalThis, "fetch", async (path, options) => {
    requests.push(path)
    assert.equal(options.credentials, "omit")
    assert.equal(options.cache, "no-store")
    return Response.json({
      items: [{ ...card, content: { en: [], bn: [] } }],
      total: 5,
      facets,
      nextCursor: "opaque.cursor",
    })
  })
  const initial = await fetchBlogPage({}, undefined, "http://127.0.0.1:5000")
  assert.equal(requests[0], "http://127.0.0.1:5000/api/posts?limit=6")
  assert.deepEqual(initial.items, [card])
  const filtered = await fetchBlogPage({
    query: "  AI কৃত্রিম  ",
    category: "ai",
    cursor: initial.nextCursor,
  })
  const query = new URL(requests[1], "https://example.test")
  assert.equal(query.pathname, "/api/posts")
  assert.deepEqual(Object.fromEntries(query.searchParams), {
    limit: "6",
    q: "AI কৃত্রিম",
    category: "ai",
    cursor: "opaque.cursor",
  })
  assert.equal(filtered.total, 5)
  assert.equal(filtered.facets.all, 10)
  assert.equal(filtered.nextCursor, "opaque.cursor")
})

test("loads a separate article by slug and preserves canonical bilingual rich text", async (t) => {
  const content = localized(
    [
      {
        kind: "paragraph",
        text: [
          {
            kind: "span",
            text: "Formatted",
            marks: ["bold", "italic", "underline", "code"],
            color: "teal",
            href: "/blogs",
          },
        ],
      },
    ],
    [
      {
        kind: "list",
        ordered: true,
        items: [
          {
            text: ["বাংলা"],
            children: [{ kind: "list", ordered: false, items: [["শিশু"]] }],
          },
        ],
      },
    ]
  )
  const fetchMock = t.mock.method(globalThis, "fetch", async (path) => {
    assert.equal(path, "/api/posts/seeded-article")
    return Response.json({
      item: { ...card, id: "111111111111111111111111", content },
    })
  })
  assert.deepEqual(await fetchBlogArticle("seeded-article"), {
    ...card,
    id: "111111111111111111111111",
    content,
  })
  assert.equal(await fetchBlogArticle("../admin"), null)
  assert.equal(fetchMock.mock.callCount(), 1)
})

test("distinguishes missing details, invalid search, API outages, and malformed data", async (t) => {
  let result
  t.mock.method(globalThis, "fetch", async () => result)
  result = new Response(null, { status: 404 })
  assert.equal(await fetchBlogArticle("unknown-article"), null)
  result = new Response(null, { status: 400 })
  await assert.rejects(
    () => fetchBlogPage({ query: "many terms" }),
    BlogQueryError
  )
  result = new Response(null, { status: 503 })
  await assert.rejects(() => fetchBlogArticle("seeded-article"), /unavailable/)
  await assert.rejects(() => fetchBlogPage(), /unavailable/)
  result = Response.json({
    items: [card],
    total: 1,
    facets: {},
    nextCursor: null,
  })
  await assert.rejects(() => fetchBlogPage(), /facets/)
})

test("uses native share, clipboard fallback, and a manual copy link when blocked", async () => {
  let shared
  let copied
  const clipboard = {
    async writeText(value) {
      copied = value
    },
  }
  assert.equal(
    await shareArticle(
      {
        share: async (payload) => {
          shared = payload
        },
        clipboard,
      },
      card.title.en,
      url
    ),
    null
  )
  assert.deepEqual(shared, { title: card.title.en, url })
  assert.equal(copied, undefined)
  assert.deepEqual(
    await shareArticle(
      {
        share: async () => {
          throw new Error()
        },
        clipboard,
      },
      card.title.en,
      url
    ),
    { kind: "copied" }
  )
  assert.equal(copied, url)
  assert.deepEqual(
    await copyArticleLink(
      {
        clipboard: {
          async writeText() {
            throw new Error()
          },
        },
      },
      url
    ),
    { kind: "manual", url }
  )
})
