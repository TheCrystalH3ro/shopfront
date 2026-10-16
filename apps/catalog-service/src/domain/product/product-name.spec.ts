import { ProductName } from './product-name';
import { DomainError } from '../../shared/domain/domain-error';

describe('ProductName', () => {
  it('trims whitespace', () => {
    expect(ProductName.create('  T-shirt  ').value).toBe('T-shirt');
  });

  it('rejects empty and blank names', () => {
    expect(() => ProductName.create('')).toThrow(DomainError);
    expect(() => ProductName.create('   ')).toThrow(DomainError);
  });

  it('accepts 120 characters and rejects 121', () => {
    expect(() => ProductName.create('a'.repeat(120))).not.toThrow();
    expect(() => ProductName.create('a'.repeat(121))).toThrow(DomainError);
  });
});
