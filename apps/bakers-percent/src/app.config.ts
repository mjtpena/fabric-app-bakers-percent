/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'head-baker', name: 'Clara Lindqvist', email: 'clara@bakersbench.example', isAdmin: true, role: 'Head baker' },
  { sub: 'baker-1', name: 'Mateo Alvarez', email: 'mateo@bakersbench.example', isAdmin: false, role: 'Baker' },
  { sub: 'baker-2', name: 'Priya Nair', email: 'priya@bakersbench.example', isAdmin: false, role: 'Baker' },
];

export const config: AppConfig<Schema> = {
  appId: 'bakers-percent',
  title: "Baker's Percent",
  tagline: 'Recipe scaling & hydration workbench',
  accent: 'gold',
  logoPaths: [
    'M4 9c0 6.2 3.6 10.5 8 10.5s8-4.3 8-10.5H4z',
    'M6.5 13h11',
    'M8.5 16.2h7',
    'M9 21h6',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Bowl', end: true },
    { to: '/recipe', label: 'Recipe card' },
    { to: '/sheet', label: 'Scale sheet' },
    { to: '/notes', label: 'Test notes' },
    { to: '/pans', label: 'Pan drawer' },
    { to: '/about', label: 'About' },
  ],
};
