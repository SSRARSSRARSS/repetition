import { Routes } from "@angular/router";
import { Category } from "../views/category/category";
import { Home } from "../views/home/home";

export const routes: Routes = [
    { path: 'home', component: Home},
    { path: 'category/:id', component: Category },
    {path: '', redirectTo: 'home', pathMatch: 'full'}

];
