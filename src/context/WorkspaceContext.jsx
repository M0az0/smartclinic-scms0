import React, { createContext, useContext, useState } from 'react';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext({
  activeWorkspace: 'clinic', // 'clinic' | 'project'
  setActiveWorkspace: () => {},
  toggleWorkspace: () => {}
});

export const WorkspaceProvider = ({ children }) => {
  const [activeWorkspace, setActiveWorkspace] = useState('clinic');
  const { role } = useAuth();

  // Project Workspace is restricted strictly to Admin
  const isProjectWorkspaceAllowed = role === 'Admin';
  const effectiveWorkspace = isProjectWorkspaceAllowed ? activeWorkspace : 'clinic';

  const toggleWorkspace = () => {
    if (role === 'Admin') {
      setActiveWorkspace((prev) => (prev === 'clinic' ? 'project' : 'clinic'));
    } else {
      setActiveWorkspace('clinic');
    }
  };

  return (
    <WorkspaceContext.Provider value={{
      activeWorkspace: effectiveWorkspace,
      setActiveWorkspace,
      toggleWorkspace,
      isProjectWorkspaceAllowed
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => useContext(WorkspaceContext);
