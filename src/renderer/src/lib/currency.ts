// Static INR-based exchange rates (approximate, updated periodically)
const INR_RATES: Record<string, { symbol: string; code: string; rate: number }> = {
  USD: { symbol: '$',   code: 'USD', rate: 0.012  },
  EUR: { symbol: '€',   code: 'EUR', rate: 0.011  },
  GBP: { symbol: '£',   code: 'GBP', rate: 0.0095 },
  CAD: { symbol: 'CA$', code: 'CAD', rate: 0.016  },
  AUD: { symbol: 'A$',  code: 'AUD', rate: 0.018  },
  JPY: { symbol: '¥',   code: 'JPY', rate: 1.77   },
  SGD: { symbol: 'S$',  code: 'SGD', rate: 0.016  },
  MYR: { symbol: 'RM',  code: 'MYR', rate: 0.056  },
  AED: { symbol: 'AED', code: 'AED', rate: 0.044  },
  SAR: { symbol: 'SAR', code: 'SAR', rate: 0.045  },
  CHF: { symbol: 'Fr',  code: 'CHF', rate: 0.011  },
  NZD: { symbol: 'NZ$', code: 'NZD', rate: 0.020  },
  HKD: { symbol: 'HK$', code: 'HKD', rate: 0.094  },
  KRW: { symbol: '₩',   code: 'KRW', rate: 16.6   },
  BRL: { symbol: 'R$',  code: 'BRL', rate: 0.066  },
  MXN: { symbol: 'MX$', code: 'MXN', rate: 0.24   },
  ZAR: { symbol: 'R',   code: 'ZAR', rate: 0.22   },
  IDR: { symbol: 'Rp',  code: 'IDR', rate: 196    },
  PHP: { symbol: '₱',   code: 'PHP', rate: 0.68   },
  THB: { symbol: '฿',   code: 'THB', rate: 0.42   },
  INR: { symbol: '₹',   code: 'INR', rate: 1      },
}

const REGION_TO_CURRENCY: Record<string, string> = {
  US: 'USD', CA: 'CAD', GB: 'GBP', AU: 'AUD', NZ: 'NZD',
  DE: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', NL: 'EUR',
  AT: 'EUR', BE: 'EUR', PT: 'EUR', IE: 'EUR', FI: 'EUR',
  GR: 'EUR', LU: 'EUR', SK: 'EUR', SI: 'EUR', LT: 'EUR',
  LV: 'EUR', EE: 'EUR', CY: 'EUR', MT: 'EUR',
  JP: 'JPY', SG: 'SGD', HK: 'HKD', KR: 'KRW',
  CH: 'CHF', AE: 'AED', SA: 'SAR', MY: 'MYR',
  BR: 'BRL', MX: 'MXN', ZA: 'ZAR', ID: 'IDR',
  PH: 'PHP', TH: 'THB', IN: 'INR',
}

export interface CurrencyInfo {
  code:   string
  symbol: string
  rate:   number
}

export function detectCurrency(): CurrencyInfo {
  try {
    const locale = navigator.language || 'en-IN'
    const region = locale.split('-')[1]?.toUpperCase() ?? ''
    const code   = REGION_TO_CURRENCY[region] ?? 'USD'
    return INR_RATES[code] ?? INR_RATES['USD']
  } catch {
    return INR_RATES['USD']
  }
}

export function formatPrice(inrAmount: number, currency: CurrencyInfo): string {
  if (currency.code === 'INR') return `₹${inrAmount}`
  const converted = inrAmount * currency.rate
  let display: string
  if (currency.code === 'JPY' || currency.code === 'KRW' || currency.code === 'IDR') {
    display = String(Math.round(converted))
  } else if (converted < 5) {
    display = (Math.round(converted * 10) / 10).toFixed(1)
  } else {
    display = String(Math.round(converted))
  }
  return `${currency.symbol}${display}`
}
