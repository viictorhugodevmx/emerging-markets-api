import { Controller, Get, Param, ParseUUIDPipe, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from '../../common/http';
import { QueryDto } from '../../common/dto';
import { CatalogService } from '../catalog/catalog.service';
import { AnalyticsService } from './analytics.service';
@ApiTags('Analytics')
@ApiBearerAuth()
@Controller()
export class AnalyticsController {
    constructor(private analytics: AnalyticsService, private catalog: CatalogService) { }
    @Get('positions')
    positions(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.analytics.positions(q, r.user); }
    @Get('portfolios/:id/positions')
    async portfolioPositions(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { await this.catalog.detail('portfolios', id, r.user); return this.analytics.positions({ ...q, portfolioId: id }, r.user); }
    @Get('risk/summary')
    risk(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.analytics.risk(q, r.user); }
    @Get('portfolios/:id/risk')
    async portfolioRisk(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { await this.catalog.detail('portfolios', id, r.user); return this.analytics.risk({ ...q, portfolioId: id }, r.user); }
    @Get('dashboard/summary')
    summary(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.analytics.dashboard(q, r.user); }
    @Get('dashboard/trade-activity')
    activity(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.analytics.dashboard(q, r.user); }
    @Get('dashboard/exposure')
    exposure(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.analytics.risk(q, r.user); }
}
