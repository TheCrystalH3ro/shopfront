import { Command } from "@nestjs/cqrs";

export class PublishProductCommand extends Command<void>
{
    constructor(public readonly productId: string) 
    {
        super();    
    }
}