import { OrderId } from './order-id';
import { DomainError } from '../../shared/domain/domain-error';

describe('ProductId', () => {
  it('generates valid, distinct ids', () => {
    const a = OrderId.generate();
    const b = OrderId.generate();
    expect(a.equals(b)).toBe(false);
    expect(OrderId.fromString(a.value).equals(a)).toBe(true);
  });

  it('rejects non-UUID strings', () => {
    expect(() => OrderId.fromString('123')).toThrow(DomainError);
  });
});
