import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, RefreshCw, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CURRENCIES, DEFAULT_RATES_MAP } from '../../data/currencies';
import { apiUrl } from '../../utils/api';
import { GlassButton } from '../glass/GlassButton';

const RATES_STORAGE_KEY = 'translate_bee_rates_v1';

interface StoredRates {
  rates: Record<string, number>;
  updatedAt: string;
  source: 'live' | 'bundled';
}

function loadCachedRates(): StoredRates {
  try {
    const raw = localStorage.getItem(RATES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredRates;
      if (parsed && parsed.rates && typeof parsed.rates.USD === 'number') {
        return parsed;
      }
    }
  } catch {
    // Use bundled defaults
  }
  return {
    rates: DEFAULT_RATES_MAP,
    updatedAt: 'Bundled offline baseline',
    source: 'bundled',
  };
}

const QUICK_AMOUNTS = [10, 25, 50, 100, 500];
const TIP_OPTIONS = [0, 10, 15, 18, 20];

export const CurrencyScreen: React.FC = () => {
  const { preferences, effectiveOffline, showToast } = useApp();

  const [stored, setStored] = useState<StoredRates>(loadCachedRates);
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('JPY');
  const [amountInput, setAmountInput] = useState('100');
  const [tipPercent, setTipPercent] = useState(0);
  const [splitCount, setSplitCount] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshRates = useCallback(
    async (silent = false) => {
      if (effectiveOffline) {
        if (!silent) showToast('Offline Mode — using saved exchange rates');
        return;
      }
      setIsRefreshing(true);
      try {
        const res = await fetch(apiUrl('/api/rates'));
        if (!res.ok) throw new Error('Rates unavailable');
        const data = (await res.json()) as {
          rates?: Record<string, number>;
          updatedAt?: string;
        };
        if (data.rates) {
          const next: StoredRates = {
            rates: { ...DEFAULT_RATES_MAP, ...data.rates },
            updatedAt: data.updatedAt || new Date().toLocaleString(),
            source: 'live',
          };
          setStored(next);
          localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(next));
          if (!silent) showToast('Exchange rates updated and cached for offline use');
        }
      } catch {
        if (!silent) showToast('Could not reach live rates — using cached offline rates');
      } finally {
        setIsRefreshing(false);
      }
    },
    [effectiveOffline, showToast]
  );

  useEffect(() => {
    if (!effectiveOffline && stored.source === 'bundled') {
      void refreshRates(true);
    }
  }, [effectiveOffline, stored.source, refreshRates]);

  const fromCurrency = CURRENCIES.find((c) => c.code === fromCode) || CURRENCIES[0];
  const toCurrency = CURRENCIES.find((c) => c.code === toCode) || CURRENCIES[2];

  const numericAmount = useMemo(() => {
    const parsed = Number.parseFloat(amountInput);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }, [amountInput]);

  const unitRate = useMemo(() => {
    const rFrom = stored.rates[fromCode] || 1;
    const rTo = stored.rates[toCode] || 1;
    return rTo / rFrom;
  }, [stored.rates, fromCode, toCode]);

  const convertedTotal = numericAmount * unitRate;
  const totalWithTipSource = numericAmount * (1 + tipPercent / 100);
  const totalWithTipTarget = convertedTotal * (1 + tipPercent / 100);
  const perPersonTarget = totalWithTipTarget / Math.max(1, splitCount);

  const formatMoney = (value: number, code: string) => {
    const decimals = ['JPY', 'KRW'].includes(code) ? 0 : 2;
    return new Intl.NumberFormat(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  };

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const quickTableRows = [1, 5, 10, 20, 50, 100];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
      {/* Main Converter Card */}
      <section className="solid-card rounded-[28px] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Currency Converter
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {stored.source === 'live' ? 'Cached live mid-market rates' : 'Offline baseline rates'} ·{' '}
              {stored.updatedAt}
            </p>
          </div>
          <GlassButton
            variant="solid-muted"
            reduceMotion={preferences.reduceMotion}
            onClick={() => void refreshRates(false)}
            disabled={isRefreshing}
            className="px-4 self-start"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Updating...' : 'Refresh Rates'}</span>
          </GlassButton>
        </div>

        {/* Amount Input & From/To Selectors */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
            <div>
              <label htmlFor="curr-from" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                From Currency
              </label>
              <select
                id="curr-from"
                value={fromCode}
                onChange={(e) => setFromCode(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-2xl solid-muted text-sm font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)] cursor-pointer"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol}) — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center">
              <GlassButton
                variant="solid-muted"
                size="icon"
                reduceMotion={preferences.reduceMotion}
                onClick={handleSwap}
                aria-label="Swap currencies"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </GlassButton>
            </div>

            <div>
              <label htmlFor="curr-to" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                To Currency
              </label>
              <select
                id="curr-to"
                value={toCode}
                onChange={(e) => setToCode(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-2xl solid-muted text-sm font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)] cursor-pointer"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol}) — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Numeric Entry */}
          <div className="rounded-[24px] solid-muted border border-[var(--border-hairline)] p-5 space-y-3">
            <label htmlFor="curr-amount" className="block text-xs font-medium text-[var(--text-muted)]">
              Amount in {fromCurrency.name}
            </label>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[var(--text-secondary)]">
                {fromCurrency.symbol}
              </span>
              <input
                id="curr-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full bg-transparent text-3xl sm:text-4xl font-bold font-mono-num text-[var(--text-primary)] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountInput(String(preset))}
                  className="min-h-[40px] px-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-mono-num font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  {fromCurrency.symbol}
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Result Display */}
          <div className="rounded-[24px] bg-[var(--accent-soft)]/55 border border-[var(--accent-primary)]/35 p-6 space-y-2">
            <div className="text-xs font-semibold text-[var(--accent-soft-text)]">
              Converted Amount · {toCurrency.name}
            </div>
            <div className="text-4xl sm:text-5xl font-extrabold font-mono-num tracking-tight text-[var(--text-primary)]">
              {toCurrency.symbol}
              {formatMoney(convertedTotal, toCode)}{' '}
              <span className="text-xl font-semibold text-[var(--text-secondary)]">{toCode}</span>
            </div>
            <p className="text-xs font-mono-num text-[var(--text-secondary)] pt-1">
              1 {fromCode} = {unitRate.toFixed(unitRate >= 10 ? 2 : 4)} {toCode} · 1 {toCode} ={' '}
              {(1 / unitRate).toFixed(1 / unitRate >= 10 ? 2 : 4)} {fromCode}
            </p>
          </div>
        </div>

        {/* Built-In Travel Tip & Split Calculator */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Tip & Bill Split Helper
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Dining & group travel math
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Tip Percentage</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {TIP_OPTIONS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setTipPercent(pct)}
                    className={`min-h-[44px] min-w-[48px] px-3 rounded-full text-xs font-mono-num font-semibold cursor-pointer transition-colors ${
                      tipPercent === pct
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'solid-muted text-[var(--text-primary)]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Split Between ({splitCount})</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSplitCount((n) => Math.max(1, n - 1))}
                  className="min-h-[44px] min-w-[48px] rounded-full solid-muted text-base font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  −
                </button>
                <span className="min-w-[40px] text-center font-mono-num font-bold text-base text-[var(--text-primary)]">
                  {splitCount}
                </span>
                <button
                  type="button"
                  onClick={() => setSplitCount((n) => Math.min(12, n + 1))}
                  className="min-h-[44px] min-w-[48px] rounded-full solid-muted text-base font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl solid-muted p-4">
              <div className="text-xs text-[var(--text-muted)]">Total with {tipPercent}% tip</div>
              <div className="text-lg font-bold font-mono-num text-[var(--text-primary)] mt-1">
                {toCurrency.symbol}
                {formatMoney(totalWithTipTarget, toCode)}
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                {fromCurrency.symbol}
                {formatMoney(totalWithTipSource, fromCode)} {fromCode}
              </div>
            </div>
            <div className="rounded-2xl solid-muted p-4">
              <div className="text-xs text-[var(--text-muted)]">Per person ({splitCount})</div>
              <div className="text-lg font-bold font-mono-num text-[var(--text-primary)] mt-1">
                {toCurrency.symbol}
                {formatMoney(perPersonTarget, toCode)}
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5">
                {fromCurrency.symbol}
                {formatMoney(totalWithTipSource / Math.max(1, splitCount), fromCode)} {fromCode}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Cheat-Sheet Reference Table */}
      <aside className="solid-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Quick Market Cheat-Sheet
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Instant {fromCode} to {toCode} reference
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {quickTableRows.map((val) => (
            <div key={val} className="py-3 flex items-center justify-between text-sm">
              <span className="font-mono-num font-semibold text-[var(--text-secondary)]">
                {fromCurrency.symbol}
                {val} {fromCode}
              </span>
              <span className="font-mono-num font-bold text-[var(--text-primary)]">
                {toCurrency.symbol}
                {formatMoney(val * unitRate, toCode)} {toCode}
              </span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
