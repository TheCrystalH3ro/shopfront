import { Command } from '@nestjs/cqrs';

export class ProcessPaymentCommand extends Command<void>
{
    constructor(
        public readonly orderId: string,
        public readonly amountInCents: number,
        public readonly currency: string
    ) 
    {
        super();
    }
}