// Feature flags (PRD F16.7). Read at build time, so server and client agree.
// Set in Vercel's environment and redeploy to change one.

/**
 * Groups: off by default (PRD v1.6.0). With it off, every group entry point is
 * hidden (the switcher, the rail's groups, My Recs' groups, group toggles,
 * group conversations on the title page, "People from your groups") and group
 * routes are 404s. Nothing is deleted: memberships, group shares, and group
 * conversations stay in the database and come back when it's on.
 */
export const groupsEnabled = process.env.NEXT_PUBLIC_GROUPS_ENABLED === "true";

/**
 * Conversations: off by default (PRD v1.14.0, F16.5). With it off, every way
 * into comments is hidden (Home's Comments from friends, comment counts, the
 * title page's Comment and Conversations, comment and mention Activity) and
 * conversation routes are 404s; mention emails and the digest's comment
 * summary stop. Nothing is deleted: comments come back when it's on.
 */
export const conversationsEnabled = process.env.NEXT_PUBLIC_CONVERSATIONS_ENABLED === "true";
