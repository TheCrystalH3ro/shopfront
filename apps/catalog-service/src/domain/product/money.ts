import { DomainError } from "../../shared/domain/domain-error";

export class Money
{
    private constructor(
        public readonly amountInCents: number,
        public readonly currency: string
    ) {}

    static create(amountInCents: number, currency: string) : Money
    {
        if (!Number.isInteger(amountInCents))
        {
            throw new DomainError('MONEY_NOT_INTEGER', 'Amount must be an integer number of cents');
        }

        if (amountInCents < 0)
        {
            throw new DomainError('MONEY_NEGATIVE', 'Amount must not be negative');
        }

        if (!/^[A-Z]{3}$/.test(currency))
        {
            throw new DomainError('MONEY_INVALID_CURRENCY', 'Currency must be a 3-letter ISO code');
        }

        return new Money(amountInCents, currency);
    }

    static zero(currency: string) : Money
    {
        return Money.create(0, currency);
    }

    add(other: Money) : Money
    {
        this.assertSameCurrency(other);
        return Money.create(this.amountInCents + other.amountInCents, this.currency);
    }

    isGreaterThanZero() : boolean
    {
        return this.amountInCents > 0;
    }

    equals(other: Money) : boolean
    {
        return this.amountInCents === other.amountInCents && this.currency === other.currency;
    }

    private assertSameCurrency(other: Money) : void
    {
        if (this.currency !== other.currency)
        {
            throw new DomainError('MONEY_CURRENCY_MISMATCH', 'Cannot combine different currencies');
        }
    }
}