import z from "zod";

export const messageEnvelopeSchema = z.object({
    messageId: z.uuid(),
    type: z.string().min(1),
    occurredAt: z.iso.datetime(),
    version: z.number().int().positive(),
    payload: z.unknown()
});

export type MessageEnvelope = z.infer<typeof messageEnvelopeSchema>;