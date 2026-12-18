export const REFERENCE_CATALOGS = [
  { value: 'product_types', label: 'Tipos de producto' },
  { value: 'research_group_types', label: 'Tipos de grupo de investigación' },
  { value: 'publication_statuses', label: 'Estados de publicación' },
  { value: 'product_registration_statuses', label: 'Estados del repositorio' },
  { value: 'author_roles', label: 'Roles de autoría' },
  { value: 'funding_source_types', label: 'Tipos de financiación' },
  { value: 'copyright_assessment_statuses', label: 'Estados de valoración' },
  { value: 'product_file_categories', label: 'Categorías de archivos' }
] as const;

export interface Reference {
  id: number;
  ref_value: string;
  ref_name: string;
  category: string | null;
  color: string | null;
  ref_table: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReferencePayload {
  ref_value: string;
  ref_name: string;
  category: string | null;
  color: string | null;
  ref_table: string;
  is_active: boolean;
}

export type ReferenceUpdate = Partial<ReferencePayload>;
