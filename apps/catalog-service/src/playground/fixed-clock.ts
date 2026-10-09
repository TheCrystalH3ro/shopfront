import { Clock } from "./clock";

export class FixedClock implements Clock
{
    constructor(private readonly fixed: Date) {}

    now(): Date
    {
        return this.fixed;
    }
}