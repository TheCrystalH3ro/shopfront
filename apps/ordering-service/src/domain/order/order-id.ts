import { randomUUID } from 'node:crypto';
import { DomainError } from '../../shared/domain/domain-error';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class OrderId {
  private constructor(public readonly value: string) {}

  static generate(): OrderId {
    return new OrderId(randomUUID());
  }

  static fromString(raw: string): OrderId {
    if (!UUID_PATTERN.test(raw)) {
      throw new DomainError('PRODUCT_ID_INVALID', 'Product id must be a valid UUID');
    }

    return new OrderId(raw.toLowerCase());
  }

  equals(other: OrderId): boolean {
    return this.value === other.value;
  }
}
