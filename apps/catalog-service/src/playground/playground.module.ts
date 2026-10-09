import { Module } from "@nestjs/common";
import { MidnightService } from "./midnight.service";
import { CLOCK } from "./clock";
import { SystemClock } from "./system-clock";

@Module({
    providers: [
        MidnightService,
        { provide: CLOCK, useClass: SystemClock },
    ],
    exports: [MidnightService]
})
export class PlaygroundModule {}