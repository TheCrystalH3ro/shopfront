import { StockRejected } from './events/stock-rejected.event';
import { StockReleased } from './events/stock-released.event';
import { StockReserved } from './events/stock-reserved.event';
import { Reservation } from './reservation';

const CREATED = new Date('2026-01-01T10:00:00Z');
const LATER = new Date('2026-01-01T11:00:00Z');
const LINES = [{ productId: 'p1', quantity: 2 }];

describe('Reservation', () => {
  it('is created as RESERVED and records StockReserved', () => {
    const reservation = Reservation.reserved('order-1', LINES, CREATED);

    expect(reservation.status).toBe('RESERVED');
    expect(reservation.orderId).toBe('order-1');
    expect(reservation.reasons).toEqual([]);

    const [event] = reservation.pullEvents() as StockReserved[];
    expect(event).toBeInstanceOf(StockReserved);
    expect(event.orderId).toBe('order-1');
    expect(event.lines).toEqual(LINES);
  });

  it('is created as REJECTED with reasons and records StockRejected', () => {
    const reasons = [{ productId: 'p1', reason: 'INSUFFICIENT_STOCK' as const }];

    const reservation = Reservation.rejected('order-1', LINES, reasons, CREATED);

    expect(reservation.status).toBe('REJECTED');
    expect(reservation.reasons).toEqual(reasons);
    expect(reservation.pullEvents()[0]).toBeInstanceOf(StockRejected);
  });

  it('release() moves RESERVED to RELEASED and records StockReleased', () => {
    const reservation = Reservation.reserved('order-1', LINES, CREATED);
    reservation.pullEvents();

    const changed = reservation.release(LATER);

    expect(changed).toBe(true);
    expect(reservation.status).toBe('RELEASED');
    const [event] = reservation.pullEvents() as StockReleased[];
    expect(event).toBeInstanceOf(StockReleased);
    expect(event.lines).toEqual(LINES);
    expect(event.occurredAt).toEqual(LATER);
  });

  it('release() is a no-op the second time', () => {
    const reservation = Reservation.reserved('order-1', LINES, CREATED);
    reservation.release(LATER);
    reservation.pullEvents();

    expect(reservation.release(LATER)).toBe(false);
    expect(reservation.status).toBe('RELEASED');
    expect(reservation.pullEvents()).toHaveLength(0);
  });

  it('release() does nothing for a REJECTED reservation, which never held any stock', () => {
    const reservation = Reservation.rejected(
      'order-1',
      LINES,
      [{ productId: 'p1', reason: 'UNKNOWN_PRODUCT' }],
      CREATED,
    );
    reservation.pullEvents();

    expect(reservation.release(LATER)).toBe(false);
    expect(reservation.status).toBe('REJECTED');
    expect(reservation.pullEvents()).toHaveLength(0);
  });

  it('reconstitute() records no events because nothing happened', () => {
    const reservation = Reservation.reconstitute({
      orderId: 'order-1',
      status: 'RESERVED',
      lines: LINES,
      reasons: [],
      createdAt: CREATED,
    });

    expect(reservation.pullEvents()).toHaveLength(0);
  });
});