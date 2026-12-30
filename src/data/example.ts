/**
 * The labelled example mehfil for first-time visitors.
 * Seeded idempotently by migrations/20261230120100_seed_example_mehfil.sql
 * in every environment/branch. The ID is public, not a secret: anyone with
 * the link can view it by design, delete refuses example rows, and it is
 * complete so no layer can be added or edited through the public RPCs.
 */
export const EXAMPLE_MEHFIL_ID = "00000000-0000-4000-8000-000000000001";

export function isExampleMehfil(id: string): boolean {
  return id === EXAMPLE_MEHFIL_ID;
}
