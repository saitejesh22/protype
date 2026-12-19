/**
 * Speech-to-Text Homophone, Number & Tactical Word Normalizer for RADAR-AI.
 * Disambiguates genuine numeric speech-recognition homophones ("to people injured" -> "2 people injured")
 * while strictly preserving natural English prepositions ("report to officers", "bus to Eluru", "team to rescue").
 */

const ONES_MAP: Record<string, number> = {
  zero: 0,
  oh: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19
};

const TENS_MAP: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90
};

// Nouns that represent countable casualties, response assets, or measurements
const COUNT_UNIT_NOUNS =
  "(?:people|persons|victims|casualties|passengers|patients|civilians|workers|residents|students|children|kids|men|women|officers|firefighters|injured|affected|trapped|missing|dead|fatalities|deaths|ambulances?|fire\\s+trucks?|fire\\s+engines?|fire\\s+services?|vehicles?|cars?|trucks?|buses?|bikes?|motorcycles?|trains?|boats?|choppers?|helicopters?|units?|teams?|squads?|floors?|storeys?|stories|lanes?|buildings?|houses?|shops?|pillars?|gates?|kilometers?|kms?|km|meters?|metres?|miles?|minutes?|mins?|hours?|hrs?|seconds?|secs?|dozen|hundred|thousand|lakhs?|crores?)";

// English verbs/prepositions/nouns after which "to" is grammatical and must NEVER become "2"
const GRAMMATICAL_TO_PRECEDERS =
  "(?:report|reported|reporting|send|sent|sending|dispatch|dispatched|dispatching|alert|alerted|alerting|notify|notified|notifying|inform|informed|informing|forward|forwarded|escalate|escalated|assign|assigned|transferred|handed|respond|responding|rush|rushing|rushed|go|going|went|gone|come|coming|came|move|moving|moved|head|heading|headed|walk|walked|walking|run|running|ran|drive|driving|drove|take|taking|took|taken|bring|bringing|brought|near|next|close|back|access|damage|damaged|harm|injury|injuries|help|aid|support|care|supply|supplies|speak|speaking|spoke|talk|talking|talked|listen|belong|belongs|due|according|related|need|needed|want|wanted|trying|tried|able|unable|ready|about|used|how|order)";

// Strict numbered sector/code designators (avoid generic nouns like "bus"/"car"/"team" unless followed by non-prepositional context)
const STRICT_NUMBER_DESIGNATORS =
  "(?:sector|ward|phase|block|zone|stage|gate|platform|pillar|floor|level|unit|pcr|op|nh|sh|highway|route|track|terminal|no\\.?|number)";

const LOCATION_NUMBER_PREFIXES =
  "(?:street|st|road|rd|lane|cross|main|avenue|ave)";

/**
 * Normalizes a raw radio speech transcript by disambiguating genuine number homophones
 * without breaking prepositional English like "report to police" or "bus to Vijayawada".
 */
