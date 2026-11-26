import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

/**
 * Product-Ready Route Guard:
 * Strictly enforces that each user can only access the workspace belonging to their
 * verified database role. Zero role switching, zero bypass.
 */
export const authGuard: CanActivateFn = async (route, _state): Promise<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Ensure user and authoritative role are fully loaded from Supabase and public.users
  const user = await authService.ensureInitialized();

  // 2. Authentication check
  if (!user || !authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  // 3. Account active status check
  if (user.isActive === false || user.status === 'deactivated') {
    await authService.logout();
    return router.createUrlTree(['/login']);
  }

  // 4. Strict Role Authorization
  const expectedRoles = route.data?.['roles'] as UserRole[] | undefined;
  const actualRole = authService.actualRole();

  if (expectedRoles && expectedRoles.length > 0) {
    if (!expectedRoles.includes(actualRole)) {
      // Access denied - strictly redirect user to their own authorized dashboard
      return router.createUrlTree([authService.getRoleDashboardRoute(actualRole)]);
    }
  }

  return true;
};
