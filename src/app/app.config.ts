import { ApplicationConfig, importProvidersFrom, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { LucideAngularModule, House, Menu, UserCheck, FileChartColumnIncreasing } from 'lucide-angular';

import { routes } from './app.routes';
import { provideLucideIcons } from './shared/icons/lucide-icons.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideLucideIcons()
  ]
};
