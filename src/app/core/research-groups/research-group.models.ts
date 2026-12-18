import { Reference } from '../references/reference.models';

export interface ResearchGroup {
  id: number;
  name: string;
  code: string | null;
  group_type_id: number | null;
  description: string | null;
  institution: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResearchGroupPayload {
  name: string;
  code: string | null;
  group_type_id: number | null;
  description: string | null;
  institution: string | null;
  is_active: boolean;
}

export type ResearchGroupUpdate = Partial<ResearchGroupPayload>;

export interface ResearchGroupsPageData {
  groups: ResearchGroup[];
  groupTypes: Reference[];
  loadError: string | null;
}
