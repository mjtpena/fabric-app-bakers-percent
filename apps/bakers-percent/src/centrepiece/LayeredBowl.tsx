import { useMemo } from 'react';

import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import type { ScaleResult, ScaledLine } from '../domain/scaling';
import type { IngredientRole, Recipe } from '../model';
import type { PanSpec } from '../state/useBenchState';

export type BowlLens = 'percent' | 'grams' | 'role' | 'rounding' | 'adjusted';

interface LayeredBowlProps {
  recipe: Recipe;
  result: ScaleResult;
  lens: BowlLens;
  selectedLineId: string | null;
  onSelectLine: (id: string | null) => void;
  showPanOverlay: boolean;
  fromPan: PanSpec;
  toPan: PanSpec;
}

const ROLE_PALETTE_LIGHT: Record<IngredientRole, { fill: string; stroke: string; label: string }> = {
  flour: { fill: '#efe6d5', stroke: '#cbb894', label: 'Flour' },
  fat: { fill: '#e8c468', stroke: '#b88d2c', label: 'Fat' },
  sugar: { fill: '#d9a45b', stroke: '#9f6b24', label: 'Sugar' },
  liquid: { fill: '#94b3c8', stroke: '#557992', label: 'Liquid' },
  egg: { fill: '#e2ab4b', stroke: '#a8751d', label: 'Egg' },
  leavener: { fill: '#c88c74', stroke: '#8f523a', label: 'Leavener' },
  salt: { fill: '#8e9ba8', stroke: '#54616e', label: 'Salt' },
  flavour: { fill: '#b37b56', stroke: '#7a4b2c', label: 'Flavour' },
  inclusion: { fill: '#7c5c4b', stroke: '#4d3528', label: 'Inclusion' },
};

const ROLE_PALETTE_DARK: Record<IngredientRole, { fill: string; stroke: string; label: string }> = {
  flour: { fill: '#c5b89e', stroke: '#e2d7c2', label: 'Flour' },
  fat: { fill: '#c89e3c', stroke: '#e8c56b', label: 'Fat' },
  sugar: { fill: '#b57f38', stroke: '#dfa85e', label: 'Sugar' },
  liquid: { fill: '#5b7e96', stroke: '#94b7ce', label: 'Liquid' },
  egg: { fill: '#c58e2e', stroke: '#e9b75c', label: 'Egg' },
  leavener: { fill: '#a66850', stroke: '#d6977f', label: 'Leavener' },
  salt: { fill: '#6c7a88', stroke: '#9faebd', label: 'Salt' },
  flavour: { fill: '#8e5a38', stroke: '#c48d67', label: 'Flavour' },
  inclusion: { fill: '#634638', stroke: '#9b7765', label: 'Inclusion' },
};

// Deterministic flour specks on the benchtop
const FLOUR_SPECKS = Array.from({ length: 42 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233) * 19341.123;
  const rx = s1 - Math.floor(s1);
  const ry = s2 - Math.floor(s2);
  return {
    cx: 95 + rx * 690,
    cy: 432 + ry * 52,
    r: 1.1 + (i % 3) * 0.7,
    o: 0.25 + (i % 4) * 0.12,
  };
});

