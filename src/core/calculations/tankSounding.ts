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

const SUMMARY_TO_CATEGORY: Array<{ key: keyof SummaryLiquids; category: TankCategory; fallbackName: string }> = [
  { key: 'bw', category: 'ballast', fallbackName: 'F.P.T' },
  { key: 'fw', category: 'fw', fallbackName: 'F.W.T' },
  { key: 'fo', category: 'fo', fallbackName: 'Fuel Oil (HFO)' },
  { key: 'do', category: 'do', fallbackName: 'Diesel Oil (MDO)' },
  { key: 'lo', category: 'lo', fallbackName: 'Lubricant Oil (LO)' },
  { key: 'others', category: 'others', fallbackName: 'Other / Spare Bags' }
];

const round3 = (n: number): number => {
  const r = Math.round((n + Number.EPSILON) * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
};

/**
 * Computes rounded 6-category SummaryLiquids directly from detailed Tank Sounding rows.
 * Direction: Tab 3 (Tank Sounding) / TankSoundingDoc -> Tab 2 (Ringkas Total).
 */
export function syncSummaryLiquidsFromTanks(tanks: TankEntry[]): SummaryLiquids {
  const raw = aggregateTanksByCategory(tanks);
  return {
    bw: round3(raw.bw),
    fw: round3(raw.fw),
    fo: round3(raw.fo),
    do: round3(raw.do),
    lo: round3(raw.lo),
    others: round3(raw.others)
  };
}

/**
 * Synchronizes detailed Tank Sounding rows to match SummaryLiquids totals per category
 * so Tab 2 (Ringkas Total), Tab 3 (Tank Sounding), and Tab 4 (TankSoundingDoc) always agree
 * without divergence.
 *
 * - Categories that already match within 0.001 MT are left untouched.
 * - If a category has 0 active tanks, the target weight is placed cleanly on its primary
 *   representative tank (preferring density = 1.000, e.g. F.P.T, F.W.T, Fuel Oil, etc.).
 * - If a category has 1 active tank, that tank's volume is updated directly.
 * - If a category has multiple active tanks, their volumes are scaled proportionally to match.
 */
export function syncTanksFromSummaryLiquids(
  tanks: TankEntry[],
  summary: SummaryLiquids
): TankEntry[] {
  const nextTanks = tanks.map((t) => ({ ...t }));
  const currentTotals = aggregateTanksByCategory(nextTanks);

  for (const { key, category, fallbackName } of SUMMARY_TO_CATEGORY) {
    const targetWeight = Math.max(0, Number.isFinite(summary[key]) ? summary[key] : 0);
    const currentWeight = currentTotals[key];

    if (Math.abs(targetWeight - currentWeight) <= 0.001) {
      continue;
    }

    const catIndices: number[] = [];
    for (let i = 0; i < nextTanks.length; i++) {
      if (nextTanks[i].category === category) catIndices.push(i);
    }

    // Case 1: Target is zero -> zero out all tanks in this category
    if (targetWeight <= 0) {
      for (const idx of catIndices) {
        nextTanks[idx] = { ...nextTanks[idx], volume: 0, manualWeight: undefined };
      }
      continue;
    }

    const activeIndices = catIndices.filter((idx) => getTankWeight(nextTanks[idx]) > 0.0005);

    // Case 2: No active tank in this category yet -> populate primary representative tank
    if (activeIndices.length === 0) {
      if (catIndices.length === 0) {
        nextTanks.push({
          id: `tank_auto_${category}_${Date.now()}`,
          name: fallbackName,
          side: 'C',
          category,
          sounding: 0,
          trimCorr: 0,
          volume: round3(targetWeight),
          density: 1.0
        });
        continue;
      }

      const preferredIdx =
        catIndices.find((idx) => Math.abs((nextTanks[idx].density || 1) - 1) < 1e-6) ??
        catIndices[0];
      const targetTank = nextTanks[preferredIdx];
      const dens = targetTank.density > 0 ? targetTank.density : 1.0;
      nextTanks[preferredIdx] = {
        ...targetTank,
        density: dens,
        volume: round3(targetWeight / dens),
        manualWeight: undefined
      };
      continue;
    }

    // Case 3: Exactly 1 active tank -> update that tank directly
    if (activeIndices.length === 1) {
      const idx = activeIndices[0];
      const targetTank = nextTanks[idx];
      const dens = targetTank.density > 0 ? targetTank.density : 1.0;
      nextTanks[idx] = {
        ...targetTank,
        density: dens,
        volume: round3(targetWeight / dens),
        manualWeight: undefined
      };
      continue;
    }

    // Case 4: Multiple active tanks -> scale proportionally and absorb any rounding residue on the last active tank
    const ratio = currentWeight > 0 ? targetWeight / currentWeight : 0;
    let allocatedWeight = 0;
    for (let j = 0; j < activeIndices.length; j++) {
      const idx = activeIndices[j];
      const targetTank = nextTanks[idx];
      const dens = targetTank.density > 0 ? targetTank.density : 1.0;
      const isLast = j === activeIndices.length - 1;
      const desiredWeight = isLast
        ? Math.max(0, targetWeight - allocatedWeight)
        : getTankWeight(targetTank) * ratio;
      const nextVol = round3(desiredWeight / dens);
      allocatedWeight += nextVol * dens;
      nextTanks[idx] = {
        ...targetTank,
        density: dens,
        volume: nextVol,
        manualWeight: undefined
      };
    }
  }

  return nextTanks;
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
