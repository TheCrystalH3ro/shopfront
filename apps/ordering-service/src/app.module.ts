import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validate } from "./config/env.schema";
import { OrderingModule } from "./ordering.module";

@Module({
    imports: [ConfigModule.forRoot({ isGlobal: true, validate }), OrderingModule],
    controllers: [],
    providers: []
})
export class AppModule {}