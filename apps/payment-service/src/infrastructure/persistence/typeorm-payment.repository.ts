import { Injectable } from "@nestjs/common";
import { PaymentRepository } from "../../domain/payment/payment-repository";
import { TypeOrmUnitOfWork } from "../database/typeorm-unit-of-work";
import { Payment } from "../../domain/payment/payment";
import { PaymentOrmEntity } from "./payment.orm.entity";
import { version } from "os";
import { ConcurrencyError } from "../../shared/domain/concurrency-error";
import { OutboxMessageOrmEntity } from "./outbox-message.orm.entity";
import { toOutboxRow } from "./outbox-row";

@Injectable()
export class TypeOrmPaymentRepository implements PaymentRepository
{
    constructor(private readonly uow: TypeOrmUnitOfWork) {}

    async findByOrderId(orderId: string): Promise<Payment | null> 
    {
        const row = await this.uow.manager.findOneBy(PaymentOrmEntity, { orderId });
        return row
            ? Payment.reconstitute(
                {
                    id: row.id,
                    orderId: row.orderId,
                    amountInCents: row.amountInCents,
                    currency: row.currency,
                    status: row.status,
                    transactionId: row.transactionId,
                    failureReason: row.failureReason,
                    version: row.version,
                    createdAt: row.createdAt
                }) 
            : null;    
    }

    async add(payment: Payment): Promise<boolean> 
    {
        const rows = (await this.uow.manager.query(
            `INSERT INTO payments (id, order_id, amount_in_cents, currency, status, version, created_at)
            VALUES ($1, $2, $3, $4, 'PENDING', 1, $5)
            ON CONFLICT (order_id) DO NOTHING
            RETURNING id`,
            [payment.id, payment.orderId, payment.amountInCents, payment.currency, payment.createdAt]
        )) as unknown[];
        return rows.length === 1;
    }

    async update(payment: Payment): Promise<void>
    {
        const events = payment.pullEvents();

        await this.uow.run(async () => 
        {
            const manager = this.uow.manager;
            const result = await manager.update(
                PaymentOrmEntity,
                { id: payment.id, version: payment.version, status: 'PENDING' },
                {
                    status: payment.status,
                    transactionId: payment.transactionId,
                    failureReason: payment.failureReason,
                    version: () => 'version + 1'
                }
            );
           
            if (result.affected !== 1)
            {
                throw new ConcurrencyError(`Payment ${payment.id} was decided concurrently`);
            }

            if (events.length > 0)
            {
                await manager.save(OutboxMessageOrmEntity, events.map(toOutboxRow));
            }
        });
    }
}