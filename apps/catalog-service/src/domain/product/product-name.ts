import { DomainError } from "../../shared/domain/domain-error";

export class ProductName
{
    static readonly MAX_LENGTH = 120;

    private constructor(public readonly value: string) {}

    static create(raw: string) : ProductName
    {
        const value = raw.trim();

        if (value.length === 0)
        {
            throw new DomainError('PRODUCT NAME EMPTY', 'Product name must not be empty');
        }

        if (value.length > ProductName.MAX_LENGTH)
        {
            throw new DomainError(
                'PRODUCT_NAME_TOO_LONG',
                `Product name must have at most ${ProductName.MAX_LENGTH} characters`
            );
        }

        return new ProductName(value);
    }

    equals(other: ProductName): boolean
    {
        return this.value === other.value;
    }
}