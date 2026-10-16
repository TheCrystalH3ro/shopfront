import { Money } from './money';
import { DomainError } from '../../shared/domain/domain-error';

describe('Money', () => {
  it('creates valid money', () => {
    const m = Money.create(1999, 'EUR');
    expect(m.amountInCents).toBe(1999);
  });

  it('rejects negative amount', () => {
    expect(() => Money.create(-1, 'EUR')).toThrow(DomainError);
  });

  it('rejects non-integer amount', () => {
    expect(() => Money.create(10.5, 'EUR')).toThrow(DomainError);
  });

  it('adds money of same currency and returns a new instance', () => {
    const a = Money.create(100, 'EUR');
    const b = Money.create(250, 'EUR');
    const sum = a.add(b);

    expect(sum.amountInCents).toBe(350);
    expect(a.amountInCents).toBe(100); // pôvodné sa nezmenilo
  });

  it('refuses to add different currencies', () => {
    expect(() => Money.create(1, 'EUR').add(Money.create(1, 'USD'))).toThrow(DomainError);
  });

  it('compares by value', () => {
    expect(Money.create(5, 'EUR').equals(Money.create(5, 'EUR'))).toBe(true);
    expect(Money.create(5, 'EUR').equals(Money.create(5, 'USD'))).toBe(false);
  });
});
