import type { SummaryLiquids, TankCategory, TankEntry } from '../../types/survey';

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
