import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import type { WeightEntry } from '../types';
import { shortDate } from '../lib/calc';
import { colors } from '../theme';

/** Grafik garis berat badan sederhana berbasis SVG (tanpa library chart tambahan). */
export function WeightChart({ data, target }: { data: WeightEntry[]; target?: number }) {
  const [width, setWidth] = useState(0);
  const height = 180;
  const pad = { l: 34, r: 12, t: 12, b: 24 };
  const points = data.slice(-30);

  if (points.length < 2) {
    return <Text style={{ color: colors.muted, fontSize: 13 }}>Catat berat badan minimal 2 kali untuk melihat grafik.</Text>;
  }

  const values = points.map((p) => p.weightKg).concat(target ? [target] : []);
  const min = Math.floor(Math.min(...values) - 1);
  const max = Math.ceil(Math.max(...values) + 1);
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length === 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * h;
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.weightKg)}`).join(' ');
  const ticks = [min, (min + max) / 2, max];

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Line key={t} x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={colors.border} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText key={`l${t}`} x={4} y={y(t) + 4} fontSize={10} fill={colors.muted}>
              {t.toFixed(0)}
            </SvgText>
          ))}
          {target ? (
            <Line x1={pad.l} x2={width - pad.r} y1={y(target)} y2={y(target)} stroke={colors.accent} strokeDasharray="5 4" strokeWidth={1.5} />
          ) : null}
          <Path d={d} stroke={colors.primary} strokeWidth={2.5} fill="none" />
          {points.map((p, i) => (
            <Circle key={p.date} cx={x(i)} cy={y(p.weightKg)} r={3.5} fill={colors.primary} />
          ))}
          <SvgText x={pad.l} y={height - 6} fontSize={10} fill={colors.muted}>
            {shortDate(points[0].date)}
          </SvgText>
          <SvgText x={width - pad.r} y={height - 6} fontSize={10} fill={colors.muted} textAnchor="end">
            {shortDate(points[points.length - 1].date)}
          </SvgText>
        </Svg>
      )}
      {target ? <Text style={{ fontSize: 11, color: colors.accent }}>— — Target {target} kg</Text> : null}
    </View>
  );
}
