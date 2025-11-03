import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { BlocksService } from './shared/blocks/blocks.service';
import { ChainModule } from './shared/chain/chain.module';
import { ChainService } from './shared/chain/chain.service';

@Module({
  imports: [ChainModule],
  controllers: [AppController],
  providers: [ChainService, BlocksService],
})
export class AppModule {}
