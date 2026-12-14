import { Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from './features/landing/pages/LandingPage';
import { ProductsPage } from './features/products/pages/ProductsPage';
import { WishlistsPage } from './features/wishlists/pages/WishlistsPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/lists/:wishlistId/products" element={<ProductsPage />} />
      <Route path="/lists" element={<WishlistsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
