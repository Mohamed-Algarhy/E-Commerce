
export interface OrderShippingAddress {
  details: string;
  phone: string;
  city: string;
  postalCode?: string;
}

export interface OrderUser {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface OrderProduct {
  _id: string;
  title: string;
  imageCover: string;
  price: number;
}

export interface OrderCartItem {
  _id?: string;
  count: number;
  price: number;
  product: OrderProduct;
}

export interface Order {
  _id: string;
  user: OrderUser;
  cartItems: OrderCartItem[];
  shippingAddress: OrderShippingAddress;
  totalOrderPrice: number;
  paymentMethodType: string;
  isPaid: boolean;
  isDelivered: boolean;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
  id?: string;
}

export interface OrdersMetadata {
  currentPage: number;
  numberOfPages: number;
  limit: number;
  nextPage?: number;
}

export interface OrdersResponse {
  results: number;
  metadata: OrdersMetadata;
  data: Order[];
}
