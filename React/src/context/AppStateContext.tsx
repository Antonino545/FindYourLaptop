import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Laptop } from '../types/Laptop';

interface Filters {
  primaryUsage: string;
  secondaryUsage: string;
  os: string;
  screenSize: string;
  ram: string;
  gpuType: string;
  budget: string;
}

interface AppState {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  laptops: Laptop[];
  setLaptops: (laptops: Laptop[]) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  alert: string;
  setAlert: (msg: string) => void;
}

const defaultFilters: Filters = {
  primaryUsage: '',
  secondaryUsage: '',
  os: '',
  screenSize: '',
  ram: '',
  gpuType: '',
  budget: '',
};

const AppStateContext = createContext<AppState | undefined>(undefined);

export const AppStateProvider = ({ children }: { children: ReactNode }) => {
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [laptops, setLaptops] = useState<Laptop[]>([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState('');

  return (
    <AppStateContext.Provider value={{ filters, setFilters, laptops, setLaptops, loading, setLoading, alert, setAlert }}>
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
};

