import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  template: `
    <h1>hola farola!</h1>
    <p>WHAAATTSUPPP</p>

    <button type="button" routerLink="/carta">
      Ver carta
    </button>

    <button type="button" routerLink="/pedido">
      Ver pedido
    </button>
  ` // <-- Aquí faltaba cerrar la comilla invertida
})
export class Inicio {}