import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { ReleaseStockCommand } from "./release-stock.command";
import { Inject } from "@nestjs/common";
import { RESERVATION_REPOSITORY } from "../../domain/stock/reservation-repository";
import type { ReservationRepository } from "../../domain/stock/reservation-repository";
import { STOCK_ITEM_REPOSITORY } from "../../domain/stock/stock-item-repository";
import type { StockItemRepository } from "../../domain/stock/stock-item-repository";
import { CLOCK } from "../ports/clock";
import type { Clock } from "../ports/clock";
import { DomainError } from "../../shared/domain/domain-error";

@CommandHandler(ReleaseStockCommand)
export class ReleaseStockHandler implements ICommandHandler<ReleaseStockCommand>
{
    constructor(
        @Inject(RESERVATION_REPOSITORY) private readonly reservation: ReservationRepository,
        @Inject(STOCK_ITEM_REPOSITORY) private readonly stock: StockItemRepository,
        @Inject(CLOCK) private readonly clock: Clock
    ) {}

    async execute(command: ReleaseStockCommand): Promise<void> 
    {
        const reservation = await this.reservation.findByOrderId(command.orderId);

        if (!reservation || reservation.status !== 'RESERVED')
        {
            return;
        }

        const items = await this.stock.findByProductIds(reservation.lines.map((l) => l.productId));
        const byProduct = new Map(items.map((item) => [item.productId, item]));

        for (const line of reservation.lines)
        {
            const item = byProduct.get(line.productId);

            if (!item)
            {
                throw new DomainError('STOCK_ITEM_MISSING', `Stock item ${line.productId} not found`);
            }

            item.release(line.quantity);
        }

        reservation.release(this.clock.now());

        await this.stock.save(items);
        await this.reservation.update(reservation);
    }
}