import { Injectable } from "@nestjs/common";
import { ChargeRequest, ChargeResult, PaymentGateway } from "../../application/ports/payment-gateway";
import { ConfigService } from "@nestjs/config";
import { Env } from "../../config/env.schema";
import { randomUUID } from "node:crypto";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

@Injectable()
export class FakePaymentGateway implements PaymentGateway
{
    private readonly results = new Map<string, ChargeResult>();

    constructor(private readonly config: ConfigService<Env, true>) {}

    async charge(request: ChargeRequest): Promise<ChargeResult> 
    {
        const known = this.results.get(request.idempotencyKey);

        if (known)
            return known;

        await sleep(300);

        const limit = this.config.get('PAYMENT_DECLINE_ABOVE_CENTS', { infer: true });

        const result: ChargeResult = request.amountInCents > limit ? { approved: false, reason: 'CARD_DECLINED' } : { approved: true, transactionId: `tx-${randomUUID()}` };

        this.results.set(request.idempotencyKey, result);
        return result;
    }
}