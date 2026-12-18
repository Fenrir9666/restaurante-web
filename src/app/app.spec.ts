import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient()],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('shows the main navigation without the administrator report link by default', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const brandImage = compiled.querySelector<HTMLImageElement>('.brand img');
    expect(brandImage?.getAttribute('src')).toBe('/logos/Logo_navbar.png');
    expect(brandImage?.getAttribute('alt')).toBe('Restaurante ITQ');
    expect(compiled.textContent).not.toContain('Reporte');
  });

  it('shows the report link for an administrator', () => {
    const token = `header.${btoa(JSON.stringify({ role: 'Administrador' }))}.signature`;
    localStorage.setItem('token', token);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[routerLink="/reporte"]')).toBeTruthy();
  });

  it('shows the client order link and cart counter for client accounts', () => {
    const token = `header.${btoa(JSON.stringify({ role: 'Cliente' }))}.signature`;
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify({ nombre: 'Ana', rol: 'Cliente' }));

    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.carrito.agregar({
      id: 1,
      nombre: 'Sopa',
      descripcion: 'Del día',
      precio: 45,
      categoriaId: 2,
      categoria: 'Entradas',
      disponible: true,
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('a[routerLink="/mis-pedidos"]')).toBeTruthy();
    expect(compiled.querySelector<HTMLAnchorElement>('.cart-link')?.getAttribute('href')).toBe(
      '/confirmar-pedido',
    );
    expect(compiled.querySelector('.cart-count')?.textContent).toContain('1');
    expect(compiled.textContent).toContain('Ana');
  });
});
