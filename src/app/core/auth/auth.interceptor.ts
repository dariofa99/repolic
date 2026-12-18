import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from './token-storage.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(TokenStorageService).getToken();
  const apiBaseUrl = `${environment.backendUrl.replace(/\/$/, '')}/api`;
  const isApiRequest = request.url === apiBaseUrl
    || request.url.startsWith(`${apiBaseUrl}/`)
    || request.url.startsWith(`${apiBaseUrl}?`);

  if (!token || !isApiRequest) {
    return next(request);
  }

  return next(request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  }));
};
