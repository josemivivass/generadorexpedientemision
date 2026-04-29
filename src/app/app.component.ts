import { Component } from '@angular/core';
import { MissionGeneratorComponent } from './mission-generator/mission-generator.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MissionGeneratorComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent { }