import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SeedService } from './seed.service';

@Module({
  imports: [ConfigModule],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
