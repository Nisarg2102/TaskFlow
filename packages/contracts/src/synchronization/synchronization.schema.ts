import { z } from 'zod';
import { decimalStringSchema } from '../common/version.schema';
import { synchronizationDomainSchema } from '../enums';

// API-DES-001 v1.1 §132: domain revisions serialize as decimal strings.
export const synchronizationRevisionsMapSchema = z.partialRecord(
  synchronizationDomainSchema,
  decimalStringSchema,
);
export type SynchronizationRevisionsMap = z.infer<
  typeof synchronizationRevisionsMapSchema
>;

export const synchronizationDataSchema = z.object({
  revisions: synchronizationRevisionsMapSchema,
});
export type SynchronizationData = z.infer<typeof synchronizationDataSchema>;
