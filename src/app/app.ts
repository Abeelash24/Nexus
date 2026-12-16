import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { AiCopilotWidgetComponent } from './shared/components/ai-copilot-widget/ai-copilot-widget.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AiCopilotWidgetComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('careernexus');
  authService = inject(AuthService);
}
