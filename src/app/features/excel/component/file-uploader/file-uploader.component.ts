import { Component, ChangeDetectionStrategy, ChangeDetectorRef, Output, EventEmitter, OnDestroy } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CommonModule } from '@angular/common';
import { HttpClientModule, HttpEventType } from '@angular/common/http';
import { UploadService } from '../../services/upload.service';
import { WebSocketService } from '../../services/WebSocketService ';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-file-uploader',
  templateUrl: './file-uploader.component.html',
  styleUrls: ['./file-uploader.component.scss'],
  imports: [LucideAngularModule, CommonModule, HttpClientModule],
  providers: [UploadService, WebSocketService],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FileUploaderComponent implements OnDestroy {
  @Output() uploadComplete = new EventEmitter<boolean>();

  selectedFile: File | null = null;
  progress = 0;
  isUploading = false;
  isUploadComplete = false;
  downloadUrl: string | null = null;
  error: string | null = null;
  private destroy$ = new Subject<void>();

  readonly MAX_SIZE = 10 * 1024 * 1024; // 10MB
  readonly ALLOWED_TYPES = [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  uploadStatus: 'idle' | 'uploading' | 'processing' | 'completed' | 'error' = 'idle';
  statusMessage = '';

  constructor(
    private uploadService: UploadService,
    private webSocketService: WebSocketService,
    private cdr: ChangeDetectorRef
  ) { }

  onFileSelected(event: Event | DragEvent): void {
    const file = event instanceof DragEvent
      ? event.dataTransfer?.files[0]
      : (event.target as HTMLInputElement).files?.[0];

    if (!file) return;
    if (!this.validateFile(file)) return;

    this.selectedFile = file;
    this.uploadFile();
  }

  private validateFile(file: File): boolean {
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      this.error = 'Solo se permiten archivos Excel (.xls, .xlsx)';
      return false;
    }
    if (file.size > this.MAX_SIZE) {
      this.error = 'El archivo excede el tamaño máximo de 10MB';
      return false;
    }
    return true;
  }

  private uploadFile(): void {
    if (!this.selectedFile) return;

    // estado inicial
    this.isUploading = true;
    this.uploadStatus = 'uploading';
    this.statusMessage = 'Subiendo archivo...';
    this.progress = 0;
    this.error = null;

    // 1) subimos el archivo (el backend devolverá { sessionId })
    this.uploadService.upload(this.selectedFile)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress) {
            this.progress = Math.round(100 * event.loaded / (event.total || 1));
            this.statusMessage = `Subiendo archivo... ${this.progress}%`;
          } else if (event.type === HttpEventType.Response) {
            // aquí el backend respondió con body que debe contener { sessionId }
            const body: any = event.body;
            const sessionId = body?.sessionId;
            if (!sessionId) {
              this.handleError('No se recibió sessionId del servidor.');
              return;
            }

            this.uploadStatus = 'processing';
            this.statusMessage = 'Esperando conexión de WebSocket...';

            // 2) conectar WebSocket y luego iniciar el proceso
            this.startProcessing(sessionId);
          }
        },
        error: (error) => this.handleError(error?.error?.message || 'Error al cargar el archivo')
      });
  }

  /**
   * Conecta al socket, suscribe a progreso y luego llama al backend para iniciar el procesamiento.
   */
  private async startProcessing(sessionId: string) {
    try {
      // Conectar y esperar a que el socket confirme conexión (el servicio resuelve la Promise en onConnect)
      await this.webSocketService.connect(sessionId);

      this.webSocketService.onProgress()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (data) => {
            console.log('📦 Progreso:', data);
            if (data.progress !== undefined) {
              this.progress = data.progress;
              this.statusMessage = data.message || `Procesando... ${this.progress}%`;
              
              if (data.status === 'COMPLETED') {
                this.uploadStatus = 'completed';
                this.isUploadComplete = true;
                this.uploadComplete.emit(true);
                this.webSocketService.disconnect();
              }
              
              // Forzar la detección de cambios
              this.cdr.detectChanges();
            }
          },
          error: (err) => {
            console.error('❌ Error WS', err);
            this.handleError('Error en la conexión WebSocket');
            this.cdr.detectChanges();
          }
        });

      // 3) cuando estamos conectados, llamamos al backend para que comience el procesamiento
      this.uploadService.process(sessionId).subscribe({
        next: () => {
          // La respuesta de este endpoint solo dice que el procesamiento inició;
          // Los updates reales vendrán por WebSocket.
          this.statusMessage = 'Procesamiento iniciado en el servidor...';
        },
        error: (err) => {
          console.error('Error al iniciar procesamiento', err);
          this.handleError('Error al iniciar el procesamiento en el servidor.');
        }
      });

    } catch (err: any) {
      console.error('Error al conectar WebSocket', err);
      this.handleError('No se pudo conectar al WebSocket.');
    }
  }

  private handleError(error: any): void {
    this.error = typeof error === 'string' ? error : 'Error al cargar el archivo';
    this.isUploading = false;
    this.isUploadComplete = false;
    this.progress = 0;
    this.uploadComplete.emit(false);
    this.webSocketService.disconnect();
  }

  resetUploader(): void {
    this.selectedFile = null;
    this.progress = 0;
    this.isUploading = false;
    this.isUploadComplete = false;
    this.downloadUrl = null;
    this.error = null;
    this.uploadStatus = 'idle';
    this.statusMessage = '';
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.webSocketService.disconnect();
  }
}
