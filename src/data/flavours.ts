import { SITE } from '../config/site';

export const FRONT_IMG = '/packs/front.png';
export const BACK_IMG = '/packs/back.png';

export interface NutritionRow {
  label: string;
  value: string;
  indent?: boolean;
}

export interface FlavourClaim {
  icon: 'leaf' | 'bolt' | 'muscle' | 'no-preservatives';
  label: string;
}

export interface Flavour {
  id: string;
  name: string;
  shortLines: string[];
  index: string;
  color: string;
  cardColor: string;
  glow: string;
  image: string;
  backImage: string;
  tint: string;
  nutritionFacts: NutritionRow[];
  ingredients: string;
  contains: string;
  mayContain: string;
  claims: FlavourClaim[];
  storage: string;
}

// TODO: Update nutritionFacts, ingredients, contains, and mayContain per flavour
// once final packaging specs for each SKU are supplied.
// Currently every flavour uses the Salted Caramel pack values below.
const SALTED_CARAMEL_NUTRITION: NutritionRow[] = [
  { label: 'Energy', value: '210 kcal' },
  { label: 'Protein', value: '12 g' },
  { label: 'Carbohydrate', value: '18 g' },
  { label: 'Total Sugars', value: '2 g', indent: true },
  { label: 'Added Sugars', value: '0 g', indent: true },
  { label: 'Total Fat', value: '8 g' },
  { label: 'Saturated Fat', value: '1.5 g', indent: true },
  { label: 'Trans Fat', value: '0 g', indent: true },
  { label: 'Dietary Fibre', value: '3 g' },
  { label: 'Sodium', value: '120 mg' },
];

const SALTED_CARAMEL_CLAIMS: FlavourClaim[] = [
  { icon: 'leaf', label: 'PLANT PROTEIN POWER' },
  { icon: 'bolt', label: 'SUSTAINED ENERGY' },
  { icon: 'muscle', label: 'MUSCLE SUPPORT' },
  { icon: 'no-preservatives', label: 'NO ADDED PRESERVATIVES' },
];

const SHARED_PACK_DETAILS = {
  nutritionFacts: SALTED_CARAMEL_NUTRITION,
  ingredients:
    'Protein Blend (Pea Protein, Brown Rice Protein), Oats, Dates, Almonds, Cashews, Salted Caramel Flavour, Natural Flavour, Cocoa Solids, Sunflower Lecithin.',
  contains: 'Tree Nuts (Almond, Cashew).',
  mayContain: 'May contain traces of Peanuts, Soy and Milk.',
  claims: SALTED_CARAMEL_CLAIMS,
  storage: 'Store in a cool, dry place, away from direct sunlight.',
};

export const FLAVOURS: Flavour[] = [
  {
    id: 'peanut-cocoa',
    name: 'PEANUT COCOA',
    shortLines: ['PEANUT', 'COCOA'],
    index: '01',
    color: '#C49A6C',
    cardColor: '#C69E7C',
    glow: 'rgba(196, 154, 108, 0.56)',
    image: FRONT_IMG,
    backImage: BACK_IMG,
    tint: 'hue-rotate(-15deg) saturate(0.7) brightness(0.8)',
    ...SHARED_PACK_DETAILS,
  },
  {
    id: 'berry-oat',
    name: 'BERRY OAT',
    shortLines: ['BERRY', 'OAT'],
    index: '02',
    color: '#B5A1D4',
    cardColor: '#BCAAD3',
    glow: 'rgba(185, 166, 224, 0.56)',
    image: FRONT_IMG,
    backImage: BACK_IMG,
    tint: 'hue-rotate(215deg) saturate(0.9)',
    ...SHARED_PACK_DETAILS,
  },
  {
    id: 'salted-caramel',
    name: 'SALTED CARAMEL',
    shortLines: ['SALTED', 'CARAMEL'],
    index: '03',
    color: '#DFB66E',
    cardColor: '#E6C286',
    glow: 'rgba(224, 182, 90, 0.58)',
    image: FRONT_IMG,
    backImage: BACK_IMG,
    tint: 'none',
    ...SHARED_PACK_DETAILS,
  },
  {
    id: 'mint-chip',
    name: 'MINT CHIP',
    shortLines: ['MINT', 'CHIP'],
    index: '04',
    color: '#9FD8C0',
    cardColor: '#BAD7CB',
    glow: 'rgba(159, 216, 192, 0.56)',
    image: FRONT_IMG,
    backImage: BACK_IMG,
    tint: 'hue-rotate(105deg) saturate(0.9)',
    ...SHARED_PACK_DETAILS,
  },
  {
    id: 'strawberry',
    name: 'STRAWBERRY',
    shortLines: ['STRAWBERRY'],
    index: '05',
    color: '#F2A3B5',
    cardColor: '#F5CDD1',
    glow: 'rgba(242, 163, 181, 0.56)',
    image: FRONT_IMG,
    backImage: BACK_IMG,
    tint: 'hue-rotate(300deg) saturate(0.9)',
    ...SHARED_PACK_DETAILS,
  },
];

export const THEME = {
  cream: '#FDF8F5',
  dark: '#090A0F',
  ink: '#111111',
  mint: '#9AB8B2',
  neutralGlow: 'rgba(154, 184, 178, 0.34)',
  insideStart: '#DEB66B',
  insideMid: '#9E7F4C',
  insideEnd: '#826640',
};

export interface InsideStepData {
  index: string;
  headline: [string, string];
  caption: [string, string];
  icon: 'leaf' | 'cluster' | 'heart' | 'bolt';
}

export const INSIDE_STEPS: InsideStepData[] = [
  {
    index: '01',
    headline: ['REAL FOOD,', 'FIRST'],
    caption: ['OATS, NUTS, FRUIT.', "NOTHING YOU CAN'T SAY."],
    icon: 'leaf',
  },
  {
    index: '02',
    headline: ['PRESSED,', 'NOT BAKED'],
    caption: ['REAL INGREDIENTS.', 'CLEAN ENERGY.'],
    icon: 'cluster',
  },
  {
    index: '03',
    headline: ['12G PLANT', 'PROTEIN'],
    caption: ['PEA & BROWN RICE.', 'COMPLETE AMINOS.'],
    icon: 'heart',
  },
  {
    index: '04',
    headline: ['NO ADDED', 'PRESERVATIVES'],
    caption: ['ZERO REFINED SUGAR.', 'PURE FUEL.'],
    icon: 'bolt',
  },
];

export const SINGLE_BAR_PRICE = SITE.product.mrpPerBag;
export const BUNDLE_3PACK_PRICE = SITE.bundle.price;
export const BUNDLE_SAVINGS = SITE.bundle.saving;
