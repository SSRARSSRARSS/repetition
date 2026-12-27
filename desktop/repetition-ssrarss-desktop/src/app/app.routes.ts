import { Routes } from "@angular/router";
import { Category } from "../views/category/category";
import { Home } from "../views/home/home";
import { AddCat } from "../views/add-cat/add-cat";
import { Manage } from "../views/manage/manage";
import { AddItem } from "../views/add-item/add-item";
import { Repetition } from "../views/repetition/repetition";

export const routes: Routes = [
    { path: 'home', component: Home},
    { path: 'category/:id', component: Category },
    { path: '', redirectTo: 'home', pathMatch: 'full' },
    { path: 'repetition/:id', component: Repetition},
    { path: 'addView', component: AddCat },
    { path: 'addItem', component: AddItem},
    { path: 'manageItems', component: Manage}

];
