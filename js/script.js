// ══════════════════════════════════════════════════════════════════════
// STORY PARSER — 
// ══════════════════════════════════════════════════════════════════════

const SAMPLES = {
  forest: `Alice nervously walked through the dark forest alone. She heard a strange rustling noise and stopped in fear. Suddenly a large wolf appeared from behind the trees and growled loudly. Alice screamed in terror and ran as fast as she could through the woods. The wolf chased her growling and snarling. Alice finally found a bright clearing and hid behind a boulder. The wolf sniffed around confused then slowly walked away. Alice sighed in relief and smiled happily.`,

  chase: `John spotted the thief running down the alley and immediately gave chase. The thief glanced back in panic and knocked over a trash can. John leaped over the obstacle and kept running fast. The thief turned a corner and scrambled up a fence. John grabbed the fence and pulled himself up with great effort. They raced across the rooftop under the afternoon sky. John reached out and grabbed the thief by the shoulder triumphantly. The thief finally surrendered and sat down exhausted.`,

  dialogue: `Maria walked into the old library feeling curious. She found an ancient book on the shelf and opened it carefully. The librarian named Sam approached her and spoke quietly. "That book is very dangerous" Sam warned her in a hushed voice. Maria looked up surprised and asked what he meant. Sam nervously explained that the book contained forbidden secrets. Maria thought carefully about this and then nodded understanding. She gently placed the book back on the shelf and thanked Sam.`,

  battle: `Two warriors named Kai and Zara faced each other in the arena. The crowd cheered loudly as they circled each other warily. Kai attacked first with a swift strike showing great anger. Zara dodged gracefully and countered with a powerful blow. Kai stumbled back in shock then regained his footing quickly. They clashed again both struggling with great effort. Finally Kai disarmed Zara and stood victorious raising his arms. Zara bowed respectfully and the crowd erupted in celebration.`
};

// Action keyword maps → animation type
const ACTION_MAP = [
  // motion
  {k:['ran','running','runs','run','sprinted','sprints','sprint','fled','flee','rushed','rushes','dashed','dashes','bolted','bolts'],a:'run'},
  {k:['sneaked','sneaking','sneaks','sneak','snuck','crept','creeping','creeps','tiptoed','tiptoes','tiptoe'],a:'sneak'},
  {k:['walked','walking','walks','walk','strolled','strolls','approached','approaches','moved','moves','stepped','steps','paced','paces','trudged','trudges','entered','enters','enter','arrived','arrives'],a:'walk'},
  {k:['climbed','climbing','climbs','climb','scaled','scales'],a:'climb'},
  {k:['jumped','jumping','jumps','jump','leaped','leaping','leaps','leap','vaulted','vaulting','vaults','scrambled','scrambles'],a:'jump'},
  {k:['backflipped','backflips','backflip','flipped','flips','flip'],a:'backflip'},
  {k:['sat','sitting','sits','sit','seated'],a:'sit'},
  {k:['crouched','knelt','fell','falling','stumbled','collapsed','dropped'],a:'crouch'},
  {k:['fought','fights','fight','struck','strikes','hit','hits','attacked','attacks','attack','clashed','clashes','punched','punches','kicked','kicks'],a:'attack'},
  {k:['dodged','dodges','blocked','blocks','parried','parries','evaded','evades','countered','counters'],a:'dodge'},
  {k:['waved','waves','greeted','greets','beckoned','beckons','pointed','points','gestured','gestures','raised','raises'],a:'wave'},
  // verbal/social
  {k:['said','spoke','whispered','shouted','screamed','yelled','called','cried','warned','asked','replied','answered','explained','muttered'],a:'talk'},
  {k:['laughed','laughs','chuckled','chuckles','smiled','smiles','grinned','grins','celebrated','celebrates','cheered','cheers','rejoiced','rejoices'],a:'celebrate'},
  {k:['thought','thinks','wondered','wonders','pondered','ponders','considered','considers','hesitated','hesitates','paused','pauses'],a:'think'},
  {k:['looked','looks','glanced','glances','stared','stares','peered','peers','noticed','notices','spotted','spots','saw','sees','watched','watches','observed','observes'],a:'look'},
  // state and interaction
  {k:['stopped','stops','stop','stood','standing','stands','stand','waited','waits','remained','stayed','stays','froze','halted','halts'],a:'idle'},
  {k:['hid','hides','hiding','ducked','ducks','concealed','conceals'],a:'hide'},
  {k:['high-fived','high-fives','high five','high-five','highfived'],a:'highFive'},
  {k:['grabbed','grabbing','grabs','grab','seized','seizes','caught','catches','catching','catch','held','holds','reached','reaches','touched','touches'],a:'grab'},
  {k:['pulled','pulling','pulls','pull','dragged','dragging','drags','tugged','tugging','tugs'],a:'pull'},
  {k:['opened','opens','found','finds','discovered','discovers','picked','picks','lifted','lifts','placed','places','put','puts','carried','carries','carrying','took','takes'],a:'interact'},
];

const INTERACTION_ACTIONS = new Set(['grab','pull','highFive']);

const ROLE_CHARACTER_NAMES = ['Guard','Thief','Librarian','Wolf','Warrior'];

const PROPS_MAP = [
  {type:'wall', keywords:['wall','fence','barrier','gate']},
  {type:'ladder', keywords:['ladder','rope ladder']},
  {type:'banana', keywords:['banana','golden banana']},
  {type:'pedestal', keywords:['pedestal','plinth','stand']},
  {type:'bench', keywords:['bench','seat']},
];

// Emotion keyword map
const EMOTION_MAP = [
  {k:['fear','feared','scared','terrified','frightened','nervous','anxious','worried','panic','horror'],e:'fear'},
  {k:['angry','anger','furious','rage','mad','enraged','frustrated','annoyed'],e:'anger'},
  {k:['sad','sadness','sorrow','crying','cried','sobbed','miserable','unhappy','depressed','grief'],e:'sad'},
  {k:['happy','happiness','joy','joyful','excited','elated','pleased','delighted','glad','cheerful','celebrating','celebrated'],e:'happy'},
  {k:['surprised','shock','shocked','stunned','amazed','astonished','gasped','startled'],e:'surprise'},
  {k:['curious','wondering','puzzled','confused','pondering','thought','thinking'],e:'curious'},
];

// Camera rules based on action
const CAMERA_RULES = {
  run:'tracking',talk:'close-up',attack:'low-angle',
  dodge:'wide',idle:'medium',celebrate:'wide',
  think:'close-up',look:'pov',hide:'high-angle',
  jump:'wide',backflip:'wide',climb:'wide',
  crouch:'medium',sit:'medium',wave:'medium',
  grab:'close-up',pull:'tracking',highFive:'medium',
  interact:'medium',walk:'wide',sneak:'tracking',
};

const CAMERA_LABELS = {
  'wide':'🌅 Wide Shot','tracking':'🎯 Tracking','close-up':'🔍 Close-Up',
  'pov':'👁 POV','low-angle':'⬆ Low Angle','high-angle':'⬇ High Angle','medium':'▣ Medium'
};

// Location keyword map → background type
const LOCATION_MAP = [
  {k:['forest','woods','trees','jungle','wilderness'],l:'forest'},
  {k:['city','street','alley','road','urban','downtown','town'],l:'city'},
  {k:['room','library','house','home','indoor','inside','building','arena'],l:'indoor'},
  {k:['night','dark','darkness','midnight','shadow'],l:'night'},
  {k:['rooftop','roof','top','high','above'],l:'rooftop'},
  {k:['clearing','open','meadow','field','plain','bright'],l:'outdoor'},
];

// Scene splitters
const SCENE_SPLIT_WORDS = ['suddenly','meanwhile','later','finally','then','next','after','eventually','suddenly','but then','at last','soon','moments later','before long'];

// ─── MAIN PARSER ─────────────────────────────────────────────────────
function legacyParseStory(text) {
  // 1. Split into sentences
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

  // 2. Extract character names (capitalized words, not at sentence start)
  const charCandidates = {};
  sentences.forEach((sent,si) => {
    const words = sent.trim().split(/\s+/);
    words.forEach((w, wi) => {
      const clean = w.replace(/[^a-zA-Z]/g,'');
      if (!clean) return;
      // Capital, not first word, not in common word list
      const SKIP = new Set(['The','A','An','She','He','They','It','We','You','I','Her','His','Their','Its','And','But','Or','So','In','On','At','To','From','With','Through','Into','Over','Under','Around','Behind','The','That','This','These','Those','When','Where','What','Who','How','Then','Suddenly','Finally','After','Later','Soon','Before']);
      if (/^[A-Z]/.test(clean) && wi > 0 && !SKIP.has(clean) && clean.length > 2) {
        charCandidates[clean] = (charCandidates[clean] || 0) + 1;
      }
    });
  });
  // Keep names appearing ≥1 time (be inclusive for short stories)
  const characters = Object.entries(charCandidates)
    .filter(([,c]) => c >= 1)
    .map(([n]) => n)
    .slice(0, 6); // max 6 chars

  // Assign colors to characters
  const CHAR_COLORS = ['#FF4D2E','#2563EB','#1DB884','#F59E0B','#7C3AED','#EC4899'];
  const charColorMap = {};
  characters.forEach((c,i) => { charColorMap[c] = CHAR_COLORS[i % CHAR_COLORS.length]; });

  // 3. Group sentences into scenes
  const scenes = [];
  let sceneBuffer = [];
  let sceneIdx = 1;

  const flushScene = () => {
    if (!sceneBuffer.length) return;
    const joined = sceneBuffer.join(' ').trim();
    const scene = buildScene(joined, sceneIdx++, characters, charColorMap);
    if (scene) scenes.push(scene);
    sceneBuffer = [];
  };

  sentences.forEach((sent, si) => {
    const lower = sent.toLowerCase();
    const isSplitter = SCENE_SPLIT_WORDS.some(w => lower.includes(w));
    const isDialogue = sent.includes('"') || sent.includes('"') || sent.includes('"');

    if ((isSplitter || isDialogue) && sceneBuffer.length > 0) {
      flushScene();
    }
    sceneBuffer.push(sent.trim());
    // flush every 2 sentences max
    if (sceneBuffer.length >= 2) flushScene();
  });
  flushScene();

  // Limit to 12 scenes for performance
  return { scenes: scenes.slice(0, 12), characters, charColorMap };
}

