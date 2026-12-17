import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validate } from "./config/env.schema";
import { PaymentModule } from "./payment.module";

@Module({
    imports: [ConfigModule.forRoot({ isGlobal: true, validate }), PaymentModule],
    controllers: [],
    providers: []
})
export class AppModule {}