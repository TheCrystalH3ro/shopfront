import { DomainError } from '../../shared/domain/domain-error';
import type { DomainEvent } from '../../shared/domain/domain-event';
import { PaymentFailed } from '../../domain/payment/events/payment-failed.event';
import { PaymentSucceeded } from '../../domain/payment/events/payment-succeeded.event';
import type { Payment } from '../../domain/payment/payment';
import type { PaymentRepository } from '../../domain/payment/payment-repository';
import type { Clock } from '../ports/clock';
import type { ChargeRequest, ChargeResult, PaymentGateway } from '../ports/payment-gateway';
import { ProcessPaymentCommand } from './process-payment.command';
import { ProcessPaymentHandler } from './process-payment.handler';

const NOW = new Date('2026-01-01T10:00:00Z');
const clock: Clock = { now: () => NOW };

class InMemoryPaymentRepository implements PaymentRepository {
  readonly store = new Map<string, Payment>(); // kľúč: orderId
  readonly events: DomainEvent[] = [];

  async findByOrderId(orderId: string): Promise<Payment | null> {
    return this.store.get(orderId) ?? null;
  }
  async add(payment: Payment): Promise<boolean> {
    if (this.store.has(payment.orderId)) return false;
    this.store.set(payment.orderId, payment);
    return true;
  }
  async update(payment: Payment): Promise<void> {
    this.events.push(...payment.pullEvents());
    this.store.set(payment.orderId, payment);
  }
}

/** Plays back prepared answers, one per call. An Error in the script is thrown (e.g. a timeout). */
class ScriptedGateway implements PaymentGateway {
  readonly requests: ChargeRequest[] = [];

  constructor(private readonly script: Array<ChargeResult | Error> = []) {}

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    this.requests.push(request);
    const next = this.script.shift() ?? { approved: true, transactionId: 'tx-default' };
    if (next instanceof Error) throw next;
    return next;
  }
}

const command = (amountInCents = 5000) => new ProcessPaymentCommand('order-1', amountInCents, 'EUR');

describe('ProcessPaymentHandler', () => {
  let repo: InMemoryPaymentRepository;

  beforeEach(() => {
    repo = new InMemoryPaymentRepository();
  });

  const handlerWith = (gateway: PaymentGateway) => new ProcessPaymentHandler(repo, gateway, clock);

  it('stores an approved payment and records PaymentSucceeded', async () => {
    const gateway = new ScriptedGateway([{ approved: true, transactionId: 'tx-42' }]);

    await handlerWith(gateway).execute(command());

    expect(repo.store.get('order-1')?.status).toBe('SUCCEEDED');
    const [event] = repo.events as PaymentSucceeded[];
    expect(event).toBeInstanceOf(PaymentSucceeded);
    expect(event.transactionId).toBe('tx-42');
  });

  it('treats a decline as a result: no error, PaymentFailed is recorded', async () => {
    const gateway = new ScriptedGateway([{ approved: false, reason: 'CARD_DECLINED' }]);

    await expect(handlerWith(gateway).execute(command())).resolves.toBeUndefined();

    expect(repo.store.get('order-1')?.status).toBe('FAILED');
    const [event] = repo.events as PaymentFailed[];
    expect(event).toBeInstanceOf(PaymentFailed);
    expect(event.reason).toBe('CARD_DECLINED');
  });

  it('charges the gateway with the order amount and a stable idempotency key', async () => {
    const gateway = new ScriptedGateway();

    await handlerWith(gateway).execute(command(7300));

    expect(gateway.requests).toHaveLength(1);
    expect(gateway.requests[0].amountInCents).toBe(7300);
    expect(gateway.requests[0].currency).toBe('EUR');
    expect(gateway.requests[0].idempotencyKey).toBe(repo.store.get('order-1')?.id);
  });

  it('does not charge again when the same command is delivered twice', async () => {
    const gateway = new ScriptedGateway();
    const handler = handlerWith(gateway);

    await handler.execute(command());
    await handler.execute(command());

    expect(gateway.requests).toHaveLength(1);
    expect(repo.events).toHaveLength(1);
  });

  it('lets a gateway failure propagate, keeps the payment PENDING and records no event', async () => {
    const gateway = new ScriptedGateway([new Error('gateway timeout')]);

    await expect(handlerWith(gateway).execute(command())).rejects.toThrow('gateway timeout');

    expect(repo.store.get('order-1')?.status).toBe('PENDING');
    expect(repo.events).toHaveLength(0);
  });

  it('retries after a gateway failure with the same idempotency key and records one event', async () => {
    const gateway = new ScriptedGateway([new Error('gateway timeout')]); // potom default: schválené
    const handler = handlerWith(gateway);

    await expect(handler.execute(command())).rejects.toThrow('gateway timeout');
    await handler.execute(command()); // opakovanie po redelivery

    expect(gateway.requests).toHaveLength(2);
    expect(gateway.requests[1].idempotencyKey).toBe(gateway.requests[0].idempotencyKey);
    expect(repo.store.get('order-1')?.status).toBe('SUCCEEDED');
    expect(repo.events).toHaveLength(1);
  });

  it('rejects an invalid amount before touching the gateway', async () => {
    const gateway = new ScriptedGateway();

    await expect(handlerWith(gateway).execute(command(0))).rejects.toThrow(DomainError);

    expect(gateway.requests).toHaveLength(0);
    expect(repo.store.size).toBe(0);
  });
});