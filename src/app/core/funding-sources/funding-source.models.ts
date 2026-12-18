import { Reference } from '../references/reference.models';

export interface FundingSource {
  id: number;
  name: string;
  source_type_id: number | null;
  institution: string | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FundingSourcePayload {
  name: string;
  source_type_id: number | null;
  institution: string | null;
  description: string | null;
  is_active: boolean;
}

export type FundingSourceUpdate = Partial<FundingSourcePayload>;

export interface FundingSourcesPageData {
  fundingSources: FundingSource[];
  sourceTypes: Reference[];
  loadError: string | null;
}
