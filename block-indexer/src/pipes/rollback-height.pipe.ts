import {
  Injectable,
  PipeTransform,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ChainService } from '../shared/chain/chain.service';

const MAX_ROLLBACK_HEIGHT = 2000;
const MIN_BLOCK_NUMBER = 0;

@Injectable()
export class RollbackHeightPipe implements PipeTransform {
  private readonly logger = new Logger(RollbackHeightPipe.name);

  constructor(private readonly chainService: ChainService) {}

  async transform(value: unknown) {
    const parsed = Math.abs(Number(value));

    if (typeof parsed !== 'number') {
      throw new BadRequestException('Invalid value');
    }

    const currentHeight = await this.chainService.getCurrentHeight();

    if (currentHeight === MIN_BLOCK_NUMBER) {
      throw new BadRequestException(
        'Rollback is impossible, blockchain is emtpy',
      );
    }

    const heightRollbackSize = currentHeight - parsed;

    const maxRollbackAllowed = Math.max(
      currentHeight - MAX_ROLLBACK_HEIGHT,
      MIN_BLOCK_NUMBER,
    );

    if (parsed >= currentHeight && currentHeight > MIN_BLOCK_NUMBER) {
      throw new BadRequestException(
        `Value must be lower than current blockNumber=${currentHeight}`,
      );
    }

    if (parsed < MIN_BLOCK_NUMBER) {
      throw new BadRequestException(
        `Value must be equal or greater than ${MIN_BLOCK_NUMBER}`,
      );
    }

    if (heightRollbackSize > MAX_ROLLBACK_HEIGHT) {
      throw new BadRequestException(
        `Rollback block number must be equal or greater than ${maxRollbackAllowed}`,
      );
    }

    this.logger.debug(`Rolling back to blockNumber=${parsed}`);

    return parsed;
  }
}
