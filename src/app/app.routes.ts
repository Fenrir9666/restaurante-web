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

// Configuración reutilizable para rutas exclusivas de Administrador.
const SoloAdmin = {
  canActivate: [authGuard, rolGuard],
  data: { roles: ['Administrador'] },
};

export const routes: Routes = [
  // Página principal.
  { path: '', component: Inicio },
  {
    path: 'informacion',
    loadComponent: () =>
      import('./pages/informacion/informacion').then((module) => module.Informacion),
  },

  // Formulario para iniciar sesión.
  { path: 'login', component: Login },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro-cliente/registro-cliente').then((module) => module.RegistroCliente),
  },
  {
    path: 'platos/:id',
    loadComponent: () =>
      import('./pages/plato-detalle/plato-detalle').then((module) => module.PlatoDetalle),
  },

  // Carta de platos (pública).
  { path: 'carta', component: CartaP },
  { path: 'menu', component: CartaP },

  // Pedidos: rolGuard permite continuar solo a los roles indicados.
  {
    path: 'pedido',
    component: Pedido,
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Administrador', 'Mesero', 'Cocina'] },
  },
  {
    path: 'confirmar-pedido',
    loadComponent: () =>
      import('./pages/checkout-cliente/checkout-cliente').then((module) => module.CheckoutCliente),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Cliente'] },
  },
  {
    path: 'pedido-qr',
    loadComponent: () =>
      import('./pages/checkout-cliente/checkout-cliente').then((module) => module.CheckoutCliente),
  },
  {
    path: 'mis-pedidos',
    loadComponent: () =>
      import('./pages/mis-pedidos/mis-pedidos').then((module) => module.MisPedidos),
    canActivate: [authGuard, rolGuard],
    data: { roles: ['Cliente'] },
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

  // Listado y formulario de administración de platos.
  { path: 'panel', redirectTo: '/admin/platos', pathMatch: 'full' },
  { path: 'admin/platos', component: AdminPlatos, ...SoloAdmin },
  { path: 'admin/platos/nuevo', component: PlatoForm, ...SoloAdmin },
  { path: 'admin/platos/:id', component: PlatoForm, ...SoloAdmin },
  {
    path: 'admin/mesas',
    loadComponent: () =>
      import('./pages/admin-mesas/admin-mesas').then((module) => module.AdminMesas),
    ...SoloAdmin,
  },

  // Administración de categorías.
  { path: 'categorias', component: Categoria, ...SoloAdmin },

  // Administración de usuarios.
  {
    path: 'admin/usuarios',
    loadComponent: () =>
      import('./pages/admin-usuarios/admin-usuarios').then((module) => module.AdminUsuarios),
    ...SoloAdmin,
  },

  // Reportes: requiere que rolGuard confirme el rol Administrador.
  { path: 'reporte', component: Reporte, ...SoloAdmin },

  // Destino para usuarios autenticados sin el rol solicitado.
  { path: 'sin-permiso', component: SinPermiso, canActivate: [authGuard] },

  // Si escriben cualquier ruta que no existe, redirige al inicio.
  { path: '**', redirectTo: '' },
];
