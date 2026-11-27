
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root',
})
export class Alert {
  private readonly platformId = inject(PLATFORM_ID);

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private async showToast(
    icon: 'success' | 'error' | 'info' | 'warning',
    title: string,
    text?: string
  ): Promise<void> {
    if (!this.isBrowser) return;

    const Swal = (await import('sweetalert2')).default;

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon,
      title,
      text,
      timer: 5000,
      timerProgressBar: true,
      showConfirmButton: false,
      showCloseButton: true,
      background: '#26961c',
      color: '#fefefe',
      width: '340px',
      padding: '16px',
      customClass: {
        popup: 'freshcart-toast',
        timerProgressBar: 'freshcart-toast-progress',
      },
    });
  }

  success(title: string, text?: string): void {
    void this.showToast('success', title, text);
  }

  error(title: string, text?: string): void {
    void this.showToast('error', title, text);
  }

  info(title: string, text?: string): void {
    void this.showToast('info', title, text);
  }

  async confirm(
    title: string,
    text: string,
    confirmButtonText = 'Yes, continue'
  ): Promise<boolean> {
    if (!this.isBrowser) return false;

    const Swal = (await import('sweetalert2')).default;

    const result = await Swal.fire({
      icon: 'warning',
      title,
      text,
      position: 'center',
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#aeb2ba',
      reverseButtons: true,
      heightAuto: false,
    });

    return result.isConfirmed;
  }
}
