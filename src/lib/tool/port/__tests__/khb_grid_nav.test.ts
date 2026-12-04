import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gridStep, patchKhbGridNavPage } from '../khb_grid_nav';

// x = cell with an input, . = dash cell
const grid = ['xx.x', 'x..x', 'xx.x'];
const has = (r: number, c: number) => grid[r]?.[c] === 'x';
const step = (r: number, c: number, dr: number, dc: number) => gridStep(has, 3, 4, r, c, dr, dc);

describe('KHB spreadsheet navigation', () => {
  it('Enter moves to the same column one row down, Shift+Enter one row up', () => {
    expect(step(0, 0, 1, 0)).toEqual([1, 0]);
    expect(step(1, 0, -1, 0)).toEqual([0, 0]);
  });

  it('steps over rows and columns that have no input in the way', () => {
    expect(step(0, 1, 1, 0)).toEqual([2, 1]);
    expect(step(1, 0, 0, 1)).toEqual([1, 3]);
    expect(step(0, 3, 0, -1)).toEqual([0, 1]);
  });

  it('stays in place at the edge of the table', () => {
    expect(step(2, 0, 1, 0)).toBeNull();
    expect(step(0, 0, -1, 0)).toBeNull();
    expect(step(0, 3, 0, 1)).toBeNull();
    expect(step(0, 0, 0, 0)).toBeNull();
  });

  it('wraps the table redraw so the edited cell is restored', () => {
    const page = patchKhbGridNavPage(readFileSync('src/tool/page.html', 'utf8'));
    expect(page).toContain('function ftRenderCore(){\n  ftApplyVerDiff();');
    expect(page.match(/function ftRender\(\)\{/g)).toHaveLength(1);
    expect(page).toContain('finally{ try{ ftGridBack(keep); }catch(_e){} }');
  });

  it('background TAF matching no longer forces the caret to the flight-number box', () => {
    const raw = readFileSync('src/tool/page.html', 'utf8');
    const steal = 'ftFocusAt = Array.prototype.indexOf.call(tr.parentElement.children, tr)';
    expect(raw).toContain(steal);
    expect(patchKhbGridNavPage(raw)).not.toContain(steal);
  });
});
