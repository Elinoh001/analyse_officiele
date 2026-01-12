import api from './api';

export const cepeService = {
  // === FICHIERS ===
  uploadFile: (file, annee = 2024, session = 'normale') => {
    const formData = new FormData();
    formData.append('fichier', file);
    formData.append('annee', annee);
    formData.append('session', session);
    
    return api.post('/api/cepe/files/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  getFiles: (params = {}) => {
    return api.get('/api/cepe/files/', { params });
  },

  getFile: (id) => {
    return api.get(`/api/cepe/files/${id}/`);
  },

  deleteFile: (id) => {
    return api.delete(`/api/cepe/files/${id}/`);
  },

  getFileDashboard: (id) => {
    return api.get(`/api/cepe/files/${id}/dashboard/`);
  },

  getUploadStats: () => {
    return api.get('/api/cepe/files/upload-stats/');
  },

  // === ÉLÈVES ===
  getEleves: (params = {}) => {
    const drfParams = {
      page: params.page || 1,
      page_size: params.pageSize || 20,
      ...params
    };
    
    // Nettoyer les paramètres undefined
    Object.keys(drfParams).forEach(key => {
      if (drfParams[key] === undefined || drfParams[key] === '') {
        delete drfParams[key];
      }
    });
    
    return api.get('/api/cepe/eleves/', { params: drfParams });
  },

  getElevesByFile: (fileId, params = {}) => {
    return api.get('/api/cepe/eleves/', { 
      params: { 
        file: fileId,
        page: params.page || 1,
        page_size: params.pageSize || 20,
        ...params
      } 
    });
  },

  getEleve: (id) => {
    return api.get(`/api/cepe/eleves/${id}/`);
  },

  getClassementEleves: (params = {}) => {
    return api.get('/api/cepe/eleves/classement/', { params });
  },

  getStatsByEcole: (params = {}) => {
    return api.get('/api/cepe/eleves/stats-by-ecole/', { params });
  },

  exportEleves: (params = {}) => {
    return api.get('/api/cepe/eleves/export/', {
      params,
      responseType: 'blob',
    });
  },

  exportElevesCSV: (params = {}) => {
    return api.get('/api/cepe/eleves/export-csv/', {
      params,
      responseType: 'blob',
    });
  },

  // === STATISTIQUES ===
  getStatistiques: (params = {}) => {
    return api.get('/api/cepe/statistiques/', { params });
  },

  getClassementEcoles: (params = {}) => {
    const drfParams = {
      page: params.page || 1,
      page_size: params.pageSize || 10,
      ...params
    };
    
    Object.keys(drfParams).forEach(key => {
      if (drfParams[key] === undefined || drfParams[key] === '') {
        delete drfParams[key];
      }
    });
    
    return api.get('/api/cepe/statistiques/classement_ecoles/', { params: drfParams });
  },

  getGlobalStats: () => {
    return api.get('/api/cepe/statistiques/global_stats/');
  },

  getMatieresStats: (fileId) => {
    return api.get('/api/cepe/statistiques/matieres_stats/', {
      params: { file: fileId }
    });
  },

  getByCisco: () => {
    return api.get('/api/cepe/statistiques/by_cisco/');
  },

  getByDren: () => {
    return api.get('/api/cepe/statistiques/by_dren/');
  },

  exportStatistiques: (params = {}) => {
    return api.get('/api/cepe/statistiques/export/', {
      params,
      responseType: 'blob',
    });
  },

  // === ENDPOINTS DIRECTS (alternatifs) ===
  getDashboardData: () => {
    return api.get('/api/cepe/dashboard_data/');
  },

  getGlobalStatsDirect: () => {
    return api.get('/api/cepe/stats_global_direct/');
  },

  // === UTILITAIRES ===
  getStatus: () => {
    return api.get('/api/cepe/status/');
  },

  // === RECHERCHE ===
  searchEleves: (query) => {
    return api.get('/api/cepe/eleves/', {
      params: { search: query }
    });
  },

  // === BULLETINS ===
  getBulletins: () => {
    return api.get('/api/cepe/bulletins/');
  },

  createBulletin: (data) => {
    return api.post('/api/cepe/bulletins/', data);
  },
};