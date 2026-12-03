export type Experience = {
  company: string
  position: string
  employmentType: string
  location?: string
  start: string
  end: string | "Present"
  description: string
  details?: readonly string[]
  logoUrl?: string
}

export const experience: readonly Experience[] = []
