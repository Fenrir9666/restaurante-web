import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CrearMesa, Mesa, MesaQrInfo, MesaQrPublica } from '../models/mesa';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class MesasApi {
  private readonly http = inject(HttpClient);
  private readonly mesasUrl = `${API_BASE_URL}/mesas`;

  listar() {
    return this.http.get<Mesa[]>(this.mesasUrl);
  }

  crear(mesa: CrearMesa) {
    return this.http.post<Mesa>(this.mesasUrl, mesa);
  }

  actualizar(id: number, mesa: CrearMesa) {
    return this.http.put<Mesa>(`${this.mesasUrl}/${id}`, mesa);
  }

  cambiarEstado(id: number, activa: boolean) {
    return this.http.patch<void>(`${this.mesasUrl}/${id}/estado`, { activa });
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.mesasUrl}/${id}`);
  }

  obtenerInfoQr(id: number) {
    return this.http.get<MesaQrInfo>(`${this.mesasUrl}/${id}/qr/info`);
  }

  obtenerQr(id: number) {
    return this.http.get(`${this.mesasUrl}/${id}/qr`, { responseType: 'blob' });
  }

  consultarQr(tokenQr: string) {
    return this.http.get<MesaQrPublica>(`${this.mesasUrl}/qr/${encodeURIComponent(tokenQr)}`);
  }
}
