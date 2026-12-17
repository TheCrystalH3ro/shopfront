import { randomUUID } from "node:crypto";
import { DomainEvent } from "../../shared/domain/domain-event";
import { OutboxMessageOrmEntity } from "./outbox-message.orm.entity";
import { OrderRepository } from "../../domain/order/order-repository";
import { Injectable } from "@nestjs/common";
import { Order } from "../../domain/order/order";
import { OrderOrmEntity } from "./order.orm-entity";
import { toDomain, toOrm } from "./order.mapper";
import { OrderId } from "../../domain/order/order-id";
import { TypeOrmUnitOfWork } from "../database/typeorm-unit-of-work";

const toOutboxRow = (event: DomainEvent): OutboxMessageOrmEntity => 
    {
        const { type, occurredAt, ...payload } = event as DomainEvent & Record<string, unknown>;
        const row = new OutboxMessageOrmEntity();
        row.id = randomUUID();
        row.routingKey = type;
        row.payload = payload;
        row.occurredAt = occurredAt;
        row.publishedAt = null;
        return row;
    }

@Injectable()
export class TypeOrmOrderRepository implements OrderRepository
{
    constructor(private readonly uow: TypeOrmUnitOfWork) {}

    async save(order: Order): Promise<void> 
    {
        const events = order.pullEvents();

        await this.uow.run(async () => 
        {
            const manager = this.uow.manager;
            await manager.save(OrderOrmEntity, toOrm(order));
            if (events.length > 0)
            {
                await manager.save(OutboxMessageOrmEntity, events.map(toOutboxRow));
            }
        })
    }

    async findById(id: OrderId): Promise<Order | null> 
    {
        const row = await this.uow.manager.getRepository(OrderOrmEntity).findOneBy({ id: id.value });
        return row ? toDomain(row) : null;
    }

    async findForUpdate(id: OrderId): Promise<Order | null> 
    {
        const row = await this.uow.manager.findOne(OrderOrmEntity, {
            where: { id: id.value },
            lock: { mode: 'pessimistic_write' }
        });

        return row ? toDomain(row) : null;
    }
}