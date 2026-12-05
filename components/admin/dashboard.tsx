"use client"

import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  Award,
  BookOpen,
  ChartNoAxesCombined,
  CircleCheck,
  FolderKanban,
  LayoutGrid,
  Mail,
  Plus,
  UserRound,
} from "lucide-react"
import { workspaceActivities } from "./data"
import { adminHref, routes } from "./routes"
import { useAdmin } from "./store"
import { adminPostsPath, readAdminPosts } from "./admin-blog-api"
import { useAdminBlogQuery } from "./use-admin-blog-query"
import { projectListPath, readProjectList } from "@/data/projects-api"
import {
  certificationListPath,
  readCertificationList,
} from "@/data/certifications-api"
import { useProjectQuery } from "@/hooks/use-project-query"
import { useInboxAndProfile } from "./inbox-profile-context"
import { Heading } from "./ui"

const number = new Intl.NumberFormat("en")
const shortcuts = [
  {
    label: "Create a blog post",
    detail: "Write in English and Bangla",
    href: "/admin/blogs/new",
    icon: Plus,
  },
  {
    label: "Add a project",
    detail: "Showcase recent work",
    href: "/admin/projects?new=1",
    icon: FolderKanban,
  },
  {
    label: "Add a certification",
    detail: "Record a new credential",
    href: "/admin/certifications?new=1",
    icon: Award,
  },
  {
    label: "Update your profile",
    detail: "Edit your bio and social links",
    href: "/admin/profile",
    icon: UserRound,
  },
]
export function Dashboard() {
  const data = useAdmin()
  const { inbox, profile } = useInboxAndProfile()
  const blogs = useAdminBlogQuery(adminPostsPath({ limit: 1 }), readAdminPosts)
  const projects = useProjectQuery(
    projectListPath("", "", "", 1, 1),
    readProjectList
  )
  const certificates = useProjectQuery(
    certificationListPath("", "", "", 1, 1),
    readCertificationList
  )
  const stats = [
    {
      title: "Total blog posts",
      value: blogs.data?.total,
      detail: blogs.error ? "Blog count unavailable" : "All article statuses",
      icon: BookOpen,
      color: "blue",
      href: "/admin/blogs",
    },
    {
      title: "Published articles",
      value: blogs.data?.countsByStatus.published,
      detail: blogs.error ? "Blog count unavailable" : "Published articles",
      icon: CircleCheck,
      color: "green",
      href: "/admin/blogs?status=Published",
    },
    {
      title: "Total projects",
      value: projects.data?.total,
      detail: projects.error
        ? "Project count unavailable"
        : "Portfolio projects",
      icon: FolderKanban,
      color: "purple",
      href: "/admin/projects",
    },
    {
      title: "Total messages",
      value: inbox.data?.total,
      detail: inbox.data
        ? `${inbox.data.unread} unread`
        : inbox.error
          ? "Message metrics unavailable"
          : "Loading inbox…",
      icon: Mail,
      color: "amber",
      href: "/admin/messages",
    },
    {
      title: "Total certifications",
      value: certificates.data?.total,
      detail: certificates.error
        ? "Certificate count unavailable"
        : "Credentials on file",
      icon: Award,
      color: "pink",
      href: "/admin/certifications",
    },
  ]
  return (
    <div className="admin-stack dashboard">
      <Heading
        title="Dashboard"
        description="Manage your portfolio, publishing, and inbox from one workspace."
      />
      <section className="admin-hero">
        <div className="admin-hero-content">
          <div className="admin-hero-label">
            <LayoutGrid size={14} /> Workspace
          </div>
          <h2>Welcome back, {profile.data?.nickname || "Brinto"}.</h2>
          <p>Review your site activity and jump into your next update.</p>
          <Link href="/admin/blogs/new">
            <Plus size={16} /> Create blog post
          </Link>
        </div>
        <div className="admin-hero-art" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <span>
            <ChartNoAxesCombined size={48} strokeWidth={1.4} />
          </span>
        </div>
      </section>
      <section className="admin-metrics" aria-label="Portfolio statistics">
        {stats.map(({ title, value, detail, icon: Icon, color, href }) => (
          <Link key={title} href={href} className="admin-card admin-metric">
            <span className={`admin-metric-icon ${color}`}>
              <Icon size={19} />
            </span>
            <ArrowUpRight size={15} className="admin-metric-arrow" />
            <span>{title}</span>
            <strong>{value === undefined ? "—" : number.format(value)}</strong>
            <small>{detail}</small>
          </Link>
        ))}
      </section>
      <section
        className="admin-card admin-chart-card"
        aria-labelledby="recent-messages"
      >
        <div className="admin-card-heading">
          <h2 id="recent-messages">Recent messages</h2>
          <Link href="/admin/messages">View inbox</Link>
        </div>
        {inbox.loading && <p role="status">Loading recent messages…</p>}
        {inbox.error && (
          <p role="alert">
            Recent messages are unavailable.{" "}
            <button type="button" onClick={inbox.retry}>
              Retry
            </button>
          </p>
        )}
        {inbox.data &&
          (inbox.data.recent.length ? (
            <ul className="admin-stack">
              {inbox.data.recent.map((item) => (
                <li key={item.id} className="[overflow-wrap:anywhere]">
                  <Link
                    href={`/admin/messages?find=${encodeURIComponent(item.subject)}`}
                  >
                    {item.subject}
                  </Link>
                  <small>
                    {" "}
                    · {item.name} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                    {item.read ? "" : " · Unread"}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>No recent inbox messages.</p>
          ))}
      </section>
      <div className="admin-analytics">
        <section className="admin-card admin-chart-card">
          <div className="admin-card-heading">
            <div>
              <h3>Recent activity</h3>
              <p>Updates across your workspace</p>
            </div>
          </div>
          <div className="admin-list dashboard-list">
            {!workspaceActivities(data.activities).length && (
              <p>No recent workspace activity.</p>
            )}
            {workspaceActivities(data.activities)
              .slice(0, 5)
              .map(({ id, title, detail, section }) => {
                const Icon =
                  routes.find((route) => route.segment === section)?.icon ??
                  Activity
                return (
                  <Link href={adminHref(section)} key={id}>
                    <span className="admin-metric-icon blue">
                      <Icon size={17} />
                    </span>
                    <span>
                      {title}
                      <small>{detail}</small>
                    </span>
                    <ArrowUpRight size={15} />
                  </Link>
                )
              })}
          </div>
        </section>
        <section className="admin-card admin-chart-card">
          <div className="admin-card-heading">
            <div>
              <h3>Quick actions</h3>
              <p>Common publishing tasks</p>
            </div>
          </div>
          <div className="admin-list dashboard-list">
            {shortcuts.map(({ label, detail, href, icon: Icon }) => (
              <Link href={href} key={href}>
                <span className="admin-metric-icon blue">
                  <Icon size={17} />
                </span>
                <span>
                  {label}
                  <small>{detail}</small>
                </span>
                <ArrowRight size={15} />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
