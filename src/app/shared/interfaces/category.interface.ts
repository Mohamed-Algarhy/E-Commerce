export interface Category {
  _id: string;
  name: string;
  slug: string;
  image: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoriesResponse {
  results: number;
  data: Category[];
}

export interface CategoryResponse {
  data: Category;
}
