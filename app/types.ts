export type Gender = 'male' | 'female';

export interface DrinkType {
  name: string;
  defaultAbv: number; // default alcohol by volume %
  unit: string;
  defaultAmount: number; // default amount in ml
}

export const DRINK_TYPES: DrinkType[] = [
  { name: 'ビール', defaultAbv: 5, unit: 'ml', defaultAmount: 350 },
  { name: '日本酒', defaultAbv: 15, unit: 'ml', defaultAmount: 180 },
  { name: '焼酎', defaultAbv: 25, unit: 'ml', defaultAmount: 90 },
  { name: 'ワイン', defaultAbv: 12, unit: 'ml', defaultAmount: 150 },
  { name: 'ウイスキー', defaultAbv: 40, unit: 'ml', defaultAmount: 30 },
  { name: 'チューハイ', defaultAbv: 5, unit: 'ml', defaultAmount: 350 },
  { name: 'カクテル', defaultAbv: 8, unit: 'ml', defaultAmount: 200 },
  { name: 'その他', defaultAbv: 5, unit: 'ml', defaultAmount: 350 },
];

export interface CalculationInput {
  gender: Gender;
  weight: number; // kg
  drinkType: string;
  amount: number; // ml
  abv: number; // alcohol by volume %
}

export interface CalculationResult {
  pureAlcohol: number; // grams
  peakBac: number; // blood alcohol concentration
  decompositionTime: number; // hours
  drivingTime: number; // hours until safe to drive
  canDrive: boolean;
}

export function calculate(input: CalculationInput): CalculationResult {
  // Pure alcohol = amount(ml) × ABV(%) / 100 × 0.8 (density of alcohol)
  const pureAlcohol = input.amount * (input.abv / 100) * 0.8;

  // Blood alcohol concentration
  // BAC = pure alcohol / (weight × coefficient)
  // coefficient: male = 0.68, female = 0.55
  const coefficient = input.gender === 'male' ? 0.68 : 0.55;
  const peakBac = pureAlcohol / (input.weight * coefficient * 10); // Convert to %

  // Decomposition time = pure alcohol / (weight × 0.1)
  const decompositionTime = pureAlcohol / (input.weight * 0.1);

  // Safe driving BAC is 0.03% in Japan
  // Time to reach safe driving limit
  const safeBac = 0.03;
  let drivingTime: number;
  let canDrive: boolean;

  if (peakBac <= safeBac) {
    drivingTime = 0;
    canDrive = true;
  } else {
    // Time until BAC drops to safe level
    drivingTime = decompositionTime * ((peakBac - safeBac) / peakBac);
    canDrive = false;
  }

  return {
    pureAlcohol: Math.round(pureAlcohol * 10) / 10,
    peakBac: Math.round(peakBac * 1000) / 1000,
    decompositionTime: Math.round(decompositionTime * 10) / 10,
    drivingTime: Math.round(drivingTime * 10) / 10,
    canDrive,
  };
}
