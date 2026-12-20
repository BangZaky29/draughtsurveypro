import { describe, expect, it, vi } from 'vitest';
import {
  handleOfficeKeyDown,
  handleOfficeScopeKeyDown,
  resolveNextCellIndex,
  type NavCellElement,
  type NavRect
} from '../officeKeyboardNav';

const makeRect = (left: number, top: number, width: number, height: number): NavRect => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height
});

describe('officeKeyboardNav — 4-Way Column & Multi-Sheet Resolver', () => {
  // 3x3 Excel-like grid (e.g., TimeSheet OCCURRENCE | DATE | TIME across 2 A4 sheets)
  const excelGrid: NavRect[] = [
    makeRect(50, 100, 400, 16),
    makeRect(460, 100, 100, 16),
    makeRect(570, 100, 80, 16),

    makeRect(50, 118, 400, 16),
    makeRect(460, 118, 100, 16),
    makeRect(570, 118, 80, 16),

    // Simulated Sheet 2 first row separated by studio gap + repeated thead
    makeRect(50, 290, 400, 16),
    makeRect(460, 290, 100, 16),
    makeRect(570, 290, 80, 16)
  ];

  it('moves down and up strictly in the same column, including across Sheet 1 <-> Sheet 2 gap', () => {
    expect(resolveNextCellIndex(excelGrid, 2, 'down')).toBe(5);
    expect(resolveNextCellIndex(excelGrid, 5, 'down')).toBe(8);
    expect(resolveNextCellIndex(excelGrid, 8, 'down')).toBe(-1);

    expect(resolveNextCellIndex(excelGrid, 7, 'up')).toBe(4);
    expect(resolveNextCellIndex(excelGrid, 4, 'up')).toBe(1);
    expect(resolveNextCellIndex(excelGrid, 1, 'up')).toBe(-1);
  });

  it('moves left and right strictly on the same visual row', () => {
    expect(resolveNextCellIndex(excelGrid, 3, 'right')).toBe(4);
    expect(resolveNextCellIndex(excelGrid, 4, 'right')).toBe(5);
    expect(resolveNextCellIndex(excelGrid, 5, 'right')).toBe(-1);

    expect(resolveNextCellIndex(excelGrid, 5, 'left')).toBe(4);
    expect(resolveNextCellIndex(excelGrid, 4, 'left')).toBe(3);
    expect(resolveNextCellIndex(excelGrid, 3, 'left')).toBe(-1);
  });

  it('preserves column alignment in ragged 2-column document forms (e.g., TankSounding header)', () => {
    const raggedForm: NavRect[] = [
      makeRect(110, 100, 240, 16),
      makeRect(110, 120, 240, 16),
      makeRect(110, 140, 240, 16),
      makeRect(480, 100, 240, 16),
      makeRect(480, 120, 240, 16),
      makeRect(250, 210, 70, 16),
      makeRect(540, 210, 70, 16)
    ];

    expect(resolveNextCellIndex(raggedForm, 3, 'down')).toBe(4);
    expect(resolveNextCellIndex(raggedForm, 4, 'down')).toBe(6);
    expect(resolveNextCellIndex(raggedForm, 0, 'right')).toBe(3);
    expect(resolveNextCellIndex(raggedForm, 4, 'left')).toBe(1);
  });
});

