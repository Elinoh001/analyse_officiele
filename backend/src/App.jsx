import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './styles/tailwind.css';

// Contextes
import { AuthProvider } from './contexts/AuthContext';
import { ExamProvider } from './contexts/ExamContext';

// Layout
import Navbar from './components/Layout/Navbar';
import Sidebar from './components/Layout/Sidebar';
import Footer from './components/Layout/Footer';

// Pages
import Home from './pages/Home';
import CEPEHome from './pages/CEPE/CEPEHome';
import CEPEUpload from './pages/CEPE/CEPEUpload';
import CEPEEleves from './pages/CEPE/CEPEEleves';
import CEPEEtablissements from './pages/CEPE/CEPEEtablissements';
import CEPEClassement from './pages/CEPE/CEPEClassement';
import CEPEBulletin from './pages/CEPE/CEPEBulletin';
import CEPEDashboard from './pages/CEPE/CEPEDashboard';

// Pages BEPC (simples pour l'instant)
import BEPCHome from './pages/BEPC/BEPCHome';
import BEPCUpload from './pages/BEPC/BEPCUpload';
import BEPCEleves from './pages/BEPC/BEPCEleves';

// Pages Admin
import AdminSettings from './pages/Admin/Settings';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <AuthProvider>
      <ExamProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
            
            <div className="flex">
              <Sidebar open={sidebarOpen} />
              
              <main className="flex-1 p-6">
                <Routes>
                  {/* Pages principales */}
                  <Route path="/" element={<Home />} />
                  
                  {/* Routes CEPE */}
                  <Route path="/cepe" element={<CEPEHome />} />
                  <Route path="/cepe/upload" element={<CEPEUpload />} />
                  <Route path="/cepe/eleves" element={<CEPEEleves />} />
                  <Route path="/cepe/etablissements" element={<CEPEEtablissements />} />
                  <Route path="/cepe/classement" element={<CEPEClassement />} />
                  <Route path="/cepe/bulletins" element={<CEPEBulletin />} />
                  <Route path="/cepe/dashboard" element={<CEPEDashboard />} />
                  
                  {/* Routes BEPC */}
                  <Route path="/bepc" element={<BEPCHome />} />
                  <Route path="/bepc/upload" element={<BEPCUpload />} />
                  <Route path="/bepc/eleves" element={<BEPCEleves />} />
                  
                  {/* Routes Admin */}
                  <Route path="/admin/settings" element={<AdminSettings />} />
                  
                  {/* Redirection pour routes non trouvées */}
                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </main>
            </div>
            
            <Footer />
            <Toaster 
              position="top-right"
              toastOptions={{
                duration: 3000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 4000,
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </div>
        </Router>
      </ExamProvider>
    </AuthProvider>
  );
}

export default App;