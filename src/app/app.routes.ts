import { Routes } from '@angular/router';
import { CartaP } from './carta-p/carta-p'; 
import { Inicio } from './inicio';
import { Pedido } from './pedido/pedido';
import { Categoria } from './categoria/categoria';
import { Reporte } from './reporte/reporte';
import { rolGuard } from './guards/rol.guard';
import { Login } from './login/login';
export const routes: Routes = [
    
    
    { path: '', component: Inicio },
    { path: 'login', component: Login },
    { path: 'carta', component: CartaP },
    {
      path: 'pedido',
      component: Pedido,
      canActivate: [rolGuard],
      data: { rol: ['Administrador', 'Mesero', 'Cocina'] },
    },
 { path: "categorias", component:Categoria},
 { path: 'reporte', component: Reporte, canActivate: [rolGuard], data: { rol: 'Administrador' } },


    
];

