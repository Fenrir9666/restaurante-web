import { Component, signal } from '@angular/core';
import { RESTAURANTE } from '../../config/restaurante';

@Component({
  selector: 'app-whatsapp-float',
  standalone: true,
  templateUrl: './whatsapp-float.html',
  styleUrl: './whatsapp-float.css',
})
export class WhatsappFloat {
  readonly abierto = signal(false);
  readonly restaurante = RESTAURANTE;

  alternar(): void {
    this.abierto.update((value) => !value);
  }

  iniciarChat(): string {
    const numero = this.restaurante.telefono.replace(/\D/g, '');
    const mensaje = encodeURIComponent(this.restaurante.whatsappMensaje);
    return `https://wa.me/${numero}?text=${mensaje}`;
  }
}
