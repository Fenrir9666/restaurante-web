import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './http-error';

describe('mensajeDeError', () => {
  it('converts backend validation errors into a useful message', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { mensaje: 'La categoría no existe.' },
    });

    expect(mensajeDeError(error, 'guardar el plato')).toBe('La categoría no existe.');
  });

  it('reports the action and status for unhandled HTTP errors', () => {
    const error = new HttpErrorResponse({ status: 500 });

    expect(mensajeDeError(error, 'cargar los pedidos')).toBe(
      'No se pudo cargar los pedidos (error 500).',
    );
  });

  it('preserves string validation messages from the backend', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: 'El precio no es válido.',
    });

    expect(mensajeDeError(error, 'guardar el plato')).toBe('El precio no es válido.');
  });

  it('uses backend conflict details when a category cannot be deleted', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { message: 'La categoría tiene platos asociados.' },
    });

    expect(mensajeDeError(error, 'eliminar la categoría')).toBe(
      'La categoría tiene platos asociados.',
    );
  });

  it('provides a clear fallback for conflicts without a backend message', () => {
    const error = new HttpErrorResponse({ status: 409 });

    expect(mensajeDeError(error, 'guardar la categoría')).toContain('ya existe');
  });
});
