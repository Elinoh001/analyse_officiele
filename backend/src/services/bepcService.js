import API from './api';

export const bepcService = {
  // Upload fichier BEPC
  uploadFile: async (file, serie = 'A') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('annee', new Date().getFullYear());
    formData.append('session', 'normale');
    formData.append('serie', serie);
    
    return API.post('/bepc/upload/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Analyser fichier BEPC
  analyserFichier: async (fileId) => {
    return API.get(`/bepc/analyser/${fileId}/`);
  },

  // Récupérer tous les fichiers BEPC
  getFiles: async () => {
    return API.get('/bepc/files/');
  },

  // Récupérer les élèves BEPC par série
  getEleves: async (fileId, serie = 'A', params = {}) => {
    return API.get(`/bepc/eleves/?file=${fileId}&serie=${serie}`, { params });
  },

  // Récupérer les établissements BEPC
  getEtablissements: async (fileId, serie = 'A') => {
    return API.get(`/bepc/etablissements/${fileId}/?serie=${serie}`);
  },

  // Récupérer le classement BEPC
  getClassement: async (fileId, serie = 'A', type = 'college') => {
    return API.get(`/bepc/classement/${fileId}/?serie=${serie}&type=${type}`);
  },

  // Générer bulletin BEPC
  genererBulletin: async (fileId, etablissementId, serie, options = {}) => {
    return API.post(`/bepc/bulletins/`, {
      fichier: fileId,
      etablissement: etablissementId,
      serie: serie,
      ...options
    });
  },

  // Récupérer dashboard BEPC
  getDashboard: async (fileId, serie = 'A') => {
    return API.get(`/bepc/dashboard/${fileId}/?serie=${serie}`);
  },

  // Exporter en PDF par série
  exporterPDF: async (fileId, serie = 'A') => {
    return API.get(`/bepc/export/pdf/${fileId}/${serie}/`, {
      responseType: 'blob',
    });
  },

  // Exporter en Excel par série
  exporterExcel: async (fileId, serie = 'A') => {
    return API.get(`/bepc/export/excel/${fileId}/${serie}/`, {
      responseType: 'blob',
    });
  },

  // Supprimer fichier BEPC
  deleteFile: async (fileId) => {
    return API.delete(`/bepc/files/${fileId}/`);
  },
};