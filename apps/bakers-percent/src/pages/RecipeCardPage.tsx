import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AdminOnly, AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  SegmentedControl,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { computeBakersPercent, convertUnit, type DisplayUnit } from '../domain/scaling';
import { addRecipeLine, createRecipe, deleteRecipeLine, loadBench, signOffTestedAtScale } from '../domain/store';
import type { IngredientRole, RecipeKind, ScalingMode, Schema } from '../model';
import { useBenchSelection } from '../state/useBenchState';

export function RecipeCardPage() {
  const { store, me } = useApp<Schema>();
  const bench = useAsync(() => loadBench(store), [store]);
  const { data, reload } = bench;
  const sel = useBenchSelection();

  const [unit, setUnit] = useState<DisplayUnit>('g');
  const [formErr, setFormErr] = useState<string | null>(null);

  const [ingredient, setIngredient] = useState('');
  const [grams, setGrams] = useState('50');
  const [role, setRole] = useState<IngredientRole>('flour');
  const [scaling, setScaling] = useState<ScalingMode>('linear');
  const [resolution, setResolution] = useState('1');

  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<RecipeKind>('cookie');

  const recipes = data?.recipes ?? [];
  const activeRecipe = recipes.find((r) => r.id === sel.recipeId) ?? recipes[0] ?? null;
  const activeLines = useMemo(
    () => (data?.lines ?? []).filter((l) => l.recipeId === activeRecipe?.id),
    [data?.lines, activeRecipe?.id],
  );
  const bp = useMemo(() => computeBakersPercent(activeLines), [activeLines]);

  const handleAddLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecipe) return;
    setFormErr(null);
    try {
      await addRecipeLine(store, me, activeRecipe, {
        ingredient,
        grams: Number(grams),
        role,
        scaling,
        gramsPerMl: role === 'liquid' ? 1 : null,
        gramsPerCup: role === 'flour' ? 125 : null,
        scaleResolution: Number(resolution),
      });
      setIngredient('');
      setGrams('50');
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not add ingredient.');
    }
  };

  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    try {
      const created = await createRecipe(store, me, {
        name: newName,
        kind: newKind,
        yieldCount: 24,
        pieceGrams: 30,
        panShape: 'none',
        panLengthMm: null,
        panWidthMm: null,
        bakeMinutes: 15,
        bakeTempC: 175,
        notes: null,
      });
      sel.setRecipeId(created.id);
      setNewName('');
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not create recipe.');
    }
  };

  const handleToggleSignOff = async () => {
    if (!activeRecipe) return;
    setFormErr(null);
    try {
      await signOffTestedAtScale(store, me, activeRecipe, !activeRecipe.testedAtScale);
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not update sign-off.');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Recipe card"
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
            <SegmentedControl
              label="Display unit"
              value={unit}
              onChange={(v) => setUnit(v as DisplayUnit)}
              options={[
                { value: 'g', label: 'g' },
                { value: 'oz', label: 'oz' },
                { value: 'ml', label: 'ml' },
                { value: 'cup', label: 'cups' },
              ]}
            />
          </div>
        }
      />

      <DataState state={bench} isEmpty={() => !activeRecipe}>
        {() => {
          const recipe = activeRecipe!;
          return (
          <div className="space-y-6">
            <StatStrip columns={5}>
              <Stat label="Flour base" value={`${bp.flourGrams.toFixed(0)} g`} />
              <Stat label="Hydration" value={`${bp.hydrationPct.toFixed(1)}%`} />
              <Stat label="Base dough" value={`${bp.totalGrams.toFixed(0)} g`} />
              <Stat label="Yield" value={`${recipe.yieldCount} × ${recipe.pieceGrams} g`} />
              <Stat label="Scale status" value={recipe.testedAtScale ? 'Tested' : 'Awaiting'} />
            </StatStrip>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge tone={recipe.testedAtScale ? 'ok' : 'warn'}>
                  {recipe.testedAtScale ? 'Tested at scale' : 'Awaiting sign-off'}
                </Badge>
                <span className="text-sm text-muted">
                  Owner: {recipe.ownerName} · {recipe.bakeTempC}°C for {recipe.bakeMinutes} min
                </span>
              </div>
              <AdminOnly>
                <Button size="sm" variant="secondary" onClick={handleToggleSignOff}>
                  {recipe.testedAtScale ? 'Revoke sign-off' : 'Sign off tested at scale'}
                </Button>
              </AdminOnly>
            </div>

            {formErr && <InlineError error={formErr} />}

            <TableWrap>
              <Table>
                <thead>
                  <tr>
                    <Th>Ingredient</Th>
                    <Th>Role</Th>
                    <Th>Scaling</Th>
                    <Th numeric>Baker&apos;s %</Th>
                    <Th numeric>Amount ({unit})</Th>
                    <Th numeric>Scale step</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {activeLines.map((line) => (
                    <Tr key={line.id}>
                      <Td className="font-medium">{line.ingredient}</Td>
                      <Td>{line.role}</Td>
                      <Td>
                        <Badge tone={line.scaling === 'sublinear' ? 'info' : 'neutral'}>{line.scaling}</Badge>
                      </Td>
                      <Td numeric>{(bp.byLineId[line.id] ?? 0).toFixed(1)}%</Td>
                      <Td numeric>{convertUnit(line.grams, unit, line).formatted}</Td>
                      <Td numeric>{line.scaleResolution} g</Td>
                      <Td numeric>
                        {(recipe.ownerSub === me.sub || me.isAdmin) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              await deleteRecipeLine(store, me, recipe, line.id);
                              reload();
                            }}
                          >
                            Remove
                          </Button>
                        )}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>

            <Section title="Add ingredient">
              <form onSubmit={handleAddLine} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
                <Field label="Ingredient" htmlFor="ing-name" className="sm:col-span-2">
                  <Input
                    id="ing-name"
                    value={ingredient}
                    onChange={(e) => setIngredient(e.target.value)}
                    placeholder="e.g. Fine sea salt"
                    required
                  />
                </Field>
                <Field label="Grams" htmlFor="ing-grams">
                  <Input
                    id="ing-grams"
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Role" htmlFor="ing-role">
                  <Select id="ing-role" value={role} onChange={(e) => setRole(e.target.value as IngredientRole)}>
                    <option value="flour">flour</option>
                    <option value="liquid">liquid</option>
                    <option value="fat">fat</option>
                    <option value="sugar">sugar</option>
                    <option value="egg">egg</option>
                    <option value="leavener">leavener</option>
                    <option value="salt">salt</option>
                    <option value="flavour">flavour</option>
                    <option value="inclusion">inclusion</option>
                  </Select>
                </Field>
                <Field label="Scaling" htmlFor="ing-scaling">
                  <Select id="ing-scaling" value={scaling} onChange={(e) => setScaling(e.target.value as ScalingMode)}>
                    <option value="linear">linear</option>
                    <option value="sublinear">sublinear</option>
                    <option value="fixed">fixed</option>
                  </Select>
                </Field>
                <div className="flex gap-2">
                  <Select aria-label="Scale resolution" value={resolution} onChange={(e) => setResolution(e.target.value)}>
                    <option value="1">1 g</option>
                    <option value="0.5">0.5 g</option>
                    <option value="0.1">0.1 g</option>
                  </Select>
                  <Button type="submit" variant="primary">
                    Add
                  </Button>
                </div>
              </form>
            </Section>

            <Section title="New recipe">
              <form onSubmit={handleCreateRecipe} className="flex flex-wrap gap-3 items-end">
                <Field label="Recipe name" htmlFor="new-rec-name" className="flex-1 min-w-52">
                  <Input
                    id="new-rec-name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Cardamom Rye Sablé"
                    required
                  />
                </Field>
                <Field label="Kind" htmlFor="new-rec-kind">
                  <Select id="new-rec-kind" value={newKind} onChange={(e) => setNewKind(e.target.value as RecipeKind)}>
                    <option value="cookie">cookie</option>
                    <option value="bar">bar</option>
                    <option value="bread">bread</option>
                    <option value="cake">cake</option>
                    <option value="dough">dough</option>
                  </Select>
                </Field>
                <Button type="submit" variant="secondary">
                  Create recipe
                </Button>
              </form>
            </Section>
          </div>
          );
        }}
      </DataState>
    </AppShell>
  );
}
