import { describe, expect, it } from 'vitest';
import {
  BEZEL, DEFAULT_DEVICE, FRAME_MESSAGE, deviceById, inkFor, isFramePrefs, isFrameReport, outerSize, scaleFor, shouldFrame,
} from './phoneModels';

const wide = { inIframe: false, width: 1280, pathname: '/', search: '' };

describe('shouldFrame', () => {
  it('frames the visitor and vendor pages on a wide window', () => {
    expect(shouldFrame(wide)).toBe(true);
    expect(shouldFrame({ ...wide, pathname: '/vendor' })).toBe(true);
  });
  it('leaves a phone-sized window alone', () => {
    expect(shouldFrame({ ...wide, width: 390 })).toBe(false);
  });
  it('leaves the back office, an embedded copy and ?frame=off alone', () => {
    expect(shouldFrame({ ...wide, pathname: '/admin' })).toBe(false);
    expect(shouldFrame({ ...wide, pathname: '/admin/stalls' })).toBe(false);
    expect(shouldFrame({ ...wide, inIframe: true })).toBe(false);
    expect(shouldFrame({ ...wide, search: '?frame=off' })).toBe(false);
  });
});

describe('scaleFor', () => {
  const size = outerSize(DEFAULT_DEVICE);
  it('uses a fixed zoom as given', () => {
    expect(scaleFor(DEFAULT_DEVICE, 0.5, { width: 100, height: 100 })).toBe(0.5);
  });
  it('fits by the tighter side and never enlarges', () => {
    expect(scaleFor(DEFAULT_DEVICE, 'fit', { width: 5000, height: 5000 })).toBe(1);
    expect(scaleFor(DEFAULT_DEVICE, 'fit', { width: 5000, height: size.height / 2 })).toBeCloseTo(0.5);
    expect(scaleFor(DEFAULT_DEVICE, 'fit', { width: size.width / 4, height: 5000 })).toBeCloseTo(0.25);
  });
  it('keeps the bezel in the size', () => {
    expect(size.width).toBe(DEFAULT_DEVICE.width + 2 * BEZEL);
  });
});

describe('inkFor', () => {
  it('picks the text colour that reads on the status bar', () => {
    expect(inkFor('rgb(255, 193, 41)')).toBe('black'); // the yellow welcome page
    expect(inkFor('rgb(28, 28, 30)')).toBe('white'); // dark mode
    expect(inkFor('rgb(255, 255, 255)')).toBe('black');
  });
});

describe('stored choice and frame report', () => {
  it('accepts only a known device and zoom', () => {
    expect(isFramePrefs({ device: 'pixel-8', zoom: 0.75 })).toBe(true);
    expect(isFramePrefs({ device: 'nokia', zoom: 'fit' })).toBe(false);
    expect(isFramePrefs({ device: 'pixel-8', zoom: 3 })).toBe(false);
    expect(deviceById('nokia')).toBe(DEFAULT_DEVICE);
  });
  it('accepts a report with a local path', () => {
    expect(isFrameReport({ type: FRAME_MESSAGE, path: '/explore', ground: '#fff', ink: '#000' })).toBe(true);
    expect(isFrameReport({ type: FRAME_MESSAGE, path: 'https://evil.example', ground: '#fff', ink: '#000' })).toBe(false);
    expect(isFrameReport({ type: 'other', path: '/', ground: '', ink: '' })).toBe(false);
  });
});