export function normalizeRadioTranscript(raw: string): string {
  if (!raw || typeof raw !== "string") return "";

  let text = raw.replace(/\s+/g, " ").trim();

  // 1. Compound tens + homophones: "twenty to" -> "twenty two", "thirty for" -> "thirty four"
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(to|too)\b/gi,
    "$1 two"
  );
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(for)\b/gi,
    "$1 four"
  );
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(won)\b/gi,
    "$1 one"
  );
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(ate)\b/gi,
    "$1 eight"
  );
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(tree|free)\b/gi,
    "$1 three"
  );

  // 2. Homophone "to" / "too" -> "2" ONLY in genuinely numeric contexts
  // 2a. Before count/unit/emergency nouns when NOT preceded by a grammatical "to"-taking verb/preposition
  text = text.replace(
    new RegExp(
      `(\\b[a-zA-Z0-9'-]+\\s+)?\\b(to|too)\\s+(?=${COUNT_UNIT_NOUNS}\\b)`,
      "gi"
    ),
    (fullMatch, prevWithSpace: string | undefined) => {
      if (prevWithSpace) {
        const prevWord = prevWithSpace.trim().toLowerCase();
        if (new RegExp(`^${GRAMMATICAL_TO_PRECEDERS}$`, "i").test(prevWord)) {
          return fullMatch; // Preserve "report to officers", "damage to buildings", "send to victims"
        }
        return `${prevWithSpace}2 `;
      }
      return "2 ";
    }
  );

  // 2b. Numeric range patterns: "to or 3", "1 or to", "between to and 5"
  text = text.replace(
    /\b(to|too)\s+(or|and)\s+(3|three|4|four|5|five|6|six|10|ten)\b/gi,
    "2 $2 $3"
  );
  text = text.replace(
    /\b(1|one)\s+(or|to)\s+(to|too)\b/gi,
    "$1 $2 2"
  );
  text = text.replace(
    /\bbetween\s+(to|too)\s+and\s+(\d+|three|four|five|six|seven|eight|nine|ten)\b/gi,
    "between 2 and $2"
  );

  // 2c. After strict number designators ("sector to", "ward to", "nh to") when NOT used as an infinitive/destination
  text = text.replace(
    new RegExp(
      `\\b(${STRICT_NUMBER_DESIGNATORS})\\s+(to|too)(?=\\s*(?:$|[,.;!?]|(?:is|was|are|were|has|have|had|and|or|reporting|reported|calling|arriving|near|at|in|on|from|blocked|closed|flooded)\\b))`,
      "gi"
    ),
    "$1 2"
  );

  // 2d. After street/road/lane/cross/main ONLY when followed by punctuation, end of string, or status/location words
  text = text.replace(
    new RegExp(
      `\\b(${LOCATION_NUMBER_PREFIXES})\\s+(to|too)(?=\\s*(?:$|[,.;!?]|(?:is|was|are|were|has|have|near|at|in|blocked|closed|flooded|damaged|area|colony|nagar|bridge|junction)\\b))`,
      "gi"
    ),
    "$1 2"
  );

  // 2e. Quantity approximators before scale words: "around to hundred" -> "around 2 hundred"
  text = text.replace(
    /\b(around|about|approx|approximately|nearly|almost|over|at\s+least)\s+(to|too)\s+(dozen|hundred|thousand|million|lakh|lakhs|crore|crores)\b/gi,
    "$1 2 $3"
  );

  // 3. Other common speech number homophones in strict numeric contexts
  text = text.replace(
    new RegExp(
      `(?:^|(?<=\\b(?:around|about|nearly|over|at\\s+least|with|has|have|are|were|found|counted|approx|approximately)\\s))\\bfor\\s+(?=${COUNT_UNIT_NOUNS}\\b)`,
      "gi"
    ),
    "4 "
  );
  text = text.replace(
    new RegExp(
      `\\b(${STRICT_NUMBER_DESIGNATORS})\\s+for(?=\\s*(?:$|[,.;!?]|(?:is|was|are|were|near|at|in|on)\\b))`,
      "gi"
    ),
    "$1 4"
  );

  // "won" -> "1" before singular/count nouns or designators
  text = text.replace(
    /\bwon\s+(?=(?:person|man|woman|child|victim|casualty|passenger|worker|officer|car|vehicle|truck|bus|ambulance|unit|team|floor|kilometer|km|meter|mile|minute|hour|hundred|thousand)\b)/gi,
    "1 "
  );
  text = text.replace(
    new RegExp(`\\b(${STRICT_NUMBER_DESIGNATORS})\\s+won\\b`, "gi"),
    "$1 1"
  );

  // "ate" -> "8" before count nouns or designators
  text = text.replace(
    new RegExp(`\\bate\\s+(?=${COUNT_UNIT_NOUNS}\\b)`, "gi"),
    "8 "
  );
  text = text.replace(
    new RegExp(`\\b(${STRICT_NUMBER_DESIGNATORS})\\s+ate\\b`, "gi"),
    "$1 8"
  );

  // "tree" / "free" -> "3" after strict designators
  text = text.replace(
    new RegExp(`\\b(${STRICT_NUMBER_DESIGNATORS})\\s+(?:tree|free)\\b`, "gi"),
    "$1 3"
  );

  // 4. Convert spoken compound numbers & scales to digits:
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s]+(one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (_, tens, ones) => String((TENS_MAP[tens.toLowerCase()] || 0) + (ONES_MAP[ones.toLowerCase()] || 0))
  );

  text = text.replace(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+hundred(?:\s+and\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety))?\b/gi,
    (_, h, rem) => {
      const base = (Number(h) || ONES_MAP[h.toLowerCase()] || 0) * 100;
      if (!rem) return String(base);
      const remVal = Number(rem) || ONES_MAP[rem.toLowerCase()] || TENS_MAP[rem.toLowerCase()] || 0;
      return String(base + remVal);
    }
  );

  text = text.replace(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+thousand\b/gi,
    (_, t) => String((Number(t) || ONES_MAP[t.toLowerCase()] || 0) * 1000)
  );

  // 5. Standalone number words before count nouns or after strict designators -> digits
  text = text.replace(
    new RegExp(
      `\\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\\s+(?=${COUNT_UNIT_NOUNS}\\b)`,
      "gi"
    ),
    (match, word) => {
      const lw = word.toLowerCase();
      const val = ONES_MAP[lw] ?? TENS_MAP[lw];
      return val !== undefined ? `${val} ` : match;
    }
  );

  text = text.replace(
    new RegExp(
      `\\b(${STRICT_NUMBER_DESIGNATORS})\\s+(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\\b`,
      "gi"
    ),
    (_, prefix, word) => {
      const lw = word.toLowerCase();
      const val = ONES_MAP[lw] ?? TENS_MAP[lw];
      return val !== undefined ? `${prefix} ${val}` : `${prefix} ${word}`;
    }
  );

  // 6. Clean tactical callsigns & highway codes spoken with spaces
  text = text.replace(/\b(nh|sh)\s+(\d{1,3})\b/gi, (_, code, num) => `${code.toUpperCase()}-${num}`);
  text = text.replace(/\b(op|pcr)\s+(\d{1,3})\b/gi, (_, code, num) => `${code.toUpperCase()}-${num}`);

  return text.replace(/\s+/g, " ").trim();
}

