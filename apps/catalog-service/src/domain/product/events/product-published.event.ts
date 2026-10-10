import { DomainEvent } from "../../../shared/domain/domain-event";

export class ProductPublished implements DomainEvent
{
    readonly occurredAt = new Date();

    constructor(
        public readonly productId: string,
        public readonly sku: string
    ) {}
}