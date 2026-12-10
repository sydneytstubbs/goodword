// What an import's AI call cost (PRD F15.4, 11.2). Claude Haiku 5.5 is $0.10
// per million input tokens and $0.50 per million output tokens: a tenth and a
// half of a microdollar a token, rounded to whole microdollars.
const MICRODOLLARS_IN = 0.1;
const MICRODOLLARS_OUT = 0.5;

export function costMicrodollars(inputTokens: number, outputTokens: number): number {
  return Math.round(inputTokens * MICRODOLLARS_IN + outputTokens * MICRODOLLARS_OUT);
}
