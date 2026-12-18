import { Reference } from '../references/reference.models';
import { ResearchGroup } from '../research-groups/research-group.models';

export interface ProductFile {
  id: number;
  product_id: number;
  file_id: number;
  created_at: string;
  updated_at: string;
  file: {
    id: number;
    original_name: string;
    mime_type: string | null;
    file_size: number | null;
    file_category_id: number | null;
    version_label: string | null;
    observations: string | null;
    category: string | null;
  };
}

export interface AuthorCandidate {
  id: number;
  name: string;
}

export interface ProductAuthor {
  id: number;
  product_id: number;
  user_id: number;
  author_role_id: number | null;
  author_order: number;
  is_corresponding_author: boolean;
  contribution: string | null;
  created_at: string;
  updated_at: string;
  user?: AuthorCandidate | null;
  author_role?: {
    id: number;
    ref_value: string;
    ref_name: string;
  } | null;
}

export interface Product {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  abstract: string | null;
  product_type_id: number;
  research_group_id: number | null;
  creation_date: string | null;
  publication_date: string | null;
  publication_status_id: number | null;
  registration_status_id: number | null;
  repository_url: string | null;
  observations: string | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  files: ProductFile[];
  authors: ProductAuthor[];
}

export interface ProductPayload {
  title: string;
  slug: string;
  description: string | null;
  abstract: string | null;
  product_type_id: number;
  research_group_id: number | null;
  creation_date: string | null;
  publication_date: string | null;
  publication_status_id: number | null;
  registration_status_id: number | null;
  repository_url: string | null;
  observations: string | null;
}

export type ProductUpdate = Partial<ProductPayload>;

export interface ProductFileUpload {
  file: File;
  file_category_id: number | null;
  version_label: string | null;
  observations: string | null;
}

export interface ProductsPageData {
  products: Product[];
  productTypes: Reference[];
  publicationStatuses: Reference[];
  registrationStatuses: Reference[];
  fileCategories: Reference[];
  researchGroups: ResearchGroup[];
  loadError: string | null;
}
