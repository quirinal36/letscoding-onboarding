export const MOA_CHARACTER = Object.freeze({
  name: '모아',
  romanizedName: 'MOA',
  role: '공원 조립 안내자',
  colors: Object.freeze({
    body: '#fa8679',
    head: '#ffd86a',
    backpack: '#8bd5c5',
    sprout: '#4f9d75',
  }),
  proportions: Object.freeze({ headToHeight: 0.2, backpackToHeight: 0.28 }),
} as const);
