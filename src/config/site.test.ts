import { describe, expect, it } from 'vitest';
import { SITE, formatINR } from './site';
import { FLAVOURS, BUNDLE_3PACK_PRICE, BUNDLE_SAVINGS, SINGLE_BAR_PRICE } from '../data/flavours';

describe('SITE single source of truth', () => {
  it('contains exact STRIDE business & product values', () => {
    expect(SITE.brandName).toBe('STRIDE');
    expect(SITE.tagline).toBe('A SMARTER SNACK FOR A STRONGER YOU');
    expect(SITE.motto).toBe('FUEL • PERFORM • REPEAT');
    expect(SITE.legalName).toBe('Stride Nutrition Pvt. Ltd.');
    expect(SITE.address).toBe('B-12, Green Park Industrial Area, New Delhi – 110016, India');
    expect(SITE.phone).toBe('+91 98765 43210');
    expect(SITE.email).toBe('hello@stride.in');
    expect(SITE.website).toBe('www.stride.in');
    expect(SITE.whatsappNumber).toMatch(/^\d{10,15}$/);
    expect(SITE.fssaiLicense).toBe('');
    expect(SITE.product.mrpPerBag).toBe(120);
    expect(SITE.product.netWeight).toBe('50 g');
    expect(SITE.product.vegetarian).toBe(true);
    expect(SITE.bundle).toEqual({ size: 3, price: 300, saving: 60 });
    expect(SITE.discountCodes).toEqual([{ code: 'FIRST10', percent: 10 }]);
  });

  it('formats INR prices using en-IN locale', () => {
    expect(formatINR(120)).toBe('₹120');
    expect(formatINR(300)).toBe('₹300');
    expect(formatINR(60)).toBe('₹60');
    expect(formatINR(120, 2)).toBe('₹120.00');
    expect(formatINR(1250)).toBe('₹1,250');
  });

  it('links flavour pricing constants and nutrition facts from single source', () => {
    expect(SINGLE_BAR_PRICE).toBe(120);
    expect(BUNDLE_3PACK_PRICE).toBe(300);
    expect(BUNDLE_SAVINGS).toBe(60);
    expect(FLAVOURS).toHaveLength(5);
    for (const flavour of FLAVOURS) {
      expect(flavour.nutritionFacts).toHaveLength(10);
      expect(flavour.claims).toHaveLength(4);
      expect(flavour.ingredients).toContain('Protein Blend');
      expect(flavour.contains).toContain('Tree Nuts');
    }
  });
});
