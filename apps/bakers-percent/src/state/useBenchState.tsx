import { createContext, useContext, useState, type ReactNode } from 'react';

import type { PanShape } from '../model';

export type ScaleInputMode = 'pieces' | 'weight' | 'pan' | 'factor';

export interface PanSpec {
  shape: PanShape;
  lengthMm: number;
  widthMm: number;
  label: string;
}

export interface BenchSelection {
  recipeId: string | null;
  setRecipeId: (id: string) => void;
  factor: number;
  setFactor: (f: number) => void;
  mode: ScaleInputMode;
  setMode: (m: ScaleInputMode) => void;
  fromPan: PanSpec;
  setFromPan: (p: PanSpec) => void;
  toPan: PanSpec;
  setToPan: (p: PanSpec) => void;
}

const BenchContext = createContext<BenchSelection | null>(null);

export function BenchProvider({ children }: { children: ReactNode }) {
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [factor, setFactor] = useState<number>(1);
  const [mode, setMode] = useState<ScaleInputMode>('factor');
  const [fromPan, setFromPan] = useState<PanSpec>({
    shape: 'round',
    lengthMm: 200,
    widthMm: 200,
    label: '20 cm round tin',
  });
  const [toPan, setToPan] = useState<PanSpec>({
    shape: 'rect',
    lengthMm: 230,
    widthMm: 330,
    label: '23 × 33 cm slab',
  });

  return (
    <BenchContext.Provider
      value={{
        recipeId,
        setRecipeId,
        factor,
        setFactor,
        mode,
        setMode,
        fromPan,
        setFromPan,
        toPan,
        setToPan,
      }}
    >
      {children}
    </BenchContext.Provider>
  );
}

export function useBenchSelection(): BenchSelection {
  const ctx = useContext(BenchContext);
  if (!ctx) throw new Error('useBenchSelection must be used inside BenchProvider');
  return ctx;
}
