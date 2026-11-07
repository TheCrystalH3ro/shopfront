import { Command } from '@nestjs/cqrs';

export interface PlaceOrderLine
{
    productId: string;
    quantity: number;
}

export class PlaceOrderCommand extends Command<{id: string}>
{
    constructor(
        public readonly customerId: string,
        public readonly lines: PlaceOrderLine[]
    ) {
        super();
    }
}