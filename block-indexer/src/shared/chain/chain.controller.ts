import { Body, Controller, Get, Post } from '@nestjs/common';
import { ChainService } from './chain.service';

@Controller('chain')
export class ChainController {
  constructor(private chainService: ChainService) {}

  @Get('/height')
  async getCurrentHeight() {
    const height = await this.chainService.getCurrentHeight();
    return { height };
  }

  @Post('/hash')
  createBlockHash(@Body() block) {
    return this.chainService.createBlockHash(block);
  }
}
