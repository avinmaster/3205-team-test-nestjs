import { Controller, Get } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';

@Controller()
export class AppController {
  @Get('health')
  @ApiExcludeEndpoint()
  health(): { status: string } {
    return { status: 'ok' };
  }
}
