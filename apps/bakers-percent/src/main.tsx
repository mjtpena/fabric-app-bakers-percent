import './index.css';

import { BookOpen, ClipboardList, FileText, Info, Layers, Square } from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';

const ICONS = [
  <Layers key="bowl" size={16} />,
  <BookOpen key="recipe" size={16} />,
  <FileText key="sheet" size={16} />,
  <ClipboardList key="notes" size={16} />,
  <Square key="pans" size={16} />,
  <Info key="about" size={16} />,
];

mountApp(
  {
    ...config,
    nav: config.nav.map((item, idx) => ({ ...item, icon: ICONS[idx] })),
  },
  <App />,
);
