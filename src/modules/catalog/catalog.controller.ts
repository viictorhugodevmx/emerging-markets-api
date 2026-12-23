import { Controller, Get, Patch, Param, ParseUUIDPipe, Query, Req, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles, Request } from '../../common/http';
import { QueryDto, UserPatchDto } from '../../common/dto';
import { CatalogService } from './catalog.service';
@ApiTags('markets')
@ApiBearerAuth()
@Controller('markets')
export class MarketsReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('markets', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('markets', id, r.user); }
}
@ApiTags('instruments')
@ApiBearerAuth()
@Controller('instruments')
export class InstrumentsReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('instruments', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('instruments', id, r.user); }
}
@ApiTags('counterparties')
@ApiBearerAuth()
@Controller('counterparties')
export class CounterpartiesReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('counterparties', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('counterparties', id, r.user); }
}
@ApiTags('portfolios')
@ApiBearerAuth()
@Controller('portfolios')
export class PortfoliosReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('portfolios', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('portfolios', id, r.user); }
}
@ApiTags('trades')
@ApiBearerAuth()
@Controller('trades')
export class TradesReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('trades', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('trades', id, r.user); }
}
@ApiTags('audit')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('audit')
export class AuditReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('audit', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('audit', id, r.user); }
}
@ApiTags('users')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('users')
export class UsersReadController {
    constructor(private catalog: CatalogService) { }
    @Get()
    list(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('users', q, r.user); }
    @Get(':id')
    detail(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { return this.catalog.detail('users', id, r.user); }
    @Patch(':id')
    patch(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Body()
    b: UserPatchDto,
    @Req()
    r: Request) { return this.catalog.patchUser(id, b, r.user, r.id); }
}
@ApiTags('Quotes')
@ApiBearerAuth()
@Controller()
export class QuotesController {
    constructor(private catalog: CatalogService) { }
    @Get('quotes/latest')
    latest(
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('latest', q, r.user); }
    @Get('instruments/:id/quotes/latest')
    async one(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    r: Request) { const result = await this.catalog.list('latest', new QueryDto(), r.user, id); return { data: result.data[0] ?? null }; }
    @Get('instruments/:id/quotes/history')
    history(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Query()
    q: QueryDto,
    @Req()
    r: Request) { return this.catalog.list('history', q, r.user, id); }
}
export const catalogControllers = [MarketsReadController, InstrumentsReadController, CounterpartiesReadController, PortfoliosReadController, TradesReadController, AuditReadController, UsersReadController, QuotesController];
