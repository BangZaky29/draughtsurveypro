import type React from 'react';

export type NavDirection = 'up' | 'down' | 'left' | 'right';

export type NavCellElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export interface NavRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface OfficeNavOptions {
  /**
   * Optional callback invoked when pressing Enter on the very last vertical cell.
   * Return `true` if handled.
   */
  onReachBottomEdge?: (el: NavCellElement, event: KeyboardEvent) => boolean | void;
}

export const NAV_SCOPE_ATTR = 'data-nav-scope';
export const NAV_CELL_ATTR = 'data-nav-cell';

const NAV_SCOPE_SELECTOR = `[${NAV_SCOPE_ATTR}="true"], [${NAV_SCOPE_ATTR}="auto"]`;
const NAV_CELL_SELECTOR = `[${NAV_CELL_ATTR}="true"]:not(:disabled):not([aria-hidden="true"])`;
const AUTO_CELL_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="hidden"]):not([type="button"]):not([type="submit"]), textarea, select';

/**
 * Pure 2D spatial + column-aligned target resolver.
 *
 * Works uniformly across:
 * - Excel-like tables (staying in the exact same column on Enter / Shift+Enter,
 *   including seamlessly crossing multi-page A4 sheet gaps from Sheet 1 <-> Sheet 2)
 * - Word-like 1-column and 2-column document forms (preserving left/right column alignment)
 */
export function resolveNextCellIndex(
  rects: readonly NavRect[],
  currentIndex: number,
  direction: NavDirection
): number {
  if (currentIndex < 0 || currentIndex >= rects.length) return -1;
  const cur = rects[currentIndex];
  const curCx = (cur.left + cur.right) / 2;
  const curCy = (cur.top + cur.bottom) / 2;

  if (direction === 'down' || direction === 'up') {
    const candidates: Array<{
      idx: number;
      dy: number;
      dx: number;
      hasOverlap: boolean;
      left: number;
    }> = [];

    for (let i = 0; i < rects.length; i++) {
      if (i === currentIndex) continue;
      const r = rects[i];
      if (r.width <= 0 || r.height <= 0) continue;

      const rCy = (r.top + r.bottom) / 2;
      const isValidDirection =
        direction === 'down'
          ? r.top >= cur.bottom - 4 && rCy > curCy + 2
          : r.bottom <= cur.top + 4 && rCy < curCy - 2;

      if (!isValidDirection) continue;

      const dy =
        direction === 'down' ? Math.max(0, r.top - cur.bottom) : Math.max(0, cur.top - r.bottom);
      const rCx = (r.left + r.right) / 2;
      const overlapPx = Math.min(cur.right, r.right) - Math.max(cur.left, r.left);
      const hasOverlap = overlapPx > 2;
      const dx = Math.abs(rCx - curCx);

      candidates.push({ idx: i, dy, dx, hasOverlap, left: r.left });
    }

    if (candidates.length === 0) return -1;

    const minAnyDy = candidates.reduce((m, c) => Math.min(m, c.dy), Infinity);
    const overlapping = candidates.filter((c) => c.hasOverlap);
    const minOverlapDy = overlapping.reduce((m, c) => Math.min(m, c.dy), Infinity);

    // Prefer column-aligned (horizontally overlapping) candidates unless none exist within
    // a reasonable ragged-column tolerance (120px) of the immediate next row.
    const pool =
      overlapping.length > 0 && minOverlapDy <= minAnyDy + 120 ? overlapping : candidates;

    const poolMinDy = pool.reduce((m, c) => Math.min(m, c.dy), Infinity);
    const nearestBand = pool.filter((c) => c.dy <= poolMinDy + 6);

    nearestBand.sort((a, b) => {
      if (Math.abs(a.dx - b.dx) > 4) return a.dx - b.dx;
      if (Math.abs(a.dy - b.dy) > 1) return a.dy - b.dy;
      return a.left - b.left;
    });

    return nearestBand[0]?.idx ?? -1;
  }

  // Optional horizontal lookup utility
  const rowTolerance = Math.max(14, cur.height * 0.75);
  const hCandidates: Array<{ idx: number; dx: number; dyCenter: number }> = [];

  for (let i = 0; i < rects.length; i++) {
    if (i === currentIndex) continue;
    const r = rects[i];
    if (r.width <= 0 || r.height <= 0) continue;

    const rCx = (r.left + r.right) / 2;
    const rCy = (r.top + r.bottom) / 2;

    const vOverlap = Math.min(cur.bottom, r.bottom) - Math.max(cur.top, r.top);
    const dyCenter = Math.abs(rCy - curCy);
    const onSameRow = vOverlap > 0 || dyCenter <= rowTolerance;
    if (!onSameRow) continue;

    const isValidDirection =
      direction === 'right'
        ? r.left >= cur.right - 4 && rCx > curCx + 2
        : r.right <= cur.left + 4 && rCx < curCx - 2;

    if (!isValidDirection) continue;

    const dx =
      direction === 'right' ? Math.max(0, r.left - cur.right) : Math.max(0, cur.left - r.right);
    hCandidates.push({ idx: i, dx, dyCenter });
  }

  if (hCandidates.length === 0) return -1;

  hCandidates.sort((a, b) => {
    if (Math.abs(a.dx - b.dx) > 2) return a.dx - b.dx;
    return a.dyCenter - b.dyCenter;
  });

  return hCandidates[0]?.idx ?? -1;
}

