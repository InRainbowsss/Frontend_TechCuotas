import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { RolUsuario } from '../models/types';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.sesion()) {
    return router.createUrlTree(['/login']);
  }
  return true;
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.sesion()) {
    return router.createUrlTree([auth.rutaInicio()]);
  }
  return true;
};

export const roleGuard = (roles: RolUsuario[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const u = auth.sesion();
    if (!u) return router.createUrlTree(['/login']);
    if (!roles.includes(u.rol)) {
      return router.createUrlTree([auth.rutaInicio()]);
    }
    return true;
  };
};
