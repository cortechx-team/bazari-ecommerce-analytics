import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { FiltersProvider } from './context/FiltersContext';
import { Commercial } from './pages/Commercial';
import { Logistics } from './pages/Logistics';
import { Overview } from './pages/Overview';

export function App() {
  return (
    <FiltersProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/visao-geral" element={<Overview />} />
          <Route path="/comercial" element={<Commercial />} />
          <Route path="/logistica" element={<Logistics />} />
          <Route path="*" element={<Navigate to="/visao-geral" replace />} />
        </Route>
      </Routes>
    </FiltersProvider>
  );
}
