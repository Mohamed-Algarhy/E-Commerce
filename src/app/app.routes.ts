import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layouts/main-layout/main-layout').then(
        (m) => m.MainLayout
      ),
    children: [
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
      {
        path: 'home',
        loadComponent: () =>
          import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./features/search/search').then((m) => m.Search),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/products/product-list/product-list').then(
            (m) => m.ProductList
          ),
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./features/products/product-details/product-details').then(
            (m) => m.ProductDetails
          ),
      },
      {
        path: 'brands',
        loadComponent: () =>
          import('./features/brands/brand-list/brand-list').then(
            (m) => m.BrandList
          ),
      },
      {
        path: 'brands/:id',
        loadComponent: () =>
          import('./features/brands/brand-details/brand-details').then(
            (m) => m.BrandDetails
          ),
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/category-list/category-list').then(
            (m) => m.CategoryList
          ),
      },
      {
        path: 'categories/:id',
        loadComponent: () =>
          import('./features/categories/category-details/category-details').then(
            (m) => m.CategoryDetails
          ),
      },
      {
        path: 'cart',
        loadComponent: () =>
          import('./features/cart/cart').then((m) => m.Cart),
      },
      {
        path: 'wishlist',
        loadComponent: () =>
          import('./features/wishlist/wishlist').then((m) => m.Wishlist),
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./features/checkout/checkout').then((m) => m.Checkout),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/orders/orders').then((m) => m.Orders),
      },
      {
        path: 'orders/:id',
        loadComponent: () =>
          import('./features/orders/order-details/order-details').then(
            (m) => m.OrderDetails
          ),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/contact/contact').then((m) => m.Contact),
      },
      {
        path: 'account',
        loadComponent: () =>
          import('./features/account/account').then((m) => m.Account),
      },
      {
        path: 'change-password',
        loadComponent: () =>
          import('./features/account/account').then((m) => m.Account),
      },

      // Authentication Pages
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register').then((m) => m.Register),
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./features/auth/forgot-password/forgot-password').then(
            (m) => m.ForgotPassword
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
