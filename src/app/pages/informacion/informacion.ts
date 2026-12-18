import { Component } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { RESTAURANTE } from '../../config/restaurante';

@Component({
  selector: 'app-informacion',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './informacion.html',
  styleUrl: './informacion.css',
})
export class Informacion {
  readonly restaurante = RESTAURANTE;
  readonly mapa: SafeResourceUrl;

  constructor(private readonly sanitizer: DomSanitizer) {
    this.mapa = this.sanitizer.bypassSecurityTrustResourceUrl(
      'https://www.google.com/maps?q=Quito,Ecuador&output=embed',
    );
  }

  whatsappUrl(): string {
    const numero = this.restaurante.telefono.replace(/\D/g, '');
    const mensaje = encodeURIComponent(this.restaurante.whatsappMensaje);
    return `https://wa.me/${numero}?text=${mensaje}`;
  }
}
