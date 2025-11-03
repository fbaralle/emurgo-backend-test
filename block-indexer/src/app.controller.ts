import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { BlockValidationPipe } from './pipes/block-validation.pipe';
import { BlocksService } from './shared/blocks/blocks.service';
import { type Block } from './schemas/block.schema';
import { DryRunPipe } from './pipes/dry-run.pipe';
import { RollbackHeightPipe } from './pipes/rollback-height.pipe';

@Controller()
export class AppController {
  constructor(private readonly blocksService: BlocksService) {}

  @Post('/blocks')
  async postBlocks(
    @Body(BlockValidationPipe) block: Block,
    @Query('dryRun', new DryRunPipe()) dryRun?: boolean,
  ) {
    if (dryRun) {
      return { block };
    }

    const result = await this.blocksService.postBlocks(block);

    return result;
  }

  @Get('/balance/:address')
  getBalanceForAddress(@Param('address') address: string) {
    return this.blocksService.getWalletBalance(address);
  }

  @Post('/rollback')
  async rollbackBlocks(@Query('height', RollbackHeightPipe) height: number) {
    const result = await this.blocksService.rollbackBlocks(height);

    return result;
  }
}
