# Financial domain and educational assumptions

Emerging Markets Rates concerns local interest-rate instruments in developing economies. Mexico (MXN) is initially active. Brazil/BRL, Colombia/COP and Chile/CLP exist as inactive configuration records. No currency conversion or cross-currency total exists.

Interest rates are percentages: 7.250000 means 7.25%. A basis point is 0.01 percentage points; `(newRate-oldRate)*100` gives basis points. All monetary and precise rate API fields are strings; dates use UTC.

CETES are short-term Mexican government discount securities. We use price `100/(1+yield/100*days/360)`. Government bonds represent coupon-bearing debt, but our price is only `100-4*(yield-7.25)`; this deliberately simplified relationship omits coupons and accrued interest. Cash notional means face amount; value is signed notional times price/100. BUY executes ask, SELL executes bid.

Interest rate swaps exchange fixed and floating interest. PAY_FIXED executes ask and RECEIVE_FIXED executes bid under the simulated rate quote convention. Receive-fixed estimated value is `notional*(fixed-current)/100*remainingYears`; pay-fixed reverses its sign. Remaining years use ACT/365 and are floored at zero. No discount curves or cashflow engine exists.

Futures are standardized future obligations (quoted here as price `100-rate`), forwards are bespoke future rate agreements (RATE_PERCENT), and options are rights to transact (toy premium per 100 `1+rate/100`). These three types are quotation/catalog only and cannot be executed. Option metadata includes illustrative strike, expiration and CALL type.

Bid is the buyer's offered quote and ask the seller's requested quote. Synthetic spreads are 0.02 in the declared quotation units. A portfolio is a single-currency collection owned by a user. Counterparties are fictional trading partners. A trade moves only PENDING → CONFIRMED or PENDING → CANCELLED; no settlement/accounting engine exists. Settlement date is same-day educational metadata.

Positions sum confirmed notional by portfolio, instrument and side. Weighted execution values are weighted by notional. Opposing sides remain separate; no FIFO, netting or realized P&L is computed. Unrealized P&L for cash is signed notional times `(currentPrice-weightedPrice)/100`; swap unrealized P&L equals estimated swap value. Matured positions become CLOSED, retain their trade history, and show zero current valuation/P&L/sensitivity, without implying realized settlement. This is a display convention.

Exposure is gross notional; signed notional treats BUY/RECEIVE_FIXED positive and SELL/PAY_FIXED negative. Cash short market value is negative. Simplified +1 bp sensitivity: receive-fixed swap `-notional*0.0001*years`, opposite for pay-fixed; CETES `-signedNotional*0.0001*years/(1+yield/100*years)^2`; bonds `-signedNotional*0.0004`. CETES sensitivity approximates the 360-day price convention with ACT/365 remaining years. These are teaching indicators, not professional DV01, VaR or investment guidance.

| English | Español |
|---|---|
| Interest rate | Tasa de interés |
| Basis point | Punto base |
| Notional | Monto nocional; base de cálculo |
| Maturity | Vencimiento |
| Government bond | Bono gubernamental |
| Interest rate swap | Intercambio de tasas de interés |
| Futures / forwards | Futuros / contratos a plazo |
| Option | Opción; derecho sin obligación |
| Bid / ask | Postura de compra / venta |
| Portfolio | Portafolio |
| Counterparty | Contraparte |
| Position | Posición agregada |
| Exposure | Exposición |
| Unrealized P&L | Ganancia o pérdida no realizada |
| Rate sensitivity | Sensibilidad a movimientos de tasa |
