import { LucideAngularModule, Upload } from 'lucide-angular';
import { importProvidersFrom } from '@angular/core';

import { House, Menu, UserCheck, FileChartColumnIncreasing, Sparkles} from 'lucide-angular';

export function provideLucideIcons() {
    return importProvidersFrom(
        LucideAngularModule.pick({
            House,
            Menu,
            UserCheck,
            FileChartColumnIncreasing,
            Sparkles,
            Upload
        })
    );
}