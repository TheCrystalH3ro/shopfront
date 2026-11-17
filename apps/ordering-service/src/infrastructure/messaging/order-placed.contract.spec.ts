import { randomUUID } from 'node:crypto';
import { ORDER_PLACED, orderPlacedPayloadSchema } from '@shopfront/contracts';
import { Money } from '../../domain/order/money';
import { Order } from '../../domain/order/order';
import { OrderId } from '../../domain/order/order-id';
import { OrderLine } from '../../domain/order/order-line';
import { Quantity } from '../../domain/order/quantity';

describe('OrderPlaced contract', () => {
  it('serializes to a payload that satisfies the published schema', () => {
    const order = Order.place({
      id: OrderId.generate(),
      customerId: randomUUID(),
      lines: [
        OrderLine.create({
          productId: randomUUID(),
          sku: 'SKU-1',
          quantity: Quantity.create(2),
          unitPrice: Money.create(1000, 'EUR'),
        }),
      ],
      placedAt: new Date(),
    });

    const [event] = order.pullEvents();
    const { type, occurredAt: _occurredAt, ...payload } = event as typeof event &
      Record<string, unknown>;
    const wire: unknown = JSON.parse(JSON.stringify(payload));

    expect(type).toBe(ORDER_PLACED);
    expect(orderPlacedPayloadSchema.safeParse(wire).success).toBe(true);
  });
});