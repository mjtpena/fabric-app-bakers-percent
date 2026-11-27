import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import {
  EGG_HYDRATION_FACTOR,
  MAX_ROUND_ERR,
  SUBLINEAR_EXPONENT,
  SUBLINEAR_THRESHOLD,
  TESTED_MIN_RATIO,
  UNTESTED_FACTOR,
  WHOLE_EGG_GRAMS,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <PageHeader title="About Baker's Percent" />

      <div className="space-y-6 max-w-3xl">
        <p className="text-sm leading-relaxed text-fg">
          Baker&apos;s Percent stores formulas relative to total flour weight (100%) and scales by target pieces, dough
          weight, or pan area ratio. Salt, leaveners, and strong spices scale sublinearly above 2× so fair-sized batches
          do not turn salty or over-leavened, while every line is checked against your kitchen scale&apos;s resolution.
        </p>

        <StatStrip columns={5}>
          <Stat label="Sublinear exponent" value={`f^${SUBLINEAR_EXPONENT}`} />
          <Stat label="Sublinear threshold" value={`>${SUBLINEAR_THRESHOLD}×`} />
          <Stat label="Untested warning" value={`>${UNTESTED_FACTOR}×`} />
          <Stat label="Max rounding error" value={`${(MAX_ROUND_ERR * 100).toFixed(0)}%`} />
          <Stat label="Whole egg mass" value={`${WHOLE_EGG_GRAMS} g`} />
        </StatStrip>

        <Section title="Formulation rules">
          <ul className="list-disc pl-5 space-y-2 text-sm text-muted">
            <li>
              <strong className="text-fg">Baker&apos;s percent &amp; hydration:</strong> Every line is expressed as{' '}
              <code>grams ÷ total flour grams × 100</code>. Hydration counts 100% of liquids plus{' '}
              {(EGG_HYDRATION_FACTOR * 100).toFixed(0)}% of whole egg mass.
            </li>
            <li>
              <strong className="text-fg">Pan area scaling:</strong> Depth is held constant; round pans use{' '}
              <code>πr²</code> and rectangular pans use <code>l × w</code>.
            </li>
            <li>
              <strong className="text-fg">Sublinear &amp; scale-test guard:</strong> Lines marked{' '}
              <code>sublinear</code> use <code>f^{SUBLINEAR_EXPONENT}</code> above {SUBLINEAR_THRESHOLD}×. Any batch
              above {UNTESTED_FACTOR}× without a <code>good</code> ScaleNote at ≥{(TESTED_MIN_RATIO * 100).toFixed(0)}%
              of that factor warns &ldquo;test at scale first&rdquo;.
            </li>
            <li>
              <strong className="text-fg">Rounding &amp; egg balance:</strong> Each line rounds to its{' '}
              <code>scaleResolution</code>. If any line exceeds {(MAX_ROUND_ERR * 100).toFixed(0)}% error, the workbench
              searches nearby factors for a safe alternative. Eggs round to the nearest half egg (25 g) and shift the
              difference to the designated balance liquid.
            </li>
          </ul>
        </Section>

        <Callout tone="neutral" title="Process support">
          Baker&apos;s Percent supports recipe scaling and bakery production planning; it is not food safety, allergen,
          or regulatory compliance advice.
        </Callout>
      </div>
    </AppShell>
  );
}
