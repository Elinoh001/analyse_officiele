import React, { useState, useEffect } from 'react';
import { FaFilePdf, FaDownload, FaPrint, FaEye, FaSchool, FaFilter, FaSpinner } from 'react-icons/fa';
import api from '../../services/api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const CEPEBulletin = () => {
  const [etablissements, setEtablissements] = useState([]);
  const [selectedEtab, setSelectedEtab] = useState('');
  const [format, setFormat] = useState('officiel');
  const [langue, setLangue] = useState('fr');
  const [options, setOptions] = useState({
    includePhoto: false,
    includeSignatures: true,
    includeDetails: true,
  });
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [eleves, setEleves] = useState([]);

  useEffect(() => {
    fetchEtablissements();
  }, []);

  useEffect(() => {
    if (selectedEtab) {
      fetchElevesEtab();
    }
  }, [selectedEtab]);

  const fetchEtablissements = async () => {
    try {
      const response = await api.get('/cepe/statistiques/');
      setEtablissements(response.data.results || response.data);
    } catch (error) {
      console.error('Error fetching etablissements:', error);
    }
  };

  const fetchElevesEtab = async () => {
    try {
      const response = await api.get('/cepe/eleves/', {
        params: { code_etab: selectedEtab }
      });
      setEleves(response.data.results || response.data);
    } catch (error) {
      console.error('Error fetching eleves:', error);
    }
  };

  const generateBulletinPDF = async () => {
    if (!selectedEtab) {
      alert('Veuillez sélectionner un établissement');
      return;
    }

    setGenerating(true);
    try {
      const etab = etablissements.find(e => e.code_etab === selectedEtab);
      
      // Créer un nouveau document PDF
      const doc = new jsPDF();
      
      // En-tête
      doc.setFontSize(20);
      doc.setTextColor(40, 53, 147);
      doc.text('RÉPUBLIQUE DE MADAGASCAR', 105, 20, { align: 'center' });
      
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text('CERTIFICAT D\'ÉTUDES PRIMAIRES ÉLÉMENTAIRES (C.E.P.E.)', 105, 30, { align: 'center' });
      
      // Informations de l'établissement
      doc.setFontSize(12);
      doc.text(`Établissement: ${etab.nom_etablissement}`, 20, 50);
      doc.text(`Code: ${etab.code_etab}`, 20, 58);
      doc.text(`CISCO: ${etab.cisco}`, 20, 66);
      
      // Table des élèves
      const tableData = eleves.map((eleve, index) => [
        index + 1,
        eleve.numero,
        `${eleve.nom} ${eleve.prenom}`,
        eleve.ecole_origine || etab.nom_etablissement,
        eleve.moyenne?.toFixed(2) || '0.00',
        eleve.decision === 'admis' ? 'Admis(e)' : eleve.decision === 'ajourne' ? 'Ajourné(e)' : 'Refusé(e)',
        eleve.mention || '-'
      ]);

      doc.autoTable({
        head: [['#', 'Numéro', 'Nom et Prénom', 'École d\'Origine', 'Moyenne', 'Décision', 'Mention']],
        body: tableData,
        startY: 80,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [40, 53, 147] }
      });

      // Pied de page
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        doc.text(`Page ${i} sur ${pageCount}`, 105, doc.internal.pageSize.height - 10, { align: 'center' });
      }

      // Sauvegarder le PDF
      doc.save(`bulletin_cepe_${etab.code_etab}.pdf`);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Erreur lors de la génération du PDF');
    } finally {
      setGenerating(false);
    }
  };

  const previewBulletin = () => {
    if (!selectedEtab) {
      alert('Veuillez sélectionner un établissement');
      return;
    }
    
    // Ici vous pouvez implémenter un prévisualiseur PDF
    // Pour l'instant, on génère et ouvre dans un nouvel onglet
    alert('La prévisualisation sera disponible dans la version prochaine');
  };

  return (
    <div>
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Bulletins CEPE</h1>
            <p className="text-gray-600 mt-2">
              Génération de bulletins au format PDF
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={previewBulletin}
              className="px-6 py-3 bg-white border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50 transition-colors flex items-center"
            >
              <FaEye className="mr-2" />
              Prévisualiser
            </button>
            <button
              onClick={generateBulletinPDF}
              disabled={generating}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center disabled:opacity-50"
            >
              {generating ? (
                <>
                  <FaSpinner className="animate-spin mr-2" />
                  Génération...
                </>
              ) : (
                <>
                  <FaFilePdf className="mr-2" />
                  Générer PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Paramètres de génération */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FaSchool className="mr-2 text-primary-600" />
              Sélection de l'établissement
            </h3>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Établissement
              </label>
              <select
                value={selectedEtab}
                onChange={(e) => setSelectedEtab(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">Sélectionner un établissement</option>
                {etablissements.map((etab) => (
                  <option key={etab.id} value={etab.code_etab}>
                    {etab.nom_etablissement} ({etab.code_etab}) - {etab.cisco}
                  </option>
                ))}
              </select>
            </div>

            {selectedEtab && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Total élèves:</p>
                    <p className="font-semibold">
                      {etablissements.find(e => e.code_etab === selectedEtab)?.total_eleves}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Admis:</p>
                    <p className="font-semibold text-green-600">
                      {etablissements.find(e => e.code_etab === selectedEtab)?.total_admis}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Taux réussite:</p>
                    <p className="font-semibold">
                      {etablissements.find(e => e.code_etab === selectedEtab)?.taux_reussite?.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Moyenne:</p>
                    <p className="font-semibold">
                      {etablissements.find(e => e.code_etab === selectedEtab)?.moyenne_generale?.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Options de génération
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format du bulletin
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="officiel">Format officiel CEPE</option>
                  <option value="simplifie">Format simplifié</option>
                  <option value="personnalise">Format personnalisé</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Langue
                </label>
                <select
                  value={langue}
                  onChange={(e) => setLangue(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="fr">Français</option>
                  <option value="mg">Malagasy</option>
                </select>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Options supplémentaires</h4>
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.includePhoto}
                    onChange={(e) => setOptions({...options, includePhoto: e.target.checked})}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-gray-700">Inclure les photos</span>
                </label>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.includeSignatures}
                    onChange={(e) => setOptions({...options, includeSignatures: e.target.checked})}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-gray-700">Inclure les signatures</span>
                </label>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.includeDetails}
                    onChange={(e) => setOptions({...options, includeDetails: e.target.checked})}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="ml-2 text-gray-700">Inclure les détails complets</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Prévisualisation et historique */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Aperçu du format
            </h3>
            
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="text-center mb-4">
                <FaFilePdf className="text-4xl text-red-500 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Format: {format}</p>
                <p className="text-sm text-gray-600">Langue: {langue === 'fr' ? 'Français' : 'Malagasy'}</p>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nombre de pages estimé:</span>
                  <span className="font-medium">{Math.ceil((eleves.length || 0) / 20)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Taille estimée:</span>
                  <span className="font-medium">~{(Math.ceil((eleves.length || 0) / 20) * 100).toFixed(0)} KB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Élèves inclus:</span>
                  <span className="font-medium">{eleves.length}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Historique des bulletins
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-sm">CEPE_2023_ETAB001.pdf</p>
                  <p className="text-xs text-gray-500">25/12/2023 • 45 élèves</p>
                </div>
                <button className="text-primary-600 hover:text-primary-800">
                  <FaDownload />
                </button>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-sm">CEPE_2022_ETAB001.pdf</p>
                  <p className="text-xs text-gray-500">25/12/2022 • 42 élèves</p>
                </div>
                <button className="text-primary-600 hover:text-primary-800">
                  <FaDownload />
                </button>
              </div>
            </div>
          </div>

          {/* Aide */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h4 className="text-sm font-medium text-blue-800 mb-2">Conseil</h4>
            <p className="text-sm text-blue-700">
              Pour de meilleurs résultats, vérifiez que tous les élèves de l'établissement sélectionné ont bien été analysés.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CEPEBulletin;