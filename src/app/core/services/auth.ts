
import {
  Injectable,
  signal,
  inject,
  PLATFORM_ID,
  afterNextRender,
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  AuthUser,
} from '../../shared/interfaces/auth.interface';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly usersUrl = `${environment.apiUrl}/users`;

  private readonly platformId = inject(PLATFORM_ID);

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  readonly isLoggedIn = signal(false);

  readonly currentUser = signal<AuthUser | null>(null);

  private readonly http = inject(HttpClient);

  constructor() {
    afterNextRender(() => {
      this.restoreSession();
    });
  }

  private restoreSession(): void {
    if (!this.isBrowser) return;

    try {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      this.isLoggedIn.set(!!token);

      this.currentUser.set(
        storedUser ? JSON.parse(storedUser) as AuthUser : null
      );
    } catch (error) {
      console.error('Failed to restore user session:', error);

      this.isLoggedIn.set(false);
      this.currentUser.set(null);
    }
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/signup`,
      data
    ).pipe(
      tap((response) => this.saveUserData(response))
    );
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/signin`,
      data
    ).pipe(
      tap((response) => this.saveUserData(response))
    );
  }

  updateLoggedUserData(data: {
    name: string;
    email: string;
    phone: string;
  }): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(
      `${this.usersUrl}/updateMe/`,
      data
    ).pipe(
      tap((response) => {
        const updatedUser = {
          ...(this.currentUser() ?? {}),
          ...data,
          ...(response.user ?? {}),
        };

        if (this.isBrowser) {
          localStorage.setItem(
            'user',
            JSON.stringify(updatedUser)
          );
        }

        this.currentUser.set(updatedUser);
      })
    );
  }

  changeMyPassword(data: {
    currentPassword: string;
    password: string;
    rePassword: string;
  }): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(
      `${this.usersUrl}/changeMyPassword`,
      data
    ).pipe(
      tap((response) => this.saveUserData(response))
    );
  }

  forgotPassword(email: string): Observable<unknown> {
    return this.http.post(
      `${this.apiUrl}/forgotPasswords`,
      { email }
    );
  }

  verifyResetCode(resetCode: string): Observable<unknown> {
    return this.http.post(
      `${this.apiUrl}/verifyResetCode`,
      { resetCode }
    );
  }

  resetPassword(
    email: string,
    newPassword: string
  ): Observable<unknown> {
    return this.http.put(
      `${this.apiUrl}/resetPassword`,
      { email, newPassword }
    );
  }

  private saveUserData(response: AuthResponse): void {
    if (!response.token || !this.isBrowser) return;

    localStorage.setItem('token', response.token);

    let payload: {
      id?: string;
      _id?: string;
    } = {};

    try {
      payload = JSON.parse(
        atob(response.token.split('.')[1])
      );
    } catch (error) {
      console.error('Could not extract user data from token:', error);
    }

    const userId =
      response.user?._id ||
      payload.id ||
      payload._id;

    if (userId) {
      localStorage.setItem('userId', userId);
    }

    if (response.user) {
      const user = {
        ...response.user,
        _id: userId || response.user._id,
      };

      localStorage.setItem('user', JSON.stringify(user));
      this.currentUser.set(user);
    }

    this.isLoggedIn.set(true);
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem('token');
      localStorage.removeItem('userId');
      localStorage.removeItem('user');
    }

    this.currentUser.set(null);
    this.isLoggedIn.set(false);
  }
}
