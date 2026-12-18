import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly storageKey = 'repositoriolic_access_token';

  getToken(): string | null {
    return this.isBrowser ? sessionStorage.getItem(this.storageKey) : null;
  }

  setToken(token: string): void {
    if (this.isBrowser) {
      sessionStorage.setItem(this.storageKey, token);
    }
  }

  clear(): void {
    if (this.isBrowser) {
      sessionStorage.removeItem(this.storageKey);
    }
  }
}
