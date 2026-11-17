import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { ReserveStockCommand } from "./reserve-stock.command";
import { Inject } from "@nestjs/common";
import { RESERVATION_REPOSITORY } from "../../domain/stock/reservation-repository";
import type { ReservationRepository } from "../../domain/stock/reservation-repository";
import { STOCK_ITEM_REPOSITORY } from "../../domain/stock/stock-item-repository";
import type { StockItemRepository } from "../../domain/stock/stock-item-repository";
import { CLOCK } from "../ports/clock";
import type { Clock } from "../ports/clock";
import { allocateStock } from "../../domain/stock/stock-allocator";

@CommandHandler(ReserveStockCommand)
export class ReserveStockHandler implements ICommandHandler<ReserveStockCommand>
{
    constructor(
        @Inject(RESERVATION_REPOSITORY) private readonly reservations: ReservationRepository,
        @Inject(STOCK_ITEM_REPOSITORY) private readonly stock: StockItemRepository,
        @Inject(CLOCK) private readonly clock: Clock,
    ) {}

    async execute(command: ReserveStockCommand): Promise<void> 
    {
        if (await this.reservations.findByOrderId(command.orderId))
        {
            return;
        }

        const items = await this.stock.findByProductIds(command.lines.map((l) => l.productId));
        const { reservation, changed } = allocateStock({
            orderId: command.orderId,
            requested: command.lines,
            items,
            now: this.clock.now()
        });

        await this.stock.save(changed);
        await this.reservations.save(reservation);
    }
}