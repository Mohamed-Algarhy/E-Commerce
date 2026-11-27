
export interface Address {
  _id: string;
  name: string;
  details: string;
  phone: string;
  city: string;
}

export interface AddressesResponse {
  message: string;
  results?: number;
  data: Address[];
}

export interface AddressResponse {
  message: string;
  data: Address;
}

export interface AddAddressRequest {
  name: string;
  details: string;
  phone: string;
  city: string;
}
