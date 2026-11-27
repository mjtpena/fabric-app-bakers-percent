import { useNavigate } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';
import {
  Button,
  Field,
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

import { PAN_PRESETS } from '../domain/config';
import { factorByPan, panAreaMm2 } from '../domain/scaling';
import { useBenchSelection } from '../state/useBenchState';

export function PanDrawerPage() {
  const sel = useBenchSelection();
  const navigate = useNavigate();

  const fromAreaCm2 = panAreaMm2(sel.fromPan.shape, sel.fromPan.lengthMm, sel.fromPan.widthMm) / 100;
  const toAreaCm2 = panAreaMm2(sel.toPan.shape, sel.toPan.lengthMm, sel.toPan.widthMm) / 100;
  const ratio = factorByPan(sel.fromPan, sel.toPan);

  const applyToBowl = () => {
    sel.setMode('pan');
    sel.setFactor(Number(ratio.toFixed(2)));
    navigate('/');
  };

  return (
    <AppShell>
      <PageHeader
        title="Pan drawer"
        actions={
          <Button variant="primary" onClick={applyToBowl}>
            Apply ×{ratio.toFixed(2)} to bowl
          </Button>
        }
      />

      <div className="space-y-6">
        <StatStrip columns={3}>
          <Stat label="Source pan area" value={`${fromAreaCm2.toFixed(1)} cm²`} />
          <Stat label="Target pan area" value={`${toAreaCm2.toFixed(1)} cm²`} />
          <Stat label="Area ratio" value={`×${ratio.toFixed(2)}`} />
        </StatStrip>

        <Section title="Compare pans (depth held constant)">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="From pan" htmlFor="pan-from">
              <Select
                id="pan-from"
                value={sel.fromPan.label}
                onChange={(e) => {
                  const p = PAN_PRESETS.find((x) => x.name === e.target.value);
                  if (p) sel.setFromPan({ shape: p.shape, lengthMm: p.lengthMm, widthMm: p.widthMm, label: p.name });
                }}
              >
                {PAN_PRESETS.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="To pan" htmlFor="pan-to">
              <Select
                id="pan-to"
                value={sel.toPan.label}
                onChange={(e) => {
                  const p = PAN_PRESETS.find((x) => x.name === e.target.value);
                  if (p) sel.setToPan({ shape: p.shape, lengthMm: p.lengthMm, widthMm: p.widthMm, label: p.name });
                }}
              >
                {PAN_PRESETS.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Section>

        <Section title="Standard bakery pans">
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Pan</Th>
                  <Th>Shape</Th>
                  <Th numeric>Dimensions (mm)</Th>
                  <Th numeric>Area (cm²)</Th>
                  <Th>Notes</Th>
                </tr>
              </thead>
              <tbody>
                {PAN_PRESETS.map((p) => {
                  const area = panAreaMm2(p.shape, p.lengthMm, p.widthMm) / 100;
                  return (
                    <Tr key={p.id}>
                      <Td className="font-medium">{p.name}</Td>
                      <Td>{p.shape}</Td>
                      <Td numeric>
                        {p.shape === 'round' ? `Ø ${p.lengthMm}` : `${p.lengthMm} × ${p.widthMm}`}
                      </Td>
                      <Td numeric>{area.toFixed(1)}</Td>
                      <Td className="text-muted">{p.note}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </TableWrap>
        </Section>
      </div>
    </AppShell>
  );
}
