import { Injectable } from '@angular/core';
import SockJS from 'sockjs-client';
import { Client, IMessage, Stomp } from '@stomp/stompjs';
import { Subject } from 'rxjs';
import { environment } from '../../../../environments/environment.prod';

@Injectable({
    providedIn: 'root'
})
export class WebSocketService {
    private stompClient?: Client;
    private progressSubject = new Subject<any>();

    // connect ahora devuelve Promise<void> que se resuelve cuando onConnect se dispara
    connect(sessionId: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const socket = new SockJS(`${environment.api.baseUrl}/ws`);

            this.stompClient = new Client({
                webSocketFactory: () => socket,
                reconnectDelay: 5000,
                onConnect: () => {
                    console.log('✅ WebSocket conectado');
                    // subscribe
                    this.stompClient?.subscribe(`/topic/progress/${sessionId}`, (message: IMessage) => {
                        if (message.body) {
                            const data = JSON.parse(message.body);
                            this.progressSubject.next(data);
                        }
                    });
                    resolve();
                },
                onStompError: (frame) => {
                    const errorMsg = frame?.headers?.['message'] || 'STOMP error';
                    console.error('❌ Error STOMP:', errorMsg);
                    reject(new Error(errorMsg));

                },
                // opcional: onWebSocketClose / onDisconnect hooks si quieres manejar mejor
            });

            try {
                this.stompClient.activate();
            } catch (err) {
                reject(err);
            }
        });
    }

    onProgress() {
        return this.progressSubject.asObservable();
    }

    disconnect(): void {
        if (this.stompClient && this.stompClient.active) {
            this.stompClient.deactivate().then(() => {
                console.log('🔌 WebSocket desconectado');
            });
        }
    }

}
