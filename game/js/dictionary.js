// The BANNED! dictionary: expands the base word list with regular English
// inflections, validates forged words, and solves a tile rack (which words
// can be forged from these letters) for rack repair and the screenshot
// autopilot. Built once at load; every lookup after that is a Set test.

import { BASE_WORDS } from "./words-data.js";

const VOWELS = "aeiou";

// True when a short word ends consonant-vowel-consonant and its final
// consonant doubles before -ed/-ing/-er/-est (hop -> hopped, run ->
// running). Longer words double only when the final syllable is
// stressed (begin -> beginning, but open -> opening).
const DOUBLING_OK = new Set((
  "begin forget admit permit submit occur refer prefer regret equip acquit commit transmit " +
  "omit emit remit recur defer deter infer transfer confer abhor compel expel propel repel " +
  "excel impel dispel foretell retell rebel patrol control enroll fulfill install instill " +
  "distill extol enthrall befall befit befog beget"
).split(" "));

function doublesFinalConsonant(word) {
  if (DOUBLING_OK.has(word)) return true;
  if (word.length < 3 || word.length > 4) return false;
  // Monosyllabic only: one vowel group (hop, stop), never two (open).
  const vowelGroups = word.match(/[aeiou]+/g) || [];
  if (vowelGroups.length !== 1) return false;
  const last = word[word.length - 1];
  const mid = word[word.length - 2];
  const first = word[word.length - 3];
  if ("wxy".includes(last)) return false;
  if (last === "z" && VOWELS.includes(mid)) return true; // quiz -> quizzing
  return !VOWELS.includes(last) && VOWELS.includes(mid) && !VOWELS.includes(first);
}

// Every regular inflected form of one base word: plurals, past tense,
// -ing, comparatives, adverbs and -ness nouns. Generous where English
// is regular, strict where it is not: comparatives, adverbs and -ness
// nouns only form from curated adjectives, so the dictionary never
// blesses a "moneyly" or a "kidneyer".
const COMPARATIVE_OK = new Set((
  "big small tall short long strong weak fast slow quick hard soft dark bright light rich poor " +
  "young old new hot cold warm cool wet clean clear deep high low thick thin fat flat glad sad " +
  "mad bad great narrow clever bitter tender slender sober proper common large wide fine nice " +
  "safe late brave close free true whole simple gentle humble noble feeble purple stable able " +
  "double single little middle brittle subtle supple ample fertile fragile hostile mobile " +
  "sterile docile facile futile reptile textile juvenile versatile volatile"
).split(" "));

const Y_ADJECTIVES = new Set((
  "happy easy pretty ugly silly funny lucky healthy wealthy hungry thirsty sleepy tidy messy " +
  "noisy shiny tiny cozy lazy crazy dizzy fuzzy smelly tasty spicy juicy creamy dreamy gloomy " +
  "stormy sunny rainy windy snowy icy rocky sandy dusty dirty muddy foggy misty frosty early " +
  "busy heavy ready steady empty guilty worthy lovely lonely friendly deadly lively kindly likely " +
  "timely costly beastly cowardly scholarly saintly queenly kingly princely womanly manly " +
  "motherly fatherly brotherly sisterly dry shy sly wry spry"
).split(" "));

const ADVERB_OK = new Set((
  "quick slow bad sad glad mad real full calm warm soft hard most part sharp bright dark deep " +
  "firm great high kind loud neat plain poor proud pure quiet rare rich rough rude short"
).split(" "));

const NESS_OK = new Set((
  "dark kind weak sick fit mad sad glad bad soft hard bright light rich poor clean clear deep " +
  "high low thick thin fat flat great quick slow warm cool wet new old hot cold"
).split(" "));

// Verb forms (-ed, -ing) only form from words that behave like verbs:
// -e and consonant+y endings, short doubling words, verb consonant
// clusters, -er/-or endings, and curated -en and -ain/-aim verbs. This
// keeps "karmaed", "romanned" and "photoed" out of the dictionary.
const VERB_CLUSTERS = /(ck|sh|ch|ss|zz|ll|ff|ng|nk|mp|nt|nd|st|sk|sp|ft|lt|rt|ct|pt|mb|ld|rd|rg|rm|rn|rp|rv|th|ph|gh|wn|wl|lp|lk|lm|lb|lf|lg|ln|ls|lx|nc|nch|nge|nse|nze|rch|rge|rve|rse|rze|sch|sco|sce|sci|ske|sko|spe|spo|ste|sto|tch|the|tho|twe|two|ugh|wh|wr|ow|aw|ew|oy|ay)$/;

