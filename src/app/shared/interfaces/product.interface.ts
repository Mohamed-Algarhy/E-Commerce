
export interface Product {
  _id: string;
  id?: string;
  title: string;
  slug?: string;
  description: string;
  quantity: number;
  price: number;
  priceAfterDiscount?: number;
  imageCover: string;
  images: string[];

  category: {
    _id: string;
    name: string;
    image?: string;
  };

  brand: {
    _id: string;
    name: string;
    image?: string;
  };

  ratingsAverage: number;
  ratingsQuantity: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductsResponse {
  results: number;
  metadata?: {
    currentPage: number;
    numberOfPages: number;
    limit: number;
  };
  data: Product[];
}

export interface ProductResponse {
  data: Product;
}
