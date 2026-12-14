const happyCode = '001039336500'
export const defaultOfferCode = happyCode

const offers = new Map([
  ['001039337142', 'Zohari'],
  [happyCode, 'Happy'],
])

export const offerCodes = [...offers.keys()]
export const offerLabel = code => `${code} - ${offers.get(code)}`
export const msisdnPattern = /^\d{1,15}$/
