import assert from "node:assert/strict"
import { test } from "node:test"
import {
  AdminBlogError,
  adminPostsPath,
  adminPostPath,
  deleteAdminPost,
  readAdminPost,
  readAdminPosts,
  saveAdminPost,
  setAdminPostStatus,
} from "../components/admin/admin-blog-api.ts"

test("owner list passes search, category, status and pagination through the same-origin API", async (t) => {
  const page = {
    items: [],
    total: 0,
    page: 2,
    limit: 5,
    countsByStatus: { draft: 1, published: 10, archived: 0 },
  }
  t.mock.method(globalThis, "fetch", async (path, request) => {
    const url = new URL(path, "https://test.example")
    assert.equal(url.pathname, "/api/admin/posts")
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      page: "2",
      limit: "5",
      q: "বাংলা AI",
      category: "ai",
      status: "published",
    })
    assert.equal(request.credentials, "same-origin")
    assert.equal(request.cache, "no-store")
    return Response.json(page)
  })
  assert.deepEqual(
    await readAdminPosts(
      adminPostsPath({
        query: " বাংলা AI ",
        category: "ai",
        status: "published",
        page: 2,
      })
    ),
    page
  )
})

test("sends canonical content and immutable slugs through draft creation, update, status and deletion", async (t) => {
  const calls = []
  const asset = {
    assetId: "111111111111111111111111",
    mimeType: "image/png",
    fileSize: 456,
  }
  const image = {
    kind: "image",
    src: "https://i.ibb.co/test/blog.png",
    width: 137,
    height: 91,
    asset,
  }
  const edits = {
    title: { en: "Title", bn: "শিরোনাম" },
    excerpt: { en: "Excerpt", bn: "সারাংশ" },
    author: { en: "Author", bn: "লেখক" },
    tags: { en: ["AI"], bn: ["এআই"] },
    categories: ["neuro", "ai"],
    featuredImage: { ...image, alt: { en: "Cover", bn: "প্রচ্ছদ" } },
    content: {
      en: [{ ...image, alt: "Inline image", caption: "Caption" }],
      bn: [
        {
          kind: "paragraph",
          text: [
            {
              kind: "span",
              text: "লেখা",
              marks: ["bold", "italic", "underline"],
              color: "teal",
              href: "#example",
            },
          ],
        },
      ],
    },
  }
  const id = "100000000000000000000001"
  t.mock.method(globalThis, "fetch", async (path, request) => {
    calls.push([
      path,
      request.method ?? "GET",
      request.body && JSON.parse(request.body),
    ])
    if (request.method === "DELETE") return new Response(null, { status: 204 })
    return Response.json({ item: { id, ...edits } })
  })
  assert.equal((await saveAdminPost(undefined, "new-post", edits)).id, id)
  await saveAdminPost(id, "must-not-be-sent", edits)
  await setAdminPostStatus(id, "published", "2026-11-21")
  await setAdminPostStatus(id, "archived", "ignored")
  assert.deepEqual(
    (await readAdminPost(adminPostPath(id))).item.content,
    edits.content
  )
  await deleteAdminPost(id)
  assert.deepEqual(calls, [
    ["/api/admin/posts", "POST", { ...edits, slug: "new-post" }],
    ["/api/admin/posts/" + id, "PATCH", edits],
    [
      "/api/admin/posts/" + id + "/status",
      "PATCH",
      { status: "published", publishedAt: "2026-11-21" },
    ],
    ["/api/admin/posts/" + id + "/status", "PATCH", { status: "archived" }],
    ["/api/admin/posts/" + id, "GET", undefined],
    ["/api/admin/posts/" + id, "DELETE", undefined],
  ])
})

test("fails closed and retains backend field details for actionable errors", async (t) => {
  let status = 401
  t.mock.method(globalThis, "fetch", async () => {
    if (!status) throw new TypeError("Unavailable")
    return Response.json(
      {
        code: status === 409 ? "SLUG_CONFLICT" : "ERROR",
        fields: { "title.bn": "Required for publication." },
      },
      { status }
    )
  })
  for (const outcome of [401, 403, 404, 409, 413, 422, 503, 0]) {
    status = outcome
    await assert.rejects(readAdminPost(adminPostPath("known")), (error) => {
      assert.ok(error instanceof AdminBlogError)
      assert.equal(error.status, outcome)
      if (status === 422)
        assert.equal(error.fields["title.bn"], "Required for publication.")
      if (status === 409) assert.match(error.message, /slug/)
      return true
    })
  }
})