const VERBS_EXTRA = new Set((
  "remain contain explain obtain retain sustain attain complain proclaim exclaim reclaim " +
  "disclaim acclaim declaim maintain entertain ascertain pertain detain refrain restrain " +
  "constrain abstain ordain campaign bargain captain join coin ruin claim echo veto torpedo " +
  "radio video open happen listen sharpen widen soften harden darken weaken strengthen " +
  "lengthen brighten frighten tighten lighten heighten broaden deaden deafen deepen fatten " +
  "flatten gladden hasten lessen loosen madden moisten neaten quicken redden ripen roughen " +
  "sadden shorten sicken smoothen stiffen straighten sweeten thicken threaten toughen whiten " +
  "worsen awaken beckon reckon darken hearken obey survey convey purvey disobey"
).split(" "));

// Irregular verbs: no regular -ed (their past forms live in
// IRREGULAR_FORMS), but -ing forms as usual.
const NO_REGULAR_ED = new Set((
  "swim sing ring drink sink begin run come become sit win write drive ride rise speak break " +
  "choose freeze steal wake shake take give forgive forget get beget tread weave wear tear " +
  "bear swear throw grow know blow draw fly lay lie buy bring think teach catch fight seek " +
  "sell tell stand understand withstand hold hear mean deal bend lend send spend build creep " +
  "keep sleep sweep weep feel leave lose meet pay say make find grind wind bind hang stick " +
  "strike dig swing cling sting wring spring shrink stink tread overcome undergo withdraw " +
  "mistake undertake overtake overdo overdraw overhear overlay override oversee overshoot " +
  "oversleep overthrow overwind overwork overlie overpay overrun overset see foresee oversee"
).split(" "));

function isVerbLike(word) {
  if (VERB_BLOCK.has(word)) return false;
  const last = word[word.length - 1];
  if (last === "e") return true;
  if (last === "y" && !VOWELS.includes(word[word.length - 2])) return true;
  if (doublesFinalConsonant(word)) return true;
  if (VERB_CLUSTERS.test(word)) return true;
  if (/(er|or|ar)$/.test(word)) return true;
  if (VERBS_EXTRA.has(word)) return true;
  if (NO_REGULAR_ED.has(word)) return true;
  return false;
}

// Irregular forms no suffix rule can make.
const IRREGULAR_FORMS = (
  "better best worse worst further furthest farther farthest elder eldest children men women " +
  "feet teeth geese mice people oxen went gone took taken saw seen did done was were been had " +
  "said made came knew known grew grown threw thrown wrote written spoke spoken broke broken " +
  "chose chosen drove driven forgot forgotten got gotten gave given found thought brought " +
  "bought caught taught sold told stood understood won lost paid sent built spent left felt " +
  "kept slept met sat ran ate drank sang sank swam began begun rang rung wore worn tore torn " +
  "bore born swore sworn froze frozen stole stolen woke woken shook shaken hid hidden bit " +
  "bitten blew blown drew drawn flew flown lay laid led fed held heard meant dealt dreamt " +
  "learnt burnt spilt spoilt lent bent crept leapt wept swept knelt dwelt smelt spelt bound " +
  "wound ground hung stuck struck dug swung clung stung wrung sprung shrunk sunk drunk stunk " +
  "sung swum run become overcome undergo undergone withdraw withdrew withdrawn withstand " +
  "withstood mistake mistook mistaken undertake undertook undertaken overtake overtook " +
  "overtaken overcame overdid overdone overdrew overdrawn overheard overlay overlain overrode " +
  "overridden oversaw overseen overshot overslept overthrew overthrown overwore overworn " +
  "overwound overwrought truly wholly simply gently humbly nobly feebly terribly possibly " +
  "probably finally usually actually really fully daily early only moneyed honeyed eyed echoed " +
  "dice indices appendices foci fungi cacti syllabi theses crises criteria phenomena data media " +
  "curricula memoranda strata bacteria referenda aquaria stadia millennia symposia nuclei lice " +
  "ruthless relentless reckless ruthlessly recklessly relentlessly"
).split(" ");

// -is nouns whose plural replaces -is with -es.
const IS_ES = new Set((
  "diagnosis analysis parenthesis synthesis hypothesis oasis ellipsis axis basis emphasis " +
  "prognosis synopsis metamorphosis neurosis psychosis sclerosis tuberculosis paralysis " +
  "catalysis dialysis electrolysis hydrolysis photosynthesis"
).split(/\s+/).filter(Boolean));

