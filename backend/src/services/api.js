import axios from 'axios';
import toast from 'react-hot-toast';

// Configuration axios
const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour debug (AJOUTEZ CECI)
api.interceptors.request.use(
  (config) => {
    console.log('🟢 API Request:', {
      method: config.method,
      url: config.baseURL + config.url,
      data: config.data
    });
    
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (config.data instanceof FormData) {
      console.log('📁 FormData entries:');
      for (let pair of config.data.entries()) {
        console.log(`  ${pair[0]}:`, pair[1]);
      }
      delete config.headers['Content-Type'];
    }
    
    return config;
  },
  (error) => {
    console.error('🔴 Request error:', error);
    return Promise.reject(error);
  }
);

// Intercepteur pour les réponses
// Dans api.js - intercepteur de réponse modifié
api.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', {
      status: response.status,
      url: response.config.url,
      data: response.data
    });
    return response;
  },
  (error) => {
    console.error('❌ API Error Details:');
    console.error('Status:', error.response?.status);
    console.error('URL:', error.config?.url);
    console.error('Error Data:', error.response?.data);
    console.error('Error Headers:', error.response?.headers);
    
    if (error.response?.status === 400) {
      console.error('🔍 Bad Request Validation Errors:');
      // Afficher toutes les erreurs de validation
      if (error.response.data) {
        Object.entries(error.response.data).forEach(([key, value]) => {
          console.error(`  ${key}:`, value);
        });
      }
    }
    
    let message = 'Une erreur est survenue';
    
    if (error.response) {
      // Essayer différents formats d'erreur Django
      if (error.response.data.detail) {
        message = error.response.data.detail;
      } else if (error.response.data.fichier_excel) {
        message = `Fichier: ${error.response.data.fichier_excel}`;
      } else if (error.response.data.annee) {
        message = `Année: ${error.response.data.annee}`;
      } else if (error.response.data.session) {
        message = `Session: ${error.response.data.session}`;
      } else if (typeof error.response.data === 'object') {
        // Afficher toutes les erreurs de validation
        const errors = [];
        Object.entries(error.response.data).forEach(([key, value]) => {
          errors.push(`${key}: ${Array.isArray(value) ? value.join(', ') : value}`);
        });
        message = errors.join('; ');
      } else if (typeof error.response.data === 'string') {
        message = error.response.data;
      }
      
      toast.error(message);
      
      if (error.response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    } else if (error.request) {
      toast.error('Impossible de contacter le serveur. Vérifiez votre connexion.');
    } else {
      toast.error('Erreur de configuration de la requête.');
    }
    
    return Promise.reject(error);
  }
);

export default api;