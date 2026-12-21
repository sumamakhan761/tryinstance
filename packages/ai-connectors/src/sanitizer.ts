export interface SanitizeDmOptions {
  allowedUrls?: string[];
}

/**
 * Extracts all verified, authorized URLs from master assets and objection playbooks.
 */
export function extractAllowedUrlsFromAssets(assets: any, objectionPlaybook?: any): string[] {
  const urls = new Set<string>();

  const addUrl = (val: any) => {
    if (typeof val === 'string' && val.trim().startsWith('http')) {
      urls.add(val.trim());
    }
  };

  if (assets && typeof assets === 'object') {
    const checkList = (list: any[]) => {
      if (Array.isArray(list)) {
        for (const item of list) {
          if (!item) continue;
          addUrl(item.url || item.link || item.assetUrl || item.resourceLink);
        }
      }
    };

    checkList(assets.videos);
    checkList(assets.images);
    checkList(assets.imageGallery);
    checkList(assets.voiceNotes);
    checkList(assets.testimonials);
    checkList(assets.bookingCalendars);
    checkList(assets.bookingLinks);
    checkList(assets.checkoutLinks);
    checkList(assets.paymentLinks);
    checkList(assets.customAssets);

    addUrl(assets.videoUrl);
    addUrl(assets.videoWalkthroughUrl);
    addUrl(assets.video?.url);
    addUrl(assets.freebieLink);
  }

  if (objectionPlaybook && Array.isArray(objectionPlaybook.items)) {
    for (const item of objectionPlaybook.items) {
      if (!item) continue;
      addUrl(item.assetUrl || item.resourceLink || item.url || item.link);
    }
  }

  return Array.from(urls);
}

/**
 * Sanitizes AI-generated text for human-like Instagram DMs:
 * - Strips rogue markdown asterisks (**bold**, *italic*), hashes (# Heading), bullet dashes
 * - Removes robotic intro preambles ("Certainly!", "Sure thing!", "As an AI...")
 * - Strips any unverified/hallucinated links not explicitly present in allowedUrls
 */
export function sanitizeDmOutput(rawText: string, options?: SanitizeDmOptions): string {
  if (!rawText) return '';

  let text = rawText.trim();

  // Strip robotic AI preambles
  const roboticPreambles = [
    /^(certainly|sure thing|absolutely|of course)[!.,]?\s*/i,
    /^(as an (AI )?assistant)[^.,\n]*[.,]?\s*/i,
    /^(here (is|are) (the|your)[^:\n]*:?)\s*/i,
    /^(i hope this helps[!.,]?)\s*/i,
  ];

  for (const pattern of roboticPreambles) {
    text = text.replace(pattern, '');
  }

  // Strip markdown headers (#, ##, ###)
  text = text.replace(/^#{1,6}\s+/gm, '');

  // Strip markdown bullets at start of lines (- item, * item, > quote)
  text = text.replace(/^[-*•>]\s+/gm, '');

  // Strip bold and italic markdown (**text**, *text*, __text__, _text_)
  text = text.replace(/\*\*(.*?)\*\*/g, '$1');
  text = text.replace(/\*(.*?)\*/g, '$1');
  text = text.replace(/(^|\s)__(.+?)__(?=[.,!?:;]|\s|$)/g, '$1$2');
  text = text.replace(/(^|\s)_(.+?)_(?=[.,!?:;]|\s|$)/g, '$1$2');

  // Verify and restrict URLs if allowedUrls filter is specified
  if (options?.allowedUrls !== undefined) {
    const normalizedAllowed = new Set(
      options.allowedUrls.map((u) => u.trim().replace(/\/+$/, '').toLowerCase())
    );

    text = text.replace(/https?:\/\/[^\s)\]>"']+/gi, (matchedUrl) => {
      // Strip trailing punctuation from URL match
      let cleanUrl = matchedUrl;
      let trailingPunct = '';
      const punctMatch = cleanUrl.match(/[.,!?:;]+$/);
      if (punctMatch) {
        trailingPunct = punctMatch[0];
        cleanUrl = cleanUrl.slice(0, -trailingPunct.length);
      }

      const normalizedCandidate = cleanUrl.replace(/\/+$/, '').toLowerCase();
      const isAllowed = normalizedAllowed.has(normalizedCandidate);

      if (isAllowed) {
        return cleanUrl + trailingPunct;
      }
      // Strip unverified/hallucinated URL
      return trailingPunct;
    });
  }

  // Clean double spaces or excessive newlines
  text = text.replace(/[ \t]+/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}

/**
 * Masks credit card numbers and sensitive numbers from transcripts before dispatching to external APIs.
 */
export function maskPii(content: string): string {
  if (!content) return '';

  // Mask Visa, MasterCard, Amex, Discover (13-16 digits, with optional hyphens/spaces)
  const creditCardPattern = /\b(?:\d[ -]*?){13,16}\b/g;

  // Mask US SSN (XXX-XX-XXXX)
  const ssnPattern = /\b\d{3}[-]?\d{2}[-]?\d{4}\b/g;

  return content
    .replace(creditCardPattern, '[REDACTED_CARD]')
    .replace(ssnPattern, '[REDACTED_SSN]');
}
