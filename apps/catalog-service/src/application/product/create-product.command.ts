import { Command } from "@nestjs/cqrs";

export class CreateProductCommand extends Command<{ id: string}>
{
    constructor(
        public readonly sku: string,
        public readonly name: string,
        public readonly description: string,
        public readonly priceInCents: number,
        public readonly currency: string
    ) 
    {
        super();
    }
}