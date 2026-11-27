import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  FloatingPanel,
  Input,
  Legend,
  LensBar,
  Select,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type LegendItem,
  type TodayItem,
} from '@x10/shared/ui';

import { LayeredBowl, type BowlLens } from '../centrepiece/LayeredBowl';
import { PAN_PRESETS, UNTESTED_FACTOR } from '../domain/config';
import {
  estimatePieces,
  factorByPan,
  factorByPieces,
  factorByWeight,
  recipeBaseGrams,
  scaleRecipe,
} from '../domain/scaling';
import { createBatch, loadBench } from '../domain/store';
import type { Schema } from '../model';
import { useBenchSelection } from '../state/useBenchState';

const LENSES: { value: BowlLens; label: string; key: string }[] = [
  { value: 'percent', label: "Baker's %", key: '1' },
  { value: 'grams', label: 'Grams', key: '2' },
  { value: 'role', label: 'Role', key: '3' },
  { value: 'rounding', label: 'Rounding', key: '4' },
  { value: 'adjusted', label: 'Linear vs adjusted', key: '5' },
];

const LEGEND_ITEMS: LegendItem[] = [
  { label: 'Flour (100% base)', color: '#efe6d5' },
  { label: 'Fat & sugar', color: '#e8c468' },
  { label: 'Liquid & egg', color: '#94b3c8' },
  { label: 'Sublinear ghost line', color: 'var(--accent-9)' },
  { label: 'Rounding > 3% notch', color: 'var(--bad)' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const navigate = useNavigate();
  const bench = useAsync(() => loadBench(store), [store]);
  const { data, reload } = bench;
  usePolling(reload, 5000);

  const sel = useBenchSelection();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<BowlLens>('percent');
  const [viewAs, setViewAs] = useState<'head' | 'baker'>(me.isAdmin ? 'head' : 'baker');
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [todayFocus, setTodayFocus] = useState<string | null>(null);
  const [savingBatch, setSavingBatch] = useState(false);

  const recipes = data?.recipes ?? [];
  const visibleRecipes = useMemo(
    () => (viewAs === 'head' ? recipes : recipes.filter((r) => r.ownerSub === me.sub || r.testedAtScale)),
    [recipes, viewAs, me.sub],
  );

  useEffect(() => {
    if (!sel.recipeId && recipes.length > 0) {
      sel.setRecipeId(recipes[0]!.id);
    }
  }, [recipes, sel]);

  const activeRecipe = recipes.find((r) => r.id === sel.recipeId) ?? recipes[0] ?? null;
  const activeLines = useMemo(
    () => (data?.lines ?? []).filter((l) => l.recipeId === activeRecipe?.id),
    [data?.lines, activeRecipe?.id],
  );
  const activeNotes = useMemo(
    () => (data?.notes ?? []).filter((n) => n.recipeId === activeRecipe?.id),
    [data?.notes, activeRecipe?.id],
  );

  const baseGrams = useMemo(() => recipeBaseGrams(activeLines), [activeLines]);
  const scaleResult = useMemo(
    () => scaleRecipe(activeLines, sel.factor, activeNotes),
    [activeLines, sel.factor, activeNotes],
  );

  const todayItems = useMemo<TodayItem[]>(() => {
    if (!data) return [];
    const items: TodayItem[] = [];

    for (const batch of data.batches) {
      const rec = data.recipes.find((r) => r.id === batch.recipeId);
      if (!rec) continue;
      const rLines = data.lines.filter((l) => l.recipeId === rec.id);
      const rNotes = data.notes.filter((n) => n.recipeId === rec.id);
      const res = scaleRecipe(rLines, batch.factor, rNotes);

      if (res.needsScaleTest) {
        items.push({
          id: `untested:${batch.id}`,
          title: `${rec.name} (${batch.factor}×)`,
          meta: `Above ${UNTESTED_FACTOR}× without scale test`,
          severity: 'bad',
        });
      } else if (res.hasOverLimit) {
        items.push({
          id: `round:${batch.id}`,
          title: `${rec.name} (${batch.factor}×)`,
          meta: 'Rounding error above 3% — adjust factor',
          severity: 'warn',
        });
      } else {
        items.push({
          id: `batch:${batch.id}`,
          title: `${rec.name} · ${batch.targetPieces} pcs`,
          meta: `Planned today at ${batch.factor}×`,
          severity: 'info',
        });
      }
    }

    const awaiting = data.recipes.find((r) => !r.testedAtScale);
    if (awaiting) {
      items.push({
        id: `signoff:${awaiting.id}`,
        title: awaiting.name,
        meta: 'Awaiting Head baker sign-off',
        severity: 'warn',
      });
    }

    return items.slice(0, 5);
  }, [data]);

  const handleTodaySelect = (id: string) => {
    setTodayFocus(id);
    if (!data) return;
    const [kind, targetId] = id.split(':');
    if (kind === 'signoff') {
      sel.setRecipeId(targetId!);
      sel.setFactor(1);
      sel.setMode('factor');
      return;
    }
    const batch = data.batches.find((b) => b.id === targetId);
    if (batch) {
      sel.setRecipeId(batch.recipeId);
      sel.setFactor(batch.factor);
      sel.setMode('factor');
      if (kind === 'untested') setLens('adjusted');
      if (kind === 'round') setLens('rounding');
    }
  };

  useHotkeys({
    '1': () => setLens('percent'),
    '2': () => setLens('grams'),
    '3': () => setLens('role'),
    '4': () => setLens('rounding'),
    '5': () => setLens('adjusted'),
    v: () => setViewAs((p) => (p === 'head' ? 'baker' : 'head')),
  });

  const handleSaveBatch = async () => {
    if (!activeRecipe) return;
    setSavingBatch(true);
    try {
      await createBatch(store, me, {
        recipeId: activeRecipe.id,
        targetPieces: estimatePieces(scaleResult.roundedTotalGrams, activeRecipe),
        factor: sel.factor,
        producedOn: new Date().toISOString().slice(0, 10),
        notes: `Scaled via ${sel.mode} mode`,
      });
      reload();
    } finally {
      setSavingBatch(false);
    }
  };

  const stageContent = (
    <DataState state={bench} isEmpty={() => !activeRecipe}>
      {() => activeRecipe && (
        <div className="relative h-full w-full flex flex-col">
          <div className="px-4 pt-14 sm:pt-[104px] flex flex-wrap items-center gap-2 w-[calc(100%-var(--side-w,0px))]">
            <div className="w-48">
              <Select
                aria-label="Select recipe"
                value={activeRecipe.id}
                onChange={(e) => {
                  sel.setRecipeId(e.target.value);
                  setSelectedLineId(null);
                }}
              >
                {visibleRecipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-28">
              <Select
                aria-label="Scale mode"
                value={sel.mode}
                onChange={(e) => {
                  const next = e.target.value as typeof sel.mode;
                  sel.setMode(next);
                  if (next === 'pan') {
                    sel.setFactor(Number(factorByPan(sel.fromPan, sel.toPan).toFixed(2)));
                  }
                }}
              >
                <option value="factor">By factor</option>
                <option value="pieces">By pieces</option>
                <option value="weight">By weight</option>
                <option value="pan">By pan</option>
              </Select>
            </div>

            {sel.mode === 'factor' && (
              <div className="w-20">
                <Input
                  aria-label="Scale factor"
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="30"
                  value={sel.factor}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v > 0) sel.setFactor(v);
                  }}
                  className="font-mono"
                />
              </div>
            )}

            {sel.mode === 'pieces' && (
              <div className="w-24">
                <Input
                  aria-label="Target pieces"
                  type="number"
                  min="1"
                  value={estimatePieces(scaleResult.roundedTotalGrams, activeRecipe)}
                  onChange={(e) => {
                    const pcs = Number(e.target.value);
                    if (pcs > 0) {
                      sel.setFactor(Number(factorByPieces(pcs, activeRecipe.pieceGrams, baseGrams).toFixed(2)));
                    }
                  }}
                  className="font-mono"
                />
              </div>
            )}

            {sel.mode === 'weight' && (
              <div className="w-28">
                <Input
                  aria-label="Target dough grams"
                  type="number"
                  min="50"
                  step="50"
                  value={Math.round(scaleResult.roundedTotalGrams)}
                  onChange={(e) => {
                    const g = Number(e.target.value);
                    if (g > 0) {
                      sel.setFactor(Number(factorByWeight(g, baseGrams).toFixed(2)));
                    }
                  }}
                  className="font-mono"
                />
              </div>
            )}

            {sel.mode === 'pan' && (
              <>
                <div className="w-36">
                  <Select
                    aria-label="From pan"
                    value={sel.fromPan.label}
                    onChange={(e) => {
                      const p = PAN_PRESETS.find((x) => x.name === e.target.value);
                      if (p) {
                        const nextFrom = { shape: p.shape, lengthMm: p.lengthMm, widthMm: p.widthMm, label: p.name };
                        sel.setFromPan(nextFrom);
                        sel.setFactor(Number(factorByPan(nextFrom, sel.toPan).toFixed(2)));
                      }
                    }}
                  >
                    {PAN_PRESETS.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-36">
                  <Select
                    aria-label="To pan"
                    value={sel.toPan.label}
                    onChange={(e) => {
                      const p = PAN_PRESETS.find((x) => x.name === e.target.value);
                      if (p) {
                        const nextTo = { shape: p.shape, lengthMm: p.lengthMm, widthMm: p.widthMm, label: p.name };
                        sel.setToPan(nextTo);
                        sel.setFactor(Number(factorByPan(sel.fromPan, nextTo).toFixed(2)));
                      }
                    }}
                  >
                    {PAN_PRESETS.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            )}

            <Button size="sm" variant="secondary" onClick={handleSaveBatch} disabled={savingBatch}>
              {savingBatch ? 'Saving…' : 'Plan batch'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => navigate('/sheet')}>
              Scale sheet
            </Button>
          </div>

          {(scaleResult.needsScaleTest || scaleResult.hasOverLimit) && (
            <div className="z-10 px-4 pt-2 flex flex-wrap items-center gap-2 w-[calc(100%-var(--side-w,0px))]">
              {scaleResult.needsScaleTest && (
                <FloatingPanel className="px-3 py-1.5 flex items-center gap-2 text-xs" data-testid="test-at-scale-warning">
                  <Badge tone="bad">Test at scale first</Badge>
                  <span className="text-muted">No good note at ≥{(sel.factor * 0.5).toFixed(1)}× yet.</span>
                </FloatingPanel>
              )}
              {scaleResult.hasOverLimit && (
                <FloatingPanel className="px-3 py-1.5 flex items-center gap-2 text-xs" data-testid="rounding-warning">
                  <Badge tone="warn">Rounding &gt; 3%</Badge>
                  {scaleResult.suggestedFactor !== null && (
                    <Button size="sm" variant="primary" onClick={() => sel.setFactor(scaleResult.suggestedFactor!)}>
                      Use {scaleResult.suggestedFactor}×
                    </Button>
                  )}
                </FloatingPanel>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0 w-[calc(100%-var(--side-w,0px))]">
            <LayeredBowl
              recipe={activeRecipe}
              result={scaleResult}
              lens={lens}
              selectedLineId={selectedLineId}
              onSelectLine={setSelectedLineId}
              showPanOverlay={sel.mode === 'pan'}
              fromPan={sel.fromPan}
              toPan={sel.toPan}
            />
          </div>
        </div>
      )}
    </DataState>
  );

  const listContent = (
    <div className="space-y-6 p-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold">
          {activeRecipe ? `${activeRecipe.name} — Scaled at ${sel.factor.toFixed(2)}×` : 'Recipes'}
        </h2>
        <span className="font-mono text-sm font-semibold" data-testid="list-total-grams">
          Total: {scaleResult.roundedTotalGrams.toFixed(0)} g
        </span>
      </div>

      {activeRecipe && (
        <TableWrap>
          <Table>
            <thead>
              <tr>
                <Th>Ingredient</Th>
                <Th>Role</Th>
                <Th>Scaling</Th>
                <Th numeric>Baker&apos;s %</Th>
                <Th numeric>Base (g)</Th>
                <Th numeric>Scaled (g)</Th>
                <Th numeric>Round err</Th>
              </tr>
            </thead>
            <tbody>
              {scaleResult.lines.map((row) => (
                <Tr key={row.line.id}>
                  <Td className="font-medium">{row.line.ingredient}</Td>
                  <Td>{row.line.role}</Td>
                  <Td>{row.line.scaling}</Td>
                  <Td numeric>{row.bakersPct.toFixed(1)}%</Td>
                  <Td numeric>{row.line.grams.toFixed(1)}</Td>
                  <Td numeric>{row.roundedGrams.toFixed(row.line.scaleResolution < 1 ? 1 : 0)}</Td>
                  <Td numeric>
                    <Badge tone={row.overLimit ? 'bad' : 'neutral'}>{(row.roundErr * 100).toFixed(1)}%</Badge>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      )}

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>Recipe</Th>
              <Th>Kind</Th>
              <Th numeric>Yield</Th>
              <Th numeric>Bake</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {visibleRecipes.map((r) => (
              <Tr
                key={r.id}
                className="cursor-pointer"
                onClick={() => {
                  sel.setRecipeId(r.id);
                  setView('stage');
                }}
              >
                <Td className="font-medium">{r.name}</Td>
                <Td>{r.kind}</Td>
                <Td numeric>
                  {r.yieldCount} × {r.pieceGrams} g
                </Td>
                <Td numeric>
                  {r.bakeTempC}°C · {r.bakeMinutes}m
                </Td>
                <Td>
                  <Badge tone={r.testedAtScale ? 'ok' : 'warn'}>
                    {r.testedAtScale ? 'Tested at scale' : 'Awaiting sign-off'}
                  </Badge>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>
    </div>
  );

  return (
    <AppShell immersive>
      <StagePage
        label="Layered mixing bowl"
        view={view}
        title={activeRecipe?.name ?? "Baker's Percent"}
        meta={
          activeRecipe
            ? `${activeRecipe.kind} · ${scaleResult.hydrationPct.toFixed(1)}% hydration · ${scaleResult.roundedTotalGrams.toFixed(0)} g`
            : 'Recipe scaling workbench'
        }
        breadcrumb={[
          {
            label: 'Bench',
            onClick: () => {
              sel.setFactor(1);
              sel.setMode('factor');
              setSelectedLineId(null);
            },
          },
        ]}
        topRight={<ViewToggle value={view} onChange={setView} stageLabel="Bowl" glass={view === 'stage'} />}
        lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
        legend={<Legend title="Bowl key" items={LEGEND_ITEMS} collapsible />}
        bottomRight={
          <ViewAsSwitch
            options={[
              { value: 'head', label: 'Head baker' },
              { value: 'baker', label: 'Baker' },
            ]}
            value={viewAs}
            onChange={setViewAs}
          />
        }
        side={<TodayPanel bare items={todayItems} activeId={todayFocus ?? undefined} onSelect={(it) => handleTodaySelect(it.id)} />}
        sideCount={todayItems.length}
        stage={stageContent}
        list={listContent}
      />
    </AppShell>
  );
}
