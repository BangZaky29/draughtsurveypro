import { describe, expect, it } from 'vitest';
import {
  aggregateTanksByCategory,
  hasTankSummaryMismatch,
  syncSummaryLiquidsFromTanks,
  syncTanksFromSummaryLiquids
} from '../tankSounding';
import { createDefaultTanks } from '../../presets/demoVessels';
import type { StageInput, SummaryLiquids } from '../../../types/survey';

describe('tankSounding 2-way synchronization', () => {
  it('populates primary representative tanks when user only inputs Summary totals (empty Tank Sounding)', () => {
    const emptyTanks = createDefaultTanks();
    const summary: SummaryLiquids = {
      bw: 2453.008,
      fw: 143.675,
      fo: 239.46,
      do: 75.392,
      lo: 5.45,
      others: 0
    };

    const syncedTanks = syncTanksFromSummaryLiquids(emptyTanks, summary);
    const totals = aggregateTanksByCategory(syncedTanks);

    expect(totals.bw).toBeCloseTo(2453.008, 3);
    expect(totals.fw).toBeCloseTo(143.675, 3);
    expect(totals.fo).toBeCloseTo(239.46, 3);
    expect(totals.do).toBeCloseTo(75.392, 3);
    expect(totals.lo).toBeCloseTo(5.45, 3);
    expect(totals.others).toBe(0);

    // Must land on density=1.000 representative tanks (F.P.T, F.W.T P, Fuel Oil, Diesel Oil, Lubricant Oil)
    expect(syncedTanks.find((t) => t.name === 'F.P.T')?.volume).toBe(2453.008);
    expect(syncedTanks.find((t) => t.name === 'F.W.T' && t.side === 'P')?.volume).toBe(143.675);
    expect(syncedTanks.find((t) => t.category === 'fo')?.volume).toBe(239.46);

    const mockStage = {
      deductibleMode: 'summary',
      summaryLiquids: summary,
      tanks: syncedTanks
    } as StageInput;
    expect(hasTankSummaryMismatch(mockStage)).toBe(false);
  });

  it('syncs detailed Tank Sounding edits back to Summary totals and preserves untouched categories', () => {
    const tanks = createDefaultTanks({
      'W.B.T No. 1_P': { volume: 100, density: 1.02 },
      'W.B.T No. 1_S': { volume: 200, density: 1.02 },
      'F.W.T_P': { volume: 50, density: 1.0 }
    });

    // Direction 1: Tab 3 -> Tab 2
    const summary = syncSummaryLiquidsFromTanks(tanks);
    expect(summary.bw).toBe(306);
    expect(summary.fw).toBe(50);

    // Direction 2: User edits ONLY FO in Tab 2 -> Ballast rows stay completely intact!
    const nextSummary: SummaryLiquids = { ...summary, fo: 180.5 };
    const updatedTanks = syncTanksFromSummaryLiquids(tanks, nextSummary);

    expect(updatedTanks.find((t) => t.name === 'W.B.T No. 1' && t.side === 'P')?.volume).toBe(100);
    expect(updatedTanks.find((t) => t.name === 'W.B.T No. 1' && t.side === 'S')?.volume).toBe(200);
    expect(updatedTanks.find((t) => t.category === 'fo')?.volume).toBe(180.5);
  });

  it('scales multiple active tanks proportionally when their category total is edited in Summary, and zeroes cleanly', () => {
    const tanks = createDefaultTanks({
      'W.B.T No. 1_P': { volume: 100, density: 1.0 },
      'W.B.T No. 1_S': { volume: 300, density: 1.0 }
    });

    // Double ballast total from 400 -> 800
    const scaled = syncTanksFromSummaryLiquids(tanks, {
      bw: 800,
      fw: 0,
      fo: 0,
      do: 0,
      lo: 0,
      others: 0
    });
    expect(scaled.find((t) => t.name === 'W.B.T No. 1' && t.side === 'P')?.volume).toBe(200);
    expect(scaled.find((t) => t.name === 'W.B.T No. 1' && t.side === 'S')?.volume).toBe(600);

    // Zero out ballast total -> both active tanks become 0
    const zeroed = syncTanksFromSummaryLiquids(scaled, {
      bw: 0,
      fw: 0,
      fo: 0,
      do: 0,
      lo: 0,
      others: 0
    });
    expect(aggregateTanksByCategory(zeroed).bw).toBe(0);
  });
});
