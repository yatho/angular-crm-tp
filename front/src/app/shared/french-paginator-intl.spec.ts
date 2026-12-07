import { FrenchPaginatorIntl } from './french-paginator-intl';

describe('FrenchPaginatorIntl', () => {
  const intl = new FrenchPaginatorIntl();

  it('translates the labels', () => {
    expect(intl.itemsPerPageLabel).toBe('Éléments par page :');
    expect(intl.nextPageLabel).toBe('Page suivante');
  });

  it('describes the visible range', () => {
    expect(intl.getRangeLabel(0, 10, 42)).toBe('1 – 10 sur 42');
    expect(intl.getRangeLabel(4, 10, 42)).toBe('41 – 42 sur 42');
  });

  it('handles an empty list', () => {
    expect(intl.getRangeLabel(0, 10, 0)).toBe('0 sur 0');
  });
});
