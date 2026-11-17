import { Reservation } from "./reservation";

export interface ReservationRepository
{
    findByOrderId(orderId: string): Promise<Reservation | null>;

    save(reservation: Reservation): Promise<void>;
}

export const RESERVATION_REPOSITORY = Symbol('RESERVATION_REPOSITORY');