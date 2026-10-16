import { Sku } from './sku';
import { DomainError } from '../../shared/domain/domain-error';

describe('Sku', () => {
  it('normalizes to upper case', () => {
    expect(Sku.create(' tshirt-001 ').value).toBe('TSHIRT-001');
  });

  it('rejects too short or invalid characters', () => {
    expect(() => Sku.create('ab')).toThrow(DomainError);
    expect(() => Sku.create('abc_123')).toThrow(DomainError);
  });
});
