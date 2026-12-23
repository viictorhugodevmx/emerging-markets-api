import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Database } from './database/database.service';
import { AccessGuard, Public } from './common/http';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { catalogControllers } from './modules/catalog/catalog.controller';
import { CatalogService } from './modules/catalog/catalog.service';
import { TradesController } from './modules/trades/trades.controller';
import { TradesService } from './modules/trades/trades.service';
import { AnalyticsController } from './modules/analytics/analytics.controller';
import { AnalyticsService } from './modules/analytics/analytics.service';
import { MarketGateway, Simulator, SimulatorController } from './modules/simulator/simulator';
@Controller('health')
class HealthController {
    constructor(private db: Database) { }
    @Public()
    @Get()
    live() { return { data: { status: 'ok', synthetic: true } }; }
    @Public()
    @Get('ready')
    async ready() { try {
        await this.db.$queryRaw `SELECT 1`;
        return { data: { status: 'ready' } };
    }
    catch {
        throw new ServiceUnavailableException('Database unavailable');
    } }
}
@Module({ imports: [JwtModule.register({})], controllers: [HealthController, AuthController, ...catalogControllers, TradesController, AnalyticsController, SimulatorController], providers: [Database, AuthService, CatalogService, TradesService, AnalyticsService, AccessGuard, { provide: APP_GUARD, useExisting: AccessGuard }, MarketGateway, Simulator] })
export class AppModule {
}
