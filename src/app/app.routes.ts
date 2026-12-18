import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthFacade } from './core/auth/auth.facade';
import { fundingSourcesResolver } from './core/funding-sources/funding-sources.resolver';
import { managedUsersResolver } from './core/users/managed-users.resolver';
import { productsResolver } from './core/products/products.resolver';
import { researchGroupsResolver } from './core/research-groups/research-groups.resolver';
import {
  studentProductFormResolver,
  studentProductsResolver
} from './core/student-products/student-products.resolver';

const authenticatedOnly: CanActivateFn = () => {
  const auth = inject(AuthFacade);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  return auth.resolveUser().pipe(
    map(() => true),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};

const administratorsOnly: CanActivateFn = () => {
  const auth = inject(AuthFacade);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  return auth.resolveUser().pipe(
    map((user) => user.is_admin || router.createUrlTree(['/estudiantes/productos'])),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};

const studentsOnly: CanActivateFn = () => {
  const auth = inject(AuthFacade);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  return auth.resolveUser().pipe(
    map((user) => !user.is_admin || router.createUrlTree(['/dashboard/referencias'])),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};

const guestsOnly: CanActivateFn = () => {
  const auth = inject(AuthFacade);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return true;
  }

  return auth.resolveUser().pipe(
    map((user) => router.createUrlTree([
      user.is_admin ? '/dashboard/referencias' : '/estudiantes/productos'
    ])),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/students/student-landing.component')
      .then((module) => module.StudentLandingComponent)
  },
  {
    path: 'login',
    canActivate: [guestsOnly],
    loadComponent: () => import('./features/auth/auth-page.component').then((module) => module.AuthPageComponent),
    data: { mode: 'login' }
  },
  {
    path: 'registro',
    canActivate: [guestsOnly],
    loadComponent: () => import('./features/auth/auth-page.component').then((module) => module.AuthPageComponent),
    data: { mode: 'register' }
  },
  {
    path: 'dashboard',
    canActivate: [authenticatedOnly, administratorsOnly],
    loadComponent: () => import('./features/dashboard/dashboard.component').then((module) => module.DashboardComponent),
    children: [
      {
        path: 'referencias',
        loadComponent: () => import('./features/references/references.component').then((module) => module.ReferencesComponent)
      },
      {
        path: 'grupos-investigacion',
        resolve: { researchGroups: researchGroupsResolver },
        loadComponent: () => import('./features/research-groups/research-groups.component')
          .then((module) => module.ResearchGroupsComponent)
      },
      {
        path: 'fuentes-financiacion',
        resolve: { fundingSources: fundingSourcesResolver },
        loadComponent: () => import('./features/funding-sources/funding-sources.component')
          .then((module) => module.FundingSourcesComponent)
      },
      {
        path: 'productos',
        resolve: { products: productsResolver },
        loadComponent: () => import('./features/products/products.component')
          .then((module) => module.ProductsComponent)
      },
      {
        path: 'perfil',
        loadComponent: () => import('./features/profile/profile.component')
          .then((module) => module.ProfileComponent)
      },
      {
        path: 'usuarios',
        resolve: { managedUsers: managedUsersResolver },
        loadComponent: () => import('./features/users/users.component')
          .then((module) => module.UsersComponent)
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'referencias'
      }
    ]
  },
  {
    path: 'estudiantes',
    canActivate: [studentsOnly],
    loadComponent: () => import('./features/students/student-portal.component')
      .then((module) => module.StudentPortalComponent),
    children: [
      {
        path: 'productos',
        children: [
          {
            path: '',
            pathMatch: 'full',
            resolve: { studentProducts: studentProductsResolver },
            loadComponent: () => import('./features/students/student-products.component')
              .then((module) => module.StudentProductsComponent)
          },
          {
            path: 'nuevo',
            resolve: { studentProductForm: studentProductFormResolver },
            loadComponent: () => import('./features/students/student-product-form.component')
              .then((module) => module.StudentProductFormComponent)
          },
          {
            path: ':id',
            children: [
              {
                path: 'editar',
                resolve: { studentProductForm: studentProductFormResolver },
                loadComponent: () => import('./features/students/student-product-form.component')
                  .then((module) => module.StudentProductFormComponent)
              }
            ]
          }
        ]
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'productos'
      }
    ]
  },
  {
    path: 'inicio',
    pathMatch: 'full',
    redirectTo: 'dashboard/referencias'
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: '/'
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
