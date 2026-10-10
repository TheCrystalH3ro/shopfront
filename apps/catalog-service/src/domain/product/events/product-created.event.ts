import { DomainEvent } from "../../../shared/domain/domain-event";

export class ProductCreated implements DomainEvent
{
    readonly occurredAt = new Date();

    constructor(
        public readonly productId: string,
        public readonly sku: string,
        public readonly name: string
    ) {}
}