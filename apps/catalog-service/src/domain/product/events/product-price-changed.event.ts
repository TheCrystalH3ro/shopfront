import { DomainEvent } from "../../../shared/domain/domain-event";

export interface PriceSnapshot
{
    readonly amountInCents: number;
    readonly currency: string;
}

export class ProductPriceChanged implements DomainEvent
{
    readonly occurredAt = new Date();

    constructor(
        public readonly productId: string,
        public readonly oldPrice: PriceSnapshot,
        public readonly newPrice: PriceSnapshot
    ) {}
}