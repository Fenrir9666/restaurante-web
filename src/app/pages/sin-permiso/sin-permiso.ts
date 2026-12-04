import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  imports: [RouterLink],
  selector: 'app-sin-permiso',
  styleUrl: './sin-permiso.css',
  templateUrl: './sin-permiso.html',
})
export class SinPermiso {
  readonly auth = inject(Auth);
}
