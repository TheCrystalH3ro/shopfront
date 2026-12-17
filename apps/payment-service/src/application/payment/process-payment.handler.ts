import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { ProcessPaymentCommand } from "./process-payment.command";
import { Inject } from "@nestjs/common";
import { PAYMENT_REPOSITORY} from "../../domain/payment/payment-repository";
import type { PaymentRepository } from "../../domain/payment/payment-repository";
import { PAYMENT_GATEWAY } from "../ports/payment-gateway";
import type { PaymentGateway } from "../ports/payment-gateway";
import { CLOCK } from "../ports/clock";
import type { Clock } from "../ports/clock";
import { Payment } from "../../domain/payment/payment";

@CommandHandler(ProcessPaymentCommand)
export class ProcessPaymentHandler implements ICommandHandler<ProcessPaymentCommand>
{
    constructor(
        @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
        @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
        @Inject(CLOCK) private readonly clock: Clock
    ) {}

    async execute(command: ProcessPaymentCommand): Promise<void> 
    {
        await this.payments.add(
            Payment.start({
                orderId: command.orderId,
                amountInCents: command.amountInCents,
                currency: command.currency,
                now: this.clock.now()
            })
        );

        const payment = await this.payments.findByOrderId(command.orderId);

        if (!payment)
        {
            throw new Error(`Payment for order ${command.orderId} vanished`);
        }

        if (payment.status !== 'PENDING')
        {
            return;
        }

        const result = await this.gateway.charge({
            idempotencyKey: payment.id,
            amountInCents: payment.amountInCents,
            currency: payment.currency
        });

        if (result.approved)
        {
            payment.succeed(result.transactionId, this.clock.now());
        } else {
            payment.fail(result.reason, this.clock.now());
        }

        await this.payments.update(payment);
    }
}