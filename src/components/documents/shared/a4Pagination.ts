export interface A4PageChunk<T> {
  pageNumber: number;
  isFirstPage: boolean;
  isLastPage: boolean;
  rows: T[];
  /** 0-based index of the first row on this page relative to the full rows array */
  startIndex: number;
  showTable: boolean;
  showFooter: boolean;
  /** True on the final page that renders table rows (useful for screen-only "+ Add Row" buttons) */
  isLastTablePage: boolean;
}

export interface A4PaginationConfig {
  firstPageWithFooterMaxRows: number;
  firstPageMaxRows: number;
  nextPageWithFooterMaxRows: number;
  nextPageMaxRows: number;
}

/**
 * Splits a dynamic table of rows (plus trailing Remarks/Signature footer) into exact
 * A4 sheet chunks so on-screen multi-sheet paper cards match `@media print` 1:1.
 */
export function paginateRowsForA4<T>(
  rows: readonly T[],
  config: A4PaginationConfig
): A4PageChunk<T>[] {
  const {
    firstPageWithFooterMaxRows,
    firstPageMaxRows,
    nextPageWithFooterMaxRows,
    nextPageMaxRows
  } = config;

  // Fast path: everything fits cleanly on a single A4 sheet
  if (rows.length <= firstPageWithFooterMaxRows) {
    return [
      {
        pageNumber: 1,
        isFirstPage: true,
        isLastPage: true,
        rows: [...rows],
        startIndex: 0,
        showTable: true,
        showFooter: true,
        isLastTablePage: true
      }
    ];
  }

  const pages: A4PageChunk<T>[] = [];
  let cursor = 0;

  // Page 1: takes up to firstPageMaxRows (footer moves to a subsequent sheet)
  const firstCount = Math.min(rows.length, firstPageMaxRows);
  pages.push({
    pageNumber: 1,
    isFirstPage: true,
    isLastPage: false,
    rows: rows.slice(0, firstCount),
    startIndex: 0,
    showTable: true,
    showFooter: false,
    isLastTablePage: false
  });
  cursor = firstCount;

  // Continuation sheets
  while (cursor < rows.length) {
    const remaining = rows.length - cursor;
    const pageNumber = pages.length + 1;

    if (remaining <= nextPageWithFooterMaxRows) {
      pages.push({
        pageNumber,
        isFirstPage: false,
        isLastPage: true,
        rows: rows.slice(cursor),
        startIndex: cursor,
        showTable: true,
        showFooter: true,
        isLastTablePage: false
      });
      cursor = rows.length;
      break;
    }

    const take = Math.min(remaining, nextPageMaxRows);
    pages.push({
      pageNumber,
      isFirstPage: false,
      isLastPage: false,
      rows: rows.slice(cursor, cursor + take),
      startIndex: cursor,
      showTable: true,
      showFooter: false,
      isLastTablePage: false
    });
    cursor += take;
  }

  // If all rows filled the last table page past the footer threshold, place Remarks & Signatures on a fresh sheet
  const lastPage = pages[pages.length - 1];
  if (!lastPage.showFooter) {
    pages.push({
      pageNumber: pages.length + 1,
      isFirstPage: false,
      isLastPage: true,
      rows: [],
      startIndex: cursor,
      showTable: false,
      showFooter: true,
      isLastTablePage: false
    });
  }

  // Mark the final page that contains a table so "+ Add Row" renders right below the last row
  for (let i = pages.length - 1; i >= 0; i--) {
    if (pages[i].showTable) {
      pages[i].isLastTablePage = true;
      break;
    }
  }

  return pages;
}
