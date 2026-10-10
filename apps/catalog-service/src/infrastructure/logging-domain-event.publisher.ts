import { Injectable, Logger } from "@nestjs/common";
import { DomainEventPublisher } from "../application/ports/domain-event-publisher";
import { DomainEvent } from "../shared/domain/domain-event";

@Injectable()
export class LoggingDomainEventPublisher implements DomainEventPublisher
{
    private readonly logger = new Logger(LoggingDomainEventPublisher.name);

    async publish(events: DomainEvent[]): Promise<void> 
    {
        for (const event of events)
        {
            this.logger.log(`${event.constructor.name} ${JSON.stringify(event)}`);
        }
    }
}