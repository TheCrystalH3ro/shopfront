import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validate } from './config/env.schema';
import { HealthController } from './health.controller';
import { CatalogModule } from './catalog.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate }), CatalogModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
