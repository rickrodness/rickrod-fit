/**
 * Two offerings. The security review copy is deliberate:
 * work happens only under a signed, written scope and authorization.
 * Do not soften that sentence.
 */

export type Service = {
  slug: string;
  title: string;
  summary: string;
  whoFor: string;
  includes: string[];
  boundaries: string[];
  /** Rendered as a callout. Use for terms that must not be missed. */
  callout?: string;
};

export const servicesIntro =
  "Two small offerings. Both are scoped, written down, and sized for one person or a small team. I am not taking open-ended retainers.";

export const services: Service[] = [
  {
    slug: "health-and-fitness-dashboards",
    title: "Health and fitness dashboards",
    summary:
      "Custom tracking dashboards for an individual or a coach. Training, nutrition, and the habits around them, in a view you will actually open.",
    whoFor:
      "People who already track training or food and want that data in one place, shaped around how they coach or train.",
    includes: [
      "A private dashboard for the metrics you choose: runs, lifting, food, habits.",
      "A simple way to get data in, starting from files or the accounts you already use.",
      "A layout you can read on a phone between sessions and explain to a client.",
    ],
    boundaries: [
      "These are personal tracking tools. They are not medical devices, diagnosis, or clinical advice.",
      "I don’t sell training plans or nutrition prescriptions.",
    ],
  },
  {
    slug: "security-reviews",
    title: "Security reviews",
    summary:
      "A written review of a website or a small-business setup: what is exposed, what matters, and what to fix first.",
    whoFor:
      "Founders and small teams who want a careful pass over a site or an internal tool before it grows.",
    includes: [
      "A scoped review of the public site, authentication, and common configuration mistakes.",
      "Findings ranked by impact, with enough detail to hand to the person who will fix them.",
      "A short readout so you can decide what to do next.",
    ],
    boundaries: [
      "Work happens only under a signed, written scope and authorization. I will not test, scan, or access a system without that agreement.",
      "Authorization has to come from someone who owns the system or is allowed to grant access.",
      "I don’t do open-ended surveillance, social engineering, or anything that disrupts production.",
    ],
    callout:
      "No exceptions for a quick look. If the scope is not written down and signed, the work does not start.",
  },
];
