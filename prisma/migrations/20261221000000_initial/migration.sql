-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."Role" AS ENUM ('ADMIN', 'TRADER', 'ANALYST');

-- CreateEnum
CREATE TYPE "public"."InstrumentType" AS ENUM ('CETES', 'GOVERNMENT_BOND', 'INTEREST_RATE_SWAP', 'RATE_FUTURE', 'RATE_FORWARD', 'RATE_OPTION');

-- CreateEnum
CREATE TYPE "public"."Side" AS ENUM ('BUY', 'SELL', 'PAY_FIXED', 'RECEIVE_FIXED');

-- CreateEnum
CREATE TYPE "public"."TradeStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."QuoteType" AS ENUM ('PRICE_PER_100', 'RATE_PERCENT', 'PREMIUM_PER_100');

-- CreateEnum
CREATE TYPE "public"."CounterpartyType" AS ENUM ('BANK', 'ASSET_MANAGER', 'CORPORATE', 'BROKER', 'GOVERNMENT_ENTITY');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "role" "public"."Role" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RefreshSession" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenDigest" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "lastUsedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Market" (
    "id" UUID NOT NULL,
    "countryCode" TEXT NOT NULL,
    "countryName" TEXT NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "marketName" TEXT NOT NULL,
    "referenceRateName" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Market_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Instrument" (
    "id" UUID NOT NULL,
    "marketId" UUID NOT NULL,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "instrumentType" "public"."InstrumentType" NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "referenceRateName" TEXT,
    "issueDate" TIMESTAMPTZ(3) NOT NULL,
    "maturityDate" TIMESTAMPTZ(3) NOT NULL,
    "fixedCouponRate" DECIMAL(12,6),
    "tenor" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "isTradable" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Instrument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Quote" (
    "id" UUID NOT NULL,
    "instrumentId" UUID NOT NULL,
    "quotedAt" TIMESTAMPTZ(3) NOT NULL,
    "quoteType" "public"."QuoteType" NOT NULL,
    "bid" DECIMAL(20,6) NOT NULL,
    "ask" DECIMAL(20,6) NOT NULL,
    "mid" DECIMAL(20,6) NOT NULL,
    "yieldPercent" DECIMAL(12,6),
    "source" TEXT NOT NULL DEFAULT 'SYNTHETIC',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."LatestQuote" (
    "id" UUID NOT NULL,
    "instrumentId" UUID NOT NULL,
    "quoteId" UUID NOT NULL,
    "changeBps" DECIMAL(12,6),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "LatestQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Counterparty" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "counterpartyType" "public"."CounterpartyType" NOT NULL,
    "riskCategory" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Counterparty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Portfolio" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "baseCurrency" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Portfolio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Trade" (
    "id" UUID NOT NULL,
    "tradeReference" TEXT NOT NULL,
    "portfolioId" UUID NOT NULL,
    "instrumentId" UUID NOT NULL,
    "counterpartyId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "clientRequestId" TEXT NOT NULL,
    "side" "public"."Side" NOT NULL,
    "status" "public"."TradeStatus" NOT NULL DEFAULT 'PENDING',
    "currencyCode" TEXT NOT NULL,
    "notional" DECIMAL(24,2) NOT NULL,
    "executionPrice" DECIMAL(20,6),
    "executionRate" DECIMAL(12,6),
    "executedQuoteId" UUID NOT NULL,
    "tradeDate" TIMESTAMPTZ(3) NOT NULL,
    "settlementDate" TIMESTAMPTZ(3) NOT NULL,
    "confirmedAt" TIMESTAMPTZ(3),
    "cancelledAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Trade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AuditLog" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "correlationId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshSession_tokenDigest_key" ON "public"."RefreshSession"("tokenDigest");

-- CreateIndex
CREATE INDEX "RefreshSession_userId_expiresAt_idx" ON "public"."RefreshSession"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Market_countryCode_key" ON "public"."Market"("countryCode");

-- CreateIndex
CREATE UNIQUE INDEX "Instrument_symbol_key" ON "public"."Instrument"("symbol");

-- CreateIndex
CREATE INDEX "Instrument_marketId_instrumentType_isActive_idx" ON "public"."Instrument"("marketId", "instrumentType", "isActive");

-- CreateIndex
CREATE INDEX "Instrument_maturityDate_idx" ON "public"."Instrument"("maturityDate");

-- CreateIndex
CREATE UNIQUE INDEX "Quote_instrumentId_quotedAt_key" ON "public"."Quote"("instrumentId", "quotedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LatestQuote_instrumentId_key" ON "public"."LatestQuote"("instrumentId");

-- CreateIndex
CREATE UNIQUE INDEX "LatestQuote_quoteId_key" ON "public"."LatestQuote"("quoteId");

-- CreateIndex
CREATE UNIQUE INDEX "Counterparty_code_key" ON "public"."Counterparty"("code");

-- CreateIndex
CREATE INDEX "Counterparty_countryCode_counterpartyType_idx" ON "public"."Counterparty"("countryCode", "counterpartyType");

-- CreateIndex
CREATE UNIQUE INDEX "Portfolio_code_key" ON "public"."Portfolio"("code");

-- CreateIndex
CREATE INDEX "Portfolio_ownerId_idx" ON "public"."Portfolio"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_tradeReference_key" ON "public"."Trade"("tradeReference");

-- CreateIndex
CREATE INDEX "Trade_portfolioId_tradeDate_idx" ON "public"."Trade"("portfolioId", "tradeDate");

-- CreateIndex
CREATE INDEX "Trade_instrumentId_tradeDate_idx" ON "public"."Trade"("instrumentId", "tradeDate");

-- CreateIndex
CREATE INDEX "Trade_status_tradeDate_idx" ON "public"."Trade"("status", "tradeDate");

-- CreateIndex
CREATE INDEX "Trade_counterpartyId_tradeDate_idx" ON "public"."Trade"("counterpartyId", "tradeDate");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_createdById_clientRequestId_key" ON "public"."Trade"("createdById", "clientRequestId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "public"."AuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "public"."AuditLog"("actorId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."RefreshSession" ADD CONSTRAINT "RefreshSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Instrument" ADD CONSTRAINT "Instrument_marketId_fkey" FOREIGN KEY ("marketId") REFERENCES "public"."Market"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Quote" ADD CONSTRAINT "Quote_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "public"."Instrument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."LatestQuote" ADD CONSTRAINT "LatestQuote_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "public"."Instrument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."LatestQuote" ADD CONSTRAINT "LatestQuote_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "public"."Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Portfolio" ADD CONSTRAINT "Portfolio_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Trade" ADD CONSTRAINT "Trade_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "public"."Portfolio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Trade" ADD CONSTRAINT "Trade_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "public"."Instrument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Trade" ADD CONSTRAINT "Trade_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "public"."Counterparty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Trade" ADD CONSTRAINT "Trade_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Trade" ADD CONSTRAINT "Trade_executedQuoteId_fkey" FOREIGN KEY ("executedQuoteId") REFERENCES "public"."Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Instrument" ADD CONSTRAINT "maturity_after_issue" CHECK ("maturityDate">"issueDate");
ALTER TABLE "Quote" ADD CONSTRAINT "ordered_quote" CHECK (bid<=mid AND mid<=ask), ADD CONSTRAINT "synthetic_source" CHECK (source LIKE 'SYNTHETIC%');
ALTER TABLE "Trade" ADD CONSTRAINT "positive_notional" CHECK (notional>0), ADD CONSTRAINT "execution_units" CHECK ((side IN ('BUY','SELL') AND "executionPrice" IS NOT NULL AND "executionRate" IS NULL) OR (side IN ('PAY_FIXED','RECEIVE_FIXED') AND "executionRate" IS NOT NULL AND "executionPrice" IS NULL));
CREATE FUNCTION protect_quote() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Historical quotes are immutable'; END $$;
CREATE TRIGGER immutable_quote BEFORE UPDATE OR DELETE ON "Quote" FOR EACH ROW EXECUTE FUNCTION protect_quote();
CREATE FUNCTION validate_latest() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM "Quote" q WHERE q.id=NEW."quoteId" AND q."instrumentId"=NEW."instrumentId") THEN RAISE EXCEPTION 'Latest quote instrument mismatch'; END IF;
 IF EXISTS (SELECT 1 FROM "Quote" q JOIN "Quote" n ON n.id=NEW."quoteId" WHERE q."instrumentId"=NEW."instrumentId" AND q."quotedAt">n."quotedAt") THEN RAISE EXCEPTION 'Latest quote must be newest'; END IF; RETURN NEW; END $$;
CREATE TRIGGER latest_consistency BEFORE INSERT OR UPDATE ON "LatestQuote" FOR EACH ROW EXECUTE FUNCTION validate_latest();
CREATE VIEW "PositionView" AS
WITH grouped AS (
 SELECT t."portfolioId", t."instrumentId",t.side,t."currencyCode",sum(t.notional) AS "totalNotional",
 sum(t.notional*t."executionPrice")/sum(t.notional) AS "weightedAverageExecutionPrice",
 sum(t.notional*t."executionRate")/sum(t.notional) AS "weightedAverageExecutionRate"
 FROM "Trade" t WHERE t.status='CONFIRMED' GROUP BY t."portfolioId",t."instrumentId",t.side,t."currencyCode"
), valued AS (
 SELECT g.*,p."ownerId",i."instrumentType",i.symbol,i."marketId",i."maturityDate",
 concat(g."portfolioId",':',g."instrumentId",':',g.side) AS id,
 CASE WHEN i."maturityDate"<=now() THEN 'CLOSED' ELSE 'OPEN' END AS status,
 CASE WHEN i."instrumentType"='INTEREST_RATE_SWAP' THEN NULL ELSE q.mid END AS "currentMarketPrice",
 CASE WHEN i."instrumentType"='INTEREST_RATE_SWAP' THEN q.mid ELSE q."yieldPercent" END AS "currentMarketRate",
 greatest(0,extract(epoch FROM (i."maturityDate"-now()))/31536000)::numeric AS years,
 CASE WHEN g.side IN ('BUY','RECEIVE_FIXED') THEN 1 ELSE -1 END AS sign
 FROM grouped g JOIN "Portfolio" p ON p.id=g."portfolioId" JOIN "Instrument" i ON i.id=g."instrumentId" LEFT JOIN "LatestQuote" l ON l."instrumentId"=i.id LEFT JOIN "Quote" q ON q.id=l."quoteId"
)
SELECT id,"portfolioId","instrumentId",side,"currencyCode","totalNotional","weightedAverageExecutionPrice","weightedAverageExecutionRate","currentMarketPrice","currentMarketRate",status,"ownerId","instrumentType",symbol,"marketId",
 CASE WHEN status='CLOSED' THEN 0 WHEN "instrumentType"='INTEREST_RATE_SWAP' THEN "totalNotional"*("weightedAverageExecutionRate"-"currentMarketRate")/100*years*sign ELSE "totalNotional"*"currentMarketPrice"/100*sign END AS "estimatedMarketValue",
 CASE WHEN status='CLOSED' THEN 0 WHEN "instrumentType"='INTEREST_RATE_SWAP' THEN "totalNotional"*("weightedAverageExecutionRate"-"currentMarketRate")/100*years*sign ELSE "totalNotional"*("currentMarketPrice"-"weightedAverageExecutionPrice")/100*sign END AS "unrealizedPnl",
 CASE WHEN status='CLOSED' THEN 0 WHEN "instrumentType"='INTEREST_RATE_SWAP' THEN -"totalNotional"*0.0001*years*sign WHEN "instrumentType"='CETES' THEN -"totalNotional"*0.0001*years/power(1+"currentMarketRate"/100*years,2)*sign ELSE -"totalNotional"*0.0004*sign END AS "estimatedRateSensitivity"
FROM valued;
