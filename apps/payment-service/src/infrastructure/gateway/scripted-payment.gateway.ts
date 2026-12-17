import { ChargeRequest, ChargeResult, PaymentGateway } from "../../application/ports/payment-gateway";

class ScriptedGateway implements PaymentGateway
{
    readonly requests: ChargeRequest[] = [];
    constructor(private readonly script: Array<ChargeResult | Error>) {}

    async charge(request: ChargeRequest): Promise<ChargeResult> 
    {
        this.requests.push(request);
        const next = this.script.shift() ?? { approved: true, transactionId: 'tx-default' };

        if (next instanceof Error)
            throw next;

        return next;
    }
}