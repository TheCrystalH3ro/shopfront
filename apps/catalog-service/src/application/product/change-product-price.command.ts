import { Command } from "@nestjs/cqrs";

export class ChangeProductPriceCommand extends Command<void>
{
    constructor(
        public readonly productId: string,
        public readonly priceInCents: number,
        public readonly currency: string
    ) 
    {
      super();  
    }
}