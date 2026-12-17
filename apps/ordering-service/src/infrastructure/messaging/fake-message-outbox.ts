import { MessageOutbox, OutgoingMessage } from "../../application/ports/message-outbox";

class FakeOutbox implements MessageOutbox
{
    readonly messages: OutgoingMessage[] = [];

    async add(message: OutgoingMessage): Promise<void> 
    {
        this.messages.push(message);
    }
}