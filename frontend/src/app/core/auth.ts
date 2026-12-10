import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';

export interface AdminUser { email: string; name: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  user = signal<AdminUser | null>(null);

  async check(): Promise<boolean> {
    if (this.user()) return true;
    try {
      this.user.set(await firstValueFrom(this.http.get<AdminUser>('/api/auth/me')));
      return true;
    } catch { return false; }
  }
  async login(email: string, password: string) {
    this.user.set(await firstValueFrom(this.http.post<AdminUser>('/api/auth/login', { email, password })));
  }
  async logout() {
    await firstValueFrom(this.http.post('/api/auth/logout', {}));
    this.user.set(null);
  }
}

export const authGuard: CanActivateFn = async (_r, state) => {
  // inject() must run before the first await (injection context).
  const auth = inject(AuthService);
  const router = inject(Router);
  const ok = await auth.check();
  return ok ? true : router.createUrlTree(['/admin/login'], { queryParams: { voltar: state.url } });
};

/** Any 401 from the admin API sends the user back to the login screen. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && req.url.startsWith('/api/admin')) {
      auth.user.set(null);
      router.navigate(['/admin/login']);
    }
    return throwError(() => e);
  }));
};

export function errorMessage(e: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  const err = e as HttpErrorResponse;
  const d = err?.error?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d) && d[0]?.msg) return 'Confira os campos preenchidos.';
  return fallback;
}
