import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthFacade } from '../../core/auth/auth.facade';

@Component({
  selector: 'app-student-portal',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './student-portal.component.html',
  styleUrl: './student-portal.component.css'
})
export class StudentPortalComponent {
  protected readonly auth = inject(AuthFacade);
}
