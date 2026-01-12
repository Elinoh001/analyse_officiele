import React from 'react';
import Home from './pages/Home';

// CEPE Pages
import CEPEHome from './pages/CEPE/CEPEHome';
import CEPEUpload from './pages/CEPE/CEPEUpload';
import CEPEEleves from './pages/CEPE/CEPEEleves';
import CEPEEtablissements from './pages/CEPE/CEPEEtablissements';
import CEPEClassement from './pages/CEPE/CEPEClassement';
import CEPEBulletin from './pages/CEPE/CEPEBulletin';
import CEPEDashboard from './pages/CEPE/CEPEDashboard';

// BEPC Pages
import BEPCHome from './pages/BEPC/BEPCHome';
import BEPCUpload from './pages/BEPC/BEPCUpload';
import BEPCEleves from './pages/BEPC/BEPCEleves';
import BEPCEtablissements from './pages/BEPC/BEPCEtablissements';
import BEPCClassement from './pages/BEPC/BEPCClassement';
import BEPCBulletin from './pages/BEPC/BEPCBulletin';
import BEPCDashboard from './pages/BEPC/BEPCDashboard';

const routes = [
  // Home
  { path: '/', element: <Home /> },
  
  // CEPE Routes
  { path: '/cepe', element: <CEPEHome /> },
  { path: '/cepe/upload', element: <CEPEUpload /> },
  { path: '/cepe/eleves', element: <CEPEEleves /> },
  { path: '/cepe/etablissements', element: <CEPEEtablissements /> },
  { path: '/cepe/classement', element: <CEPEClassement /> },
  { path: '/cepe/bulletin', element: <CEPEBulletin /> },
  { path: '/cepe/dashboard', element: <CEPEDashboard /> },
  
  // BEPC Routes
  { path: '/bepc', element: <BEPCHome /> },
  { path: '/bepc/upload', element: <BEPCUpload /> },
  { path: '/bepc/eleves', element: <BEPCEleves /> },
  { path: '/bepc/etablissements', element: <BEPCEtablissements /> },
  { path: '/bepc/classement', element: <BEPCClassement /> },
  { path: '/bepc/bulletin', element: <BEPCBulletin /> },
  { path: '/bepc/dashboard', element: <BEPCDashboard /> },
];

export default routes;