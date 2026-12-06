import { Component, signal } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-cute',
  styleUrl: './cute.css',
  templateUrl: './cute.html',
})
export class Cute {
    cute = signal("UwU")
}
