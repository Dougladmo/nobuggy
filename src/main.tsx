import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import App from './App';
import Home from './pages/Home';
import ErrorPage from './pages/ErrorPage';
import PoliticasPrivacidadePage from './pages/PoliticasPrivacidadePage';
import TermosDeUsoPage from './pages/TermosDeUsoPage';
import './index.css';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Home /> },
      { path: 'politica-privacidade', element: <PoliticasPrivacidadePage /> },
      { path: 'termos-uso', element: <TermosDeUsoPage /> },
    ],
  },
]);

const raiz = document.getElementById('root');

if (raiz) {
  ReactDOM.createRoot(raiz).render(
    <React.StrictMode>
      <RouterProvider router={router} />
      <Analytics />
      <SpeedInsights />
    </React.StrictMode>,
  );
}
