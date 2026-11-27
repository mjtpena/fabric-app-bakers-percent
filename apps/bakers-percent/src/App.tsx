import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { PanDrawerPage } from './pages/PanDrawerPage';
import { RecipeCardPage } from './pages/RecipeCardPage';
import { ScaleSheetPage } from './pages/ScaleSheetPage';
import { TestNotesPage } from './pages/TestNotesPage';
import { BenchProvider } from './state/useBenchState';

export function App() {
  return (
    <BenchProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/recipe" element={<RecipeCardPage />} />
        <Route path="/sheet" element={<ScaleSheetPage />} />
        <Route path="/notes" element={<TestNotesPage />} />
        <Route path="/pans" element={<PanDrawerPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </BenchProvider>
  );
}
