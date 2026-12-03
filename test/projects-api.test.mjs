import assert from "node:assert/strict"
import { test } from "node:test"
import {
  changeProjectStatus,
  deleteProject,
  projectListPath,
  projectSlug,
  readProjectList,
  readPublicProjects,
  safeProjectLink,
  saveProject,
  ProjectApiError,
} from "../data/projects-api.ts"

test("derives editable default slugs and restricts public links to safe HTTP or HTTPS", () => {
  assert.equal(projectSlug(" Café / Data Science! "), "cafe-data-science")
  for (const value of ["https://example.test/docs", "http://example.test/"])
    assert.ok(safeProjectLink(value))
  for (const value of [
    "javascript:alert(1)",
    "//example.test",
    "https://user@example.test",
    "https:///example.test",
    "https://exa mple.test",
  ]) {
    assert.equal(safeProjectLink(value), false, value)
  }
})

test("uses same-origin endpoints and preserves link order while excluding edit slugs", async (t) => {
  const calls = []
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(options.credentials, "same-origin")
    assert.equal(options.cache, "no-store")
    calls.push([
      path,
      options.method ?? "GET",
      options.body ? JSON.parse(options.body) : undefined,
    ])
    return options.method === "DELETE"
      ? new Response(null, { status: 204 })
      : Response.json({ items: [], total: 0 })
  })
  await readPublicProjects("academic", 2)
  await readProjectList(projectListPath("C++", "ai", "draft", 3))
  const project = {
    slug: "test-project",
    links: [
      { label: "Docs", url: "https://example.test" },
      { label: "Demo", url: "https://example.test/demo" },
    ],
  }
  await saveProject(project)
  await saveProject(project, "doc-id")
  await changeProjectStatus("doc-id", "published")
  await deleteProject("doc-id")
  assert.deepEqual(calls, [
    ["/api/projects?category=academic&page=2", "GET", undefined],
    [
      "/api/admin/projects?q=C%2B%2B&category=ai&status=draft&page=3&limit=5",
      "GET",
      undefined,
    ],
    ["/api/admin/projects", "POST", project],
    ["/api/admin/projects/doc-id", "PATCH", { links: project.links }],
    ["/api/admin/projects/doc-id/status", "PATCH", { status: "published" }],
    ["/api/admin/projects/doc-id", "DELETE", undefined],
  ])
})

test("returns explicit duplicate-slug and outage errors", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        error: "This slug is already in use.",
        fields: { slug: "Choose a different slug." },
      },
      { status: 409 }
    )
  )
  await assert.rejects(
    () => saveProject({ slug: "taken" }),
    (error) => {
      assert.ok(error instanceof ProjectApiError)
      assert.equal(error.status, 409)
      assert.equal(error.fields.slug, "Choose a different slug.")
      return true
    }
  )
  mock.mock.mockImplementation(async () =>
    Response.json({ error: "Internal server error" }, { status: 503 })
  )
  await assert.rejects(readPublicProjects(), /temporarily unavailable/)
})
