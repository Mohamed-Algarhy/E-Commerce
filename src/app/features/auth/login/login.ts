import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { Alert } from '../../../core/services/alert';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(Auth);
  private router = inject(Router);
  private alert = inject(Alert);

  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  showPassword = signal<boolean>(false);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  togglePasswordVisibility(): void {
    this.showPassword.update((value) => !value);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const formData = {
      email: this.loginForm.value.email!,
      password: this.loginForm.value.password!,
    };

    this.authService.login(formData).subscribe({
      next: (response) => {
        this.isLoading.set(false);

        if (response.token) {
          this.alert.success(
            'Welcome Back!',
            'You have logged in successfully.'
          );

          this.router.navigate(['/home']);
        } else {
          this.errorMessage.set('Login failed. Please try again.');

          this.alert.error(
            'Login Failed',
            'Please check your email and password.'
          );
        }
      },

      error: (error) => {
        console.error(error);

        this.isLoading.set(false);

        this.errorMessage.set(
          error.error?.message || 'Invalid email or password.'
        );

        this.alert.error(
          'Login Failed',
          error.error?.message || 'Please check your email and password.'
        );
      },
    });
  }
}
