// A table, column, or function the running database doesn't have yet: its
// migration hasn't run. Features built on it stay hidden until it has, so
// code can ship before the migration (PRD 12).
export function isMissing(error: { code?: string } | null | undefined): boolean {
  // 42P01 undefined table, 42703 undefined column, 42883 undefined function;
  // PGRST202/PGRST205 PostgREST can't find the function or table.
  return ["42P01", "42703", "42883", "PGRST202", "PGRST205"].includes(error?.code ?? "");
}
