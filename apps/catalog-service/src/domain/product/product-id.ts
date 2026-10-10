import { randomUUID } from "node:crypto";
import { DomainError } from "../../shared/domain/domain-error";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ProductId
{
    private constructor(
        public readonly value: string
    ) {}

    static generate() : ProductId
    {
        return new ProductId(randomUUID());
    }

    static fromString(raw: string) : ProductId
    {
        if (!UUID_PATTERN.test(raw))
        {
            throw new DomainError('PRODUCT_ID_INVALID', 'Product id must be a valid UUID');
        }

        return new ProductId(raw.toLowerCase());
    }

    equals(other: ProductId) : boolean
    {
        return this.value === other.value;
    }
}