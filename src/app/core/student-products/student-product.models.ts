import { Reference } from '../references/reference.models';
import { ResearchGroup } from '../research-groups/research-group.models';
import { Product } from '../products/product.models';

export interface StudentProductPayload {
  title: string;
  slug: string;
  description: string | null;
  abstract: string | null;
  product_type_id: number;
  research_group_id: number | null;
  creation_date: string | null;
  publication_date: string | null;
  repository_url: string | null;
}

export interface StudentProductsPageData {
  products: Product[];
  references: Reference[];
}

export interface StudentProductFormData {
  product: Product | null;
  productTypes: Reference[];
  researchGroups: ResearchGroup[];
  authorRoles: Reference[];
}

export interface StudentProductFileUpload {
  file: File;
  file_category_id: number | null;
}