// Words that never take a regular plural: adjective-only words,
// uncountables, and bases whose plural is irregular. Comparative and
// y-adjectives are folded in below, minus verb/noun homographs whose
// -s form is real (closes, dries, readies...).
const NO_PLURAL = new Set((
  "finite infinite definite accurate adequate desperate fortunate legitimate passionate ultimate " +
  "effective defensive protective respective sensitive successive suggestive supportive tentative " +
  "attractive competitive comprehensive constructive decorative destructive distinctive exhaustive " +
  "expressive extensive formative imaginative informative innovative instructive intuitive inventive " +
  "legislative lucrative persuasive pervasive prohibitive provocative punitive qualitative quantitative " +
  "reactive receptive reflective regenerative repetitive repressive reproductive restrictive retentive " +
  "retributive certain usual central legal loyal actual mental global digital personal political " +
  "technical critical logical magical typical nominal marginal eternal maternal paternal fraternal " +
  "nocturnal diurnal autumnal vernal hibernal infernal " +
  "information furniture equipment advice knowledge homework luggage baggage traffic weather money " +
  "honey news series species sheep deer fish aircraft offspring evidence progress research software " +
  "hardware merchandise jewelry machinery poetry scenery stationery cutlery crockery pottery " +
  "child man woman foot tooth goose mouse ox louse criterion phenomenon datum stratum bacterium " +
  "nucleus thesis crisis any among that chosen"
).split(/\s+/).filter(Boolean));
const PLURAL_OK_EXCEPTIONS = new Set((
  "close free clean clear light warm cool dry wet slow low flat true brave fine short long thin " +
  "fat cold fast safe high bright dark wide busy funny dirty tidy empty ready steady"
).split(/\s+/).filter(Boolean));
COMPARATIVE_OK.forEach(function (w) { if (!PLURAL_OK_EXCEPTIONS.has(w)) NO_PLURAL.add(w); });
Y_ADJECTIVES.forEach(function (w) { if (!PLURAL_OK_EXCEPTIONS.has(w)) NO_PLURAL.add(w); });

// Nouns ending in -er/-or that look verb-like but never take -ed/-ing.
const VERB_BLOCK = new Set((
  "danger terror horror error vapor valor rigor vigor splendor candor fervor torpor stupor " +
  "languor pallor squalor tremor notable famine radar darling that lottery lily duty mice hid"
).split(/\s+/).filter(Boolean));

// Curated stems for -ful / -less / -ment generation.
const FUL_OK = new Set((
  "care hope help use wonder power cheer delight dread fear grace grate harm hate joy mercy " +
  "pain peace play plenty rest shame skill sorrow success taste thank thought truth wake waste " +
  "watch will wish youth zest beauty duty pity fancy bounty"
).split(/\s+/).filter(Boolean));
const LESS_OK = new Set((
  "care hope help use home end fear harm life list match mercy name pain peer pity price rest " +
  "shame sleep speech spot stain tire value voice weight wire worth art breath cease change " +
  "color count daunt defense doubt effort emotion expression fathom fault feature form friend " +
  "fruit god grace ground guilt hair heart heed humor joy law limit love luck meaning measure " +
  "mind motion need noise number odor passion point power profit purpose regard remorse sense " +
  "shape sound sun taste thank thought tooth wit word"
).split(/\s+/).filter(Boolean));
const MENT_OK = new Set((
  "develop govern move agree argue arrange assess assign attach attain commit depart deploy " +
  "employ encourage engage enhance enjoy entertain equip establish excite fulfill improve invest " +
  "involve judge manage measure pay place punish replace require retire settle ship state treat " +
  "bewilder better achieve acknowledge advertise advise amend announce appoint astonish base " +
  "commence confine displace embarrass embezzle encase endorse enforce engulf enlarge enlighten " +
  "enlist enrich entangle enthrone entice entitle entomb entrap entrust estrange banish nourish " +
  "accomplish"
).split(/\s+/).filter(Boolean));
const MENT_EDROP = new Set(["judge", "argue", "acknowledge"]);

function fulForm(w) {
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "iful";
  return w + "ful";
}
function lessForm(w) {
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "iless";
  return w + "less";
}
function mentForm(w) {
  if (MENT_EDROP.has(w)) return w.slice(0, -1) + "ment";
  return w + "ment";
}

