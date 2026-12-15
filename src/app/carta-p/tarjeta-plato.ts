import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Plato } from '../models/plato';

@Component({
  imports: [CurrencyPipe, RouterLink],
  selector: 'app-tarjeta-plato',
  standalone: true,
  styleUrl: './tarjeta-plato.css',
  templateUrl: './tarjeta-plato.html',
})
export class TarjetaPlato {
  readonly plato = input.required<Plato>();
  readonly agregar = output<Plato>();
  readonly imagenAlternativa = '/images/plato-placeholder.svg';

  usarImagenAlternativa(event: Event): void {
    const imagen = event.target as HTMLImageElement;
    if (imagen.getAttribute('src') === this.imagenAlternativa) {
      imagen.removeAttribute('src');
      return;
    }
    imagen.src = this.imagenAlternativa;
  }
}
