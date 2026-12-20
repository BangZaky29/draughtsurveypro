import type { StageInput, SummaryLiquids, TankCategory, TankEntry } from '../../types/survey';

/**
 * Compute corrected sounding (sounding + trim correction) in meters.
 */
export function getCorrectedSounding(tank: TankEntry): number {
  const snd = Number.isFinite(tank.sounding) ? tank.sounding : 0;
  const corr = Number.isFinite(tank.trimCorr) ? tank.trimCorr : 0;
  return snd + corr;
}

/**
 * Compute individual tank weight (MT) from volume * density, or fallback to manualWeight.
 */
export function getTankWeight(tank: TankEntry): number {
  if (tank.manualWeight !== undefined && Number.isFinite(tank.manualWeight) && tank.volume <= 0) {
    return tank.manualWeight;
  }
  const vol = Number.isFinite(tank.volume) ? tank.volume : 0;
  const dens = Number.isFinite(tank.density) ? tank.density : 1;
  return vol * dens;
}

/**
 * Pair Initial and Final tank lists by composite identity (Name + Side + Category + occurrence)
 * instead of array index, so adding or removing a tank in one stage never misaligns other rows.
 */
export interface PairedTankRow {
  key: string;
  init?: TankEntry;
  initIndex?: number;
  fin?: TankEntry;
  finIndex?: number;
}

export function pairTanksByIdentity(
  initTanks: TankEntry[],
  finalTanks: TankEntry[]
): PairedTankRow[] {
  const makeKeys = (list: TankEntry[]) => {
    const counts = new Map<string, number>();
    return list.map((tank, index) => {
      const base = `${tank.name.trim().toUpperCase()}__${tank.side}__${tank.category}`;
      const occ = (counts.get(base) ?? 0) + 1;
      counts.set(base, occ);
      return { key: `${base}__${occ}`, tank, index };
    });
  };

  const initKeyed = makeKeys(initTanks);
  const finKeyed = makeKeys(finalTanks);
  const finByKey = new Map(finKeyed.map((item) => [item.key, item]));
  const usedFinKeys = new Set<string>();

  const paired: PairedTankRow[] = [];
  for (const item of initKeyed) {
    const match = finByKey.get(item.key);
    if (match) {
      usedFinKeys.add(item.key);
    }
    paired.push({
      key: item.key,
      init: item.tank,
      initIndex: item.index,
      fin: match?.tank,
      finIndex: match?.index
    });
  }

  for (const item of finKeyed) {
    if (usedFinKeys.has(item.key)) continue;
    paired.push({
      key: item.key,
      fin: item.tank,
      finIndex: item.index
    });
  }

  return paired;
}

/**
 * Returns true if a stage is in `summary` mode AND its summary liquid totals diverge
 * from its detailed Tank Sounding table by more than 0.001 MT.
 */
export function hasTankSummaryMismatch(stage: StageInput): boolean {
  if (stage.deductibleMode !== 'summary') return false;
  const tankTotals = aggregateTanksByCategory(stage.tanks);
  const keys: Array<keyof SummaryLiquids> = ['bw', 'fw', 'fo', 'do', 'lo', 'others'];
  return keys.some((k) => Math.abs((stage.summaryLiquids[k] || 0) - tankTotals[k]) > 0.0015);
}

/**
 * Aggregate detailed tank entries into the 6 standard deductible categories.
 */
export function aggregateTanksByCategory(tanks: TankEntry[]): SummaryLiquids {
  const totals: SummaryLiquids = {
    bw: 0,
    fw: 0,
    fo: 0,
    do: 0,
    lo: 0,
    others: 0
  };

  for (const tank of tanks) {
    const w = getTankWeight(tank);
    const key: keyof SummaryLiquids = tank.category === 'ballast' ? 'bw' : tank.category;
    totals[key] += w;
  }

  return totals;
}

export function sumLiquids(liquids: SummaryLiquids): number {
  return liquids.bw + liquids.fw + liquids.fo + liquids.do + liquids.lo + liquids.others;
}

export const DEFAULT_TANK_TEMPLATE: Array<{
  name: string;
  side: 'P' | 'S' | 'C';
  category: TankCategory;
  density: number;
}> = [
  { name: 'F.P.T', side: 'C', category: 'ballast', density: 1.0 },
  { name: 'W.B.T No. 1', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 1', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 1', side: 'C', category: 'ballast', density: 1.0 },
  { name: 'W.B.T No. 2', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 2', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 3', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 3', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 4', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 4', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 5', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 5', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 6', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'W.B.T No. 6', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'D.B.T No. 1', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'D.B.T No. 1', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'D.B.T No. 2', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'D.B.T No. 2', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'D.B.T No. 3', side: 'P', category: 'ballast', density: 1.02 },
  { name: 'D.B.T No. 3', side: 'S', category: 'ballast', density: 1.02 },
  { name: 'HTK 5', side: 'C', category: 'ballast', density: 1.02 },
  { name: 'F.W.T', side: 'P', category: 'fw', density: 1.0 },
  { name: 'F.W.T', side: 'S', category: 'fw', density: 1.0 },
  { name: 'A.P.T', side: 'P', category: 'fw', density: 1.0 },
  { name: 'A.P.T', side: 'S', category: 'fw', density: 1.0 },
  { name: 'Fuel Oil (HFO)', side: 'C', category: 'fo', density: 1.0 },
  { name: 'Diesel Oil (MDO)', side: 'C', category: 'do', density: 1.0 },
  { name: 'Lubricant Oil (LO)', side: 'C', category: 'lo', density: 1.0 },
  { name: 'Other / Spare Bags', side: 'C', category: 'others', density: 1.0 }
];
