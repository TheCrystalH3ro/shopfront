import { Command } from "@nestjs/cqrs";

export class ReleaseStockCommand extends Command<void>
{
    constructor(public readonly orderId: string) 
    {
        super();
    }
}