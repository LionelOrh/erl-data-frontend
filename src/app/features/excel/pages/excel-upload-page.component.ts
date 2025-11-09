import { Component } from "@angular/core";
import { FileUploaderComponent } from "../component/file-uploader/file-uploader.component";
import { LucideAngularModule } from "lucide-angular";
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-excel-upload',
  templateUrl: './excel-upload-page.component.html',
  styleUrls: ['./excel-upload-page.component.scss'],
  standalone: true,
  imports: [
    FileUploaderComponent, 
    LucideAngularModule,
    HttpClientModule
  ]
})
export class ExcelUploadPageComponent {
    // Component logic goes here
}