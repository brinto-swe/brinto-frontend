import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"
import {
  readOwnerEducation,
  readPublicEducation,
  saveEducation,
  deleteEducation,
} from "../data/education-api.ts"

const require = createRequire(import.meta.url)
const id = "a7070822b5f144fee6839a57"
const logo = {
  assetId: "a".repeat(24),
  imageUrl: "https://i.ibb.co/fixture/logo.png",
  width: 120,
  height: 60,
  mimeType: "image/png",
  fileSize: 200,
}
const entry = {
  id,
  institution: "Yangzhou University",
  degree: "Master of Engineering",
  current: true,
  logo,
}

test("Education CRUD persists new records and logo changes through the same owner endpoint", async (t) => {
  const input = {
    institution: entry.institution,
    degree: entry.degree,
    department: "",
    start: "",
    end: "",
    current: true,
    description: "Research",
    research: "",
    assetId: logo.assetId,
  }
  let saved
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.cache, "no-store")
    const root = "/api/admin/education"
    const { method } = options
    if (method === "POST" || method === "PATCH") {
      assert.equal(url, method === "POST" ? root : `${root}/${id}`)
      const { assetId, ...record } = JSON.parse(options.body)
      saved = {
        id,
        ...record,
        logo:
          assetId === undefined
            ? saved?.logo
            : assetId
              ? { ...logo, assetId }
              : null,
      }
      return Response.json({ item: saved })
    }
    if (method === "DELETE") {
      assert.equal(url, `${root}/${id}`)
      saved = undefined
      return new Response(null, { status: 204 })
    }
    assert.ok(url === root || url === "http://localhost:5000/api/education")
    const item =
      saved && url !== root
        ? {
            ...saved,
            logo: saved.logo && {
              imageUrl: saved.logo.imageUrl,
              width: saved.logo.width,
              height: saved.logo.height,
            },
          }
        : saved
    return Response.json({ items: item ? [item] : [] })
  })
  assert.equal((await saveEducation(input)).id, id)
  assert.equal((await readOwnerEducation())[0].logo.assetId, logo.assetId)
  assert.equal(
    (
      await saveEducation(
        { ...input, assetId: "b".repeat(24), description: "Edited" },
        id
      )
    ).description,
    "Edited"
  )
  assert.equal((await readOwnerEducation())[0].logo.assetId, "b".repeat(24))
  assert.deepEqual(
    (await readPublicEducation("http://localhost:5000"))[0].logo,
    {
      imageUrl: logo.imageUrl,
      width: logo.width,
      height: logo.height,
    }
  )
  assert.equal(
    (await saveEducation({ ...input, assetId: null }, id)).logo,
    null
  )
  await deleteEducation(id)
  assert.deepEqual(await readOwnerEducation(), [])
})

test("public Education renders only API records, uses the original logo URL and has no static outage fallback", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "http://localhost:5000/api/education")
    assert.equal(options.cache, "no-store")
    return Response.json(
      { error: "Education is unavailable." },
      { status: 503 }
    )
  })
  await assert.rejects(
    readPublicEducation("http://localhost:5000"),
    /unavailable/
  )
  const output = ts.transpileModule(
    readFileSync(
      new URL("../components/sections/education-section.tsx", import.meta.url),
      "utf8"
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }
  ).outputText
  const exports = {}
  new Function("require", "exports", output)((specifier) => {
    if (specifier === "@/components/shared/portfolio-ui")
      return { SectionHeading: () => null }
    if (specifier === "next/image")
      return {
        __esModule: true,
        default: ({ src, unoptimized }) =>
          createElement("span", {
            "data-image": src,
            "data-unoptimized": unoptimized,
          }),
      }
    return require(specifier)
  }, exports)
  const render = (records) =>
    renderToStaticMarkup(createElement(exports.EducationSection, { records }))
  assert.match(
    render([entry]),
    /data-image="https:\/\/i\.ibb\.co\/fixture\/logo\.png" data-unoptimized="true"/
  )
  const timeline = render([
    {
      ...entry,
      description: "Existing research description",
      research: "Test research interests",
    },
    {
      ...entry,
      id: "b".repeat(24),
      degree: "Bachelor of Engineering",
      department: "Software Engineering",
      start: "2020-09",
      end: "2024-06",
      current: false,
      description: "Published grade description",
      logo: null,
    },
  ])
  assert.match(timeline, /education-timeline-node/)
  assert.match(
    timeline,
    /Existing research description.*Bachelor of Engineering.*Published grade description/
  )
  assert.match(timeline, /Software Engineering/)
  assert.match(timeline, /Test research interests/)
  assert.match(timeline, /2020-09 – 2024-06/)
  assert.match(timeline, /Completed/)
  assert.match(render([{ ...entry, logo: null }]), /<svg/)
  assert.match(render(null), /temporarily unavailable/)
  assert.doesNotMatch(
    render(null),
    /Master of Engineering|Bachelor of Engineering/
  )
  assert.match(render([]), /No academic records/)
})
