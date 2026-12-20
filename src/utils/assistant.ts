import { ALL_WAYPOINTS, LANDMARKS, SHOPS, floorLabel } from '../data/mallData';
import type { AssistantMessage, FloorId, Shop, ShopCategory, WaypointLocation } from '../types/mall';
import { computeRoute, normalizeText } from './pathfinding';

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function similarityScore(query: string, target: string): number {
  const q = normalizeText(query);
  const t = normalizeText(target);
  if (!q || !t) return 0;
  if (t === q) return 1;
  if (t.includes(q)) return 0.9;

  // Bigram overlap for forgiving typo tolerance
  const bigrams = (s: string): Set<string> => {
    const out = new Set<string>();
    const clean = s.replace(/\s+/g, '');
    for (let i = 0; i < clean.length - 1; i++) {
      out.add(clean.slice(i, i + 2));
    }
    return out;
  };
  const qb = bigrams(q);
  const tb = bigrams(t);
  if (qb.size === 0 || tb.size === 0) return 0;
  let overlap = 0;
  for (const bg of qb) {
    if (tb.has(bg)) overlap++;
  }
  return (2 * overlap) / (qb.size + tb.size);
}

function detectFloorFilter(q: string): FloorId | null {
  if (/\b(level\s*1|first\s*floor|floor\s*1|upper|l1|upstairs)\b/.test(q)) {
    return 'L1';
  }
  if (/\b(ground|floor\s*0|level\s*0|g\s*floor|downstairs|main\s*floor)\b/.test(q)) {
    return 'G';
  }
  return null;
}

const CATEGORY_SYNONYMS: { category: ShopCategory; terms: string[] }[] = [
  {
    category: 'Dining & Café',
    terms: ['coffee', 'cafe', 'kahwa', 'espresso', 'tea', 'food', 'eat', 'dining', 'restaurant', 'lunch', 'dinner', 'breakfast', 'burger', 'bakery', 'dessert', 'cake', 'donut', 'drinks'],
  },
  {
    category: 'Fragrance & Beauty',
    terms: ['perfume', 'perfumes', 'fragrance', 'oud', 'bakhoor', 'scent', 'makeup', 'beauty', 'cosmetics', 'skincare', 'pharmacy', 'medicine', 'vitamins'],
  },
  {
    category: 'Fashion',
    terms: ['fashion', 'clothes', 'clothing', 'apparel', 'shoes', 'sneakers', 'sportswear', 'gym', 'polo', 'dress', 'suits', 'yoga', 'baby'],
  },
  {
    category: 'Electronics',
    terms: ['electronics', 'tech', 'phone', 'iphone', 'apple', 'macbook', 'laptop', 'samsung', 'gaming', 'ps5', 'headphones', 'charger', 'gadget'],
  },
  {
    category: 'Home & Gifts',
    terms: ['gift', 'gifts', 'dates', 'chocolate', 'souvenir', 'omani', 'home', 'decor', 'furniture', 'books', 'book', 'toys', 'lego', 'candles', 'stationery'],
  },
  {
    category: 'Jewellery & Watches',
    terms: ['gold', 'diamond', 'diamonds', 'jewellery', 'jewelry', 'ring', 'watch', 'watches', 'bridal'],
  },
  {
    category: 'Services & Leisure',
    terms: ['cinema', 'movie', 'movies', 'film', 'bank', 'atm', 'cash', 'currency', 'grocery', 'supermarket', 'arcade', 'play', 'fun', 'entertainment'],
  },
];

function findWaypointInText(text: string): WaypointLocation | null {
  const normalized = normalizeText(text);
  // Sort longest name first so "Gate 1" or "Zara Home" matches before "Zara"
  const sorted = [...ALL_WAYPOINTS].sort((a, b) => b.name.length - a.name.length);
  for (const wp of sorted) {
    const wpName = normalizeText(wp.name);
    if (normalized.includes(wpName)) return wp;
    if (wp.id === 'gate-1' && normalized.includes('gate 1')) return wp;
    if (wp.id === 'gate-2' && normalized.includes('gate 2')) return wp;
    if (wp.id === 'gate-3' && normalized.includes('gate 3')) return wp;
    if (wp.id === 'north-parking' && (normalized.includes('parking') || normalized.includes('north lift'))) return wp;
    if (wp.id === 'central-atrium' && normalized.includes('atrium')) return wp;
    if (wp.id === 'istyle-apple' && (normalized.includes('apple') || normalized.includes('istyle'))) return wp;
    if (wp.id === 'al-hawas-coffee' && normalized.includes('al hawas')) return wp;
    if (wp.id === 'vox-cinemas' && normalized.includes('vox')) return wp;
    if (wp.id === 'malabar-gold' && normalized.includes('malabar')) return wp;
    if (wp.id === 'bank-muscat-lounge' && normalized.includes('bank muscat')) return wp;
    if (wp.id === 'the-cheesecake-factory' && normalized.includes('cheesecake')) return wp;
    if (wp.id === 'paul-bakery' && /\bpaul\b/.test(normalized)) return wp;
    if (wp.id === 'carrefour-express' && normalized.includes('carrefour')) return wp;
    if (wp.id === 'boots-pharmacy' && normalized.includes('boots')) return wp;
    if (wp.id === 'borders-books' && normalized.includes('borders')) return wp;
    if (wp.id === 'virgin-megastore' && normalized.includes('virgin')) return wp;
    if (wp.id === 'dining-terrace' && (normalized.includes('food court') || normalized.includes('dining court'))) return wp;
    if (wp.id === 'fun-zone' && (normalized.includes('magic planet') || normalized.includes('play zone'))) return wp;
  }
  return null;
}

