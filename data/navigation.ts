import { experience } from "./experience"

export const navigation = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Education", href: "#education" },
  ...(experience.length
    ? [{ label: "Experience", href: "#experience" } as const]
    : []),
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Certifications", href: "#certifications" },
  { label: "Blogs", href: "/blogs" },
  { label: "Contact", href: "#contact" },
] as const
