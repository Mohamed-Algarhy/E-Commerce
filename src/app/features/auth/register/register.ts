import { Component, computed, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Auth } from '../../../core/services/auth';
import { Alert } from '../../../core/services/alert';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private fb = inject(FormBuilder);
  private authService = inject(Auth);
  private router = inject(Router);
  private alert = inject(Alert);

  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  successMessage = signal<string>('');
  passwordMismatch = signal<boolean>(false);
  passwordValue = signal<string>('');

  registerForm = this.fb.group({
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
      ],
    ],
    email: [
      '',
      [
        Validators.required,
        Validators.email,
      ],
    ],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/
        ),
      ],
    ],
    rePassword: ['', [Validators.required]],
    phone: [
      '',
      [
        Validators.required,
        Validators.pattern(/^01[0125][0-9]{8}$/),
      ],
    ],
    terms: [false, [Validators.requiredTrue]],
  });

  passwordStrength = computed(() => {
    const pwd = this.passwordValue();
    if (!pwd) {
      return { level: 0, label: 'Weak', colorClass: 'bg-red-500' };
    }

    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) {
      return { level: 25, label: 'Weak', colorClass: 'bg-red-500' };
    }
    if (score === 2) {
      return { level: 50, label: 'Fair', colorClass: 'bg-amber-500' };
    }
    if (score === 3) {
      return { level: 75, label: 'Good', colorClass: 'bg-emerald-500' };
    }
    return { level: 100, label: 'Strong', colorClass: 'bg-emerald-600' };
  });

  constructor() {
    this.registerForm.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => {
        this.passwordValue.set(value || '');
        if (this.passwordMismatch()) {
          this.passwordMismatch.set(false);
        }
      });

    this.registerForm.controls.rePassword.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (this.passwordMismatch()) {
          this.passwordMismatch.set(false);
        }
      });
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const password = this.registerForm.value.password;
    const rePassword = this.registerForm.value.rePassword;

    if (password !== rePassword) {
      this.passwordMismatch.set(true);
      return;
    }

    this.passwordMismatch.set(false);
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const formData = {
      name: this.registerForm.value.name!,
      email: this.registerForm.value.email!,
      password: password!,
      rePassword: rePassword!,
      phone: this.registerForm.value.phone!,
    };

    this.authService.register(formData).subscribe({
      next: (response) => {
        this.isLoading.set(false);

        if (response.token) {
          this.alert.success(
            'Account Created!',
            'Your account has been created successfully.'
          );

          this.router.navigate(['/home']);
        } else {
          this.errorMessage.set(
            'Registration failed. Please try again.'
          );

          this.alert.error(
            'Registration Failed',
            'Could not create your account. Please try again.'
          );
        }
      },
      error: (error) => {
        console.error(error);

        this.isLoading.set(false);

        const message =
          error.error?.message ||
          'Registration failed. Please try again.';

        this.errorMessage.set(message);

        this.alert.error(
          'Registration Failed',
          message
        );
      },
    });
  }
}
