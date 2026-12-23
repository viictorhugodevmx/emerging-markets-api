import { config } from '../src/config';
import { bps, quoteValues, swapValue } from '../src/common/finance';
import { assertPending, validSide } from '../src/modules/trades/trades.service';
import { ownership } from '../src/common/http';
import { hashPassword, verifyPassword } from '../src/common/security';
describe('financial conventions and policies', () => {
    test('production-like environments disable simulation',()=>{const original=process.env.NODE_ENV;const simulation=process.env.SIMULATION_ENABLED;try{process.env.NODE_ENV='production';process.env.SIMULATION_ENABLED='true';expect(config().simulation).toBe(false);}finally{if(original===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=original;if(simulation===undefined)delete process.env.SIMULATION_ENABLED;else process.env.SIMULATION_ENABLED=simulation;}});
    test('basis points use percentage points', () => expect(bps('7.30', '7.25').toString()).toBe('5'));
    test('discount price and spread are exact', () => { const q = quoteValues('CETES', '10', 360); expect(q.mid).toBe('90.909091'); expect(q.bid).toBe('90.899091'); expect(q.ask).toBe('90.919091'); });
    test('receive and pay fixed have opposite signs', () => { expect(swapValue('1000000', '8', '7', '2', 'RECEIVE_FIXED').toString()).toBe('20000'); expect(swapValue('1000000', '8', '7', '2', 'PAY_FIXED').toString()).toBe('-20000'); });
    test.each([['CETES', 'BUY', true], ['CETES', 'PAY_FIXED', false], ['INTEREST_RATE_SWAP', 'RECEIVE_FIXED', true], ['RATE_OPTION', 'BUY', false], ['RATE_FORWARD', 'BUY', false]])('side policy %s %s', (t, s, expected) => expect(validSide(t, s)).toBe(expected));
    test('trader ownership and analyst read scope', () => { expect(() => ownership({ id: 'a', role: 'TRADER' }, 'b')).toThrow(); expect(() => ownership({ id: 'a', role: 'ADMIN' }, 'b')).not.toThrow(); expect(() => ownership({ id: 'a', role: 'ANALYST' }, 'b')).not.toThrow(); });
    test('terminal trade transitions are forbidden', () => { expect(() => assertPending('PENDING')).not.toThrow(); expect(() => assertPending('CONFIRMED')).toThrow(); expect(() => assertPending('CANCELLED')).toThrow(); });
    test('salted password hashing', async () => { const hash = await hashPassword('synthetic-test'); expect(hash).not.toContain('synthetic-test'); expect(await verifyPassword('synthetic-test', hash)).toBe(true); expect(await verifyPassword('bad', hash)).toBe(false); });
});
