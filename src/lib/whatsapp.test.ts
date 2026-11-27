import { describe, expect, it } from 'vitest';
import {
  MAX_WHATSAPP_MESSAGE_LENGTH,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  generateOrderId,
} from './whatsapp';
import type { CartLine } from './pricing';

describe('WhatsApp message builder', () => {
  it('formats exact plain text order message with INR symbol and customer fields', () => {
    const cart: CartLine[] = [
      { id: 'single-salted-caramel', kind: 'single', flavourId: 'salted-caramel', qty: 2 },
      { id: 'single-mint-chip', kind: 'single', flavourId: 'mint-chip', qty: 1 },
      {
        id: 'bundle-berry-oat+mint-chip+strawberry',
        kind: 'bundle',
        flavourIds: ['berry-oat', 'mint-chip', 'strawberry'],
        qty: 1,
      },
    ];

    const msg = buildWhatsAppOrderMessage(
      cart,
      {
        fullName: 'Aarav Mehta',
        address: '42 Indiranagar, Bengaluru',
        pincode: '560038',
        notes: 'Call at gate',
      },
      'STR-261127-A1B2'
    );

    expect(msg).toBe(
      [
        "Hi STRIDE! I'd like to place an order.",
        'Order ID: STR-261127-A1B2',
        '----------',
        '1) Salted Caramel x2 = ₹240',
        '2) Mint Chip x1 = ₹120',
        '3) 3-Pack (Berry Oat, Mint Chip, Strawberry) x1 = ₹300',
        '----------',
        'Total: ₹660 (delivery charges extra, confirmed on chat)',
        '----------',
        'Name: Aarav Mehta',
        'Address: 42 Indiranagar, Bengaluru, Pincode: 560038',
        'Notes: Call at gate',
      ].join('\n')
    );
  });

  it('merges identical lines and omits Notes line when blank', () => {
    const cart: CartLine[] = [
      { id: 'a', kind: 'single', flavourId: 'peanut-cocoa', qty: 1 },
      { id: 'b', kind: 'single', flavourId: 'peanut-cocoa', qty: 2 },
    ];

    const msg = buildWhatsAppOrderMessage(
      cart,
      {
        fullName: 'Riya Sharma',
        address: 'Green Park, New Delhi',
        pincode: '110016',
        notes: '   ',
      },
      'STR-261127-9XYZ'
    );

    expect(msg).toContain('1) Peanut Cocoa x3 = ₹360');
    expect(msg).toContain('Total: ₹360');
    expect(msg).not.toContain('Notes:');
  });

  it('builds a properly encoded wa.me URL with sanitized digits', () => {
    const msg = "Hi STRIDE!\nTotal: ₹660";
    const url = buildWhatsAppUrl(msg, '+91 98765-43210');

    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    const encodedPart = url.split('?text=')[1];
    expect(decodeURIComponent(encodedPart)).toBe(msg);
  });

  it('enforces the ~1500 character length cap for very large carts', () => {
    const manyBundles: CartLine[] = Array.from({ length: 40 }, (_, i) => ({
      id: `bundle-${i}`,
      kind: 'bundle' as const,
      flavourIds: ['berry-oat', 'mint-chip', 'strawberry'] as [string, string, string],
      qty: 1,
    }));

    // Distinct items to avoid merging and force long message
    const distinctCart: CartLine[] = manyBundles.map((b, i) => ({
      ...b,
      flavourIds: [
        `flavour-alpha-${i}`,
        `flavour-beta-${i}`,
        `flavour-gamma-${i}`,
      ] as [string, string, string],
    }));

    const msg = buildWhatsAppOrderMessage(distinctCart, {
      fullName: 'Long Order Customer',
      address: '100 Main Road, Mumbai',
      pincode: '400001',
      notes: 'Leave with reception',
    });

    expect(msg.length).toBeLessThanOrEqual(MAX_WHATSAPP_MESSAGE_LENGTH);
    expect(msg).toContain('Total: ₹12,000');
    expect(msg).toContain('Name: Long Order Customer');
  });

  it('generates STR-YYMMDD-XXXX formatted order IDs', () => {
    const id = generateOrderId(new Date(2026, 10, 27));
    expect(id).toMatch(/^STR-261127-[A-Z0-9]{4}$/);
  });
});
