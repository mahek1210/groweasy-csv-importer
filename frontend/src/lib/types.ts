export const CRM_FIELDS = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
] as const;

export type CrmField = (typeof CRM_FIELDS)[number];

export type CrmRecord = Record<CrmField, string>;

export interface SkippedRow {
  row_index: number;
  reason: string;
}

export interface ProcessCsvResponse {
  sourceHeaders: string[];
  totalRowsInFile: number;
  totalImported: number;
  totalSkipped: number;
  records: CrmRecord[];
  skipped: SkippedRow[];
  parseWarnings: unknown[];
  processingTimeMs: number;
}

export type RawCsvRow = Record<string, string>;