/**
 * Scores Web Speech API alternatives so that alternatives with explicit
 * numeric quantities and emergency/location vocabulary win over homophones.
 */
export function selectBestSpeechAlternative(result: SpeechRecognitionResult | any): string {
  if (!result || !result[0]) return "";
  if (!result.length || result.length === 1) {
    return String(result[0].transcript || "");
  }

  let bestTranscript = String(result[0].transcript || "");
  let bestScore = -Infinity;

  const tacticalPattern = /\b(fire|flood|accident|collision|collapse|explosion|chemical|sos|mayday|ambulance|police|rescue|department|departments|report|injured|affected|trapped|people|persons|bridge|road|street|nagar|colony|sector|ward|station|hospital|junction|highway|over|out)\b/gi;
  const numericCountPattern = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty)\s+(people|persons|injured|affected|trapped|ambulances?|cars?|vehicles?|units?)\b/gi;
  const homophonePenaltyPattern = /(?:^|\s)(to|too)\s+(people|persons|injured|affected|trapped|ambulances?)\b/gi;

  for (let k = 0; k < result.length; k++) {
    const alt = result[k];
    if (!alt || !alt.transcript) continue;
    const text = String(alt.transcript).trim();
    if (!text) continue;

    let score = typeof alt.confidence === "number" && alt.confidence > 0 ? alt.confidence * 10 : 10 - k * 0.4;
    const tacticalMatches = text.match(tacticalPattern);
    if (tacticalMatches) score += tacticalMatches.length * 1.2;

    const numericMatches = text.match(numericCountPattern);
    if (numericMatches) score += numericMatches.length * 3.0;

    const penaltyMatches = text.match(homophonePenaltyPattern);
    if (penaltyMatches) score -= penaltyMatches.length * 2.0;

    if (score > bestScore) {
      bestScore = score;
      bestTranscript = text;
    }
  }

  return bestTranscript;
}
