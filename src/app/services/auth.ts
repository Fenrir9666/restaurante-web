import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import {
  ActualizarPerfilRequest,
  LoginCredenciales,
  LoginRespuesta,
  RegistroClienteRequest,
  Rol,
  Usuario,
} from '../models/auth';
import {
  clearStoredToken,
  getStoredToken,
  getTokenRoles,
  hasRole as tokenHasRole,
  storeToken,
} from './auth-session';
import { API_BASE_URL } from './api-url';
import { Carrito } from './carrito';
import { getTokenSubject } from './auth-session';

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly carrito = inject(Carrito);
  private readonly url = `${API_BASE_URL}/auth`;
  private readonly tokenActual = signal<string | null>(getStoredToken());

  readonly usuario = signal<Usuario | null>(this.leerUsuario());
  readonly rol = computed<Rol | null>(() => {
    const usuario = this.usuario();
    const rolUsuario = usuario?.rol ?? usuario?.roles;
    if (typeof rolUsuario === 'string' && this.esRol(rolUsuario)) {
      return rolUsuario;
    }
    if (Array.isArray(rolUsuario)) {
      return rolUsuario.find((rol): rol is Rol => this.esRol(rol)) ?? null;
    }
    return getTokenRoles(this.tokenActual()).find((rol): rol is Rol => this.esRol(rol)) ?? null;
  });

  constructor() {
    const token = this.tokenActual();
    if (token && this.estaLogueado()) {
      const usuarioId =
        typeof this.usuario()?.id === 'number'
          ? (this.usuario()?.id ?? null)
          : getTokenSubject(token);
      this.carrito.activarUsuario(usuarioId);
    } else if (token) {
      this.limpiar();
    }
  }

  login(credenciales: LoginCredenciales): Observable<LoginRespuesta> {
    return this.http.post<unknown>(`${this.url}/login`, credenciales).pipe(
      map((respuesta) => this.normalizarRespuesta(respuesta)),
      tap((respuesta) => {
        if (respuesta.token) {
          this.guardar(respuesta);
        }
      }),
    );
  }

  registrarCliente(datos: RegistroClienteRequest): Observable<LoginRespuesta> {
    return this.http.post<unknown>(`${this.url}/registro-cliente`, datos).pipe(
      map((respuesta) => this.normalizarRespuesta(respuesta)),
      tap((respuesta) => {
        if (respuesta.token) {
          this.guardar(respuesta);
        }
      }),
    );
  }

  actualizarPerfil(datos: ActualizarPerfilRequest): Observable<Usuario> {
    return this.http.put<unknown>(`${this.url}/perfil`, datos).pipe(
      map((respuesta) => {
        const respuestaUsuario =
          this.esRegistro(respuesta) && this.esRegistro(respuesta['usuario'])
            ? respuesta['usuario']
            : this.esRegistro(respuesta)
              ? respuesta
              : {};
        return {
          ...(this.usuario() ?? {}),
          ...respuestaUsuario,
          ...datos,
        };
      }),
      tap((usuario) => {
        this.usuario.set(usuario);
        this.escribirStorage('usuario', JSON.stringify(usuario));
      }),
    );
  }

  token(): string | null {
    return this.tokenActual();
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
      this.limpiar();
      return false;
    }

    return true;
  }

  hasRole(rol: string): boolean {
    if (!this.estaLogueado()) {
      return false;
    }

    const usuario = this.usuario();
    const rolUsuario = usuario?.rol;
    const rolesUsuario: string[] = [
      ...(typeof rolUsuario === 'string' ? [rolUsuario] : (rolUsuario ?? [])),
      ...(usuario?.roles ?? []),
    ];
    return rolesUsuario.includes(rol) || tokenHasRole(rol);
  }

  tieneRol(roles: readonly string[] | string, ...rolesAdicionales: string[]): boolean {
    const permitidos = typeof roles === 'string' ? [roles, ...rolesAdicionales] : roles;
    return permitidos.some((rol) => this.hasRole(rol));
  }

  inicio(): string {
    switch (this.rol()) {
      case 'Administrador':
        return '/admin/platos';
      case 'Mesero':
        return '/mesero';
      case 'Cocina':
        return '/cocina';
      case 'Cliente':
        return '/mis-pedidos';
      default:
        return '/';
    }
  }

  limpiar(): void {
    clearStoredToken();
    this.tokenActual.set(null);
    this.eliminarStorage('expira');
    this.eliminarStorage('usuario');
    this.usuario.set(null);
    this.carrito.limpiarSesion();
  }

  salir(): void {
    this.limpiar();
    void this.router.navigateByUrl('/login');
  }

  private guardar(respuesta: LoginRespuesta): void {
    if (!respuesta.token) {
      return;
    }

    storeToken(respuesta.token);
    this.tokenActual.set(respuesta.token);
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
    const usuarioId =
      typeof respuesta.usuario?.id === 'number'
        ? respuesta.usuario.id
        : getTokenSubject(respuesta.token);
    this.carrito.activarUsuario(usuarioId);
  }

  private normalizarRespuesta(respuesta: unknown): LoginRespuesta {
    if (!this.esRegistro(respuesta)) {
      return { token: null, expira: null, usuario: null };
    }

    const valorToken = respuesta['token'] ?? respuesta['accessToken'] ?? respuesta['access_token'];
    const token = typeof valorToken === 'string' && valorToken.length > 0 ? valorToken : null;
    const valorExpiracion = respuesta['expira'];
    const usuario = this.esRegistro(respuesta['usuario']) ? respuesta['usuario'] : null;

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
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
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

  private esRol(valor: unknown): valor is Rol {
    return (
      valor === 'Administrador' || valor === 'Mesero' || valor === 'Cocina' || valor === 'Cliente'
    );
  }

  private leerStorage(clave: string): string | null {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(clave);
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
