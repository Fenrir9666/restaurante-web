import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { LoginRespuesta, Usuario } from '../models/auth';
import {
  clearStoredToken,
  getStoredToken,
  getTokenRoles,
  hasRole as tokenHasRole,
  storeToken,
} from './auth-session';

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly url = 'http://localhost:5007/auth';

  readonly usuario = signal<Usuario | null>(this.leerUsuario());
  readonly rol = computed<string | null>(() => {
    const rolUsuario = this.usuario()?.rol;
    if (typeof rolUsuario === 'string') {
      return rolUsuario;
    }
    if (Array.isArray(rolUsuario)) {
      return rolUsuario[0] ?? null;
    }
    return getTokenRoles(this.token())[0] ?? null;
  });

  login(correo: string, password: string): Observable<LoginRespuesta> {
    return this.http
      .post<unknown>(`${this.url}/login`, { correo, password })
      .pipe(
        map((respuesta) => this.normalizarRespuesta(respuesta)),
        tap((respuesta) => {
          if (respuesta.token) {
            this.guardar(respuesta);
          }
        }),
      );
  }

  token(): string | null {
    return getStoredToken();
  }

  estaLogueado(): boolean {
    const token = this.token();
    if (!token) {
      return false;
    }

    const expira = this.leerStorage('expira');
    if (!expira) {
      return true;
    }

    const fechaExpiracion = Date.parse(expira);
    if (!Number.isFinite(fechaExpiracion) || fechaExpiracion <= Date.now()) {
      this.salir();
      return false;
    }

    return true;
  }

  hasRole(rol: string): boolean {
    return this.estaLogueado() && tokenHasRole(rol);
  }

  tieneRol(...roles: string[]): boolean {
    return roles.some((rol) => this.hasRole(rol));
  }

  salir(): void {
    clearStoredToken();
    this.eliminarStorage('expira');
    this.eliminarStorage('usuario');
    this.usuario.set(null);
  }

  private guardar(respuesta: LoginRespuesta): void {
    if (!respuesta.token) {
      return;
    }

    storeToken(respuesta.token);
    if (respuesta.expira) {
      this.escribirStorage('expira', respuesta.expira);
    } else {
      this.eliminarStorage('expira');
    }

    if (respuesta.usuario) {
      this.escribirStorage('usuario', JSON.stringify(respuesta.usuario));
    } else {
      this.eliminarStorage('usuario');
    }
    this.usuario.set(respuesta.usuario);
  }

  private normalizarRespuesta(respuesta: unknown): LoginRespuesta {
    if (!this.esRegistro(respuesta)) {
      return { token: null, expira: null, usuario: null };
    }

    const valorToken =
      respuesta['token'] ??
      respuesta['accessToken'] ??
      respuesta['access_token'];
    const token =
      typeof valorToken === 'string' && valorToken.length > 0
        ? valorToken
        : null;
    const valorExpiracion = respuesta['expira'];
    const usuario = this.esRegistro(respuesta['usuario'])
      ? respuesta['usuario']
      : null;

    return {
      token,
      expira:
        typeof valorExpiracion === 'string' && valorExpiracion.length > 0
          ? valorExpiracion
          : token
            ? this.leerExpiracionToken(token)
            : null,
      usuario,
    };
  }

  private leerExpiracionToken(token: string): string | null {
    try {
      const segmento = token.split('.')[1];
      if (!segmento) {
        return null;
      }

      const base64 = segmento.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
      const bytes = Uint8Array.from(binary, (character) =>
        character.charCodeAt(0),
      );
      const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
      if (!this.esRegistro(payload) || typeof payload['exp'] !== 'number') {
        return null;
      }

      return new Date(payload['exp'] * 1000).toISOString();
    } catch {
      return null;
    }
  }

  private leerUsuario(): Usuario | null {
    const almacenado = this.leerStorage('usuario');
    if (!almacenado) {
      return null;
    }

    try {
      const usuario: unknown = JSON.parse(almacenado);
      return this.esRegistro(usuario) ? usuario : null;
    } catch {
      return null;
    }
  }

  private esRegistro(valor: unknown): valor is Record<string, unknown> {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
  }

  private leerStorage(clave: string): string | null {
    return typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem(clave);
  }

  private escribirStorage(clave: string, valor: string): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(clave, valor);
    }
  }

  private eliminarStorage(clave: string): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(clave);
    }
  }
}