function legacyBuildScene(text, idx, characters, charColorMap) {
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);

  // Detect character in this scene
  let mainChar = characters[0] || 'Hero';
  let charFound = false;
  for (const c of characters) {
    if (text.includes(c)) { mainChar = c; charFound = true; break; }
  }

  // Detect all characters present
  const presentChars = characters.filter(c => text.includes(c));
  if (presentChars.length === 0 && characters.length > 0) presentChars.push(characters[0]);

  // Detect action
  let action = 'idle';
  outer: for (const {k, a} of ACTION_MAP) {
    for (const kw of k) {
      if (lower.includes(kw)) { action = a; break outer; }
    }
  }

  // Detect emotion
  let emotion = 'neutral';
  for (const {k, e} of EMOTION_MAP) {
    for (const kw of k) {
      if (lower.includes(kw)) { emotion = e; break; }
    }
    if (emotion !== 'neutral') break;
  }

  // Detect location
  let location = 'outdoor';
  for (const {k, l} of LOCATION_MAP) {
    for (const kw of k) {
      if (new RegExp('\\b' + keywordPattern(kw) + '\\b', 'i').test(lower)) { location = l; break; }
    }
    if (location !== 'outdoor') break;
  }

  // Camera based on action
  const camera = CAMERA_RULES[action] || 'medium';

  // Extract dialogue (content inside quotes)
  const dialogueMatch = text.match(/["\u201C\u201D]([^"\u201C\u201D]+)["\u201C\u201D]/);
  const dialogue = dialogueMatch ? dialogueMatch[1].trim() : '';

  // Build short description (first 60 chars of text)
  const description = text.replace(/["\u201C\u201D]/g,'').trim().slice(0, 65);

  return {
    id: idx, text, description, mainChar, presentChars,
    action, emotion, camera, location, dialogue,
    charColorMap, characters
  };
}

// Enhanced parser override: richer names, ordered action beats, props, and interactions.
function parseStory(text) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const characters = extractCharacters(text, sentences);

  const CHAR_COLORS = ['#FF4D2E','#2563EB','#1DB884','#F59E0B','#7C3AED','#EC4899'];
  const charColorMap = {};
  characters.forEach((c,i) => { charColorMap[c] = CHAR_COLORS[i % CHAR_COLORS.length]; });

  const scenes = [];
  let sceneBuffer = [];
  let sceneIdx = 1;

  const flushScene = () => {
    if (!sceneBuffer.length) return;
    const joined = sceneBuffer.join(' ').trim();
    const scene = buildScene(joined, sceneIdx++, characters, charColorMap);
    if (scene) scenes.push(scene);
    sceneBuffer = [];
  };

  sentences.forEach(sent => {
    const lower = sent.toLowerCase();
    const isSplitter = SCENE_SPLIT_WORDS.some(w => lower.includes(w));
    const isDialogue = sent.includes('"') || sent.includes('\u201C') || sent.includes('\u201D');

    if ((isSplitter || isDialogue) && sceneBuffer.length > 0) flushScene();
    sceneBuffer.push(sent.trim());
    if (sceneBuffer.length >= 2) flushScene();
  });
  flushScene();

  return { scenes: scenes.slice(0, 12), characters, charColorMap };
}

function buildScene(text, idx, characters, charColorMap) {
  const lower = text.toLowerCase();
  const presentChars = characters.filter(c => textHasCharacter(text, c));
  if (presentChars.length === 0 && characters.length > 0) presentChars.push(characters[0]);

  const mainChar = presentChars[0] || characters[0] || 'Hero';
  const sceneCharacters = presentChars.length ? presentChars : [mainChar];
  const actionMatches = detectActionMatches(text, sceneCharacters, mainChar);
  const charActionMap = buildCharacterActionMap(actionMatches, sceneCharacters, mainChar);
  const actionSequence = makeTimedSegments(actionMatches.length ? actionMatches : [{id:'idle-0', index:0, action:'idle', keyword:'idle', actors:[mainChar]}]);
  const primaryAction = (actionMatches.find(m => m.action !== 'idle') || actionMatches[0] || {action:'idle'}).action;

  let emotion = 'neutral';
  for (const {k, e} of EMOTION_MAP) {
    for (const kw of k) {
      if (lower.includes(kw)) { emotion = e; break; }
    }
    if (emotion !== 'neutral') break;
  }

  let location = 'outdoor';
  for (const {k, l} of LOCATION_MAP) {
    for (const kw of k) {
      if (new RegExp('\\b' + keywordPattern(kw) + '\\b', 'i').test(lower)) { location = l; break; }
    }
    if (location !== 'outdoor') break;
  }

  const dialogueMatch = text.match(/["\u201C\u201D]([^"\u201C\u201D]+)["\u201C\u201D]/);
  const dialogue = dialogueMatch ? dialogueMatch[1].trim() : '';
  const description = text.replace(/["\u201C\u201D]/g,'').trim().slice(0, 65);

  return {
    id: idx, text, description, mainChar, presentChars: sceneCharacters,
    action: primaryAction, actionSequence, charActionMap,
    interactions: buildInteractions(actionMatches, charActionMap),
    props: detectProps(text),
    charPlans: buildCharacterPlans(text, sceneCharacters),
    emotion, camera: CAMERA_RULES[primaryAction] || 'medium',
    location, dialogue, charColorMap, characters
  };
}

function extractCharacters(text, sentences) {
  const SKIP = new Set([
    'The','A','An','She','He','They','It','We','You','I','Her','His','Their','Its',
    'And','But','Or','So','In','On','At','To','From','With','Through','Into','Over',
    'Under','Around','Behind','That','This','These','Those','When','Where','What',
    'Who','How','Then','Suddenly','Finally','After','Later','Soon','Before','Heist',
    'Golden','Banana','Scene','Story','Chapter','Stickman'
  ]);
  const counts = {};
  const order = [];
  const addCandidate = (raw, weight = 1) => {
    const name = normalizeCharacterName(raw);
    if (!name || SKIP.has(name)) return;
    if (!counts[name]) order.push(name);
    counts[name] = (counts[name] || 0) + weight;
  };

  const stickmanRe = /\bStickman\s+[A-Z0-9]\b/gi;
  let match;
  while ((match = stickmanRe.exec(text)) !== null) addCandidate(match[0], 3);

  ROLE_CHARACTER_NAMES.forEach(role => {
    const roleRe = new RegExp('\\b(?:the\\s+)?' + escapeRegExp(role) + '\\b', 'gi');
    if (roleRe.test(text)) addCandidate(role, 2);
  });

  const namedRe = /\bnamed\s+([A-Z][a-zA-Z]*(?:\s+and\s+[A-Z][a-zA-Z]*)*)/g;
  while ((match = namedRe.exec(text)) !== null) {
    match[1].split(/\s+and\s+/).forEach(name => addCandidate(name, 3));
  }

  sentences.forEach(sent => {
    sent.trim().split(/\s+/).forEach(w => {
      const clean = w.replace(/[^a-zA-Z]/g,'');
      if (!clean || SKIP.has(clean)) return;
      if (/^[A-Z]/.test(clean) && clean.length > 2) addCandidate(clean);
    });
  });

  return order.filter(name => counts[name] >= 1).slice(0, 8);
}

function normalizeCharacterName(raw) {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9\s]/g,'').replace(/\s+/g,' ');
  if (!cleaned) return '';
  const stickman = cleaned.match(/^stickman\s+([a-z0-9])$/i);
  if (stickman) return `Stickman ${stickman[1].toUpperCase()}`;
  const role = ROLE_CHARACTER_NAMES.find(r => r.toLowerCase() === cleaned.toLowerCase());
  if (role) return role;
  return cleaned.split(' ').map(part => part.length === 1 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1)).join(' ');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function characterRegex(name, flags = 'i') {
  return new RegExp('\\b' + escapeRegExp(name).replace(/\s+/g, '\\s+') + '\\b', flags);
}

function textHasCharacter(text, name) {
  return characterRegex(name).test(text);
}

function findCharacterMentions(text, characters) {
  const mentions = [];
  characters.forEach(name => {
    const re = characterRegex(name, 'gi');
    let match;
    while ((match = re.exec(text)) !== null) {
      mentions.push({name, index:match.index, end:match.index + match[0].length});
    }
  });
  return mentions.sort((a,b) => a.index - b.index || b.name.length - a.name.length);
}

function detectActionMatches(text, presentChars, mainChar) {
  const mentions = findCharacterMentions(text, presentChars);
  const matches = [];
  const seen = new Set();

  ACTION_MAP.forEach(({k, a}) => {
    k.forEach(keyword => {
      const re = new RegExp('\\b' + keywordPattern(keyword) + '\\b', 'gi');
      let match;
      while ((match = re.exec(text)) !== null) {
        const key = `${match.index}:${a}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const actionMatch = {
          id:`act-${matches.length}`,
          index:match.index,
          end:match.index + match[0].length,
          keyword:match[0],
          action:a,
          actors:inferActorsForAction(text, match.index, presentChars, mentions, mainChar, a)
        };
        actionMatch.participants = inferInteractionParticipants(text, actionMatch, presentChars, mentions);
        matches.push(actionMatch);
      }
    });
  });

  return collapseActionMatches(matches.sort((a,b) => a.index - b.index));
}

function keywordPattern(keyword) {
  if (/^high[-\s]?five/i.test(keyword)) return 'high[-\\s]?fived?';
  return escapeRegExp(keyword).replace(/\s+/g, '\\s+');
}

function collapseActionMatches(matches) {
  const collapsed = [];
  matches.forEach(match => {
    const prev = collapsed[collapsed.length - 1];
    if (prev && prev.action === match.action && Math.abs(prev.index - match.index) < 12) return;
    collapsed.push(match);
  });
  collapsed.forEach((match, i) => { match.id = `act-${i}`; });
  return collapsed;
}

function inferActorsForAction(text, index, presentChars, mentions, mainChar, action) {
  if (!presentChars.length) return [mainChar];
  const before = text.slice(Math.max(0, index - 55), index).toLowerCase();
  if (/\b(they|both|together|them|everyone|all)\b/.test(before)) return presentChars.slice();

  const sentenceStart = Math.max(
    text.lastIndexOf('.', index),
    text.lastIndexOf('!', index),
    text.lastIndexOf('?', index)
  ) + 1;
  const inSentence = mentions.filter(m => m.index <= index && m.index >= sentenceStart);
  const after = text.slice(index, Math.min(text.length, index + 45)).toLowerCase();
  if (INTERACTION_ACTIONS.has(action) && inSentence.length > 1 && /\b(him|her|them)\b/.test(after) && /\band\s*$/.test(before.trim().slice(-8))) {
    return [inSentence[0].name];
  }
  if (inSentence.length) return [inSentence[inSentence.length - 1].name];

  const beforeMentions = mentions.filter(m => m.index <= index);
  if (beforeMentions.length) return [beforeMentions[beforeMentions.length - 1].name];

  return [mainChar || presentChars[0]];
}

function inferInteractionParticipants(text, actionMatch, presentChars, mentions) {
  if (!INTERACTION_ACTIONS.has(actionMatch.action) || presentChars.length < 2) return [];
  if (actionMatch.action === 'highFive') return presentChars.slice(0, 2);

  const actor = actionMatch.actors[0] || presentChars[0];
  const sentenceEndCandidates = ['.', '!', '?']
    .map(p => text.indexOf(p, actionMatch.end))
    .filter(i => i >= 0);
  const sentenceEnd = sentenceEndCandidates.length ? Math.min(...sentenceEndCandidates) : text.length;
  const targetMention = mentions.find(m => m.index > actionMatch.index && m.index <= sentenceEnd && m.name !== actor);
  if (targetMention) return [actor, targetMention.name];

  const after = text.slice(actionMatch.end, sentenceEnd).toLowerCase();
  if (/\b(him|her|them|it)\b/.test(after)) {
    const other = presentChars.find(c => c !== actor);
    if (other) return [actor, other];
  }
  return [];
}

function makeTimedSegments(matches) {
  const total = Math.max(1, matches.length);
  return matches.map((match, i) => ({
    action:match.action,
    keyword:match.keyword,
    actors:match.actors || [],
    participants:match.participants || [],
    matchId:match.id,
    start:i / total,
    end:(i + 1) / total
  }));
}

function buildCharacterActionMap(actionMatches, presentChars, mainChar) {
  const map = {};
  const chars = presentChars.length ? presentChars : [mainChar];
  chars.forEach(charName => { map[charName] = []; });

  actionMatches.forEach(match => {
    const receivers = match.participants && match.participants.length ? match.participants : match.actors;
    const targets = receivers.length ? receivers : [mainChar];
    targets.forEach(charName => {
      if (!map[charName]) map[charName] = [];
      map[charName].push(match);
    });
  });

  Object.keys(map).forEach(charName => {
    const idle = {id:`idle-${charName}`, action:'idle', keyword:'idle', actors:[charName], participants:[], index:0};
    map[charName] = makeTimedSegments(map[charName].length ? map[charName] : [idle]);
  });
  return map;
}

function buildInteractions(actionMatches, charActionMap) {
  return actionMatches
    .filter(match => match.participants && match.participants.length >= 2)
    .map(match => {
      const lead = match.participants[0];
      const seg = (charActionMap[lead] || []).find(s => s.matchId === match.id) || {start:0, end:1};
      return {
        action:match.action,
        participants:match.participants.slice(0, 2),
        matchId:match.id,
        start:seg.start,
        end:seg.end
      };
    });
}

function detectProps(text) {
  const lower = text.toLowerCase();
  return PROPS_MAP
    .filter(prop => prop.keywords.some(kw => new RegExp('\\b' + keywordPattern(kw) + '\\b', 'i').test(lower)))
    .map(prop => ({type:prop.type}));
}

function buildCharacterPlans(text, presentChars) {
  const lower = text.toLowerCase();
  const mentions = findCharacterMentions(text, presentChars);
  const plans = {};
  presentChars.forEach(charName => { plans[charName] = {entry:null, exit:null, carries:[]}; });

  presentChars.forEach(charName => {
    const charMentions = mentions.filter(m => m.name === charName);
    const windows = charMentions.length ? charMentions.map(m => sentenceWindow(lower, m.index)) : [lower];
    windows.forEach(around => {
      if (/\b(enter|enters|entered|arrive|arrives|arrived|walks|walked|runs|ran)\b/.test(around)) {
        if (/from\s+the\s+left/.test(around)) plans[charName].entry = 'left';
        if (/from\s+the\s+right/.test(around)) plans[charName].entry = 'right';
      }
      if (/\b(run|runs|ran|sprint|sprinted|dash|dashed|bolt|bolted)\b[\s\S]{0,35}\boff\s+(?:the\s+)?screen\b/.test(around) || /\boffscreen\b/.test(around)) {
        plans[charName].exit = /left/.test(around) ? 'left' : 'right';
      }
      if (/\bwith\s+(?:a\s+|the\s+)?ladder\b/.test(around) || /\b(carry|carries|carried|carrying)\b[\s\S]{0,25}\bladder\b/.test(around)) {
        if (!plans[charName].carries.includes('ladder')) plans[charName].carries.push('ladder');
      }
    });
  });

  if (presentChars.length === 1) {
    const only = presentChars[0];
    if (/enters?\s+from\s+the\s+left/.test(lower)) plans[only].entry = 'left';
    if (/enters?\s+from\s+the\s+right/.test(lower)) plans[only].entry = 'right';
    if (/\boff\s+(?:the\s+)?screen\b/.test(lower)) plans[only].exit = /left/.test(lower) ? 'left' : 'right';
  }

  return plans;
}

function sentenceWindow(text, index) {
  const start = Math.max(text.lastIndexOf('.', index), text.lastIndexOf('!', index), text.lastIndexOf('?', index)) + 1;
  const ends = ['.', '!', '?'].map(p => text.indexOf(p, index)).filter(i => i >= 0);
  const end = ends.length ? Math.min(...ends) : text.length;
  return text.slice(start, end);
}

function getActiveSegment(segments, progress) {
  if (!segments || !segments.length) return {action:'idle', start:0, end:1, localProgress:progress};
  const clamped = clamp01(progress);
  const found = segments.find(seg => clamped >= seg.start && clamped <= seg.end) || segments[segments.length - 1];
  const span = Math.max(0.001, found.end - found.start);
  return {...found, localProgress:clamp01((clamped - found.start) / span)};
}

function getActiveInteraction(scene, charName, progress) {
  const interactions = scene.interactions || [];
  return interactions.find(interaction =>
    interaction.participants.includes(charName) &&
    progress >= interaction.start &&
    progress <= interaction.end
  ) || null;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function lerp(a, b, p) {
  return a + (b - a) * p;
}

function easeInOut(p) {
  const v = clamp01(p);
  return v * v * (3 - 2 * v);
}

// ══════════════════════════════════════════════════════════════════════
// ANIMATION ENGINE — HTML5 Canvas + requestAnimationFrame
// ══════════════════════════════════════════════════════════════════════

const CANVAS_MODES = {
  '16:9': {w:560, h:315},
  '9:16': {w:315, h:560}
};

let canvas, ctx;
let scenes = [], currentSceneIdx = 0, characters = [], charColorMap = {};
let isPlaying = false, animFrame = null;
let frameT = 0; // 0-1 within scene
let sceneDuration = 4; // seconds
let animSpeed = 1;
let exportMode = false;
let currentAspect = '16:9';
let isRecording = false;
let mediaRecorder = null, recordedChunks = [];

const BG_COLORS = {
  forest: { sky:'#1a3a1a', ground:'#0f2a0f', mid:'#2d5a2d', accent:'#4a8a4a' },
  city:   { sky:'#1a1a3a', ground:'#2a2a3a', mid:'#3a3a5a', accent:'#5a5a8a' },
  indoor: { sky:'#2a1f1a', ground:'#1a140f', mid:'#3a2a1f', accent:'#5a4030' },
  night:  { sky:'#050510', ground:'#0a0a1a', mid:'#10102a', accent:'#1a1a3a' },
  rooftop:{ sky:'#1a2a3a', ground:'#2a3a2a', mid:'#1a3a4a', accent:'#2a5a6a' },
  outdoor:{ sky:'#1a2a4a', ground:'#1a3a1a', mid:'#2a4a2a', accent:'#3a6a3a' },
};

// STICKMAN DRAWING ENGINE
function drawStickman(ctx, x, y, scale, color, action, emotion, t, facing, label) {
  const s = scale;
  ctx.save();

  // Mirror if facing left
  if (facing === 'left') {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-x, 0);
  }

  if (action === 'backflip') {
    const flipP = clamp01(t);
    const pivotY = y - 16 * s;
    ctx.translate(x, pivotY);
    ctx.rotate(-flipP * Math.PI * 2);
    ctx.translate(-x, -pivotY);
  }

  // Animation parameters based on action + t
  let walkPhase = 0, armSwing = 0, legSwing = 0, bodyBob = 0, armRaise = 0;

  switch(action) {
    case 'walk':
      walkPhase = Math.sin(t * Math.PI * 2 * 2);
      legSwing = walkPhase * 18;
      armSwing = -walkPhase * 14;
      bodyBob = Math.abs(Math.sin(t * Math.PI * 4)) * 2;
      break;
    case 'sneak':
      walkPhase = Math.sin(t * Math.PI * 2 * 1.4);
      legSwing = walkPhase * 10;
      armSwing = -walkPhase * 8;
      bodyBob = 5 + Math.abs(Math.sin(t * Math.PI * 3)) * 1.5;
      armRaise = -10;
      break;
    case 'run':
      walkPhase = Math.sin(t * Math.PI * 2 * 3.5);
      legSwing = walkPhase * 28;
      armSwing = -walkPhase * 22;
      bodyBob = Math.abs(Math.sin(t * Math.PI * 7)) * 4;
      break;
    case 'climb':
      walkPhase = Math.sin(t * Math.PI * 2 * 2.6);
      legSwing = walkPhase * 24;
      armSwing = -walkPhase * 24;
      armRaise = 30 + Math.abs(walkPhase) * 28;
      bodyBob = Math.sin(t * Math.PI * 2) * 1.5;
      break;
    case 'jump':
      bodyBob = -Math.sin(t * Math.PI) * 20 * s;
      armRaise = Math.sin(t * Math.PI) * 30;
      legSwing = Math.sin(t * Math.PI) * 20;
      break;
    case 'backflip':
      bodyBob = -Math.sin(clamp01(t) * Math.PI) * 16;
      armRaise = 45;
      legSwing = Math.sin(clamp01(t) * Math.PI * 2) * 22;
      break;
    case 'talk':
      armSwing = Math.sin(t * Math.PI * 2 * 1.5) * 10;
      bodyBob = Math.sin(t * Math.PI * 2 * 2) * 1.5;
      break;
    case 'attack':
      armRaise = Math.sin(t * Math.PI * 3) * 40;
      legSwing = Math.sin(t * Math.PI * 2) * 15;
      bodyBob = Math.sin(t * Math.PI * 2) * 3;
      break;
    case 'dodge':
      legSwing = Math.sin(t * Math.PI * 2) * 25;
      bodyBob = Math.cos(t * Math.PI * 2) * 5;
      break;
    case 'wave':
      armRaise = 60 + Math.sin(t * Math.PI * 4) * 25;
      break;
    case 'celebrate':
      armRaise = 50 + Math.sin(t * Math.PI * 4) * 20;
      bodyBob = Math.abs(Math.sin(t * Math.PI * 4)) * 4;
      legSwing = Math.sin(t * Math.PI * 4) * 10;
      break;
    case 'think':
      armRaise = 20;
      bodyBob = Math.sin(t * Math.PI * 2) * 1.5;
      break;
    case 'crouch':
      bodyBob = 8;
      legSwing = 15;
      break;
    case 'sit':
      bodyBob = 11;
      legSwing = 32;
      armSwing = -6;
      break;
    case 'hide':
      bodyBob = 14;
      legSwing = 20;
      break;
    case 'look':
      armSwing = Math.sin(t * Math.PI * 2) * 5;
      break;
    case 'grab':
      armRaise = 25 + Math.sin(t * Math.PI * 2) * 15;
      break;
    case 'pull':
      armRaise = 35 + Math.sin(t * Math.PI * 2) * 10;
      armSwing = 12;
      bodyBob = Math.sin(t * Math.PI * 2) * 2;
      break;
    case 'highFive':
      armRaise = 72 + Math.sin(t * Math.PI * 4) * 10;
      bodyBob = Math.abs(Math.sin(t * Math.PI * 2)) * 2;
      break;
    default: // idle
      bodyBob = Math.sin(t * Math.PI * 2) * 2;
      armSwing = Math.sin(t * Math.PI * 2 * 0.7) * 3;
  }

  const cx = x;
  const baseY = y + bodyBob * s;
  const headR = 10 * s;
  const bodyLen = 26 * s;
  const legLen = 22 * s;
  const armLen = 16 * s;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(cx, y + (bodyLen + legLen + headR + 6) * s, 14*s, 4*s, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // Head
  const headY = baseY - (bodyLen + headR + 2) * s;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.globalAlpha = 0.15;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();

  // FACE (emotion-based)
  drawFace(ctx, cx, headY, headR, emotion, t, color, s);

  // Neck
  const neckY = headY + headR;
  const shoulderY = baseY - bodyLen * s;

  // Body
  ctx.beginPath();
  ctx.moveTo(cx, neckY);
  ctx.lineTo(cx, baseY);
  ctx.stroke();

  // Arms
  const armStartY = shoulderY + 6 * s;
  // Right arm
  const rightArmAngle = (armSwing + armRaise) * (Math.PI / 180);
  ctx.beginPath();
  ctx.moveTo(cx, armStartY);
  ctx.lineTo(cx + Math.sin(rightArmAngle + 0.5) * armLen, armStartY + Math.cos(rightArmAngle + 0.5) * armLen);
  ctx.stroke();
  // Left arm
  const leftArmAngle = (-armSwing + armRaise * 0.6) * (Math.PI / 180);
  ctx.beginPath();
  ctx.moveTo(cx, armStartY);
  ctx.lineTo(cx - Math.sin(leftArmAngle + 0.3) * armLen, armStartY + Math.cos(leftArmAngle + 0.3) * armLen);
  ctx.stroke();

  // Legs
  const hipY = baseY;
  const legAngle = legSwing * (Math.PI / 180);
  // Right leg
  ctx.beginPath();
  ctx.moveTo(cx, hipY);
  ctx.lineTo(cx + Math.sin(legAngle) * legLen, hipY + Math.cos(legAngle) * legLen);
  ctx.stroke();
  // Left leg
  ctx.beginPath();
  ctx.moveTo(cx, hipY);
  ctx.lineTo(cx - Math.sin(legAngle * 0.8 + 0.3) * legLen, hipY + Math.cos(legAngle * 0.8) * legLen);
  ctx.stroke();

  // Character label
  if (label) {
    ctx.save();
    if (facing === 'left') {
      ctx.translate(cx, 0); ctx.scale(-1,1); ctx.translate(-cx,0);
    }
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.font = `bold ${Math.round(8*s)}px 'DM Sans',sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, headY - headR - 5*s);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  ctx.restore();
}

function drawFace(ctx, cx, cy, r, emotion, t, color, s) {
  const eyeOff = r * 0.32;
  const eyeY = cy - r * 0.1;
  const blinkH = Math.abs(Math.sin(t * Math.PI * 2 * 0.08)) > 0.93 ? 0.3 : 2.5 * s;

  ctx.fillStyle = color;

  // Eyes
  ctx.beginPath(); ctx.ellipse(cx - eyeOff, eyeY, 1.8*s, blinkH, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + eyeOff, eyeY, 1.8*s, blinkH, 0, 0, Math.PI*2); ctx.fill();

  // Pupils (for curious/look)
  if (emotion === 'curious') {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(cx - eyeOff + 0.5*s, eyeY - 0.5*s, 0.7*s, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + eyeOff + 0.5*s, eyeY - 0.5*s, 0.7*s, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = color;
  }

  // Eyebrows
  ctx.lineWidth = 1.6 * s;
  const ebY = eyeY - r * 0.35;
  if (emotion === 'anger') {
    // Angry V-shape eyebrows
    ctx.beginPath(); ctx.moveTo(cx - eyeOff - 5*s, ebY - 3*s); ctx.lineTo(cx - eyeOff + 4*s, ebY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + eyeOff + 5*s, ebY - 3*s); ctx.lineTo(cx + eyeOff - 4*s, ebY); ctx.stroke();
  } else if (emotion === 'sad') {
    ctx.beginPath(); ctx.moveTo(cx - eyeOff - 4*s, ebY); ctx.lineTo(cx - eyeOff + 4*s, ebY - 3*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + eyeOff - 4*s, ebY - 3*s); ctx.lineTo(cx + eyeOff + 4*s, ebY); ctx.stroke();
  } else if (emotion === 'surprise' || emotion === 'fear') {
    ctx.beginPath(); ctx.moveTo(cx - eyeOff - 4*s, ebY - 3*s); ctx.lineTo(cx - eyeOff + 4*s, ebY - 3*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + eyeOff - 4*s, ebY - 3*s); ctx.lineTo(cx + eyeOff + 4*s, ebY - 3*s); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - eyeOff - 4*s, ebY - 1*s); ctx.lineTo(cx - eyeOff + 4*s, ebY - 1*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + eyeOff - 4*s, ebY - 1*s); ctx.lineTo(cx + eyeOff + 4*s, ebY - 1*s); ctx.stroke();
  }

  // Mouth
  ctx.lineWidth = 1.8 * s;
  const mouthY = cy + r * 0.35;
  const mouthW = r * 0.55;
  ctx.beginPath();
  if (emotion === 'happy') {
    ctx.arc(cx, mouthY - 1*s, mouthW, 0.2, Math.PI - 0.2);
  } else if (emotion === 'sad') {
    ctx.arc(cx, mouthY + mouthW * 0.8, mouthW, Math.PI + 0.25, -0.25);
  } else if (emotion === 'anger') {
    ctx.moveTo(cx - mouthW, mouthY + 1*s); ctx.lineTo(cx + mouthW, mouthY - 1*s);
  } else if (emotion === 'surprise' || emotion === 'fear') {
    ctx.ellipse(cx, mouthY, mouthW * 0.55, mouthW * 0.65, 0, 0, Math.PI*2);
  } else if (emotion === 'curious') {
    ctx.moveTo(cx - mouthW, mouthY); ctx.quadraticCurveTo(cx, mouthY + mouthW * 0.4, cx + mouthW, mouthY);
  } else {
    ctx.moveTo(cx - mouthW, mouthY); ctx.lineTo(cx + mouthW, mouthY);
  }
  ctx.stroke();

  // Fear sweat drop
  if (emotion === 'fear') {
    ctx.fillStyle = 'rgba(100,180,255,0.7)';
    ctx.beginPath();
    ctx.arc(cx + r * 0.6, cy - r * 0.1, 2.5*s, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = color;
  }
}

// BACKGROUND RENDERER
function drawBackground(ctx, W, H, location, t) {
  const pal = BG_COLORS[location] || BG_COLORS.outdoor;

  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.65);
  skyGrad.addColorStop(0, pal.sky);
  skyGrad.addColorStop(1, pal.mid);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H * 0.65);

  // Stars (for night/forest)
  if (location === 'night' || location === 'forest') {
    for (let i = 0; i < 40; i++) {
      const sx = (i * 137.5) % W;
      const sy = (i * 97.3) % (H * 0.55);
      const alpha = 0.3 + 0.4 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath(); ctx.arc(sx, sy, 0.8 + (i%3)*0.5, 0, Math.PI*2); ctx.fill();
    }
  }

  // Location-specific elements
  if (location === 'forest') {
    // Trees
    for (let i = 0; i < 6; i++) {
      const tx = (W / 5) * (i + 0.5);
      const ty = H * 0.35;
      const tr = 18 + (i%3)*8;
      ctx.fillStyle = ['#1a4a1a','#2a5a2a','#1f4f1f'][i%3];
      ctx.beginPath();
      ctx.moveTo(tx, ty - tr*1.5); ctx.lineTo(tx + tr, ty + tr*0.5); ctx.lineTo(tx - tr, ty + tr*0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a3a2a';
      ctx.fillRect(tx-5, ty + tr*0.5, 10, 20);
    }
  } else if (location === 'city') {
    // Buildings
    for (let i = 0; i < 8; i++) {
      const bx = (W/7)*(i+0.2);
      const bh = 40 + (i%4)*25;
      const bw = 28 + (i%3)*12;
      ctx.fillStyle = ['#2a2a4a','#3a3a5a','#252545'][i%3];
      ctx.fillRect(bx, H*0.65 - bh, bw, bh);
      // Windows
      for (let wy = 0; wy < bh-10; wy += 12) {
        for (let wx = 4; wx < bw-6; wx += 10) {
          ctx.fillStyle = Math.random() > 0.3 ? 'rgba(255,220,100,0.4)' : 'rgba(255,255,255,0.05)';
          ctx.fillRect(bx + wx, H*0.65 - bh + wy + 4, 6, 6);
        }
      }
    }
  } else if (location === 'indoor') {
    // Back wall
    ctx.fillStyle = '#3a2a1f';
    ctx.fillRect(0, H*0.2, W, H*0.45);
    // Floor line
    ctx.fillStyle = '#2a1a0f';
    ctx.fillRect(0, H*0.65, W, H*0.05);
    // Shelf/furniture hint
    ctx.fillStyle = '#5a3a2a';
    ctx.fillRect(W*0.1, H*0.35, W*0.8, 6);
  } else if (location === 'rooftop') {
    // Edge
    ctx.fillStyle = '#3a4a5a';
    ctx.fillRect(0, H*0.60, W, 10);
    // Chimney
    ctx.fillStyle = '#2a3a4a';
    ctx.fillRect(W*0.7, H*0.45, 24, H*0.2);
  }

  // Ground
  const groundGrad = ctx.createLinearGradient(0, H*0.63, 0, H);
  groundGrad.addColorStop(0, pal.mid);
  groundGrad.addColorStop(0.3, pal.ground);
  groundGrad.addColorStop(1, '#050505');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, H * 0.63, W, H * 0.37);

  // Ground line glow
  ctx.fillStyle = pal.accent + '33';
  ctx.fillRect(0, H*0.63, W, 3);

  // Perspective lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(W/2, H*0.63);
    ctx.lineTo((W/5)*i, H);
    ctx.stroke();
  }
}

function drawSceneProps(ctx, props, W, H, groundY, t) {
  const layouts = buildPropLayouts(props, W, H, groundY);
  const order = ['wall','ladder','pedestal','banana','bench'];
  order.forEach(type => {
    const layout = layouts[type];
    if (!layout) return;
    if (type === 'wall') drawWallProp(ctx, layout, t);
    if (type === 'ladder') drawLadderProp(ctx, layout, t);
    if (type === 'pedestal') drawPedestalProp(ctx, layout);
    if (type === 'banana') drawBananaProp(ctx, layout, t);
    if (type === 'bench') drawBenchProp(ctx, layout);
  });
  return layouts;
}

function buildPropLayouts(props, W, H, groundY) {
  const layouts = {};
  (props || []).forEach(prop => {
    if (layouts[prop.type]) return;
    if (prop.type === 'wall') {
      const h = Math.max(42, H * 0.22);
      layouts.wall = {x:W * 0.52, y:groundY - h + 18, w:Math.max(42, W * 0.11), h};
    } else if (prop.type === 'ladder') {
      const h = Math.max(90, H * 0.38);
      layouts.ladder = {x:W * 0.63, bottomY:groundY + 24, topY:groundY + 24 - h, h, w:Math.max(24, W * 0.06)};
    } else if (prop.type === 'pedestal') {
      const h = Math.max(42, H * 0.18);
      const w = Math.max(46, W * 0.12);
      layouts.pedestal = {x:W * 0.52, topY:groundY - h * 0.35, baseY:groundY + h * 0.65, w, h};
    } else if (prop.type === 'banana') {
      layouts.banana = {x:W * 0.52, y:groundY - H * 0.18, w:Math.max(28, W * 0.08)};
    } else if (prop.type === 'bench') {
      layouts.bench = {x:W * 0.55, seatY:groundY + 12, w:Math.max(92, W * 0.28), h:Math.max(36, H * 0.12)};
    }
  });

  if (layouts.banana && layouts.pedestal) {
    layouts.banana.x = layouts.pedestal.x;
    layouts.banana.y = layouts.pedestal.topY - 12;
  }
  return layouts;
}

function drawWallProp(ctx, wall, t) {
  ctx.save();
  const grad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
  grad.addColorStop(0, '#7D8794');
  grad.addColorStop(1, '#3C4652');
  ctx.fillStyle = grad;
  roundRect(ctx, wall.x - wall.w/2, wall.y, wall.w, wall.h, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  for (let y = wall.y + 12; y < wall.y + wall.h; y += 14) {
    ctx.beginPath(); ctx.moveTo(wall.x - wall.w/2 + 3, y); ctx.lineTo(wall.x + wall.w/2 - 3, y); ctx.stroke();
  }
  for (let y = wall.y + 6, row = 0; y < wall.y + wall.h - 6; y += 14, row++) {
    for (let x = wall.x - wall.w/2 + (row % 2 ? 12 : 0); x < wall.x + wall.w/2; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, Math.min(y + 12, wall.y + wall.h)); ctx.stroke();
    }
  }
  ctx.fillStyle = `rgba(255,218,120,${0.12 + Math.sin(t * 2) * 0.04})`;
  ctx.fillRect(wall.x - wall.w/2, wall.y, wall.w, 3);
  ctx.restore();
}

function drawLadderProp(ctx, ladder, t) {
  ctx.save();
  ctx.strokeStyle = '#D7A044';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const sway = Math.sin(t * 1.4) * 1.2;
  const left = ladder.x - ladder.w/2 + sway;
  const right = ladder.x + ladder.w/2 + sway;
  ctx.beginPath(); ctx.moveTo(left, ladder.bottomY); ctx.lineTo(left + 8, ladder.topY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(right, ladder.bottomY); ctx.lineTo(right + 8, ladder.topY); ctx.stroke();
  ctx.strokeStyle = '#F2C36D';
  ctx.lineWidth = 2.4;
  for (let y = ladder.bottomY - 12; y > ladder.topY + 6; y -= 17) {
    const p = (ladder.bottomY - y) / ladder.h;
    ctx.beginPath();
    ctx.moveTo(left + p * 8, y);
    ctx.lineTo(right + p * 8, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPedestalProp(ctx, ped) {
  ctx.save();
  const grad = ctx.createLinearGradient(ped.x, ped.topY, ped.x, ped.baseY);
  grad.addColorStop(0, '#8D6A3E');
  grad.addColorStop(1, '#3F2A18');
  ctx.fillStyle = grad;
  ctx.fillRect(ped.x - ped.w * 0.35, ped.topY, ped.w * 0.7, ped.baseY - ped.topY);
  ctx.fillStyle = '#B88746';
  roundRect(ctx, ped.x - ped.w/2, ped.topY - 7, ped.w, 10, 3);
  ctx.fill();
  roundRect(ctx, ped.x - ped.w/2, ped.baseY - 5, ped.w, 10, 3);
  ctx.fill();
  ctx.restore();
}

function drawBananaProp(ctx, banana, t) {
  ctx.save();
  ctx.translate(banana.x, banana.y + Math.sin(t * 2) * 2);
  ctx.strokeStyle = '#FFE65C';
  ctx.lineWidth = Math.max(7, banana.w * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, banana.w * 0.38, Math.PI * 0.15, Math.PI * 0.88);
  ctx.stroke();
  ctx.strokeStyle = '#B97818';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-banana.w * 0.27, banana.w * 0.1); ctx.lineTo(-banana.w * 0.36, banana.w * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(banana.w * 0.23, -banana.w * 0.1); ctx.lineTo(banana.w * 0.33, -banana.w * 0.16); ctx.stroke();
  ctx.restore();
}

function drawBenchProp(ctx, bench) {
  ctx.save();
  ctx.fillStyle = '#7A4A2A';
  roundRect(ctx, bench.x - bench.w/2, bench.seatY - 4, bench.w, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#9B6136';
  roundRect(ctx, bench.x - bench.w/2, bench.seatY - bench.h * 0.45, bench.w, 8, 3);
  ctx.fill();
  ctx.strokeStyle = '#3B2417';
  ctx.lineWidth = 3;
  [-0.36, 0.36].forEach(offset => {
    const lx = bench.x + bench.w * offset;
    ctx.beginPath(); ctx.moveTo(lx, bench.seatY + 2); ctx.lineTo(lx - 5, bench.seatY + bench.h * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx, bench.seatY - bench.h * 0.45); ctx.lineTo(lx, bench.seatY - 4); ctx.stroke();
  });
  ctx.restore();
}

function drawCarriedProp(ctx, type, x, y, scale, facing, t) {
  if (type !== 'ladder') return;
  ctx.save();
  const dir = facing === 'left' ? -1 : 1;
  ctx.translate(x - dir * 18 * scale, y - 28 * scale);
  ctx.rotate(dir * -0.45);
  ctx.strokeStyle = '#E5AE57';
  ctx.lineWidth = 2.2 * scale;
  ctx.lineCap = 'round';
  const h = 58 * scale;
  const w = 18 * scale;
  ctx.beginPath(); ctx.moveTo(-w/2, h/2); ctx.lineTo(-w/2, -h/2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w/2, h/2); ctx.lineTo(w/2, -h/2); ctx.stroke();
  for (let yy = -h/2 + 8 * scale; yy < h/2; yy += 13 * scale) {
    ctx.beginPath(); ctx.moveTo(-w/2, yy); ctx.lineTo(w/2, yy + Math.sin(t + yy) * 0.5); ctx.stroke();
  }
  ctx.restore();
}

// CAMERA TRANSFORMS
function applyCameraTransform(ctx, W, H, camera, t) {
  ctx.save();
  switch(camera) {
    case 'close-up':
      ctx.translate(W*0.5, H*0.5);
      ctx.scale(1.7, 1.7);
      ctx.translate(-W*0.5, -H*0.5);
      ctx.translate(W*0.05*Math.sin(t*Math.PI*2*0.3), 0);
      break;
    case 'wide':
      ctx.translate(W*0.5, H*0.5);
      ctx.scale(0.88, 0.88);
      ctx.translate(-W*0.5, -H*0.5);
      break;
    case 'tracking':
      ctx.translate(Math.sin(t*Math.PI*2*0.5)*W*0.04, 0);
      break;
    case 'low-angle':
      ctx.translate(W*0.5, H*0.5);
      ctx.scale(1.15, 1.15);
      ctx.translate(-W*0.5, -H*0.6);
      break;
    case 'high-angle':
      ctx.translate(W*0.5, H*0.5);
      ctx.scale(0.95, 0.95);
      ctx.translate(-W*0.5, -H*0.35);
      break;
    case 'pov':
      ctx.translate(Math.sin(t*Math.PI*2*0.4)*W*0.02, Math.cos(t*Math.PI*2*0.3)*H*0.01);
      break;
    default: // medium
      break;
  }
}

// SUBTITLE SYSTEM
function drawSubtitles(ctx, W, H, text, t, sceneProgress) {
  if (!text) return;
  const alpha = Math.min(1, sceneProgress * 8) * Math.min(1, (1 - sceneProgress) * 8);
  if (alpha <= 0) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  const fontSize = Math.round(W * 0.03);
  ctx.font = `600 ${fontSize}px 'DM Sans',sans-serif`;

  // Word wrap
  const maxW = W * 0.82;
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';
  for (const word of words) {
    const test = currentLine ? currentLine + ' ' + word : word;
    if (ctx.measureText(test).width > maxW) {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = test;
    }
  }
  if (currentLine) lines.push(currentLine);

  const lineH = fontSize * 1.4;
  const padX = 14, padY = 8;
  const boxH = lines.length * lineH + padY * 2;
  const boxY = H - boxH - 18;
  const boxW = Math.min(maxW + padX * 2, W * 0.88);
  const boxX = (W - boxW) / 2;

  // Background
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  roundRect(ctx, boxX, boxY, boxW, boxH, 7);
  ctx.fill();

  // Text
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((line, i) => {
    ctx.fillText(line, W/2, boxY + padY + i * lineH);
  });

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// SCENE TRANSITION
function drawTransition(ctx, W, H, progress, type) {
  if (progress <= 0 || progress >= 1) return;
  // Fade
  const alpha = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// EMOTION PARTICLES
function drawEmotionParticles(ctx, charX, charY, emotion, t, W, H) {
  if (emotion === 'neutral' || emotion === 'curious') return;
  const symbols = {
    happy:['★','✦','♪','☆'],
    sad:['💧','·','·'],
    fear:['!','?','!'],
    anger:['!','!!','#'],
    surprise:['!','★','?']
  };
  const colors = {
    happy:'rgba(255,200,0,', sad:'rgba(100,150,255,',
    fear:'rgba(180,100,255,', anger:'rgba(255,80,50,',
    surprise:'rgba(100,255,180,'
  };
  const syms = symbols[emotion] || [];
  const col = colors[emotion] || 'rgba(255,255,255,';
  syms.forEach((sym, i) => {
    const phase = (t * 1.5 + i * 0.4) % 1;
    const px = charX + (i - syms.length/2) * 20 + Math.sin(t*3+i)*8;
    const py = charY - 20 - phase * 35;
    const alpha = Math.max(0, (1 - phase) * 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col + alpha + ')';
    ctx.font = `bold 11px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(sym, px, py);
    ctx.restore();
  });
}

// MAIN RENDER LOOP
let lastTime = 0;
let sceneElapsed = 0;

function renderScene(scene, W, H, sceneProgress, t) {
  ctx.clearRect(0, 0, W, H);

  applyCameraTransform(ctx, W, H, scene.camera, t);

  drawBackground(ctx, W, H, scene.location, t);

  // Draw characters
  const chars = scene.presentChars.length > 0 ? scene.presentChars : [scene.mainChar];
  const groundY = H * 0.73;
  const propLayouts = drawSceneProps(ctx, scene.props || [], W, H, groundY, t);

  chars.forEach((charName, i) => {
    const n = chars.length;
    const color = scene.charColorMap[charName] || '#FFFFFF';
    const scaleMap = {'close-up':1.4,'wide':0.75,'medium':1.0,'tracking':0.95,'low-angle':1.1,'high-angle':0.85,'pov':1.2};
    const scale = scaleMap[scene.camera] || 1.0;
    const segment = getActiveSegment((scene.charActionMap || {})[charName], sceneProgress);
    const action = segment.action || 'idle';
    const emotion = i === 0 ? scene.emotion : 'neutral';
    const pose = computeCharacterPose(scene, charName, i, chars, W, groundY, propLayouts, sceneProgress, segment, scale);
    const plan = (scene.charPlans || {})[charName] || {};
    if (plan.carries && plan.carries.includes('ladder') && action !== 'climb') {
      drawCarriedProp(ctx, 'ladder', pose.x, pose.y, scale, pose.facing, t);
    }

    drawStickman(ctx, pose.x, pose.y, scale, color, action, emotion, segment.localProgress, pose.facing, charName);
    drawEmotionParticles(ctx, pose.x, pose.y - 60 * scale, emotion, t, W, H);
  });

  ctx.restore(); // restore camera transform

  // Dialogue subtitle
  const subText = scene.dialogue || '';
  drawSubtitles(ctx, W, H, subText, t, sceneProgress);

  // Scene caption (description)
  if (sceneProgress < 0.25) {
    const alpha = Math.min(1, sceneProgress * 10);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `600 ${Math.round(W*0.022)}px 'DM Sans',sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'left';
    ctx.fillText(`Scene ${scene.id}`, 14, 28);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

function baseCharacterX(index, count, W) {
  if (count === 1) return W * 0.5;
  if (count === 2) return index === 0 ? W * 0.33 : W * 0.67;
  return W * (0.25 + index * (0.5 / (count - 1)));
}

function computeCharacterPose(scene, charName, index, chars, W, groundY, propLayouts, sceneProgress, segment, scale) {
  const count = chars.length;
  const baseX = baseCharacterX(index, count, W);
  const plan = (scene.charPlans || {})[charName] || {};
  const action = segment.action || 'idle';
  let x = baseX;
  let y = groundY;
  let facing = index > 0 ? 'left' : 'right';

  if (['walk','run','sneak'].includes(action) && !plan.entry && !plan.exit) {
    const span = action === 'run' ? W * 0.28 : W * 0.18;
    x += (segment.localProgress - 0.5) * span;
  }

  if (plan.entry) {
    const entryEnd = Math.min(0.5, Math.max(0.28, segment.end || 0.35));
    if (sceneProgress <= entryEnd) {
      const fromX = plan.entry === 'left' ? -W * 0.15 : W * 1.15;
      x = lerp(fromX, baseX, easeInOut(sceneProgress / entryEnd));
      facing = plan.entry === 'left' ? 'right' : 'left';
    }
  }

  if (plan.exit) {
    const exitStart = 0.55;
    if (sceneProgress >= exitStart) {
      const toX = plan.exit === 'left' ? -W * 0.18 : W * 1.18;
      x = lerp(x, toX, easeInOut((sceneProgress - exitStart) / (1 - exitStart)));
      facing = plan.exit === 'left' ? 'left' : 'right';
    }
  }

  const interaction = getActiveInteraction(scene, charName, sceneProgress);
  if (interaction) {
    const pairIndex = Math.max(0, interaction.participants.indexOf(charName));
    const side = pairIndex === 0 ? -1 : 1;
    const span = Math.max(0.001, interaction.end - interaction.start);
    const p = easeInOut((sceneProgress - interaction.start) / span);
    const meetX = W * 0.5 + side * 16 * scale;
    if (interaction.action === 'pull' && propLayouts.bench) {
      const benchX = propLayouts.bench.x + side * Math.min(30, propLayouts.bench.w * 0.18);
      x = p < 0.45
        ? lerp(baseX, meetX, easeInOut(p / 0.45))
        : lerp(meetX, benchX, easeInOut((p - 0.45) / 0.55));
    } else {
      x = lerp(baseX, meetX, p);
    }
    facing = pairIndex === 0 ? 'right' : 'left';
  }

  if (propLayouts.ladder && action === 'climb') {
    const ladder = propLayouts.ladder;
    x = ladder.x + (index % 2 === 0 ? -5 : 5) * scale;
    y = lerp(ladder.bottomY - 10, ladder.topY + 38 * scale, easeInOut(segment.localProgress));
    facing = 'right';
  }

  if (propLayouts.wall && (action === 'jump' || action === 'backflip')) {
    const wall = propLayouts.wall;
    const p = easeInOut(segment.localProgress);
    x = lerp(wall.x - W * 0.17, wall.x + W * 0.17, p);
    y = groundY - Math.sin(p * Math.PI) * (wall.h + 26 * scale);
    facing = 'right';
  }

  if (propLayouts.bench && action === 'sit') {
    const bench = propLayouts.bench;
    const offset = count === 1 ? 0 : (index - (count - 1) / 2) * Math.min(34, bench.w / Math.max(2, count));
    const p = easeInOut(segment.localProgress);
    x = lerp(x, bench.x + offset, p);
    y = lerp(y, bench.seatY - 2 * scale, p);
    facing = 'right';
  }

  return {x, y, facing};
}

function animLoop(timestamp) {
  if (!isPlaying) return;

  const delta = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  sceneElapsed += delta * animSpeed;

  const dur = sceneDuration;
  const progress = Math.min(sceneElapsed / dur, 1);
  const t = sceneElapsed * 0.5; // continuous animation time

  const W = canvas.width, H = canvas.height;
  const scene = scenes[currentSceneIdx];

  renderScene(scene, W, H, progress, t);

  // Update UI
  updateProgressUI(progress, sceneElapsed);

  if (sceneElapsed >= dur) {
    // Transition to next scene
    if (currentSceneIdx < scenes.length - 1) {
      currentSceneIdx++;
      sceneElapsed = 0;
      updateSceneUI();
    } else {
      // Done
      isPlaying = false;
      sceneElapsed = 0;
      updatePlayBtn();
      updateProgressUI(0, 0);
      showToast('🎬 Animation complete!');
      return;
    }
  }

  animFrame = requestAnimationFrame(animLoop);
}

function updateProgressUI(progress, elapsed) {
  const total = scenes.length * sceneDuration;
  const globalProgress = ((currentSceneIdx * sceneDuration + elapsed) / total) * 100;
  document.getElementById('progressFill').style.width = Math.min(100, globalProgress) + '%';
  const totalSec = Math.round(elapsed + currentSceneIdx * sceneDuration);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  document.getElementById('timeLabel').textContent = `${min}:${sec.toString().padStart(2,'0')}`;
}

// ══════════════════════════════════════════════════════════════════════
// UI CONTROL FUNCTIONS
// ══════════════════════════════════════════════════════════════════════

function generateAnimation() {
  const text = document.getElementById('storyInput').value.trim();
  if (!text) { showToast('Please paste a story first!'); return; }

  const btn = document.getElementById('genBtn');
  btn.classList.add('loading');
  btn.disabled = true;

  // Small delay for UX feel
  setTimeout(() => {
    try {
      const result = parseStory(text);
      scenes = result.scenes;
      characters = result.characters;
      charColorMap = result.charColorMap;

      if (scenes.length === 0) {
        showToast('Could not parse scenes. Try a longer story.');
        btn.classList.remove('loading'); btn.disabled = false;
        return;
      }

      currentSceneIdx = 0;
      sceneElapsed = 0;

      initCanvas();
      renderFirstFrame();
      buildTimeline();
      buildSceneList();
      updateSceneUI();

      // Show parse stats
      showParseStats(result);

      // Enable controls
      ['playBtn','prevBtn','nextBtn','exportBtn','exportNavBtn'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = false;
      });

      document.getElementById('canvasEmpty').style.display = 'none';
      document.getElementById('mainCanvas').style.display = 'block';

      document.getElementById('statusLabel').textContent = `${scenes.length} scenes · ${characters.length} chars`;
      document.getElementById('sceneCountLabel').textContent = `${scenes.length} scenes detected`;

      showToast(`✅ Generated ${scenes.length} scenes with ${characters.length} character${characters.length !== 1 ? 's' : ''}!`);

    } catch(e) {
      showToast('Parse error: ' + e.message);
      console.error(e);
    }

    btn.classList.remove('loading'); btn.disabled = false;
  }, 400);
}

function initCanvas() {
  canvas = document.getElementById('mainCanvas');
  ctx = canvas.getContext('2d');
  const dims = CANVAS_MODES[currentAspect];
  canvas.width = dims.w;
  canvas.height = dims.h;
}

function renderFirstFrame() {
  if (!scenes.length) return;
  const W = canvas.width, H = canvas.height;
  renderScene(scenes[0], W, H, 0, 0);
}

function showParseStats(result) {
  const statsEl = document.getElementById('parseStats');
  const stats = [
    {label:`${result.scenes.length} scenes`, ok:true},
    {label:`${result.characters.length} characters`, ok:result.characters.length > 0},
    {label:`${result.scenes.filter(s=>s.dialogue).length} dialogues`, ok:true},
    {label:`${new Set(result.scenes.map(s=>s.location)).size} locations`, ok:true},
  ];
  statsEl.innerHTML = stats.map(s =>
    `<div class="stat-chip ${s.ok?'ok':''}">${s.label}</div>`
  ).join('');
  document.getElementById('parseResults').style.display = 'block';

  // Characters
  if (result.characters.length > 0) {
    const chips = result.characters.map(c =>
      `<div class="sample-chip" style="background:${result.charColorMap[c]}18;color:${result.charColorMap[c]};border-color:${result.charColorMap[c]}44">${c}</div>`
    ).join('');
    document.getElementById('charChips').innerHTML = chips;
    document.getElementById('charList').style.display = 'block';
  }
}

function buildTimeline() {
  const track = document.getElementById('timelineTrack');
  const TL_COLORS = {
    forest:'#1a4a1a',city:'#1a1a4a',indoor:'#3a2a1a',
    night:'#0a0a2a',rooftop:'#1a3a4a',outdoor:'#1a3a1a'
  };
  track.innerHTML = scenes.map((sc, i) => {
    const bg = TL_COLORS[sc.location] || '#2a2a3a';
    const col = sc.charColorMap[sc.mainChar] || '#fff';
    return `<div class="tl-scene ${i===0?'active':''}" 
      style="background:${bg};border-color:${i===0?col:'transparent'}"
      onclick="jumpToScene(${i})" id="tl-${i}">
      <div class="tl-n" style="color:${col}">S${sc.id} · ${sc.mainChar}</div>
      <div class="tl-c">${sc.action} / ${sc.emotion}</div>
      <div class="tl-cam">${CAMERA_LABELS[sc.camera]||sc.camera}</div>
    </div>`;
  }).join('');
}

function buildSceneList() {
  const listEl = document.getElementById('sceneListEl');
  const EMO_ICONS = {happy:'😊',sad:'😢',fear:'😨',anger:'😠',surprise:'😲',curious:'🤔',neutral:'😐'};
  listEl.innerHTML = `<div class="scene-list">${scenes.map((sc, i) => `
    <div class="scene-item ${i===0?'active':''}" onclick="jumpToScene(${i})" id="si-${i}">
      <div class="si-head">
        <span class="si-num">SCENE ${sc.id}</span>
        <span class="si-cam">${CAMERA_LABELS[sc.camera]||sc.camera}</span>
      </div>
      <div class="si-char" style="color:${sc.charColorMap[sc.mainChar]||'#111'}">${sc.presentChars.join(', ')}</div>
      <div class="si-action">${sc.action} · ${sc.location}</div>
      <div>
        <span class="si-emo emo-${sc.emotion}">${EMO_ICONS[sc.emotion]||''} ${sc.emotion}</span>
      </div>
      ${sc.dialogue ? `<div style="font-size:.7rem;color:var(--ink-50);margin-top:5px;font-style:italic">"${sc.dialogue.slice(0,50)}${sc.dialogue.length>50?'…':''}"</div>` : ''}
    </div>`).join('')}</div>`;
}

function updateSceneUI() {
  const scene = scenes[currentSceneIdx];
  if (!scene) return;
  document.getElementById('sceneBadge').textContent = `Scene ${scene.id}/${scenes.length} · ${scene.mainChar}`;
  document.getElementById('camBadge').textContent = CAMERA_LABELS[scene.camera] || scene.camera;

  // Highlight active in timeline
  document.querySelectorAll('.tl-scene').forEach((el, i) => {
    el.classList.toggle('active', i === currentSceneIdx);
    if (i === currentSceneIdx) {
      const col = scenes[i].charColorMap[scenes[i].mainChar] || '#fff';
      el.style.borderColor = col;
    } else {
      el.style.borderColor = 'transparent';
    }
  });
  // Highlight active in list
  document.querySelectorAll('.scene-item').forEach((el, i) => {
    el.classList.toggle('active', i === currentSceneIdx);
  });

  document.getElementById('prevBtn').disabled = currentSceneIdx === 0;
  document.getElementById('nextBtn').disabled = currentSceneIdx >= scenes.length - 1;
}

function togglePlay() {
  if (!scenes.length) return;
  isPlaying = !isPlaying;
  if (isPlaying) {
    lastTime = performance.now();
    animFrame = requestAnimationFrame(animLoop);
  } else {
    cancelAnimationFrame(animFrame);
  }
  updatePlayBtn();
}

function updatePlayBtn() {
  const btn = document.getElementById('playBtn');
  btn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
  btn.classList.toggle('active', isPlaying);
}

function prevScene() {
  if (currentSceneIdx <= 0) return;
  currentSceneIdx--;
  sceneElapsed = 0;
  updateSceneUI();
  renderFirstFrameOfCurrent();
}

function nextScene() {
  if (currentSceneIdx >= scenes.length - 1) return;
  currentSceneIdx++;
  sceneElapsed = 0;
  updateSceneUI();
  renderFirstFrameOfCurrent();
}

function jumpToScene(idx) {
  cancelAnimationFrame(animFrame);
  isPlaying = false;
  currentSceneIdx = idx;
  sceneElapsed = 0;
  updateSceneUI();
  renderFirstFrameOfCurrent();
  updatePlayBtn();
  updateProgressUI(0, 0);
}

function renderFirstFrameOfCurrent() {
  if (!scenes.length || !canvas) return;
  const W = canvas.width, H = canvas.height;
  renderScene(scenes[currentSceneIdx], W, H, 0, 0);
}

function seekProgress(e) {
  if (!scenes.length) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  const totalFrames = scenes.length;
  const sceneIdx = Math.min(Math.floor(pct * totalFrames), totalFrames - 1);
  jumpToScene(sceneIdx);
}

function toggleAspect() {
  const btn = document.getElementById('aspectBtn');
  if (currentAspect === '16:9') {
    currentAspect = '9:16';
    btn.textContent = '🖥 Switch 16:9';
    setFmt('9:16');
  } else {
    currentAspect = '16:9';
    btn.textContent = '📱 Shorts 9:16';
    setFmt('16:9');
  }
  if (scenes.length) {
    initCanvas();
    renderFirstFrameOfCurrent();
    document.getElementById('mainCanvas').style.display = 'block';
  }
}

function setFmt(fmt) {
  document.getElementById('fmt16').classList.toggle('active', fmt === '16:9');
  document.getElementById('fmt9').classList.toggle('active', fmt === '9:16');
  if (fmt === '9:16' && currentAspect !== '9:16') toggleAspect();
  if (fmt === '16:9' && currentAspect !== '16:9') toggleAspect();
}

function clearAll() {
  cancelAnimationFrame(animFrame);
  isPlaying = false;
  scenes = []; characters = []; charColorMap = {};
  currentSceneIdx = 0; sceneElapsed = 0;
  document.getElementById('storyInput').value = '';
  document.getElementById('canvasEmpty').style.display = 'flex';
  document.getElementById('mainCanvas').style.display = 'none';
  document.getElementById('sceneListEl').innerHTML = `<div class="empty-state"><div class="empty-icon">🎭</div><div class="empty-title">No scenes yet</div><div class="empty-sub">Generate an animation to see scenes</div></div>`;
  document.getElementById('timelineTrack').innerHTML = `<div style="color:rgba(255,255,255,.25);font-size:.72rem;align-self:center;padding:0 8px">Parse a story to see timeline</div>`;
  document.getElementById('parseResults').style.display = 'none';
  document.getElementById('charList').style.display = 'none';
  document.getElementById('statusLabel').textContent = 'No story loaded';
  document.getElementById('sceneCountLabel').textContent = 'No scenes yet';
  document.getElementById('sceneBadge').textContent = 'No Scene';
  document.getElementById('camBadge').textContent = '—';
  document.getElementById('progressFill').style.width = '0%';
  document.getElementById('timeLabel').textContent = '0:00';
  ['playBtn','prevBtn','nextBtn','exportBtn','exportNavBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = true;
  });
  updatePlayBtn();
  updateWordCount();
}

function loadSample(key) {
  document.getElementById('storyInput').value = SAMPLES[key] || '';
  updateWordCount();
}

// ══════════════════════════════════════════════════════════════════════
// VIDEO EXPORT — MediaRecorder API
// ══════════════════════════════════════════════════════════════════════

async function startExport() {
  if (!scenes.length || isRecording) return;

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm')
    ? 'video/webm' : 'video/webm';

  isRecording = true;
  recordedChunks = [];

  const exportBtn = document.getElementById('exportBtn');
  const exportNavBtn = document.getElementById('exportNavBtn');
  exportBtn.disabled = true;
  exportNavBtn.disabled = true;

  document.getElementById('exportProgress').style.display = 'block';
  document.getElementById('recLabel').style.display = 'flex';

  // Save state
  const savedScene = currentSceneIdx;
  const savedPlaying = isPlaying;
  const savedElapsed = sceneElapsed;
  if (isPlaying) { cancelAnimationFrame(animFrame); isPlaying = false; }

  // Reset to start
  currentSceneIdx = 0;
  sceneElapsed = 0;

  // Start capturing at 30fps
  const stream = canvas.captureStream(30);
  mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3000000 });

  mediaRecorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
  };

  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stickstory-${Date.now()}.webm`;
    a.click();
    URL.revokeObjectURL(url);

    isRecording = false;
    document.getElementById('exportProgress').style.display = 'none';
    document.getElementById('recLabel').style.display = 'none';
    exportBtn.disabled = false;
    exportNavBtn.disabled = false;

    // Restore
    currentSceneIdx = savedScene;
    sceneElapsed = savedElapsed;
    updateSceneUI();
    renderFirstFrameOfCurrent();
    document.getElementById('exportBar').style.width = '0%';
    showToast('✅ Video exported! Check your downloads.');
  };

  mediaRecorder.start(100);
  await renderForExport(mimeType);
  mediaRecorder.stop();
}

async function renderForExport(mimeType) {
  return new Promise(resolve => {
    let expScene = 0;
    let expElapsed = 0;
    const FPS = 30;
    const dur = sceneDuration;
    const total = scenes.length;
    let t = 0;

    const expBar = document.getElementById('exportBar');
    const expMsg = document.getElementById('exportMsg');

    function frame() {
      if (expScene >= total) { resolve(); return; }

      const progress = expElapsed / dur;
      const scene = scenes[expScene];
      const W = canvas.width, H = canvas.height;
      renderScene(scene, W, H, Math.min(1, progress), t);

      const globalPct = ((expScene * dur + expElapsed) / (total * dur)) * 100;
      expBar.style.width = Math.min(100, globalPct) + '%';
      expMsg.textContent = `Rendering scene ${expScene + 1}/${total}...`;

      expElapsed += 1 / FPS;
      t += (1 / FPS) * 0.5;

      if (expElapsed >= dur) {
        expScene++;
        expElapsed = 0;
      }

      setTimeout(frame, 1000 / FPS);
    }
    frame();
  });
}

// ══════════════════════════════════════════════════════════════════════
// UTILS
// ══════════════════════════════════════════════════════════════════════

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3200);
}

function updateWordCount() {
  const text = document.getElementById('storyInput').value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  const est = text ? Math.max(1, Math.ceil(words / 18)) : 0;
  document.getElementById('wordCount').textContent = `${words} words`;
  document.getElementById('estimatedScenes').textContent = est ? `~${est} scenes estimated` : '— scenes';
}

document.getElementById('storyInput').addEventListener('input', updateWordCount);

document.getElementById('speedSlider').addEventListener('input', function() {
  animSpeed = parseFloat(this.value);
  document.getElementById('speedLabel').textContent = `${animSpeed}×`;
});

document.getElementById('durationSlider').addEventListener('input', function() {
  sceneDuration = parseInt(this.value);
  document.getElementById('durationLabel').textContent = `${sceneDuration}s`;
});

// Init
updateWordCount();
canvas = document.getElementById('mainCanvas');
ctx = canvas.getContext('2d');