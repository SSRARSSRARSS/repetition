import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cute } from '../cute/cute';

@Component({
  imports: [RouterLink, Cute],
  selector: 'app-mainpanel',
  styleUrl: './mainpanel.css',
  templateUrl: './mainpanel.html',
})
export class Mainpanel {
}
