import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Plato } from '../models/plato';

@Component({
  imports: [CurrencyPipe],
  selector: 'app-tarjeta-plato',
  standalone: true,
  styleUrl: './tarjeta-plato.css',
  templateUrl: './tarjeta-plato.html',
})
export class TarjetaPlato {
  readonly plato = input.required<Plato>();
  readonly agregar = output<Plato>();
}
