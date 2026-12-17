import { HttpErrorResponse } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { CurrencyPipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { finalize } from 'rxjs';
import { Auth } from './services/auth';
import { MenuApi } from './services/menu-api';
import { Plato } from './models/plato';
import { RESTAURANTE } from './config/restaurante';
import { Carrito } from './services/carrito';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  styleUrl: './inicio.css',
  templateUrl: './inicio.html',
})
export class Inicio implements AfterViewInit, OnDestroy {
  private readonly auth = inject(Auth);
  private readonly api = inject(MenuApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);
  private tiktokTimeout: ReturnType<typeof setTimeout> | null = null;
  private tiktokObserver: IntersectionObserver | null = null;
  @ViewChild('tiktokFrame') private tiktokFrame?: ElementRef<HTMLIFrameElement>;
  @ViewChild('communityMedia') private communityMedia?: ElementRef<HTMLElement>;

  readonly carrito = inject(Carrito);
  readonly restaurante = RESTAURANTE;
  readonly tiktokPlayerUrl = this.crearUrlTikTokSegura(this.restaurante.tiktokEmbedUrl);
  readonly tiktokListo = signal(false);
  readonly tiktokNoDisponible = signal(this.tiktokPlayerUrl === null);
  readonly platos = signal<Plato[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly slide = signal(0);
  readonly imagenAlternativa = '/images/plato-placeholder.svg';

  readonly destacados = computed(() => {
    const catalogo = this.platos();
    if (RESTAURANTE.destacadosIds.length > 0) {
      const seleccion = RESTAURANTE.destacadosIds
        .map((id) => catalogo.find((plato) => plato.id === id))
        .filter((plato): plato is Plato => Boolean(plato));
      if (seleccion.length > 0) {
        return seleccion;
      }
    }
    return catalogo.filter((plato) => plato.disponible).slice(0, 6);
  });

  readonly slideActual = computed(() => {
    const destacados = this.destacados();
    return destacados.length > 0 ? destacados[this.slide() % destacados.length] : null;
  });

  readonly promociones = computed(() =>
    RESTAURANTE.promociones
      .map((promocion) => {
        const plato = this.platos().find((item) => item.id === promocion.platoId);
        return plato ? { plato, descuento: promocion.descuentoPorcentaje } : null;
      })
      .filter((promocion): promocion is { plato: Plato; descuento: number } => promocion !== null),
  );

  constructor() {
    this.cargar();
  }

  ngAfterViewInit(): void {
    if (!this.tiktokPlayerUrl || !isPlatformBrowser(this.platformId)) {
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      this.iniciarTemporizadorTikTok();
      return;
    }

    this.tiktokObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.tiktokObserver?.disconnect();
        this.tiktokObserver = null;
        this.iniciarTemporizadorTikTok();
      }
    });
    if (this.communityMedia) {
      this.tiktokObserver.observe(this.communityMedia.nativeElement);
    }
  }

  ngOnDestroy(): void {
    this.limpiarTikTokTimeout();
    this.tiktokObserver?.disconnect();
  }

  @HostListener('window:message', ['$event'])
  recibirMensajeTikTok(event: MessageEvent<unknown>): void {
    const data = event.data;
    if (
      event.origin !== 'https://www.tiktok.com' ||
      event.source !== this.tiktokFrame?.nativeElement.contentWindow ||
      !this.esRegistro(data) ||
      data['x-tiktok-player'] !== true
    ) {
      return;
    }

    if (data['type'] === 'onPlayerReady') {
      this.tiktokListo.set(true);
      this.tiktokNoDisponible.set(false);
      this.limpiarTikTokTimeout();
    } else if (data['type'] === 'onPlayerError' || data['type'] === 'onError') {
      this.tiktokListo.set(false);
      this.tiktokNoDisponible.set(true);
      this.limpiarTikTokTimeout();
    }
  }

  errorTikTok(): void {
    this.tiktokListo.set(false);
    this.tiktokNoDisponible.set(true);
    this.limpiarTikTokTimeout();
  }

  cargarTikTok(): void {
    this.tiktokListo.set(true);
    this.tiktokNoDisponible.set(false);
    this.limpiarTikTokTimeout();
  }

  cargar(): void {
    this.error.set('');
    this.cargando.set(true);
    this.api
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (platos) => {
          this.platos.set(platos);
          this.slide.set(0);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set('No se pudo cargar el menú. Puedes explorar la carta completa.');
        },
      });
  }

  moverSlide(delta: number): void {
    const total = this.destacados().length;
    if (total === 0) return;
    this.slide.set((this.slide() + delta + total) % total);
  }

  irSlide(indice: number): void {
    if (indice >= 0 && indice < this.destacados().length) {
      this.slide.set(indice);
    }
  }

  agregar(plato: Plato): void {
    if (plato.disponible) {
      this.carrito.agregar(plato);
    }
  }

  usarImagenAlternativa(event: Event): void {
    const imagen = event.target as HTMLImageElement;
    if (imagen.getAttribute('src') === this.imagenAlternativa) {
      return;
    }
    imagen.src = this.imagenAlternativa;
  }

  readonly rutaPedidos = computed(() => {
    if (this.auth.tieneRol(['Administrador', 'Mesero', 'Cocina'])) {
      return '/pedido';
    }
    return this.auth.hasRole('Cliente') ? '/mis-pedidos' : '/carta';
  });

  private crearUrlTikTokSegura(configurada: string): SafeResourceUrl | null {
    try {
      const url = new URL(configurada);
      const id = /^\/player\/v1\/(\d+)$/.exec(url.pathname)?.[1];
      if (url.origin !== 'https://www.tiktok.com' || !id) {
        return null;
      }

      const playerUrl = new URL(`https://www.tiktok.com/player/v1/${id}`);
      playerUrl.searchParams.set('music_info', '1');
      playerUrl.searchParams.set('description', '1');
      playerUrl.searchParams.set('autoplay', '1');
      playerUrl.searchParams.set('force_muted', '0');
      return this.sanitizer.bypassSecurityTrustResourceUrl(playerUrl.toString());
    } catch {
      return null;
    }
  }

  private esRegistro(valor: unknown): valor is Record<string, unknown> {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
  }

  private limpiarTikTokTimeout(): void {
    if (this.tiktokTimeout !== null) {
      clearTimeout(this.tiktokTimeout);
      this.tiktokTimeout = null;
    }
  }

  private iniciarTemporizadorTikTok(): void {
    if (this.tiktokListo()) {
      return;
    }

    this.tiktokTimeout = setTimeout(() => {
      if (!this.tiktokListo()) {
        this.tiktokNoDisponible.set(true);
      }
    }, 12_000);
  }
}
