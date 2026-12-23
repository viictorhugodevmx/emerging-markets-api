import { Type } from 'class-transformer';
import { IsEmail, IsString, MinLength, MaxLength, IsUUID, IsEnum, Matches, IsOptional, IsInt, Min, Max, IsIn, IsISO8601 } from 'class-validator';
import { Side, Role } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class LoginDto {
    @ApiProperty()
    @IsEmail()
    @MaxLength(254)
    email!: string;
    @ApiProperty()
    @IsString()
    @MinLength(1)
    @MaxLength(128)
    password!: string;
}
export class TradeDto {
    @ApiProperty()
    @IsUUID()
    portfolioId!: string;
    @ApiProperty()
    @IsUUID()
    instrumentId!: string;
    @ApiProperty()
    @IsUUID()
    counterpartyId!: string;
    @ApiProperty({ enum: Side })
    @IsEnum(Side)
    side!: Side;
    @ApiProperty({ example: '1000000.00' })
    @Matches(/^(?!0+(?:\.0{1,2})?$)\d{1,18}(?:\.\d{1,2})?$/)
    notional!: string;
    @ApiProperty()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    clientRequestId!: string;
}
export class UserPatchDto {
    @ApiPropertyOptional({ enum: Role })
    @ApiPropertyOptional()
    @IsOptional()
    @IsEnum(Role)
    role?: Role;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn([true, false])
    isActive?: boolean;
}
export class QueryDto {
    @ApiPropertyOptional()
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(1000000)
    page = 1;
    @ApiPropertyOptional()
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(500)
    pageSize = 25;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['asc', 'desc'])
    sortOrder: 'asc' | 'desc' = 'desc';
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    sortBy?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    marketId?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    portfolioId?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    instrumentId?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    counterpartyId?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    actorId?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['MXN', 'BRL', 'COP', 'CLP'])
    currencyCode?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['MX', 'BR', 'CO', 'CL'])
    countryCode?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['CETES', 'GOVERNMENT_BOND', 'INTEREST_RATE_SWAP', 'RATE_FUTURE', 'RATE_FORWARD', 'RATE_OPTION'])
    instrumentType?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['BANK', 'ASSET_MANAGER', 'CORPORATE', 'BROKER', 'GOVERNMENT_ENTITY'])
    counterpartyType?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['LOW', 'MEDIUM', 'HIGH'])
    riskCategory?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['true', 'false'])
    isActive?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['true', 'false'])
    isTradable?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsIn(['PENDING', 'CONFIRMED', 'CANCELLED', 'OPEN', 'CLOSED'])
    status?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsEnum(Side)
    side?: Side;
    @ApiPropertyOptional()
    @IsOptional()
    @IsISO8601()
    from?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsISO8601()
    to?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsISO8601()
    dateFrom?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsISO8601()
    dateTo?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsISO8601()
    maturityFrom?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsISO8601()
    maturityTo?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(100)
    action?: string;
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(100)
    entityType?: string;
}
