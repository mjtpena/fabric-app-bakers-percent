import { useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { estimatePieces, scaleRecipe } from '../domain/scaling';
import { loadBench } from '../domain/store';
import type { Schema } from '../model';
import { useBenchSelection } from '../state/useBenchState';

export function ScaleSheetPage() {
  const { store } = useApp<Schema>();
  const bench = useAsync(() => loadBench(store), [store]);
  const { data } = bench;
  const sel = useBenchSelection();

  const recipes = data?.recipes ?? [];
  const activeRecipe = recipes.find((r) => r.id === sel.recipeId) ?? recipes[0] ?? null;
  const activeLines = useMemo(
    () => (data?.lines ?? []).filter((l) => l.recipeId === activeRecipe?.id),
    [data?.lines, activeRecipe?.id],
  );
  const activeNotes = useMemo(
    () => (data?.notes ?? []).filter((n) => n.recipeId === activeRecipe?.id),
    [data?.notes, activeRecipe?.id],
  );

  const result = useMemo(
    () => scaleRecipe(activeLines, sel.factor, activeNotes),
    [activeLines, sel.factor, activeNotes],
  );

  const bags = useMemo(() => {
    const dryRoles = new Set(['flour', 'sugar', 'leavener', 'salt']);
    const wetRoles = new Set(['fat', 'liquid', 'egg']);
    const dry = result.lines.filter((l) => dryRoles.has(l.line.role));
    const wet = result.lines.filter((l) => wetRoles.has(l.line.role));
    const add = result.lines.filter((l) => !dryRoles.has(l.line.role) && !wetRoles.has(l.line.role));
    return [
      { id: 'dry', title: 'Bag A — Dry & leavening', lines: dry },
      { id: 'wet', title: 'Bag B — Fat, liquid & eggs', lines: wet },
      { id: 'add', title: 'Bag C — Flavour & inclusions', lines: add },
    ].filter((b) => b.lines.length > 0);
  }, [result.lines]);

  return (
    <AppShell>
      <PageHeader
        title="Scale sheet"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Recipe"
              value={activeRecipe?.id ?? ''}
              onChange={(e) => sel.setRecipeId(e.target.value)}
              className="w-56"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
            <Button variant="primary" onClick={() => window.print()}>
              Print sheet
            </Button>
          </div>
        }
      />

      <DataState state={bench} isEmpty={() => !activeRecipe}>
        {() => {
          const recipe = activeRecipe!;
          return (
          <div className="space-y-6">
            <StatStrip columns={5}>
              <Stat label="Scale factor" value={`${result.factor.toFixed(2)}×`} />
              <Stat label="Sheet total" value={`${result.roundedTotalGrams.toFixed(0)} g`} />
              <Stat label="Est. pieces" value={`${estimatePieces(result.roundedTotalGrams, recipe)}`} />
              <Stat label="Hydration" value={`${result.hydrationPct.toFixed(1)}%`} />
              <Stat label="Oven" value={`${recipe.bakeTempC}°C · ${recipe.bakeMinutes}m`} />
            </StatStrip>

            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                {result.needsScaleTest && <Badge tone="bad">Test at scale first</Badge>}
                {result.hasOverLimit && <Badge tone="warn">Rounding &gt; 3%</Badge>}
              </div>
              <span className="font-mono font-semibold" data-testid="sheet-total-grams">
                Total: {result.roundedTotalGrams.toFixed(0)} g
              </span>
            </div>

            {bags.map((bag) => {
              const bagTotal = bag.lines.reduce((s, l) => s + l.roundedGrams, 0);
              return (
                <Section key={bag.id} title={`${bag.title} (${bagTotal.toFixed(0)} g)`}>
                  <TableWrap>
                    <Table>
                      <thead>
                        <tr>
                          <Th>Ingredient</Th>
                          <Th>Scaling</Th>
                          <Th numeric>Baker&apos;s %</Th>
                          <Th numeric>Weigh (g)</Th>
                          <Th>Notes</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {bag.lines.map((row) => (
                          <Tr key={row.line.id}>
                            <Td className="font-medium">{row.line.ingredient}</Td>
                            <Td>{row.line.scaling}</Td>
                            <Td numeric>{row.bakersPct.toFixed(1)}%</Td>
                            <Td numeric className="font-semibold">
                              {row.roundedGrams.toFixed(row.line.scaleResolution < 1 ? 1 : 0)} g
                            </Td>
                            <Td className="text-muted text-xs">
                              {row.eggCount !== null && `${row.eggCount} eggs`}
                              {row.eggBalanceDelta !== 0 &&
                                `Egg balance ${row.eggBalanceDelta > 0 ? '+' : ''}${row.eggBalanceDelta.toFixed(1)} g`}
                              {row.isSublinearAdjusted && `Sublinear (naive ${row.naiveGrams.toFixed(1)} g)`}
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>
              );
            })}
          </div>
          );
        }}
      </DataState>
    </AppShell>
  );
}
