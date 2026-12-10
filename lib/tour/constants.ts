// The first-run tour (PRD F10, v1.11.0). Seen once per person: finishing or
// skipping it adds "tour" to `profiles.milestones`, the list of one-time
// moments already shown, so it stays seen on every device.

export const TOUR_MILESTONE = "tour";

/** Accounts set up before the tour shipped don't get it by themselves. */
export const TOUR_SINCE = "2026-12-10T00:00:00Z";
