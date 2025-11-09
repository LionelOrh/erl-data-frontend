import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment.prod';

@Injectable({
  providedIn: 'root'
})
export class UploadService {
  private apiUrl = `${environment.api.baseUrl}${environment.api.uploadExcel}`;


  constructor(private http: HttpClient) { }

  // 1) upload -> NO enviamos X-Session-ID (el backend generará sessionId)
  upload(file: File): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<HttpEvent<any>>(this.apiUrl, formData, {
      reportProgress: true,
      observe: 'events'
    });
  }

  // 2) llamar al endpoint que inicia el proceso en el backend
  process(sessionId: string) {
    return this.http.post(`${this.apiUrl.replace(/\/upload$/, '')}/process/${sessionId}`, {});
    // nota: adapté la URL en caso uses apiUrl con /upload; si prefieres declarar otra variable, hazlo.
  }



}
