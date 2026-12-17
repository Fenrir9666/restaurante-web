import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RESTAURANTE } from '../../config/restaurante';

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.css',
})
export class SiteFooter {
  readonly restaurante = RESTAURANTE;
  readonly year = new Date().getFullYear();
}
