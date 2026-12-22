import { describe, it, expect } from 'vitest';
import { sanitizeDmOutput, maskPii, extractAllowedUrlsFromAssets } from './sanitizer';

describe('sanitizer', () => {
  describe('sanitizeDmOutput', () => {
    it('returns empty string for empty input', () => {
      expect(sanitizeDmOutput('')).toBe('');
    });

    it('strips robotic AI preambles for Instagram DMs', () => {
      const inputs = [
        'Certainly! Our booking link is https://tryinstance.vercel.app/book',
        'Sure thing! We have 2 spots left.',
        'As an AI assistant, I can help you with that.',
        'Here is the link: https://tryinstance.vercel.app',
      ];

      expect(sanitizeDmOutput(inputs[0])).toBe('Our booking link is https://tryinstance.vercel.app/book');
      expect(sanitizeDmOutput(inputs[1])).toBe('We have 2 spots left.');
      expect(sanitizeDmOutput(inputs[2])).toBe('I can help you with that.');
      expect(sanitizeDmOutput(inputs[3])).toBe('https://tryinstance.vercel.app');
    });

    it('strips markdown formatting to keep Instagram DMs human-like', () => {
      const raw = '### Offer Details\n- **Free Consultation**: worth $500\n* Limited *availability* and _exclusive access_';
      const cleaned = sanitizeDmOutput(raw);

      expect(cleaned).not.toContain('###');
      expect(cleaned).not.toContain('**');
      expect(cleaned).not.toContain('*');
      expect(cleaned).not.toContain('_exclusive access_');
      expect(cleaned).toContain('Offer Details');
      expect(cleaned).toContain('Free Consultation: worth $500');
      expect(cleaned).toContain('exclusive access');
    });

    it('preserves URLs with underscores and snake_case parameters without corruption', () => {
      const raw = 'Check _this link_: https://tryinstance.vercel.app/l/black_friday_deal?ref=ig_dm_campaign now _please_!';
      const cleaned = sanitizeDmOutput(raw);

      expect(cleaned).toBe('Check this link: https://tryinstance.vercel.app/l/black_friday_deal?ref=ig_dm_campaign now please!');
    });

    it('normalizes excessive whitespace and triple newlines', () => {
      const raw = 'Hello    there!\n\n\n\nHow are you?';
      const cleaned = sanitizeDmOutput(raw);
      expect(cleaned).toBe('Hello there!\n\nHow are you?');
    });

    it('strips unverified/hallucinated links when allowedUrls filter is provided', () => {
      const allowed = ['https://tryinstance.vercel.app/checkout', 'https://calendly.com/instance/demo'];
      const raw = 'Here is the payment link https://fake-checkout.com/pay123 and here is calendar https://calendly.com/instance/demo!';
      const cleaned = sanitizeDmOutput(raw, { allowedUrls: allowed });

      expect(cleaned).not.toContain('https://fake-checkout.com/pay123');
      expect(cleaned).toContain('https://calendly.com/instance/demo!');
    });

    it('strips all links when allowedUrls is empty', () => {
      const raw = 'Check this demo https://youtube.com/watch?v=12345 or buy here https://buy.stripe.com/abc';
      const cleaned = sanitizeDmOutput(raw, { allowedUrls: [] });

      expect(cleaned).not.toContain('https://youtube.com/watch?v=12345');
      expect(cleaned).not.toContain('https://buy.stripe.com/abc');
    });

    it('enforces exact URL allowlist matching and blocks prefix/lookalike bypasses', () => {
      const allowed = ['https://cal.com/sumama'];
      const raw = [
        'Allowed exact: https://cal.com/sumama/',
        'Allowed case: HTTPS://CAL.COM/SUMAMA',
        'Blocked suffix: https://cal.com/sumama-scam',
        'Blocked subpath: https://cal.com/sumama/30min',
        'Blocked domain: https://cal.com.evil.com',
        'Blocked userinfo: https://cal.com@evil.com',
        'Blocked parent: https://cal.com',
      ].join('\n');

      const cleaned = sanitizeDmOutput(raw, { allowedUrls: allowed });

      expect(cleaned).toContain('https://cal.com/sumama/');
      expect(cleaned).toContain('HTTPS://CAL.COM/SUMAMA');
      expect(cleaned).not.toContain('https://cal.com/sumama-scam');
      expect(cleaned).not.toContain('https://cal.com/sumama/30min');
      expect(cleaned).not.toContain('https://cal.com.evil.com');
      expect(cleaned).not.toContain('https://cal.com@evil.com');
      expect(cleaned).not.toMatch(/Blocked parent:\s*https:\/\/cal\.com(?:\s|$)/);
    });
  });

  describe('extractAllowedUrlsFromAssets', () => {
    it('extracts all URLs from various asset fields and objection playbooks', () => {
      const assets = {
        videos: [{ url: 'https://cdn.tryinstance.vercel.app/demo.mp4' }],
        paymentLinks: [{ url: 'https://buy.stripe.com/course1' }],
        bookingCalendars: [{ url: 'https://cal.com/instance/sales' }],
        testimonials: [{ url: 'https://tryinstance.vercel.app/proof/john' }],
        videoUrl: 'https://cdn.tryinstance.vercel.app/walkthrough.mp4',
      };
      const playbook = {
        items: [{ question: 'pricing', answer: 'See pricing', assetUrl: 'https://tryinstance.vercel.app/pricing' }],
      };

      const extracted = extractAllowedUrlsFromAssets(assets, playbook);
      expect(extracted).toContain('https://cdn.tryinstance.vercel.app/demo.mp4');
      expect(extracted).toContain('https://buy.stripe.com/course1');
      expect(extracted).toContain('https://cal.com/instance/sales');
      expect(extracted).toContain('https://tryinstance.vercel.app/proof/john');
      expect(extracted).toContain('https://cdn.tryinstance.vercel.app/walkthrough.mp4');
      expect(extracted).toContain('https://tryinstance.vercel.app/pricing');
    });
  });

  describe('maskPii', () => {
    it('redacts 16-digit credit card numbers', () => {
      const input = 'My card number is 4111 2222 3333 4444 please charge it.';
      const output = maskPii(input);
      expect(output).toContain('[REDACTED_CARD]');
      expect(output).not.toContain('4111 2222 3333 4444');
    });

    it('redacts social security numbers', () => {
      const input = 'SSN: 123-45-6789 confidential';
      const output = maskPii(input);
      expect(output).toContain('[REDACTED_SSN]');
      expect(output).not.toContain('123-45-6789');
    });

    it('leaves standard content unaltered', () => {
      const input = 'Hey check out our website at https://tryinstance.vercel.app for details!';
      expect(maskPii(input)).toBe(input);
    });
  });
});
