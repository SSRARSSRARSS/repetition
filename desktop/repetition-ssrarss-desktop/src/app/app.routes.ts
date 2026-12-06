import { Routes } from "@angular/router";
import { Category } from "../views/category/category";
import { Home } from "../views/home/home";
import { AddCat } from "../views/add-cat/add-cat";
import { Manage } from "../views/manage/manage";

export const routes: Routes = [
    { path: 'home', component: Home},
    { path: 'category/:id', component: Category },
    { path: '', redirectTo: 'home', pathMatch: 'full' },
    { path: 'addView', component: AddCat },
    { path: 'manageItems', component: Manage}

];
