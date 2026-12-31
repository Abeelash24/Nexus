import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { AiCopilotWidgetComponent } from './shared/components/ai-copilot-widget/ai-copilot-widget.component';
import { AxiomIntroSplashComponent } from './shared/components/axiom-intro-splash/axiom-intro-splash.component';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AiCopilotWidgetComponent, AxiomIntroSplashComponent, ConfirmDialogComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('axiom');
  authService = inject(AuthService);
}
