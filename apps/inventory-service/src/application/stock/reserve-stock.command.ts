import { Command } from '@nestjs/cqrs'

export interface ReserveStockLine
{
    productId: string;
    quantity: number;
}

export class ReserveStockCommand extends Command<void>
{
    constructor(
        public readonly orderId: string,
        public readonly lines: ReserveStockLine[]
    ) {
        super();
    }
}