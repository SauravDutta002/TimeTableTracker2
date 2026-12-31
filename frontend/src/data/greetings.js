// Sweet, time-of-day greetings for Parvaaz. A new pick on every
// app open, which then stays put while the app is running.

const GREETINGS = {
  lateNight: [
    "Still up, Parvaaz?",
    "Can't sleep, beautiful?",
    "Late-night thoughts again, gorgeous?",
    "Hey night owl, you're still glowing",
    "The moon has competition tonight",
    "Go to sleep, pretty. Tomorrow needs you",
  ],
  morning: [
    "Good morning, Parvaaz",
    "Morning, beautiful",
    "Rise and shine, gorgeous",
    "Good morning to the best part of my day",
    "Hi beautiful, sleep well?",
    "Hey gorgeous, the day's all yours",
    "Good morning, sunshine",
    "Morning, lovely. Smile for me?",
    "Hello, pretty face",
    "Wakey wakey, beautiful",
  ],
  afternoon: [
    "Good afternoon, Parvaaz",
    "Hey there, beautiful",
    "Hope today's treating you well, gorgeous",
    "Hi beautiful",
    "Hey gorgeous",
    "Hello, lovely",
    "Hi sunshine, had lunch yet?",
    "Hey you, looking wonderful today",
    "Well hello there, stunning",
  ],
  evening: [
    "Good evening, Parvaaz",
    "Evening, gorgeous",
    "Hey beautiful, how was your day?",
    "Hi beautiful, you made it through",
    "Hey gorgeous, time to relax",
    "Good evening, lovely",
    "The sunset's pretty. You're prettier",
    "Hello, my favourite person",
  ],
  night: [
    "Good night, Parvaaz",
    "Sweet dreams, beautiful",
    "Good night to the best there is",
    "Good night, gorgeous",
    "Sleep tight, lovely",
    "Rest well, beautiful. You earned it",
    "Good night, sunshine",
    "Dream of something lovely",
  ],
};

const COMPLIMENTS = [
  "You are beautiful.",
  "You are gorgeous.",
  "You're beautiful, inside and out.",
  "You're the best thing that's happened to me.",
  "Smart, kind, and absolutely stunning.",
  "You make everything better.",
  "Simply the best. No competition.",
  "Still the prettiest person in every room.",
  "Your smile could fix anyone's bad day.",
  "Every day looks better with you in it.",
  "You're my favourite notification.",
  "Even the stars take notes from you.",
  "You make ordinary days feel special.",
  "Your laugh is my favourite sound.",
  "The world got lucky when it got you.",
  "You don't need a filter. You never did.",
  "Somewhere, a flower is jealous of you.",
  "You're the calm in my busiest day.",
  "Being around you feels like sunshine.",
  "Your eyes deserve their own poem.",
  "You're magic, and you don't even try.",
  "Beautiful face, even more beautiful heart.",
  "I'd pick you in every timetable.",
  "My best free periods are the ones with you.",
  "You're doing amazing. I'm proud of you.",
  "Whatever today brings, you've got this.",
  "You're someone's reason to smile. Mine.",
  "Pretty is an understatement.",
];

const SIMPLE_GREETINGS = {
  lateNight: "Still up?",
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  night: "Good night",
};

function timeBlock(hour) {
  if (hour < 5) return "lateNight";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pick(pool, seed) {
  return pool[hashString(seed) % pool.length];
}

const OPEN_SEED = Math.random();
let currentCompliment = null;

function initParvaazGreeting() {
  if (typeof window === 'undefined' || !window.localStorage) return;

  const identity = localStorage.getItem("user_identity");
  if (identity !== "friend") return; // Only track for Parvaaz

  const nowTime = Date.now();
  let count = parseInt(localStorage.getItem('parvaaz_refresh_count') || '0', 10);
  let angaaaStart = parseInt(localStorage.getItem('parvaaz_angaaa_start') || '0', 10);

  if (angaaaStart > 0) {
    if (nowTime - angaaaStart < 2 * 60 * 1000) { // 2 minutes window
      currentCompliment = "angaaa";
      return;
    } else {
      count = 0;
      localStorage.removeItem('parvaaz_angaaa_start');
    }
  }

  // Pick a random compliment for this refresh
  currentCompliment = COMPLIMENTS[Math.floor(Math.random() * COMPLIMENTS.length)];
  count++;

  if (count >= 5) {
    localStorage.setItem('parvaaz_angaaa_start', nowTime.toString());
    localStorage.setItem('parvaaz_refresh_count', '0');
  } else {
    localStorage.setItem('parvaaz_refresh_count', count.toString());
  }
}

// Run once when the module is loaded (on page refresh)
initParvaazGreeting();

// Returns { greeting, compliment } — stable while the app is open,
// new on each open.
export function parvaazGreeting(date = new Date()) {
  const block = timeBlock(date.getHours());
  const dateKey = date.toDateString();
  
  let comp = currentCompliment;
  if (!comp) {
    comp = pick(COMPLIMENTS, `${OPEN_SEED}-${dateKey}-${block}-c`);
  }

  return {
    greeting: pick(GREETINGS[block], `${OPEN_SEED}-${dateKey}-${block}-g`),
    compliment: comp,
  };
}

// Plain time-of-day greeting, no compliments — used for Saurav's own profile.
export function simpleGreeting(date = new Date()) {
  return { greeting: SIMPLE_GREETINGS[timeBlock(date.getHours())], compliment: null };
}
