
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  Address,
  AddressesResponse,
  AddressResponse,
  AddAddressRequest,
} from '../../shared/interfaces/address.interface';

@Injectable({
  providedIn: 'root',
})
export class Addresses {
  private readonly apiUrl = `${environment.apiUrl}/addresses`;
  private readonly http = inject(HttpClient);

  getAddresses(): Observable<AddressesResponse> {
    return this.http.get<AddressesResponse>(this.apiUrl);
  }

  addAddress(data: AddAddressRequest): Observable<AddressResponse> {
    return this.http.post<AddressResponse>(this.apiUrl, data);
  }

  deleteAddress(id: string): Observable<AddressResponse> {
    return this.http.delete<AddressResponse>(`${this.apiUrl}/${id}`);
  }
}
