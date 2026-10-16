import { ProductId } from './product-id';
import { DomainError } from '../../shared/domain/domain-error';

describe('ProductId', () => {
  it('generates valid, distinct ids', () => {
    const a = ProductId.generate();
    const b = ProductId.generate();
    expect(a.equals(b)).toBe(false);
    expect(ProductId.fromString(a.value).equals(a)).toBe(true);
  });

  it('rejects non-UUID strings', () => {
    expect(() => ProductId.fromString('123')).toThrow(DomainError);
  });
});
