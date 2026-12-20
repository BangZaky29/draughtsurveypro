import { describe, expect, it } from 'vitest';
import { paginateRowsForA4, type A4PaginationConfig } from '../a4Pagination';

const TIME_SHEET_CFG: A4PaginationConfig = {
  firstPageWithFooterMaxRows: 35,
  firstPageMaxRows: 48,
  nextPageWithFooterMaxRows: 48,
  nextPageMaxRows: 60
};

const makeRows = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('paginateRowsForA4', () => {
  it('keeps empty and short tables on a single A4 page with footer', () => {
    const emptyPages = paginateRowsForA4([], TIME_SHEET_CFG);
    expect(emptyPages).toHaveLength(1);
    expect(emptyPages[0]).toMatchObject({
      pageNumber: 1,
      isFirstPage: true,
      isLastPage: true,
      showTable: true,
      showFooter: true,
      isLastTablePage: true
    });

    const single = paginateRowsForA4(makeRows(35), TIME_SHEET_CFG);
    expect(single).toHaveLength(1);
    expect(single[0].rows).toHaveLength(35);
    expect(single[0].showFooter).toBe(true);
  });

  it('pushes footer cleanly to page 2 when rows fit on page 1 but footer does not', () => {
    const pages = paginateRowsForA4(makeRows(42), TIME_SHEET_CFG);
    expect(pages).toHaveLength(2);
    expect(pages[0]).toMatchObject({
      pageNumber: 1,
      showTable: true,
      showFooter: false,
      isLastTablePage: true,
      startIndex: 0
    });
    expect(pages[0].rows).toHaveLength(42);
    expect(pages[1]).toMatchObject({
      pageNumber: 2,
      showTable: false,
      showFooter: true,
      isLastTablePage: false
    });
    expect(pages[1].rows).toHaveLength(0);
  });

  it('splits 71 rows cleanly into 2 A4 sheets with repeated table header on page 2', () => {
    const pages = paginateRowsForA4(makeRows(71), TIME_SHEET_CFG);
    expect(pages).toHaveLength(2);
    expect(pages[0].rows).toHaveLength(48);
    expect(pages[0].startIndex).toBe(0);
    expect(pages[0].showFooter).toBe(false);
    expect(pages[0].isLastTablePage).toBe(false);

    expect(pages[1].rows).toHaveLength(23);
    expect(pages[1].startIndex).toBe(48);
    expect(pages[1].showTable).toBe(true);
    expect(pages[1].showFooter).toBe(true);
    expect(pages[1].isLastTablePage).toBe(true);
  });

  it('splits 130 rows cleanly across 3 A4 sheets without dropping any row', () => {
    const pages = paginateRowsForA4(makeRows(130), TIME_SHEET_CFG);
    expect(pages).toHaveLength(3);
    expect(pages[0].rows).toHaveLength(48);
    expect(pages[1].rows).toHaveLength(60);
    expect(pages[1].startIndex).toBe(48);
    expect(pages[2].rows).toHaveLength(22);
    expect(pages[2].startIndex).toBe(108);
    expect(pages[2].showFooter).toBe(true);
    expect(pages[2].isLastTablePage).toBe(true);

    const flat = pages.flatMap((p) => p.rows);
    expect(flat).toEqual(makeRows(130));
  });
});
