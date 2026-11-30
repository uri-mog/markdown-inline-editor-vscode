import { readFileSync } from 'fs';
import { join } from 'path';
import {
  window,
  getLastTextEditorDecorationTypeOptions,
  resetTextEditorDecorationTypeOptionsCapture,
} from '../../test/__mocks__/vscode';
import {
  HEADING_CONFIG,
  Heading1DecorationType,
  Heading2DecorationType,
  Heading3DecorationType,
  Heading4DecorationType,
  Heading5DecorationType,
  Heading6DecorationType,
  type HeadingLevel,
} from '../../decorations';
import { DecorationTypeRegistry } from '../decoration-type-registry';

const LEVELS: HeadingLevel[] = [1, 2, 3, 4, 5, 6];
const FACTORIES = [
  Heading1DecorationType,
  Heading2DecorationType,
  Heading3DecorationType,
  Heading4DecorationType,
  Heading5DecorationType,
  Heading6DecorationType,
] as const;

function lastTextDecoration(): string {
  return (getLastTextEditorDecorationTypeOptions() as Record<string, unknown>).textDecoration as string;
}

function headingFontSizesCreated(): string[] {
  const calls = (window.createTextEditorDecorationType as ReturnType<typeof vi.fn>).mock.calls;
  return calls
    .map(([options]) => (options as Record<string, unknown>).textDecoration)
    .filter((td): td is string => typeof td === 'string' && td.includes('font-size'));
}

describe('heading decoration sizes', () => {
  beforeEach(() => {
    resetTextEditorDecorationTypeOptionsCapture();
    (window.createTextEditorDecorationType as ReturnType<typeof vi.fn>).mockClear();
  });

  it('uses the built-in size per level when no size is given', () => {
    FACTORIES.forEach((factory, i) => {
      factory();
      expect(lastTextDecoration()).toBe(`none; font-size: ${HEADING_CONFIG[LEVELS[i]].sizePercent}%;`);
    });
    expect(HEADING_CONFIG[1].sizePercent).toBe(180);
  });

  it('uses the given size and keeps the color', () => {
    Heading1DecorationType('#e06c75', 130);
    const opts = getLastTextEditorDecorationTypeOptions() as Record<string, unknown>;
    expect(opts.textDecoration).toBe('none; font-size: 130%;');
    expect(opts.color).toBe('#e06c75');
    expect(opts.fontWeight).toBe('bold');
  });

  it('keeps package.json setting defaults in sync with HEADING_CONFIG', () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    const properties = pkg.contributes.configuration.properties;
    for (const level of LEVELS) {
      const setting = properties[`markdownInlineEditor.headings.heading${level}.sizePercent`];
      expect(setting?.default).toBe(HEADING_CONFIG[level].sizePercent);
    }
  });
});

describe('DecorationTypeRegistry heading sizes', () => {
  beforeEach(() => {
    (window.createTextEditorDecorationType as ReturnType<typeof vi.fn>).mockClear();
  });

  it('creates headings with configured sizes and falls back to defaults for unset levels', () => {
    const sizes: Partial<Record<HeadingLevel, number>> = { 1: 130, 2: 115, 3: 105 };
    new DecorationTypeRegistry({
      getGhostFaintOpacity: () => 0.5,
      getFrontmatterDelimiterOpacity: () => 0.5,
      getCodeBlockLanguageOpacity: () => 0.5,
      getHeadingSizePercent: (level) => sizes[level],
    });
    expect(headingFontSizesCreated()).toEqual([130, 115, 105, 110, 100, 90].map((s) => `none; font-size: ${s}%;`));
  });

  it('picks up new sizes when heading decorations are recreated', () => {
    let h1Size = 180;
    const registry = new DecorationTypeRegistry({
      getGhostFaintOpacity: () => 0.5,
      getFrontmatterDelimiterOpacity: () => 0.5,
      getCodeBlockLanguageOpacity: () => 0.5,
      getHeadingSizePercent: (level) => (level === 1 ? h1Size : undefined),
    });
    const oldH1 = registry.getMap().get('heading1');

    h1Size = 125;
    (window.createTextEditorDecorationType as ReturnType<typeof vi.fn>).mockClear();
    registry.recreateHeadingDecorationTypes();

    expect(headingFontSizesCreated()[0]).toBe('none; font-size: 125%;');
    expect(oldH1?.dispose).toHaveBeenCalled();
    expect(registry.getMap().get('heading1')).not.toBe(oldH1);
  });
});
