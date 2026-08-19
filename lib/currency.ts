export type CurrencyCode = 'USD' | 'EUR' | 'IRT'

type Currency = {
  code: CurrencyCode
  label: string
  symbol: string
  /** Toman is written after the amount; $ and € before it. */
  suffix: boolean
  /**
   * Toman amounts run to millions and are never quoted in fractions, so
   * showing decimals would be both noisy and wrong.
   */
  decimals: number
  /** Sensible increment and example for the "price paid" input. */
  step: number
  placeholder: string
}

export const CURRENCIES: Record<CurrencyCode, Currency> = {
  USD: {
    code: 'USD', label: 'US dollar', symbol: '$', suffix: false,
    decimals: 2, step: 0.01, placeholder: '360',
  },
  EUR: {
    code: 'EUR', label: 'Euro', symbol: '€', suffix: false,
    decimals: 2, step: 0.01, placeholder: '360',
  },
  IRT: {
    // Toman is quoted in whole units and packs cost millions, so a cent-level
    // step would make the number input unusable.
    code: 'IRT', label: 'Toman', symbol: 'تومان', suffix: true,
    decimals: 0, step: 10_000, placeholder: '3,600,000',
  },
}

export function getCurrency(code: string | null | undefined): Currency {
  return CURRENCIES[(code as CurrencyCode) ?? 'USD'] ?? CURRENCIES.USD
}

export function formatMoney(n: number, code: string | null | undefined) {
  const c = getCurrency(code)
  const rounded = c.decimals === 0 ? Math.round(n) : Math.round(n * 100) / 100
  const text = rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: c.decimals,
  })
  return c.suffix ? `${text} ${c.symbol}` : `${c.symbol}${text}`
}

/**
 * How wide the formatted amount is, used to step the big stat tiles down a
 * size rather than letting a seven-figure Toman total overflow the card.
 */
export function isLongAmount(formatted: string) {
  return formatted.length > 9
}