describe('officeKeyboardNav — Shift+Enter (Down), Shift+Arrow (4-Way), Plain Arrow (Native Caret)', () => {
  const createKeyEvent = (
    key: string,
    target: NavCellElement,
    mods: { shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean } = {}
  ) => {
    const preventDefault = vi.fn();
    return {
      preventDefault,
      event: {
        key,
        shiftKey: Boolean(mods.shiftKey),
        ctrlKey: Boolean(mods.ctrlKey),
        altKey: Boolean(mods.altKey),
        metaKey: Boolean(mods.metaKey),
        isComposing: false,
        currentTarget: target,
        preventDefault
      } as unknown as KeyboardEvent
    };
  };

  it('never intercepts plain ArrowLeft/Right/Up/Down so typing caret moves per character/line', () => {
    const fakeInput = { closest: () => null, blur: vi.fn() } as unknown as NavCellElement;

    for (const arrowKey of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      const { event, preventDefault } = createKeyEvent(arrowKey, fakeInput, { shiftKey: false });
      handleOfficeKeyDown(event);
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('intercepts Shift+ArrowLeft/Right/Up/Down to navigate between cells', () => {
    const fakeInput = {
      closest: () => ({ querySelectorAll: () => [] }),
      blur: vi.fn()
    } as unknown as NavCellElement;

    for (const arrowKey of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      const { event, preventDefault } = createKeyEvent(arrowKey, fakeInput, { shiftKey: true });
      handleOfficeKeyDown(event);
      expect(preventDefault).toHaveBeenCalledOnce();
    }
  });

  it('triggers downward navigation (never upward) on Shift+Enter and plain Enter for inputs, while textarea keeps plain Enter as newline', () => {
    const fakeInput = {
      tagName: 'INPUT',
      closest: () => ({ querySelectorAll: () => [] }),
      blur: vi.fn()
    } as unknown as NavCellElement;

    const onReachBottomEdge = vi.fn();
    const { event: shiftEnterEv, preventDefault: pd1 } = createKeyEvent('Enter', fakeInput, {
      shiftKey: true
    });
    handleOfficeKeyDown(shiftEnterEv, { onReachBottomEdge });
    expect(pd1).toHaveBeenCalledOnce();
    expect(onReachBottomEdge).toHaveBeenCalledOnce();

    const { event: plainEnterEv, preventDefault: pd2 } = createKeyEvent('Enter', fakeInput, {
      shiftKey: false
    });
    handleOfficeKeyDown(plainEnterEv, { onReachBottomEdge });
    expect(pd2).toHaveBeenCalledOnce();
    expect(onReachBottomEdge).toHaveBeenCalledTimes(2);

    // Textarea: plain Enter = newline (not intercepted), Shift+Enter = move down
    const fakeTextarea = {
      tagName: 'TEXTAREA',
      closest: () => ({ querySelectorAll: () => [] }),
      blur: vi.fn()
    } as unknown as NavCellElement;

    const { event: taPlainEnter, preventDefault: pdTa1 } = createKeyEvent('Enter', fakeTextarea, {
      shiftKey: false
    });
    handleOfficeKeyDown(taPlainEnter, { onReachBottomEdge });
    expect(pdTa1).not.toHaveBeenCalled();

    const { event: taShiftEnter, preventDefault: pdTa2 } = createKeyEvent('Enter', fakeTextarea, {
      shiftKey: true
    });
    handleOfficeKeyDown(taShiftEnter, { onReachBottomEdge });
    expect(pdTa2).toHaveBeenCalledOnce();
    expect(onReachBottomEdge).toHaveBeenCalledTimes(3);
  });

  it('intercepts Escape to blur active cell', () => {
    const blur = vi.fn();
    const fakeInput = { closest: () => null, blur } as unknown as NavCellElement;
    const { event, preventDefault } = createKeyEvent('Escape', fakeInput);

    handleOfficeKeyDown(event);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(blur).toHaveBeenCalledOnce();
  });

  it('delegates Shift+Arrow and Shift+Enter in auto scopes while ignoring checkboxes and already-handled events', () => {
    const makeDelegatedEvent = (
      target: Partial<HTMLInputElement>,
      key: string,
      opts: { shiftKey?: boolean; defaultPrevented?: boolean } = {}
    ) => {
      const preventDefault = vi.fn();
      return {
        preventDefault,
        event: {
          key,
          shiftKey: Boolean(opts.shiftKey),
          ctrlKey: false,
          altKey: false,
          metaKey: false,
          defaultPrevented: Boolean(opts.defaultPrevented),
          nativeEvent: { isComposing: false },
          target: {
            getAttribute: () => null,
            closest: () => ({ querySelectorAll: () => [] }),
            blur: vi.fn(),
            ...target
          },
          preventDefault
        } as unknown as React.KeyboardEvent<HTMLElement>
      };
    };

    // Normal text input + Shift+ArrowRight -> handled
    const { event: textEv, preventDefault: pdText } = makeDelegatedEvent(
      { tagName: 'INPUT', type: 'text' },
      'ArrowRight',
      { shiftKey: true }
    );
    handleOfficeScopeKeyDown(textEv);
    expect(pdText).toHaveBeenCalledOnce();

    // Checkbox input + Shift+Enter -> ignored
    const { event: cbEv, preventDefault: pdCb } = makeDelegatedEvent(
      { tagName: 'INPUT', type: 'checkbox' },
      'Enter',
      { shiftKey: true }
    );
    handleOfficeScopeKeyDown(cbEv);
    expect(pdCb).not.toHaveBeenCalled();

    // Already defaultPrevented (e.g., NumericInput custom Enter chain) -> not double-handled
    const { event: handledEv, preventDefault: pdHandled } = makeDelegatedEvent(
      { tagName: 'INPUT', type: 'text' },
      'Enter',
      { shiftKey: false, defaultPrevented: true }
    );
    handleOfficeScopeKeyDown(handledEv);
    expect(pdHandled).not.toHaveBeenCalled();
  });
});
