import { useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { createScaleNote, loadBench } from '../domain/store';
import type { ScaleOutcome, Schema } from '../model';
import { useBenchSelection } from '../state/useBenchState';

export function TestNotesPage() {
  const { store, me } = useApp<Schema>();
  const bench = useAsync(() => loadBench(store), [store]);
  const { data, reload } = bench;
  const sel = useBenchSelection();

  const [recipeId, setRecipeId] = useState(sel.recipeId ?? '');
  const [factor, setFactor] = useState(String(sel.factor));
  const [outcome, setOutcome] = useState<ScaleOutcome>('good');
  const [note, setNote] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  const recipes = data?.recipes ?? [];
  const effectiveRecipeId = recipeId || sel.recipeId || recipes[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveRecipeId) return;
    setFormErr(null);
    try {
      await createScaleNote(store, me, {
        recipeId: effectiveRecipeId,
        factor: Number(factor),
        outcome,
        note,
      });
      setNote('');
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not save test note.');
    }
  };

  const recipeName = (id: string) => recipes.find((r) => r.id === id)?.name ?? 'Unknown recipe';

  return (
    <AppShell>
      <PageHeader title="Test notes" />

      <DataState state={bench}>
        {(snap) => (
          <div className="space-y-6">
            <Section title="Log scale outcome">
              {formErr && <InlineError error={formErr} />}
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <Field label="Recipe" htmlFor="note-recipe">
                  <Select id="note-recipe" value={effectiveRecipeId} onChange={(e) => setRecipeId(e.target.value)}>
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Scale factor" htmlFor="note-factor">
                  <Input
                    id="note-factor"
                    type="number"
                    step="0.25"
                    min="0.25"
                    value={factor}
                    onChange={(e) => setFactor(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Outcome" htmlFor="note-outcome">
                  <Select id="note-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as ScaleOutcome)}>
                    <option value="good">good</option>
                    <option value="spread">spread</option>
                    <option value="dry">dry</option>
                    <option value="salty">salty</option>
                    <option value="flat">flat</option>
                    <option value="dense">dense</option>
                  </Select>
                </Field>
                <Button type="submit" variant="primary">
                  Save note
                </Button>
                <Field label="Observation" htmlFor="note-text" className="sm:col-span-4">
                  <TextArea
                    id="note-text"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Crumb, spread, seasoning, or oven time adjustments..."
                  />
                </Field>
              </form>
            </Section>

            <Section title="Recorded scale trials">
              <TableWrap>
                <Table>
                  <thead>
                    <tr>
                      <Th>Recipe</Th>
                      <Th numeric>Factor</Th>
                      <Th>Outcome</Th>
                      <Th>Baker</Th>
                      <Th>Notes</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {snap.notes.map((n) => (
                      <Tr key={n.id}>
                        <Td className="font-medium">{recipeName(n.recipeId)}</Td>
                        <Td numeric>{n.factor}×</Td>
                        <Td>
                          <Badge tone={n.outcome === 'good' ? 'ok' : 'warn'}>{n.outcome}</Badge>
                        </Td>
                        <Td>{n.authorName}</Td>
                        <Td className="text-muted">{n.note ?? '—'}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </div>
        )}
      </DataState>
    </AppShell>
  );
}
