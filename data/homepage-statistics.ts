type Count = number | null
type Statistic = { label: string; count: Count | undefined }

function count(value: number | undefined): Count {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : null
}

export function homepageStatistics({
  projects,
  scientific,
  education,
}: {
  projects?: { featuredTotal: number } | null
  scientific: { uniqueResearchAreaCount: number } | null
  education: readonly unknown[] | null
}): Statistic[] {
  return [
    {
      label: "Featured projects",
      count:
        projects === undefined ? undefined : count(projects?.featuredTotal),
    },
    {
      label: "Research areas",
      count: count(scientific?.uniqueResearchAreaCount),
    },
    {
      label: "Education entries",
      count: education === null ? null : education.length,
    },
  ]
}
