
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
  PLATFORM_ID,
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Auth } from '../../core/services/auth';
import { Alert } from '../../core/services/alert';
import { Addresses } from '../../core/services/addresses';

import { Address } from '../../shared/interfaces/address.interface';

type AccountTab = 'profile' | 'settings' | 'addresses';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './account.html',
  styleUrl: './account.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Account {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(Auth);
  private readonly alert = inject(Alert);
  private readonly addressesService = inject(Addresses);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly activeTab = signal<AccountTab>('profile');

  readonly showCurrentPassword = signal(false);
  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly isChangingPassword = signal(false);

  readonly addresses = signal<Address[]>([]);
  readonly isLoadingAddresses = signal(false);
  readonly isAddingAddress = signal(false);
  readonly showAddressModal = signal(false);

  readonly profileForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required],
  });

  readonly addressForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    details: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],
    city: ['Cairo', Validators.required],
  });

  readonly userId = signal('—');
  readonly userRole = signal('user');

  constructor() {
    if (this.isBrowser) {
      this.loadUserData();
    }

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const tab = params.get('tab');

        if (tab === 'settings' || tab === 'addresses' || tab === 'profile') {
          this.activeTab.set(tab);

          if (tab === 'addresses' && this.isBrowser) {
            this.loadAddresses();
          }
        } else {
          this.activeTab.set('profile');
        }
      });
  }

  private loadUserData(): void {
    if (!this.isBrowser) return;

    const storedUser = localStorage.getItem('user');

    if (!storedUser) return;

    try {
      const user = JSON.parse(storedUser) as {
        _id?: string;
        id?: string;
        name?: string;
        email?: string;
        phone?: string;
        role?: string;
      };

      this.profileForm.patchValue({
        name: user.name ?? '',
        email: user.email ?? '',
        phone: user.phone ?? '',
      });

      this.userId.set(user._id ?? user.id ?? '—');
      this.userRole.set(user.role ?? 'user');
    } catch {
      console.error('Failed to load user data');
    }
  }

  private navigateToTab(tab: AccountTab): void {
    this.activeTab.set(tab);

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
    });
  }

  showProfile(): void {
    this.navigateToTab('profile');
  }

  showSettings(): void {
    this.navigateToTab('settings');
  }

  showAddresses(): void {
    this.navigateToTab('addresses');
  }

  saveProfile(): void {
    if (!this.isBrowser) return;

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.authService.updateLoggedUserData(
      this.profileForm.getRawValue()
    ).subscribe({
      next: () => {
        this.alert.success('Profile updated successfully');
        this.loadUserData();
      },
      error: (error) => {
        console.error('Failed to update profile:', error);

        this.alert.error(
          error.error?.message || 'Failed to update profile'
        );
      },
    });
  }

  changePassword(): void {
    if (!this.isBrowser || this.isChangingPassword()) return;

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const values = this.passwordForm.getRawValue();

    if (values.newPassword !== values.confirmPassword) {
      this.passwordForm.controls.confirmPassword.setErrors({
        passwordMismatch: true,
      });
      return;
    }

    this.isChangingPassword.set(true);

    this.authService.changeMyPassword({
      currentPassword: values.currentPassword,
      password: values.newPassword,
      rePassword: values.confirmPassword,
    }).subscribe({
      next: () => {
        this.alert.success('Password changed successfully');

        this.passwordForm.reset();

        this.showCurrentPassword.set(false);
        this.showNewPassword.set(false);
        this.showConfirmPassword.set(false);

        this.isChangingPassword.set(false);
      },
      error: (error) => {
        console.error('Failed to change password:', error);

        this.alert.error(
          error.error?.message || 'Failed to change password'
        );

        this.isChangingPassword.set(false);
      },
    });
  }

  loadAddresses(): void {
    if (!this.isBrowser || this.isLoadingAddresses()) return;

    this.isLoadingAddresses.set(true);

    this.addressesService.getAddresses().subscribe({
      next: (response) => {
        this.addresses.set(response.data ?? []);
        this.isLoadingAddresses.set(false);
      },
      error: (error) => {
        console.error('Failed to load addresses:', error);

        this.addresses.set([]);
        this.isLoadingAddresses.set(false);

        this.alert.error(
          error.error?.message || 'Failed to load addresses'
        );
      },
    });
  }

  openAddressModal(): void {
    this.addressForm.reset({
      name: '',
      details: '',
      phone: '',
      city: 'Cairo',
    });

    this.showAddressModal.set(true);
  }

  closeAddressModal(): void {
    if (this.isAddingAddress()) return;

    this.showAddressModal.set(false);
  }

  addAddress(): void {
    if (!this.isBrowser || this.isAddingAddress()) return;

    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }

    this.isAddingAddress.set(true);

    this.addressesService.addAddress(
      this.addressForm.getRawValue()
    ).subscribe({
      next: () => {
        this.isAddingAddress.set(false);
        this.showAddressModal.set(false);

        this.alert.success('Address added successfully');
        this.loadAddresses();
      },
      error: (error) => {
        console.error('Failed to add address:', error);

        this.isAddingAddress.set(false);

        this.alert.error(
          error.error?.message || 'Failed to add address'
        );
      },
    });
  }

  deleteAddress(id: string): void {
    if (!this.isBrowser) return;

    if (!window.confirm('Are you sure you want to delete this address?')) {
      return;
    }

    this.addressesService.deleteAddress(id).subscribe({
      next: () => {
        this.addresses.update((current) =>
          current.filter((address) => address._id !== id)
        );

        this.alert.success('Address deleted successfully');
      },
      error: (error) => {
        console.error('Failed to delete address:', error);

        this.alert.error(
          error.error?.message || 'Failed to delete address'
        );
      },
    });
  }
}
