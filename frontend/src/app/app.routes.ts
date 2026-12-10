import { Routes } from '@angular/router';
import { authGuard } from './core/auth';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./site/layout').then(m => m.SiteLayout),
    children: [
      { path: '', loadComponent: () => import('./site/home').then(m => m.Home) },
      { path: 'imoveis', loadComponent: () => import('./site/listing').then(m => m.Listing) },
      { path: 'imovel/:code', loadComponent: () => import('./site/property-page').then(m => m.PropertyPage) },
    ],
  },
  { path: 'admin/login', loadComponent: () => import('./admin/login').then(m => m.Login) },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./admin/shell').then(m => m.AdminShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'imoveis' },
      { path: 'imoveis', loadComponent: () => import('./admin/properties').then(m => m.AdminProperties) },
      { path: 'imoveis/:id', loadComponent: () => import('./admin/property-edit').then(m => m.PropertyEdit) },
      { path: 'leads', loadComponent: () => import('./admin/leads').then(m => m.AdminLeads) },
      { path: 'config', loadComponent: () => import('./admin/settings').then(m => m.AdminSettings) },
    ],
  },
  { path: '**', redirectTo: '' },
];
