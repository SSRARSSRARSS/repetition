import { Component, signal } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { invoke } from "@tauri-apps/api/core";
import { Navcomp } from "../components/navcomp/navcomp";
import { Mainpanel } from "../components/mainpanel/mainpanel";
import { SideList } from "../components/side-list/side-list";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, Navcomp,Mainpanel,SideList],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.css",
})
export class AppComponent {
  greetingMessage = signal("");

  greet(event: SubmitEvent, name: string): void {
    event.preventDefault();

    // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
    invoke<string>("greet", { name }).then((text) => {
      this.greetingMessage.set(text);
    });
  }
}
