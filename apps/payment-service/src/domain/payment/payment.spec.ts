import { DomainError } from '../../shared/domain/domain-error';
import { PaymentFailed } from './events/payment-failed.event';
import { PaymentSucceeded } from './events/payment-succeeded.event';
import { Payment } from './payment';

const NOW = new Date('2026-01-01T10:00:00Z');

const aPayment = (overrides: Partial<{ amountInCents: number; currency: string }> = {}) =>
  Payment.start({ orderId: 'order-1', amountInCents: 5000, currency: 'EUR', now: NOW, ...overrides });

const errorCodeOf = (action: () => unknown): string | undefined => {
  try {
    action();
  } catch (error) {
    return (error as DomainError).code;
  }
  return undefined;
};

describe('Payment', () => {
  it('starts as PENDING with a generated id and records no event', () => {
    const payment = aPayment();

    expect(payment.status).toBe('PENDING');
    expect(payment.id).toEqual(expect.any(String));
    expect(payment.transactionId).toBeNull();
    expect(payment.version).toBe(1);
    expect(payment.pullEvents()).toHaveLength(0);
  });

  it.each([[0], [-5], [10.5]])('refuses the invalid amount %s', (amountInCents) => {
    expect(errorCodeOf(() => aPayment({ amountInCents }))).toBe('PAYMENT_AMOUNT_INVALID');
  });

  it.each([['eur'], ['EU'], ['EURO'], ['']])('refuses the invalid currency "%s"', (currency) => {
    expect(errorCodeOf(() => aPayment({ currency }))).toBe('PAYMENT_CURRENCY_INVALID');
  });

  it('succeed() stores the transaction id and records PaymentSucceeded', () => {
    const payment = aPayment();

    payment.succeed('tx-1', NOW);

    expect(payment.status).toBe('SUCCEEDED');
    expect(payment.transactionId).toBe('tx-1');
    const [event] = payment.pullEvents() as PaymentSucceeded[];
    expect(event).toBeInstanceOf(PaymentSucceeded);
    expect(event.orderId).toBe('order-1');
    expect(event.transactionId).toBe('tx-1');
  });

  it('fail() stores the reason and records PaymentFailed', () => {
    const payment = aPayment();

    payment.fail('CARD_DECLINED', NOW);

    expect(payment.status).toBe('FAILED');
    expect(payment.failureReason).toBe('CARD_DECLINED');
    const [event] = payment.pullEvents() as PaymentFailed[];
    expect(event).toBeInstanceOf(PaymentFailed);
    expect(event.reason).toBe('CARD_DECLINED');
  });

  it('cannot be decided twice, in any combination', () => {
    const succeeded = aPayment();
    succeeded.succeed('tx-1', NOW);
    const failed = aPayment();
    failed.fail('X', NOW);

    expect(errorCodeOf(() => succeeded.fail('X', NOW))).toBe('PAYMENT_ALREADY_DECIDED');
    expect(errorCodeOf(() => succeeded.succeed('tx-2', NOW))).toBe('PAYMENT_ALREADY_DECIDED');
    expect(errorCodeOf(() => failed.succeed('tx-1', NOW))).toBe('PAYMENT_ALREADY_DECIDED');
    expect(succeeded.status).toBe('SUCCEEDED'); // stav sa nezmenil
  });
});