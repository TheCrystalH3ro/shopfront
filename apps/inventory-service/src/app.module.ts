import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validate } from "./config/env.schema";
import { InventoryModule } from "./inventory.module";

@Module({
    imports: [ConfigModule.forRoot({ isGlobal: true, validate }), InventoryModule],
    controllers: [],
    providers: []
})
export class AppModule {}