export function LayeredBowl({
  recipe,
  result,
  lens,
  selectedLineId,
  onSelectLine,
  showPanOverlay,
  fromPan,
  toPan,
}: LayeredBowlProps) {
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const palette = colors.dark ? ROLE_PALETTE_DARK : ROLE_PALETTE_LIGHT;

  // Bowl geometry swells subtly with scale factor (clamped for clean framing)
  const swell = Math.min(1.16, 0.92 + Math.log10(Math.max(1, result.factor) + 0.5) * 0.22);
  const bowlCx = 440;
  const rimY = 148;
  const bottomY = 426;
  const halfRim = 210 * swell;
  const halfBase = 112 * swell;

  const bowlInteriorPath = `M ${bowlCx - halfRim + 10} ${rimY + 8}
    C ${bowlCx - halfRim + 12} ${bottomY - 26}, ${bowlCx - halfBase} ${bottomY - 8}, ${bowlCx} ${bottomY - 8}
    C ${bowlCx + halfBase} ${bottomY - 8}, ${bowlCx + halfRim - 12} ${bottomY - 26}, ${bowlCx + halfRim - 10} ${rimY + 8} Z`;

  const bowlOuterPath = `M ${bowlCx - halfRim} ${rimY}
    C ${bowlCx - halfRim + 2} ${bottomY - 18}, ${bowlCx - halfBase - 10} ${bottomY + 2}, ${bowlCx} ${bottomY + 2}
    C ${bowlCx + halfBase + 10} ${bottomY + 2}, ${bowlCx + halfRim - 2} ${bottomY - 18}, ${bowlCx + halfRim} ${rimY}`;

  // Order layers bottom-up: flour at the base so the 100% gauge aligns directly with flour
  const orderedLines = useMemo(() => {
    const roleOrder: IngredientRole[] = [
      'flour',
      'fat',
      'sugar',
      'liquid',
      'egg',
      'inclusion',
      'flavour',
      'leavener',
      'salt',
    ];
    return [...result.lines].sort(
      (a, b) => roleOrder.indexOf(a.line.role) - roleOrder.indexOf(b.line.role),
    );
  }, [result.lines]);

  // Compute stacked y-bands inside the bowl
  const usableHeight = (bottomY - 16) - (rimY + 24);
  const totalGrams = Math.max(1, result.roundedTotalGrams);
  const fillFraction = Math.min(0.92, 0.54 + Math.log10(Math.max(1, result.factor) + 1) * 0.28);
  const stackHeight = usableHeight * fillFraction;

  const bands = useMemo(() => {
    let cursorY = bottomY - 10;
    const minBandH = 12;
    const rawHeights = orderedLines.map((l) => Math.max(minBandH, (l.roundedGrams / totalGrams) * stackHeight));
    const rawSum = rawHeights.reduce((a, b) => a + b, 0);
    const norm = rawSum > stackHeight ? stackHeight / rawSum : 1;

    return orderedLines.map((item, idx) => {
      const h = Math.max(8, rawHeights[idx]! * norm);
      const yTop = cursorY - h;
      const yBottom = cursorY;
      cursorY = yTop;

      // Where naive linear multiplication would have placed the top of this layer
      const naiveExtraRatio =
        item.isSublinearAdjusted && item.roundedGrams > 0
          ? (item.naiveGrams - item.roundedGrams) / item.roundedGrams
          : 0;
      const ghostY = item.isSublinearAdjusted ? Math.max(rimY + 12, yTop - Math.max(10, h * naiveExtraRatio * 1.4)) : null;

      return { item, yTop, yBottom, h, ghostY };
    });
  }, [orderedLines, totalGrams, stackHeight, bottomY, rimY]);

  // Flour gauge spans from bottom of bowl to top of flour layers
  const flourBands = bands.filter((b) => b.item.line.role === 'flour');
  const flourBottomY = bottomY - 10;
  const flourTopY = flourBands.length > 0 ? flourBands[flourBands.length - 1]!.yTop : flourBottomY - 60;
  const flourHeight = Math.max(24, flourBottomY - flourTopY);

  const selectedBand = bands.find((b) => b.item.line.id === selectedLineId) ?? null;

  const benchBg = colors.dark ? '#1c1916' : '#f4efe6';
  const benchEdge = colors.dark ? '#2d2721' : '#dfd4c2';
  const glassStroke = colors.dark ? 'rgba(245,235,215,0.45)' : 'rgba(92,76,56,0.38)';
  const glassFill = colors.dark ? 'rgba(255,248,235,0.04)' : 'rgba(255,252,246,0.52)';
  const textMain = colors.dark ? '#f4efe6' : '#1f1a14';
  const textMuted = colors.muted;
  const accent = colors.accent[8] ?? '#b8860b';

  const bandOpacity = (item: ScaledLine): number => {
    if (selectedLineId && selectedLineId !== item.line.id) return 0.45;
    if (lens === 'rounding') return item.overLimit ? 1 : 0.35;
    if (lens === 'adjusted') return item.isSublinearAdjusted || item.line.scaling === 'fixed' ? 1 : 0.35;
    return 0.92;
  };

  const bandLabel = (item: ScaledLine): string => {
    if (lens === 'percent') return `${item.bakersPct.toFixed(1)}%`;
    if (lens === 'grams') return `${item.roundedGrams.toFixed(item.line.scaleResolution < 1 ? 1 : 0)} g`;
    if (lens === 'role') return palette[item.line.role].label;
    if (lens === 'rounding') return `${(item.roundErr * 100).toFixed(1)}% err`;
    if (lens === 'adjusted') {
      if (item.isSublinearAdjusted) {
        return `${item.roundedGrams.toFixed(1)}g (naive ${item.naiveGrams.toFixed(1)}g)`;
      }
      return item.line.scaling;
    }
    return `${item.bakersPct.toFixed(1)}%`;
  };

  const transitionStyle = reducedMotion ? undefined : { transition: 'all 320ms cubic-bezier(0.22, 1, 0.36, 1)' };

  return (
    <div className="relative h-full w-full flex items-center justify-center select-none overflow-hidden">
      <svg
        viewBox="0 0 880 510"
        className="w-full h-full max-w-[920px] max-h-[540px]"
        role="img"
        aria-label={`Layered mixing bowl for ${recipe.name} at ${result.factor.toFixed(2)}x scale`}
      >
        <defs>
          <clipPath id="bowl-interior-clip">
            <path d={bowlInteriorPath} />
          </clipPath>
          <linearGradient id="glass-sheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={colors.dark ? 0.16 : 0.48} />
            <stop offset="18%" stopColor="#ffffff" stopOpacity={0.04} />
            <stop offset="82%" stopColor="#ffffff" stopOpacity={0.0} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={colors.dark ? 0.12 : 0.32} />
          </linearGradient>
          <radialGradient id="bench-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity={colors.dark ? 0.5 : 0.18} />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Floured wooden/stone benchtop */}
        <rect x="30" y="422" width="820" height="72" rx="14" fill={benchBg} stroke={benchEdge} strokeWidth="1.5" />
        <line x1="48" y1="422" x2="832" y2="422" stroke={colors.dark ? 'rgba(255,245,230,0.08)' : 'rgba(255,255,255,0.85)'} strokeWidth="2" />

        {/* Deterministic flour dusting */}
        {FLOUR_SPECKS.map((s, idx) => (
          <circle
            key={idx}
            cx={s.cx}
            cy={s.cy}
            r={s.r}
            fill={colors.dark ? '#e8dfd0' : '#ffffff'}
            opacity={s.o}
          />
        ))}

        {/* Soft bowl shadow on bench */}
        <ellipse cx={bowlCx} cy={432} rx={halfBase * 1.35} ry={14} fill="url(#bench-shadow)" />

        {/* Left-side Flour 100% Gauge */}
        <g aria-label="Flour 100 percent gauge">
          <line
            x1={bowlCx - halfRim - 44}
            y1={flourBottomY}
            x2={bowlCx - halfRim - 44}
            y2={Math.min(flourTopY - 36, rimY + 18)}
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          {[0, 25, 50, 75, 100].map((pct) => {
            const y = flourBottomY - (pct / 100) * flourHeight;
            return (
              <g key={pct}>
                <line
                  x1={bowlCx - halfRim - 52}
                  y1={y}
                  x2={bowlCx - halfRim - 38}
                  y2={y}
                  stroke={accent}
                  strokeWidth={pct === 100 ? 2.2 : 1.2}
                />
                <text
                  x={bowlCx - halfRim - 58}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontFamily="var(--font-mono, monospace)"
                  fill={pct === 100 ? accent : textMuted}
                  fontWeight={pct === 100 ? 700 : 500}
                >
                  {pct}%
                </text>
              </g>
            );
          })}
          <text
            x={bowlCx - halfRim - 58}
            y={flourTopY - 12}
            textAnchor="end"
            fontSize="10"
            fontWeight="600"
            letterSpacing="0.06em"
            fill={accent}
          >
            FLOUR BASE
          </text>
        </g>

        {/* Glass bowl back fill */}
        <path d={bowlInteriorPath} fill={glassFill} style={transitionStyle} />

        {/* Ingredient layers clipped inside the bowl */}
        <g clipPath="url(#bowl-interior-clip)">
          {bands.map(({ item, yTop, h }) => {
            const p = palette[item.line.role];
            const isSelected = selectedLineId === item.line.id;
            return (
              <g
                key={item.line.id}
                onClick={() => onSelectLine(isSelected ? null : item.line.id)}
                className="cursor-pointer"
                style={transitionStyle}
              >
                <rect
                  x={bowlCx - halfRim}
                  y={yTop}
                  width={halfRim * 2}
                  height={h + 0.6}
                  fill={p.fill}
                  opacity={bandOpacity(item)}
                  stroke={isSelected ? accent : p.stroke}
                  strokeWidth={isSelected ? 2 : 0.8}
                />
                {h >= 15 && (
                  <text
                    x={bowlCx}
                    y={yTop + h / 2 + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill={colors.dark ? '#171411' : '#2a2219'}
                    opacity={bandOpacity(item) > 0.5 ? 0.92 : 0.45}
                  >
                    {item.line.ingredient} · {bandLabel(item)}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Sublinear ghost lines (rendered above clip so they are always crisp) */}
        {bands.map(({ item, yTop, ghostY }) => {
          if (!item.isSublinearAdjusted || ghostY === null) return null;
          const xL = bowlCx - halfRim + 36;
          const xR = bowlCx + halfRim - 36;
          return (
            <g key={`ghost-${item.line.id}`} data-testid={`ghost-line-${item.line.id}`}>
              <line
                x1={xL}
                y1={ghostY}
                x2={xR}
                y2={ghostY}
                stroke={accent}
                strokeWidth="1.6"
                strokeDasharray="5 4"
                opacity="0.9"
              />
              <line
                x1={xR - 14}
                y1={ghostY}
                x2={xR - 14}
                y2={yTop}
                stroke={accent}
                strokeWidth="1.2"
              />
              <text
                x={xR + 8}
                y={ghostY + 4}
                fontSize="10.5"
                fontFamily="var(--font-mono, monospace)"
                fill={accent}
                fontWeight="600"
              >
                naive {item.naiveGrams.toFixed(1)}g → {item.roundedGrams.toFixed(1)}g
              </text>
            </g>
          );
        })}

        {/* Rounding error notches on right rim */}
        {bands.map(({ item, yTop, h }) => {
          if (!item.overLimit) return null;
          const midY = yTop + h / 2;
          const xEdge = bowlCx + halfRim - 16;
          return (
            <g
              key={`err-${item.line.id}`}
              data-testid={`round-notch-${item.line.id}`}
              onClick={() => onSelectLine(item.line.id)}
              className="cursor-pointer"
            >
              <polygon
                points={`${xEdge - 10},${midY} ${xEdge + 2},${midY - 6} ${xEdge + 2},${midY + 6}`}
                fill={colors.bad}
              />
              <text
                x={xEdge + 12}
                y={midY + 4}
                fontSize="10.5"
                fontFamily="var(--font-mono, monospace)"
                fill={colors.bad}
                fontWeight="700"
              >
                {item.line.ingredient} {(item.roundErr * 100).toFixed(1)}% err
              </text>
            </g>
          );
        })}

        {/* Glass bowl rim, wall, and refraction highlights */}
        <path
          d={bowlOuterPath}
          fill="url(#glass-sheen)"
          stroke={glassStroke}
          strokeWidth="3"
          strokeLinecap="round"
          style={transitionStyle}
        />
        <ellipse
          cx={bowlCx}
          cy={rimY}
          rx={halfRim}
          ry={12}
          fill="none"
          stroke={glassStroke}
          strokeWidth="2.4"
          style={transitionStyle}
        />
        {/* Specular left arc */}
        <path
          d={`M ${bowlCx - halfRim + 22} ${rimY + 26} C ${bowlCx - halfRim + 26} ${bottomY - 65}, ${bowlCx - halfBase - 8} ${bottomY - 32}, ${bowlCx - halfBase + 22} ${bottomY - 22}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity={colors.dark ? 0.22 : 0.65}
        />

        {/* Pan silhouette overlay when pan scaling is active */}
        {showPanOverlay && (
          <g transform="translate(650, 74)" data-testid="pan-overlay">
            <rect
              x="0"
              y="0"
              width="196"
              height="122"
              rx="12"
              fill={colors.surface}
              stroke={accent}
              strokeWidth="1.5"
              opacity="0.96"
            />
            <text x="14" y="22" fontSize="10.5" fontWeight="700" letterSpacing="0.06em" fill={accent}>
              PAN AREA RATIO · ×{result.factor.toFixed(2)}
            </text>
            {/* From pan */}
            {fromPan.shape === 'round' ? (
              <circle cx="48" cy="66" r="22" fill="none" stroke={textMuted} strokeWidth="1.8" strokeDasharray="3 3" />
            ) : (
              <rect x="26" y="48" width="44" height="34" rx="3" fill="none" stroke={textMuted} strokeWidth="1.8" strokeDasharray="3 3" />
            )}
            <text x="48" y="106" textAnchor="middle" fontSize="10" fill={textMuted}>
              {fromPan.lengthMm / 10} cm {fromPan.shape}
            </text>
            {/* Arrow */}
            <text x="95" y="70" textAnchor="middle" fontSize="14" fill={accent}>
              →
            </text>
            {/* To pan */}
            {toPan.shape === 'round' ? (
              <circle cx="144" cy="66" r="28" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2" />
            ) : (
              <rect x="112" y="42" width="66" height="46" rx="4" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2" />
            )}
            <text x="144" y="106" textAnchor="middle" fontSize="10" fill={textMain} fontWeight="600">
              {toPan.shape === 'round'
                ? `${toPan.lengthMm / 10} cm round`
                : `${toPan.lengthMm / 10}×${toPan.widthMm / 10} cm`}
            </text>
          </g>
        )}

        {/* Top readout: Total dough mass & hydration */}
        <g transform="translate(440, 62)" textAnchor="middle">
          <text
            y="0"
            fontSize="24"
            fontWeight="700"
            fontFamily="var(--font-mono, monospace)"
            fill={textMain}
            data-testid="bowl-total-grams"
          >
            {result.roundedTotalGrams.toFixed(0)} g
          </text>
          <text y="20" fontSize="12" fill={textMuted}>
            ×{result.factor.toFixed(2)} scale · {result.hydrationPct.toFixed(1)}% hydration
            {result.needsScaleTest ? ' · Test at scale first' : ''}
          </text>
        </g>

        {/* Selected layer callout on bench */}
        {selectedBand && (
          <g transform="translate(440, 472)" textAnchor="middle">
            <text fontSize="12" fontWeight="600" fill={textMain}>
              {selectedBand.item.line.ingredient}: {selectedBand.item.roundedGrams.toFixed(1)} g (
              {selectedBand.item.bakersPct.toFixed(1)}% · {selectedBand.item.line.scaling} ·{' '}
              {(selectedBand.item.roundErr * 100).toFixed(1)}% round err)
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
