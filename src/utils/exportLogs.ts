import { TelemetrySample } from '../engine/types';

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function telemetryToCsv(samples: TelemetrySample[]): string {
  const headers = [
    'tick',
    'timestamp_iso',
    'elapsed_sec',
    'total_particles',
    'tps',
    'avg_temp_c',
    'min_temp_c',
    'max_temp_c',
    'kinetic_energy_j',
    'mean_speed',
    'reactions_per_sec',
    'total_reactions',
    'gravity_x',
    'gravity_y',
    'gravity_wells',
    'solid_count',
    'powder_count',
    'liquid_count',
    'gas_count',
    'energy_count',
    'top_elements',
  ];

  const rows = samples.map((s) => {
    const top = s.topElements
      .slice(0, 5)
      .map((el) => `${el.name}${el.symbol ? `(${el.symbol})` : ''}:${el.count}`)
      .join('; ');

    return [
      s.tick,
      new Date(s.timestampMs).toISOString(),
      s.elapsedSec.toFixed(2),
      s.totalParticles,
      s.tps.toFixed(1),
      s.avgTempC.toFixed(2),
      s.minTempC.toFixed(2),
      s.maxTempC.toFixed(2),
      s.kineticEnergyJ.toFixed(3),
      s.meanSpeed.toFixed(3),
      s.reactionsPerSec.toFixed(2),
      s.totalReactions,
      s.gravityX.toFixed(2),
      s.gravityY.toFixed(2),
      s.gravityWellsCount,
      s.solidCount,
      s.powderCount,
      s.liquidCount,
      s.gasCount,
      s.energyCount,
      top,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function telemetryToJson(
  samples: TelemetrySample[],
  metadata: {
    experimentName: string;
    gridWidth: number;
    gridHeight: number;
    exportedAt: string;
  }
): string {
  return JSON.stringify(
    {
      schemaVersion: '1.0',
      application: 'Elementa Sandbox',
      metadata,
      sampleCount: samples.length,
      samples,
    },
    null,
    2
  );
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
