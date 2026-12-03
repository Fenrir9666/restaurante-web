import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './pedidos';

describe('mensajeDeError', () => {
  it('converts backend validation errors into a useful message', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { mensaje: 'La categoría no existe.' },
    });

    expect(mensajeDeError(error, 'guardar el plato')).toBe(
      'La categoría no existe.',
    );
  });

  it('reports the action and status for unhandled HTTP errors', () => {
    const error = new HttpErrorResponse({ status: 500 });

    expect(mensajeDeError(error, 'cargar los pedidos')).toBe(
      'No se pudo cargar los pedidos (error 500).',
    );
  });
});
