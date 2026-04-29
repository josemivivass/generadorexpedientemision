import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { jsPDF } from 'jspdf';
import { Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';

@Component({
  selector: 'app-mission-generator',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './mission-generator.component.html',
  styleUrls: ['./mission-generator.component.css']
})
export class MissionGeneratorComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);
  
  missionForm: FormGroup;
  previewUrl: SafeResourceUrl | null = null;
  formSub!: Subscription;
  isGenerating = false;

  private sealBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  constructor() {
    this.missionForm = this.fb.group({
      codigo: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9]{5}$/)]],
      rango: ['C', Validators.required],
      encargado: ['', [Validators.required, Validators.minLength(3)]],
      objetivo: ['', [Validators.required, Validators.minLength(20)]]
    });
  }

  ngOnInit() {
    this.formSub = this.missionForm.valueChanges
      .pipe(debounceTime(300))
      .subscribe(() => {
        const objetivoActual = this.missionForm.get('objetivo')?.value || '';
        if (objetivoActual.length >= 20) {
          this.generatePDF(false);
        } else {
          this.previewUrl = null;
        }
      });
  }

  ngOnDestroy() {
    if (this.formSub) {
      this.formSub.unsubscribe();
    }
  }

  generatePDF(download: boolean) {
    try {
      const doc = new jsPDF();
      const values = this.missionForm.value;

      const drawTemplate = (pageDoc: jsPDF) => {
        pageDoc.setDrawColor(44, 62, 80);
        pageDoc.setLineWidth(1.5);
        pageDoc.rect(10, 10, 190, 277);
        pageDoc.setLineWidth(0.5);
        pageDoc.rect(12, 12, 186, 273);
        pageDoc.setFont("times", "bold");
        pageDoc.setFontSize(24);
        pageDoc.setTextColor(44, 62, 80);
        pageDoc.text("EXPEDIENTE DE MISIÓN", 105, 25, { align: "center" });
        pageDoc.line(50, 28, 160, 28);
      };

      drawTemplate(doc);

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      
      let yPos = 45;
      
      doc.text("Código de Identificación:", 20, yPos);
      doc.setFont("helvetica", "normal");
      doc.text((values.codigo || '-----').toUpperCase(), 75, yPos);
      
      yPos += 10;
      doc.setFont("helvetica", "bold");
      doc.text("Clasificación de Rango:", 20, yPos);
      doc.setFont("helvetica", "normal");
      doc.text(values.rango || '-', 75, yPos);
      
      yPos += 10;
      doc.setFont("helvetica", "bold");
      doc.text("Oficial a Cargo:", 20, yPos);
      doc.setFont("helvetica", "normal");
      doc.text(values.encargado || '-----', 75, yPos);

      yPos += 20;
      doc.setFont("helvetica", "bold");
      doc.text("Directivas del Objetivo:", 20, yPos);
      
      yPos += 8;
      doc.setFont("helvetica", "normal");
      
      const textLines = doc.splitTextToSize(values.objetivo || '', 170);

      for (let line of textLines) {
        if (yPos > 270) {
          doc.addPage();
          drawTemplate(doc);
          yPos = 40;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(12);
        }
        doc.text(line, 20, yPos);
        yPos += 7;
      }

      if (values.rango === 'S') {
        doc.addImage(this.sealBase64, 'PNG', 150, 240, 30, 30);
        doc.setFont("times", "bold");
        doc.setTextColor(200, 0, 0);
        doc.text("TOP SECRET", 165, 275, { align: "center" });
      }

      if (download) {
        this.isGenerating = true;
        const fileName = values.codigo ? `Mision_${values.codigo.toUpperCase()}.pdf` : 'Borrador.pdf';
        doc.save(fileName);
        setTimeout(() => this.isGenerating = false, 500);
      } else {
        const dataUri = doc.output('datauristring');
        this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(dataUri);
      }
    } catch (error) {
      console.error("Error generando el PDF:", error);
    }
  }

  onDownload() {
    if (this.missionForm.valid) {
      this.generatePDF(true);
    } else {
      this.missionForm.markAllAsTouched();
    }
  }
}