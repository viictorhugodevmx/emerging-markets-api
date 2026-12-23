import { Body, Controller, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TradeDto } from '../../common/dto';
import { Request, Roles } from '../../common/http';
import { TradesService } from './trades.service';
@ApiTags('Trades')
@ApiBearerAuth()
@Roles('ADMIN', 'TRADER')
@Controller('trades')
export class TradesController {
    constructor(private trades: TradesService) { }
    @Post()
    async create(
    @Req()
    r: Request,
    @Body()
    b: TradeDto) { return { data: await this.trades.create(r.user, b, r.id) }; }
    @Post(':id/confirm')
    async confirm(
    @Req()
    r: Request,
    @Param('id', ParseUUIDPipe)
    id: string) { return { data: await this.trades.transition(r.user, id, 'CONFIRMED', r.id) }; }
    @Post(':id/cancel')
    async cancel(
    @Req()
    r: Request,
    @Param('id', ParseUUIDPipe)
    id: string) { return { data: await this.trades.transition(r.user, id, 'CANCELLED', r.id) }; }
}