function getVisibleScopeCells(scope: HTMLElement): NavCellElement[] {
  const selector =
    scope.getAttribute?.(NAV_SCOPE_ATTR) === 'auto' ? AUTO_CELL_SELECTOR : NAV_CELL_SELECTOR;
  const all = Array.from(scope.querySelectorAll<NavCellElement>(selector));
  return all.filter((el) => {
    if (el.disabled) return false;
    if (el.getAttribute('data-nav-ignore') === 'true') return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function focusNavCell(target: NavCellElement, incomingDirection: NavDirection): void {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  const tag = target.tagName;
  if (tag === 'INPUT') {
    const input = target as HTMLInputElement;
    const selectableType =
      !input.type ||
      input.type === 'text' ||
      input.type === 'search' ||
      input.type === 'tel' ||
      input.type === 'url' ||
      input.type === 'email';
    if (selectableType) {
      // Select text so user can overwrite immediately, while plain arrow keys move the typing caret
      try {
        input.select();
      } catch {
        // Ignore input types that do not support selection
      }
    }
  } else if (tag === 'TEXTAREA') {
    // Word behavior: place caret safely at start/end without selecting the whole paragraph
    const ta = target as HTMLTextAreaElement;
    const pos = incomingDirection === 'up' ? ta.value.length : 0;
    try {
      ta.setSelectionRange(pos, pos);
    } catch {
      // Ignore selection error
    }
  }
}

/**
 * Attempts to move focus from `currentEl` in the requested direction within its
 * nearest `[data-nav-scope="true"]` container. Returns `true` if focus moved.
 */
export function moveFocusInDirection(
  currentEl: NavCellElement,
  direction: NavDirection
): boolean {
  const scope = currentEl.closest<HTMLElement>(NAV_SCOPE_SELECTOR) ?? document.body;
  const cells = getVisibleScopeCells(scope);
  const currentIndex = cells.indexOf(currentEl);
  if (currentIndex === -1) return false;

  const rects: NavRect[] = cells.map((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      width: r.width,
      height: r.height
    };
  });

  const nextIndex = resolveNextCellIndex(rects, currentIndex, direction);
  if (nextIndex === -1) return false;

  const target = cells[nextIndex];
  if (!target) return false;

  focusNavCell(target, direction);
  return true;
}

/**
 * Unified `onKeyDown` handler for Office/Excel cell navigation:
 * - `Shift + Enter` (and plain `Enter` on single-line inputs/selects): move to cell BELOW (`down`)
 * - `Shift + ArrowUp / ArrowDown / ArrowLeft / ArrowRight`: move to cell in that arrow direction
 * - Plain `ArrowUp / ArrowDown / ArrowLeft / ArrowRight`: untouched (100% native text caret movement)
 * - `Escape`: blur active cell
 */
export function handleOfficeKeyDown(
  event: React.KeyboardEvent<NavCellElement> | KeyboardEvent,
  options?: OfficeNavOptions
): void {
  const nativeEvent = 'nativeEvent' in event ? event.nativeEvent : event;
  if (nativeEvent.isComposing) return;

  const el = event.currentTarget as NavCellElement | null;
  if (!el) return;

  const key = event.key;

  // Escape: release focus cleanly
  if (key === 'Escape') {
    event.preventDefault();
    el.blur();
    return;
  }

  // Ignore Alt / Ctrl / Meta combinations
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  // Shift + Enter -> move DOWN (also plain Enter on single-line input/select moves DOWN;
  // plain Enter in <textarea> keeps normal multiline newline)
  if (key === 'Enter') {
    const isTextarea = el.tagName === 'TEXTAREA';
    if (isTextarea && !event.shiftKey) {
      return;
    }

    event.preventDefault();
    const moved = moveFocusInDirection(el, 'down');
    if (!moved) {
      options?.onReachBottomEdge?.(el, nativeEvent);
    }
    return;
  }

  // Shift + Arrow -> move to neighbor cell in the arrow direction
  // Plain Arrow (without Shift) is intentionally left untouched for native character/line caret movement
  if (event.shiftKey) {
    let dir: NavDirection | null = null;
    if (key === 'ArrowUp') dir = 'up';
    else if (key === 'ArrowDown') dir = 'down';
    else if (key === 'ArrowLeft') dir = 'left';
    else if (key === 'ArrowRight') dir = 'right';

    if (dir) {
      event.preventDefault();
      const moved = moveFocusInDirection(el, dir);
      if (!moved && dir === 'down') {
        options?.onReachBottomEdge?.(el, nativeEvent);
      }
    }
  }
}

/**
 * Scoped event-delegation `onKeyDown` handler for containers marked with `data-nav-scope="auto"`.
 * Automatically activates `Shift+Enter` (down) and `Shift+Arrow` (4-way) across every text/numeric/
 * date input, select, and textarea inside the page without wiring individual field handlers.
 */
export function handleOfficeScopeKeyDown(
  event: React.KeyboardEvent<HTMLElement>,
  options?: OfficeNavOptions
): void {
  if (event.defaultPrevented) return;

  const target = event.target as HTMLElement | null;
  if (!target) return;

  const tag = target.tagName;
  if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;
  if (target.getAttribute('data-nav-ignore') === 'true') return;

  if (tag === 'INPUT') {
    const inputType = (target as HTMLInputElement).type;
    if (
      inputType === 'checkbox' ||
      inputType === 'radio' ||
      inputType === 'file' ||
      inputType === 'hidden' ||
      inputType === 'button' ||
      inputType === 'submit'
    ) {
      return;
    }
  }

  handleOfficeKeyDown(
    {
      key: event.key,
      shiftKey: event.shiftKey,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      metaKey: event.metaKey,
      nativeEvent: event.nativeEvent,
      currentTarget: target as NavCellElement,
      preventDefault: () => event.preventDefault()
    } as unknown as React.KeyboardEvent<NavCellElement>,
    options
  );
}
