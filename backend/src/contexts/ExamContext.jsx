import React, { createContext, useState, useContext } from 'react';

const ExamContext = createContext();

export const useExam = () => useContext(ExamContext);

export const ExamProvider = ({ children }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedEtablissement, setSelectedEtablissement] = useState(null);
  const [filters, setFilters] = useState({
    annee: new Date().getFullYear(),
    session: 'normale',
    cisco: '',
    code_dren: ''
  });

  const value = {
    selectedFile,
    setSelectedFile,
    selectedEtablissement,
    setSelectedEtablissement,
    filters,
    setFilters,
  };

  return (
    <ExamContext.Provider value={value}>
      {children}
    </ExamContext.Provider>
  );
};