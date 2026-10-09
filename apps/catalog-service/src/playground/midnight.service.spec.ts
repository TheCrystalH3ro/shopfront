import { FixedClock } from "./fixed-clock";
import { MidnightService } from "./midnight.service";

describe('MidnightService', () => 
{
    it('returns 4 hours until midnight at 20:00', () => 
    {
        const clock = new FixedClock(new Date(2026, 0, 1, 20, 0, 0));
        const service = new MidnightService(clock);

        expect(service.hoursUntilMidnight()).toBe(4);
    });

    it('returns 24 hours at 00:00', () => 
    {
        const clock = new FixedClock(new Date(2026, 0, 1, 0, 0, 0));
        const service = new MidnightService(clock);

        expect(service.hoursUntilMidnight()).toBe(24);
    });
});