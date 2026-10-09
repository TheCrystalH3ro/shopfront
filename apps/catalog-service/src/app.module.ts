import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { validate } from './config/env.schema';
import { HealthController } from './health.controller';
import { PlaygroundModule } from './playground/playground.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate }), PlaygroundModule],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