export function createInitialAssistantMessage(): AssistantMessage {
  return {
    id: 'assistant-welcome',
    role: 'assistant',
    text: 'Welcome to Oman Mall. Ask me where any shop is, filter by category or floor, or ask for an illustrative route between two points.',
    timestamp: formatTime(),
    quickReplies: [
      'Where can I find coffee?',
      'Perfumes and oud on Ground Floor',
      'Route from Gate 1 to iStyle',
      'Shops for kids and family',
    ],
  };
}

export function generateAssistantReply(rawInput: string): AssistantMessage {
  const input = rawInput.trim();
  const q = normalizeText(input);
  const now = formatTime();

  // 1. Greeting
  if (/^(hi|hello|hey|salam|marhaba|good morning|good evening)\b/.test(q) && q.split(' ').length <= 3) {
    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: 'Hello! I can help you locate stores, cafés, and services in this illustrative Oman Mall directory. What are you looking for today?',
      timestamp: now,
      quickReplies: [
        'Where is Zara?',
        'Dining on Level 1',
        'Route from Gate 2 to Sephora',
      ],
    };
  }

  // 2. Explicit "from X to Y" route intent
  const fromToMatch = q.match(/(?:route|directions|way|walk|go|get|navigate)?\s*from\s+(.+?)\s+to\s+(.+)/);
  if (fromToMatch) {
    const startWp = findWaypointInText(fromToMatch[1]);
    const destWp = findWaypointInText(fromToMatch[2]);
    if (startWp && destWp) {
      const computed = computeRoute(startWp, destWp);
      const destShop = SHOPS.find((s) => s.id === destWp.id);
      if (computed) {
        const passText =
          computed.shopsAlongRoute.length > 0
            ? ` You’ll pass ${computed.shopsAlongRoute
                .slice(0, 3)
                .map((s) => s.name)
                .join(', ')}${computed.shopsAlongRoute.length > 3 ? ', and more' : ''}.`
            : '';
        return {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `Here is an illustrative route from ${startWp.name} to ${destWp.name} (~${computed.totalMeters} m, about ${computed.estimatedMinutes} min walk${
            computed.usesFloorChange ? ` via ${computed.connectorUsed}` : ''
          }).${passText}`,
          timestamp: now,
          suggestedRoute: {
            startId: startWp.id,
            destinationId: destWp.id,
            startLabel: startWp.name,
            destinationLabel: destWp.name,
          },
          shops: destShop ? [{ shop: destShop, reason: `${destShop.unit} · ${floorLabel(destShop.floor)}` }] : undefined,
        };
      }
    }
  }

  // 3. Detect floor filter & amenity/restroom questions
  if (/\b(restroom|restrooms|toilet|washroom|wc)\b/.test(q)) {
    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: 'In the illustrative floorplan, restrooms are marked on the north-west corner near Carrefour Express (Ground Floor) and beside VOX Cinemas (Level 1).',
      timestamp: now,
      quickReplies: ['Show Carrefour Express', 'Where is VOX Cinemas?'],
    };
  }
  if (/\b(prayer|mosque|masjid|musalla)\b/.test(q)) {
    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: 'In the illustrative floorplan, prayer rooms are indicated on the north-east side near Omani Heritage Crafts (Ground Floor) and Skyline Dining Court (Level 1).',
      timestamp: now,
      quickReplies: ['Route from Gate 2 to Omani Heritage Crafts', 'Skyline Dining Court'],
    };
  }
  if (/\b(hours|open|opening|closing|time)\b/.test(q) && !findWaypointInText(q)) {
    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: 'Most sample retailers operate daily from 10:00 AM to 10:00 PM (until 11:00 PM–12:00 AM for dining and VOX Cinemas). Hours shown here are illustrative.',
      timestamp: now,
      quickReplies: ['Dining & Café options', 'Where is VOX Cinemas?'],
    };
  }
  if (/\b(gate|entrance|parking|lift|elevator|escalator)\b/.test(q) && !findWaypointInText(q)) {
    const gateNames = LANDMARKS.filter((l) => l.kind === 'entrance' || l.kind === 'lift')
      .map((l) => `${l.name} (${floorLabel(l.floor)})`)
      .join(' · ');
    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: `You can start an illustrative route from any entrance or connector: ${gateNames}. Central Escalators link Ground Floor and Level 1 at the atrium.`,
      timestamp: now,
      quickReplies: ['Route from Gate 1 to Amouage', 'Route from North Parking Lift to Nike'],
    };
  }

  // 4. Score shops by direct match, keyword match, and category intent
  const floorFilter = detectFloorFilter(q);
  const queryTerms = q
    .replace(/\b(where|is|are|the|find|show|me|can|i|get|to|go|in|on|at|near|oman|mall|shop|shops|store|stores|looking|for|some|a|an|please|help)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const matchedCategories = new Set<ShopCategory>();
  for (const group of CATEGORY_SYNONYMS) {
    if (group.terms.some((term) => q.includes(term))) {
      matchedCategories.add(group.category);
    }
  }

  const scored = SHOPS.map((shop) => {
    if (floorFilter && shop.floor !== floorFilter) {
      return { shop, score: 0 };
    }
    let score = 0;
    const normName = normalizeText(shop.name);
    if (normName && q.includes(normName)) score += 100;
    if (queryTerms && normName.includes(queryTerms)) score += 80;
    if (queryTerms && shop.unit.toLowerCase() === queryTerms) score += 95;
    if (matchedCategories.has(shop.category)) score += 35;

    const terms = queryTerms ? queryTerms.split(' ').filter((t) => t.length >= 2) : [];
    for (const term of terms) {
      if (normName.includes(term)) score += 28;
      if (shop.keywords.some((kw) => kw.includes(term) || term.includes(kw))) score += 20;
      if (normalizeText(shop.wing).includes(term)) score += 15;
      if (normalizeText(shop.description).includes(term)) score += 8;
    }

    // Typo tolerance on full cleaned phrase against shop name
    if (queryTerms.length >= 3) {
      const sim = similarityScore(queryTerms, shop.name);
      if (sim >= 0.55) {
        score += Math.round(sim * 60);
      }
    }

    return { shop, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    const top = scored.slice(0, 5).map((item) => ({
      shop: item.shop,
      reason: `${item.shop.unit} · ${floorLabel(item.shop.floor)} · ${item.shop.wing}`,
    }));

    const lead = top[0].shop;
    const floorNote = floorFilter ? ` on ${floorLabel(floorFilter)}` : '';
    const text =
      top.length === 1
        ? `I found ${lead.name} in ${lead.wing} (${floorLabel(lead.floor)}, unit ${lead.unit}), near ${lead.nearLandmark}. Select it below to highlight an illustrative route on the map.`
        : `I found ${scored.length} matching place${scored.length === 1 ? '' : 's'}${floorNote}. Top matches include ${top
            .slice(0, 3)
            .map((t) => t.shop.name)
            .join(', ')}. Tap any result to view it or route there.`;

    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: now,
      shops: top,
      suggestedRoute:
        scored[0].score >= 70
          ? {
              startId: 'gate-1',
              destinationId: lead.id,
              startLabel: 'Main Entrance (Gate 1)',
              destinationLabel: lead.name,
            }
          : undefined,
    };
  }

  // 5. Pure floor-only request ("shops on level 1")
  if (floorFilter && !queryTerms) {
    const floorShops = SHOPS.filter((s) => s.floor === floorFilter).slice(0, 5);
    return {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: `Here are popular highlights on ${floorLabel(floorFilter)} from our illustrative directory. You can browse all stores on the Directory section below.`,
      timestamp: now,
      shops: floorShops.map((shop) => ({
        shop,
        reason: `${shop.unit} · ${shop.category} · ${shop.wing}`,
      })),
    };
  }

  // 6. No match found
  return {
    id: `a-${Date.now()}`,
    role: 'assistant',
    isNoResult: true,
    text: `No results found for “${input}” in the illustrative Oman Mall sample directory. Try searching by category like coffee, perfume, fashion, electronics, or pick one of the suggestions below.`,
    timestamp: now,
    quickReplies: [
      'Show fragrance and oud shops',
      'Where can I find coffee?',
      'Electronics on Level 1',
      'All restaurants and cafés',
    ],
  };
}
