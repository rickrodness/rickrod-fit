/**
 * Biographical facts that are safe to publish.
 * Do not add family, salary, personal finances, or goals beyond training.
 */

export const profile = {
  name: "Rick Rodness",
  degree: "B.S. Computer Science and Engineering",
  school: "UC San Diego",
  schoolLong: "University of California, San Diego",
  year: "2026",
  focus: ["Software engineering", "Cybersecurity", "Data engineering"],
  availability:
    "Open to software engineering and solutions engineering roles. Hybrid in California, or remote.",
} as const;

export const skills = {
  strongest: ["Python", "SQL", "Git", "C++"],
  also: ["JavaScript", "Node.js", "Data and ML tooling"],
} as const;

export const interests = [
  {
    title: "Health and fitness",
    detail: "Lifting and running. Current goals are a marathon and an Ironman.",
  },
  {
    title: "Nutrition and cooking",
    detail: "Food as part of training, and as something worth building tools around.",
  },
  {
    title: "Finance and markets",
    detail: "Markets as a system: data, incentives, and the software around them.",
  },
] as const;
