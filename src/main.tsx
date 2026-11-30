import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import App from './App';
import Metricas from './consentimento/Metricas';
import Home from './pages/Home';
import AssistentePage from './pages/AssistentePage';
import { ASSISTENTE_LIGADO } from './assistente/ligado';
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
  {
    path: '/assistente',
    element: ASSISTENTE_LIGADO ? <AssistentePage /> : <Navigate to="/" replace />,
    errorElement: <ErrorPage />,
  },
]);

const raiz = document.getElementById('root');

if (raiz) {
  ReactDOM.createRoot(raiz).render(
    <React.StrictMode>
      <RouterProvider router={router} />
      <Metricas />
    </React.StrictMode>,
  );
}
