
import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Auth } from '../../../core/services/auth';

type ResetStep = 'email' | 'code' | 'password' | 'done';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(Auth);
  private readonly router = inject(Router);

  readonly step = signal<ResetStep>('email');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly email = signal('');

  readonly forgotPasswordForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly verifyCodeForm = this.fb.nonNullable.group({
    resetCode: ['', Validators.required],
  });

  readonly resetPasswordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required],
  });

  private getResponseMessage(response: unknown): string {
    if (typeof response === 'object' && response !== null) {
      const data = response as {
        message?: string;
        statusMsg?: string;
      };

      return data.message || data.statusMsg || '';
    }

    return '';
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null) {
      const response = error as {
        error?: {
          message?: string;
          statusMsg?: string;
          errors?: {
            msg?: string;
          };
        };
      };

      return (
        response.error?.message ||
        response.error?.statusMsg ||
        response.error?.errors?.msg ||
        'Something went wrong. Please try again.'
      );
    }

    return 'Something went wrong. Please try again.';
  }

  sendResetCode(): void {
    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const email = this.forgotPasswordForm.getRawValue().email;

    this.authService.forgotPassword(email).subscribe({
      next: (response) => {
        this.isLoading.set(false);
        this.email.set(email);
        this.successMessage.set(
          this.getResponseMessage(response) ||
          'Reset code sent successfully. Please check your email.'
        );
        this.step.set('code');
      },
      error: (error) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  verifyCode(): void {
    if (this.verifyCodeForm.invalid) {
      this.verifyCodeForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const resetCode = this.verifyCodeForm.getRawValue().resetCode;

    this.authService.verifyResetCode(resetCode).subscribe({
      next: (response) => {
        this.isLoading.set(false);
        this.successMessage.set(
          this.getResponseMessage(response) ||
          'Code verified successfully.'
        );
        this.step.set('password');
      },
      error: (error) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  updatePassword(): void {
    if (this.resetPasswordForm.invalid) {
      this.resetPasswordForm.markAllAsTouched();
      return;
    }

    const values = this.resetPasswordForm.getRawValue();

    if (values.newPassword !== values.confirmPassword) {
      this.resetPasswordForm.controls.confirmPassword.setErrors({
        passwordMismatch: true,
      });
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.authService
      .resetPassword(this.email(), values.newPassword)
      .subscribe({
        next: (response) => {
          this.isLoading.set(false);
          this.successMessage.set(
            this.getResponseMessage(response) ||
            'Password reset successfully. You can login now.'
          );
          this.step.set('done');
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(this.getErrorMessage(error));
        },
      });
  }

  backToEmail(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.step.set('email');
  }

  backToCode(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.step.set('code');
  }

  goToLogin(): void {
    void this.router.navigate(['/login']);
  }
}
