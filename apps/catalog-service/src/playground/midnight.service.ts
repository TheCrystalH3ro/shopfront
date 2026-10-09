import { Inject } from "@nestjs/common";
import { CLOCK } from "./clock";
import type { Clock } from "./clock";

export class MidnightService
{
    constructor(@Inject(CLOCK) private readonly clock: Clock) {}

    hoursUntilMidnight() : number
    {
        const now = this.clock.now();
        return 24 - now.getHours();
    }
}