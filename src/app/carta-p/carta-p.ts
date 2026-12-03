import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MenuApi } from '../services/menu-api';

@Component({
  imports: [CurrencyPipe],
  selector: 'app-carta-p',
  styleUrl: './carta-p.css',
  templateUrl: './carta-p.html',
})
export class CartaP {
  private readonly api = inject(MenuApi);

  readonly platos = toSignal(this.api.platos(), { initialValue: [] });
}