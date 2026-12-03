/*
 * Configuración principal de Angular: registra los proveedores globales
 * necesarios para navegar, hidratar la aplicación y realizar peticiones HTTP.
 */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './services/auth.interceptor';

// Proveedores usados durante el inicio de la aplicación.
export const appConfig: ApplicationConfig = {
  providers: [
    // Escucha errores globales que ocurran en el navegador.
    provideBrowserGlobalErrorListeners(),

    // Registra las rutas definidas en app.routes.ts.
    provideRouter(routes),

    // Habilita la hidratación del contenido generado en el servidor.
    provideClientHydration(),

    // Configura HttpClient y aplica el interceptor JWT a las peticiones.
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};