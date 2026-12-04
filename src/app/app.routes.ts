/*
 * Define las URL disponibles en la aplicación y el componente que muestra
 * cada una. También configura las guardas y los roles requeridos por ruta.
 */
import { Routes } from '@angular/router';
import { Inicio } from './inicio';
import { Login } from './login/login';
import { CartaP } from './carta-p/carta-p';
import { Pedido } from './pedido/pedido';
import { Categoria } from './categoria/categoria';
import { Reporte } from './reporte/reporte';
import { AdminPlatos } from './pages/admin-platos/admin-platos';
import { Cocina } from './pages/cocina/cocina';
import { Mesero } from './pages/mesero/mesero';
import { PlatoForm } from './pages/plato-form/plato-form';
import { SinPermiso } from './pages/sin-permiso/sin-permiso';
import { authGuard } from './guards/auth.guard';
import { rolGuard } from './guards/rol.guard';

export const routes: Routes = [
  // Página principal.
  { path: '', component: Inicio },

  // Formulario para iniciar sesión.
  { path: 'login', component: Login },

  // Carta de platos (pública).
  { path: 'carta', component: CartaP },

  // Pedidos: rolGuard permite continuar solo a los roles indicados.
  {
    path: 'pedido',
    component: Pedido,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Mesero', 'Cocina'] },
  },

  // Vistas de trabajo para los roles que operan pedidos.
  {
    path: 'mesero',
    component: Mesero,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Mesero', 'Administrador'] },
  },
  {
    path: 'cocina',
    component: Cocina,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Cocina', 'Administrador'] },
  },

  // Panel administrativo.
  {
    path: 'panel',
    component: AdminPlatos,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador'] },
  },

  // Listado y formulario de administración de platos.
  {
    path: 'admin/platos',
    component: AdminPlatos,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador'] },
  },
  {
    path: 'admin/platos/nuevo',
    component: PlatoForm,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador'] },
  },
  {
    path: 'admin/platos/:id',
    component: PlatoForm,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador'] },
  },

  // Administración de categorías.
  {
    path: 'categorias',
    component: Categoria,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador'] },
  },

  // Reportes: requiere que rolGuard confirme el rol Administrador.
  {
    path: 'reporte',
    component: Reporte,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador'] },
  },

  // Destino para usuarios autenticados sin el rol solicitado.
  { path: 'sin-permiso', component: SinPermiso, canActivate: [authGuard] },

  // Si escriben cualquier ruta que no existe, redirige al inicio.
  { path: '**', redirectTo: '' },
];