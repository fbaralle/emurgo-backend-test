import { Injectable, PipeTransform, Logger } from '@nestjs/common';

@Injectable()
export class DryRunPipe implements PipeTransform {
  private readonly logger = new Logger(DryRunPipe.name);

  transform(value: unknown) {
    const isDryRun = value === 'true';

    if (isDryRun) {
      this.logger.debug('Is dry run');
    }

    return isDryRun;
  }
}