function inflectedForms(word) {
  const forms = new Set([word]);
  const last = word[word.length - 1];
  const endsConsonantY = last === "y" && !VOWELS.includes(word[word.length - 2]);
  const stemY = endsConsonantY ? word.slice(0, -1) + "i" : word;
  const stemE = last === "e" ? word.slice(0, -1) : word;
  const doubled = doublesFinalConsonant(word) ? word + last : null;

  // Plurals and third-person verbs (never for NO_PLURAL words).
  if (!NO_PLURAL.has(word)) {
    if (IS_ES.has(word)) forms.add(word.slice(0, -2) + "es");
    else if (/(s|x|z|ch|sh)$/.test(word)) forms.add(word + "es");
    else if (endsConsonantY) forms.add(stemY + "es");
    else forms.add(word + "s");
    if (word.endsWith("fe")) forms.add(word.slice(0, -2) + "ves");
    else if (word.endsWith("f")) forms.add(word.slice(0, -1) + "ves");
  }

  // Past tense: verb-like words only, and never for irregular verbs.
  if (isVerbLike(word) && !NO_REGULAR_ED.has(word)) {
    if (last === "e") forms.add(word + "d");
    else if (endsConsonantY) forms.add(stemY + "ed");
    else if (doubled) forms.add(doubled + "ed");
    else forms.add(word + "ed");
  }

  // -ing forms: verb-like words only (irregular verbs included).
  if (isVerbLike(word)) {
    if (word.endsWith("ie")) forms.add(word.slice(0, -2) + "ying");
    else if (last === "e" && !word.endsWith("ee")) forms.add(stemE + "ing");
    else if (doubled) forms.add(doubled + "ing");
    else forms.add(word + "ing");
  }

  // Comparatives and superlatives: curated adjectives only.
  if (Y_ADJECTIVES.has(word)) {
    forms.add(stemY + "er");
    forms.add(stemY + "est");
  } else if (COMPARATIVE_OK.has(word)) {
    if (doubled) {
      forms.add(doubled + "er");
      forms.add(doubled + "est");
    } else {
      forms.add(stemE + "er");
      forms.add(stemE + "est");
    }
  }

  // Adverbs: -ily from curated y-adjectives, -ly from curated bases, and
  // -ly from -e adjectives whose endings take it regularly (surely,
  // safely, actively, separately) — never "holely".
  if (Y_ADJECTIVES.has(word)) forms.add(stemY + "ly");
  else if (ADVERB_OK.has(word)) forms.add(word + "ly");
  else if (
    last === "e" &&
    (/(ive|ate|ete|ite|ute|ure|ere|ire|ore|are)$/.test(word) ||
      ["sure", "safe", "late", "nice", "brave", "close", "free", "large", "wide", "fine", "huge", "pure", "rare", "rude"].includes(word))
  ) forms.add(word + "ly");

  // -ness nouns: curated bases only.
  if (Y_ADJECTIVES.has(word)) forms.add(stemY + "ness");
  else if (NESS_OK.has(word)) forms.add(word + "ness");

  // -ful / -less adjectives (and their -ly adverbs): curated stems.
  if (FUL_OK.has(word)) {
    const f = fulForm(word);
    forms.add(f);
    forms.add(f + "ly");
  }
  if (LESS_OK.has(word)) {
    const f = lessForm(word);
    forms.add(f);
    forms.add(f + "ly");
  }

  // -ment nouns: curated verb stems (plural too, except equipment).
  if (MENT_OK.has(word)) {
    const f = mentForm(word);
    forms.add(f);
    if (f !== "equipment") forms.add(f + "s");
  }

  return forms;
}

// The full playable vocabulary: every base word and its inflections,
// kept between 3 and 12 letters (a rack holds 12 tiles).
export function buildDictionary() {
  const dictionary = new Set();
  for (const base of BASE_WORDS.split(/\s+/)) {
    if (!base || base.length < 3) continue;
    for (const form of inflectedForms(base)) {
      if (form.length >= 3 && form.length <= 12) dictionary.add(form);
    }
  }
  for (const form of IRREGULAR_FORMS) {
    if (form.length >= 3 && form.length <= 12) dictionary.add(form);
  }
  return dictionary;
}

export const DICTIONARY = buildDictionary();

// Words grouped by length, longest first, for the rack solver.
export const WORDS_LONGEST_FIRST = [...DICTIONARY].sort((a, b) => b.length - a.length);

// True when the forged word is in the dictionary.
export function isValidWord(word) {
  return DICTIONARY.has(word.toLowerCase());
}

// Letter counts of a rack, as a Map from letter to tiles available.
export function countLetters(letters) {
  const counts = new Map();
  for (const letter of letters) counts.set(letter, (counts.get(letter) || 0) + 1);
  return counts;
}

// True when every letter of the word is available in the rack counts.
export function canForge(word, rackCounts) {
  const need = countLetters(word);
  for (const [letter, n] of need) {
    if ((rackCounts.get(letter) || 0) < n) return false;
  }
  return true;
}

// Every dictionary word forgeable from this rack, longest first. The rack
// repair uses it to guarantee a playable rack; the screenshot autopilot
// uses it to play real, strong moves.
export function findForgeableWords(rackLetters, limit = 40) {
  const rackCounts = countLetters(rackLetters.toLowerCase());
  const found = [];
  for (const word of WORDS_LONGEST_FIRST) {
    if (word.length > rackLetters.length) continue;
    if (canForge(word, rackCounts)) {
      found.push(word);
      if (found.length >= limit) break;
    }
  }
  return found;
}
