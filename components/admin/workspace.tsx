"use client"

import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"
import { type Section } from "./routes"
import { Blogs, Editor } from "./blogs"
import { CollectionManager } from "./collections"
import { EducationAdmin } from "./education"
import { CertificationsAdmin } from "./certifications"
import { Projects } from "./projects"
import { Documents } from "./settings"
import { ScientificArticlesAdmin } from "./scientific-articles"
import { ExperienceAdmin } from "./experience"
import { Messages } from "./messages"
import { ProfileSettingsForm } from "./profile-settings"

const Dashboard = dynamic(
  () => import("./dashboard").then((module) => module.Dashboard),
  {
    loading: () => (
      <div className="admin-stack" role="status">
        <span className="sr-only">Loading dashboard</span>
        <Skeleton className="h-12 w-52" />
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    ),
  }
)

export function Workspace({
  section,
  id,
  find = "",
  status = "",
  create = false,
}: {
  section: Section | "editor"
  id?: string
  find?: string
  status?: string
  create?: boolean
}) {
  switch (section) {
    case "":
      return <Dashboard />
    case "editor":
      return <Editor id={id} />
    case "blogs":
      return <Blogs status={status} />
    case "education":
      return <EducationAdmin find={find} create={create} />
    case "certifications":
      return <CertificationsAdmin find={find} status={status} create={create} />
    case "experience":
      return <ExperienceAdmin find={find} status={status} create={create} />
    case "scientific-articles":
      return (
        <ScientificArticlesAdmin find={find} status={status} create={create} />
      )
    case "projects":
      return <Projects find={find} create={create} />
    case "messages":
      return <Messages key={find} find={find} />
    case "resume":
      return <Documents />
    case "profile":
      return <ProfileSettingsForm />
    default:
      return (
        <CollectionManager collection={section} find={find} create={create} />
      )
  }
}
