import { workspace } from '../../test/__mocks__/vscode';
import { config } from '../../config';

const mockGet = vi.fn();
const mockGetConfiguration = vi.fn().mockReturnValue({ get: mockGet });

(workspace as any).getConfiguration = mockGetConfiguration;

describe('config.headings.sizePercent', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it('returns the configured size for the requested level', () => {
    mockGet.mockImplementation((key: string) => {
      if (key === 'headings.heading1.sizePercent') return 130;
      if (key === 'headings.heading6.sizePercent') return 85.5;
      return undefined;
    });
    expect(config.headings.sizePercent(1)).toBe(130);
    expect(config.headings.sizePercent(6)).toBe(85.5);
  });

  it('returns undefined when the setting is missing or not a number', () => {
    mockGet.mockImplementation((key: string) => {
      if (key === 'headings.heading2.sizePercent') return '130%';
      if (key === 'headings.heading3.sizePercent') return Number.NaN;
      return undefined;
    });
    expect(config.headings.sizePercent(1)).toBeUndefined();
    expect(config.headings.sizePercent(2)).toBeUndefined();
    expect(config.headings.sizePercent(3)).toBeUndefined();
  });

  it('clamps sizes to the 50–300 range', () => {
    mockGet.mockImplementation((key: string) => {
      if (key === 'headings.heading1.sizePercent') return 1000;
      if (key === 'headings.heading2.sizePercent') return 10;
      return undefined;
    });
    expect(config.headings.sizePercent(1)).toBe(300);
    expect(config.headings.sizePercent(2)).toBe(50);
  });
});
