const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Runner's World inspired training plans
// day: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 7=Sun
// Each session: { day, type, distance, description }
//
// Pace guide:
//   Easy    — conversational pace, 60-70% max HR, effort 4-5/10
//   Tempo   — lactate threshold, 20-40 min comfortably hard (NOT half marathon pace),
//             85-90% max HR, effort 7-8/10, can say a few words but not hold a conversation
//   Interval— short hard reps with recovery; 5K–10K race effort, effort 9/10
//   Long    — easy conversational pace, effort 5/10
const PLANS = {

  // ── 5K BEGINNER (8 weeks, 3 runs/week) ────────────────────────────────────
  // Build from walk/run to a confident 5K finish
  '5k_beginner': [
    [{ day:1, type:'easy',  distance:2.0, description:'The Bimble — run/walk as needed, shuffle proudly, no one is grading this' },
     { day:3, type:'easy',  distance:2.0, description:'Active Soup — slow enough to hold a conversation about literally anything' },
     { day:6, type:'long',  distance:2.5, description:'Just Showing Up — slow on purpose, you are building a base whether it feels like it or not' }],
    [{ day:1, type:'easy',  distance:2.5, description:'Comfortable Nonsense — easy enough to moan about your week while running' },
     { day:3, type:'easy',  distance:2.5, description:'The Guilty Pleasure Jog — conversational pace means speaking is physically possible' },
     { day:6, type:'long',  distance:3.0, description:'The Slightly Longer Shuffle — no pace targets, no pressure, just outside' }],
    [{ day:1, type:'easy',  distance:3.0, description:'The Blood Mover — aerobic base building sounds fancy, it means run slowly and breathe' },
     { day:3, type:'tempo', distance:2.5, description:'Sustainably Awful — 20 min where you can say a few words but not catch up on gossip: that is exactly the effort' },
     { day:6, type:'long',  distance:3.5, description:'The Pilgrimage — easy conversational pace, you are doing magnificently' }],
    [{ day:1, type:'easy',  distance:2.0, description:'The Absorb Day (Moving Edition) — deliberately slow, your body is running secret firmware updates' },
     { day:3, type:'easy',  distance:2.0, description:'The Forgiveness Run — easy pace only, recovery week disguised as training' },
     { day:6, type:'long',  distance:2.5, description:'The Amble — shorter this week by design, the plan is working even when it doesn\'t feel like it' }], // recovery
    [{ day:1, type:'easy',  distance:3.0, description:'The Soft Comeback — steady aerobic effort, you are fresher than you think' },
     { day:3, type:'tempo', distance:2.5, description:'The Controlled Burn — 20 min at "this is fine but also not fine" pace, controlled breathing' },
     { day:6, type:'long',  distance:4.0, description:'The Bigger Dumb Long One — easy pace, you are quietly getting good at this' }],
    [{ day:1, type:'easy',  distance:3.5, description:'Building the Base (Unsexy Edition) — this is the mileage that makes race day feel like a victory lap' },
     { day:3, type:'tempo', distance:3.0, description:'Dignified Suffering — 25 min at threshold: uncomfortable, controlled, secretly impressive' },
     { day:6, type:'long',  distance:4.5, description:'The Sunday Ritual — stay easy throughout, time on feet is the whole training mechanism' }],
    [{ day:1, type:'easy',  distance:3.5, description:'Comfortable and Confident — nearly there, do not do anything dramatic' },
     { day:3, type:'tempo', distance:3.5, description:'The Peak Threshold — strongest 30 min of the plan, this is the hard one, you\'ve earned it' },
     { day:6, type:'long',  distance:5.0, description:'The Dress Rehearsal — race distance at easy pace, just to prove you can' }],
    [{ day:1, type:'easy',  distance:2.5, description:'The Shakeout — very relaxed, just reminding your legs they still exist' },
     { day:3, type:'easy',  distance:1.5, description:'Four Little Accelerations — light jog + 4×20s at race effort, sharp but calm' },
     { day:6, type:'race',  distance:5.0, description:'RACE DAY — you showed up every week. Now enjoy every single step.' }],
  ],

  // ── 5K INTERMEDIATE (8 weeks, 4 runs/week) ────────────────────────────────
  // For runners already running 5K, targeting a PB
  '5k_intermediate': [
    [{ day:1, type:'easy',     distance:5.0, description:'The Long Warm-Up To Life — easy aerobic run, comfortable base pace' },
     { day:3, type:'tempo',    distance:4.0, description:'Uncomfortably Smug Pace — 3km warm-up, 20 min at threshold (faster than easy, slower than panic), cool down' },
     { day:4, type:'easy',     distance:4.0, description:'The Flush — easy pace, evict yesterday\'s effort from your legs' },
     { day:6, type:'long',     distance:7.0, description:'The Long Easy Mooch — comfortable conversational pace, this is the foundation' }],
    [{ day:1, type:'easy',     distance:5.0, description:'Comfortable Nonsense — relaxed aerobic effort, nothing to prove' },
     { day:3, type:'interval', distance:5.0, description:'Goblin Mode — 1km warm-up, 6×400m at 5K race pace (90s jog recovery), 1km cool down. These are short. They end.' },
     { day:4, type:'easy',     distance:4.0, description:'The Afterglow Jog — flush out the interval session, easy pace only, confirm survival' },
     { day:6, type:'long',     distance:8.0, description:'The Contemplative Slog — easy run, solve your problems or invent new ones' }],
    [{ day:1, type:'easy',     distance:6.0, description:'The Comfortable Plod — aerobic effort, nothing fancy, carry on' },
     { day:3, type:'tempo',    distance:5.0, description:'The Wolf Pace — 1km warm-up, 3km at threshold (comfortably hard), 1km cool down. The pace of something that hunts.' },
     { day:4, type:'easy',     distance:5.0, description:'The Day After — moderate aerobic pace, no heroics please' },
     { day:6, type:'long',     distance:9.0, description:'The Big Dumb Long One — building endurance, easy throughout' }],
    [{ day:1, type:'easy',     distance:4.0, description:'Strategic Laziness (Moving Edition) — deliberate easy pace, the plan commands it' },
     { day:3, type:'easy',     distance:4.0, description:'The Adaptation Window — your body is quietly getting faster during this unremarkable run' },
     { day:4, type:'easy',     distance:3.0, description:'The Recovery Jog — very easy, really, please' },
     { day:6, type:'long',     distance:6.0, description:'The Short Big One — recovery week, keep effort low despite feeling suspiciously fresh' }], // recovery
    [{ day:1, type:'easy',     distance:6.0, description:'The Fresh Start — feeling good after recovery week, stay easy anyway' },
     { day:3, type:'interval', distance:6.0, description:'Brief Moments of Chaos — 1km warm-up, 5×800m at 5K pace (90s recovery), 1km cool down. Each one ends, I promise.' },
     { day:4, type:'easy',     distance:5.0, description:'Legs-Are-Still-Attached Check — easy run after hard session, confirm everything still works' },
     { day:6, type:'long',     distance:9.0, description:'The Bigger Dumb Long One — easy pace, building quietly' }],
    [{ day:1, type:'easy',     distance:6.0, description:'Steady Aerobic Baseline — nothing exciting, just excellent' },
     { day:3, type:'tempo',    distance:6.0, description:'Sustainably Awful — 1km warm-up, 4km at threshold pace (comfortably hard, effort 7/10), 1km cool down' },
     { day:4, type:'easy',     distance:5.0, description:'Just Show Up — easy run, that is genuinely all' },
     { day:6, type:'long',     distance:10.0, description:'The Longest Run of the Plan — easy throughout, this is a big deal, act casual' }],
    [{ day:1, type:'easy',     distance:5.0, description:'Taper Begins — freshen up, resist every urge to squeeze in extra miles' },
     { day:3, type:'interval', distance:4.0, description:'The Taper Sharpener — 1km warm-up, 4×400m at 5K pace (full 2-min recovery), 1km cool down. Sharp, not smashed.' },
     { day:4, type:'easy',     distance:4.0, description:'The Easy Shakeout — very relaxed, the hard work is already done' },
     { day:6, type:'long',     distance:7.0, description:'The Last Long One — easy, save something for race day' }],
    [{ day:1, type:'easy',     distance:4.0, description:'Trust Your Training — easy run, calm the nerves, the fitness is real' },
     { day:3, type:'easy',     distance:3.0, description:'Four Little Accelerations — shakeout with 4×20-second strides at race effort, that\'s it' },
     { day:4, type:'easy',     distance:2.0, description:'Stay Loose — light jog, do not exhaust yourself being diligent' },
     { day:6, type:'race',     distance:5.0, description:'RACE DAY — go run your best 5K!' }],
  ],

  // ── 10K BEGINNER (10 weeks, 3 runs/week) ──────────────────────────────────
  // Progressive build to a first 10K finish
  '10k_beginner': [
    [{ day:1, type:'easy',  distance:3.5, description:'Comfortable Nonsense — easy conversational pace, nothing to prove, everything to gain' },
     { day:3, type:'easy',  distance:3.5, description:'The Bimble — keep it easy, that is the entire instruction' },
     { day:6, type:'long',  distance:5.0, description:'Just Showing Up — slow and steady, you are building an engine in there' }],
    [{ day:1, type:'easy',  distance:4.0, description:'The Blood Mover — aerobic base building, which just means run at a talking pace' },
     { day:3, type:'easy',  distance:4.0, description:'Active Soup — relaxed effort, warm and purposeless, exactly right' },
     { day:6, type:'long',  distance:6.0, description:'The Pilgrimage — conversational pace throughout, this is going well' }],
    [{ day:1, type:'easy',  distance:4.5, description:'The Comfortable Plod — easy aerobic effort, the kind you barely remember doing' },
     { day:3, type:'tempo', distance:3.5, description:'Sustainably Awful — 10 min warm-up, 20 min at threshold (you can speak a few words but not deliver a speech), 10 min cool down' },
     { day:6, type:'long',  distance:7.0, description:'The Big Dumb Long One — easy and consistent, the distance does the work for you' }],
    [{ day:1, type:'easy',  distance:3.5, description:'The Absorb Day — deliberately easy, body running background updates, do not interfere' },
     { day:3, type:'easy',  distance:3.5, description:'The Forgiveness Run — easy pace, recovery week in disguise' },
     { day:6, type:'long',  distance:5.0, description:'The Amble — shorter this week by design, trust the plan' }], // recovery
    [{ day:1, type:'easy',  distance:5.0, description:'The Soft Comeback — building aerobic strength, feeling suspiciously fresh' },
     { day:3, type:'tempo', distance:4.0, description:'The Controlled Burn — 10 min warm-up, 25 min at threshold (comfortably hard, effort 7/10), 10 min cool down' },
     { day:6, type:'long',  distance:8.0, description:'The Growing Slog — easy throughout, quietly impressive mileage' }],
    [{ day:1, type:'easy',  distance:5.5, description:'Building the Base (Still Unsexy) — the good stuff is happening, it just looks like jogging' },
     { day:3, type:'tempo', distance:4.5, description:'Dignified Suffering — 10 min warm-up, 30 min at threshold pace (controlled and deliberate), 10 min cool down' },
     { day:6, type:'long',  distance:9.0, description:'The Bigger Dumb Long One — building to race distance, stay easy, have opinions about things' }],
    [{ day:1, type:'easy',  distance:5.5, description:'Feeling Strong — do not let it go to your head, stay at easy pace' },
     { day:3, type:'tempo', distance:5.0, description:'The Threshold Truth — 10 min warm-up, 35 min of comfortably hard running, 10 min cool down. Your strongest yet.' },
     { day:6, type:'long',  distance:9.0, description:'The Solid Slog — strong and controlled, the fitness is very real now' }],
    [{ day:1, type:'easy',  distance:4.5, description:'Back Off — recovery run, absorb the previous weeks like a very tired sponge' },
     { day:3, type:'easy',  distance:4.5, description:'The Refresh — easy run, not a workout, just movement and fresh air' },
     { day:6, type:'long',  distance:7.0, description:'The Recovery Wander — shorter, slower, still counts for everything' }], // recovery
    [{ day:1, type:'easy',  distance:5.0, description:'Race Week Prep — easy run, stay sharp, try not to panic' },
     { day:3, type:'tempo', distance:5.0, description:'The Big Tempo — 10 min warm-up, 35 min strong threshold effort, 10 min cool down. Peak session.' },
     { day:6, type:'long',  distance:10.0, description:'The Dress Rehearsal — race distance at comfortable pace, building confidence for the real thing' }],
    [{ day:1, type:'easy',  distance:4.0, description:'The Shakeout — fresh and relaxed, nothing dramatic, you are ready' },
     { day:3, type:'easy',  distance:2.5, description:'Four Little Accelerations — light jog with 4×20-second strides at race effort' },
     { day:6, type:'race',  distance:10.0, description:'RACE DAY — go for it!' }],
  ],

  // ── 10K INTERMEDIATE (10 weeks, 4 runs/week) ──────────────────────────────
  // For confident 5K runners targeting a 10K PB
  '10k_intermediate': [
    [{ day:1, type:'easy',     distance:6.0,  description:'Comfortable Aerobic Nonsense — base pace, nothing to see here, everything to build' },
     { day:3, type:'interval', distance:6.0,  description:'Goblin Mode — 1.5km warm-up, 6×800m at 5K pace (90s jog recovery), 1.5km cool down. Brief chaos, highly survivable.' },
     { day:4, type:'easy',     distance:5.0,  description:'The Flush — very easy after intervals, your legs will thank you for this' },
     { day:6, type:'long',     distance:9.0,  description:'The Long Easy Mooch — conversational pace, this is the base of everything' }],
    [{ day:1, type:'easy',     distance:6.0,  description:'Just Running, Aerobically — nothing fancy, just quality time on your feet' },
     { day:3, type:'interval', distance:7.0,  description:'Lung Meeting — 1.5km warm-up, 5×1km at 10K race pace (2 min jog recovery), 1.5km cool down. Attendance mandatory.' },
     { day:4, type:'easy',     distance:5.0,  description:'The Aftermath — flush out the session, easy pace only, do not be a hero' },
     { day:6, type:'long',     distance:10.0, description:'The Big Dumb Long One — easy throughout, the base is growing' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'The Comfortable Plod — feeling comfortable, carrying on, exactly right' },
     { day:3, type:'tempo',    distance:7.0,  description:'The Wolf Pace — 1.5km warm-up, 5km continuous at threshold (comfortably hard, effort 7-8/10), 1.5km cool down' },
     { day:4, type:'easy',     distance:6.0,  description:'The Easy Recovery — flush out the tempo, stay slow, resolutely slow' },
     { day:6, type:'long',     distance:11.0, description:'The Bigger Dumb Long One — easy, building the foundation' }],
    [{ day:1, type:'easy',     distance:5.0,  description:'Strategic Laziness — deliberately easy, body doing firmware updates, do not interrupt' },
     { day:3, type:'easy',     distance:5.0,  description:'The Adaptation Window — easy run, improvements happening in the background whether you feel it or not' },
     { day:4, type:'easy',     distance:4.0,  description:'Recovery Week Top-Up — very easy run, stay loose' },
     { day:6, type:'long',     distance:7.0,  description:'The Short Easy Long One — recovery week, lower effort, still earns full points' }], // recovery
    [{ day:1, type:'easy',     distance:7.0,  description:'Back and Better — aerobic strength, freshness from recovery week, keep it easy anyway' },
     { day:3, type:'interval', distance:8.0,  description:'Brief Moments of Chaos — 1.5km warm-up, 4×1.5km at 10K pace (2 min recovery), 1.5km cool down. Controlled detonations.' },
     { day:4, type:'easy',     distance:6.0,  description:'The Afterglow Jog — recover well, easy pace only' },
     { day:6, type:'long',     distance:13.0, description:'The Biggest Yet — easy throughout, your longest run so far, snacks are permitted' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'Bread and Butter — easy run, this is the quiet work that makes everything else possible' },
     { day:3, type:'tempo',    distance:8.0,  description:'Sustainably Awful — 1.5km warm-up, 6km at threshold pace (comfortably hard), 1.5km cool down' },
     { day:4, type:'easy',     distance:6.0,  description:'The Bimble — easy run, nothing dramatic' },
     { day:6, type:'long',     distance:13.0, description:'The Contemplative Slog — easy run, figure out your life, or at least enjoy being outside' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'Strong and Confident — stay easy, trust the process, do not sprint for the bus' },
     { day:3, type:'interval', distance:8.0,  description:'The Volcano — 1.5km warm-up, 3×2km at 10K pace (3 min jog recovery), 1.5km cool down. Three eruptions. You survive all of them.' },
     { day:4, type:'easy',     distance:6.0,  description:'Just Show Up — easy run, the hard work was yesterday' },
     { day:6, type:'long',     distance:14.0, description:'The Longest Run of the Plan — this is a big day, run easy, be quietly proud' }],
    [{ day:1, type:'easy',     distance:5.0,  description:'The Absorb — easy and relaxed, letting the big weeks consolidate' },
     { day:3, type:'easy',     distance:5.0,  description:'Comfortable Nonsense — easy run, nothing exciting, very important' },
     { day:4, type:'easy',     distance:4.0,  description:'Recovery Week Easy — exactly what it says, no more' },
     { day:6, type:'long',     distance:9.0,  description:'The Shorter Big One — recovery week long run, enjoy the lower load' }], // recovery
    [{ day:1, type:'easy',     distance:6.0,  description:'Pre-Race Sharpening — easy run, the final quality block begins' },
     { day:3, type:'tempo',    distance:7.0,  description:'The Strong Tempo — 1.5km warm-up, 5km at threshold (strong effort, you know the feeling), 1.5km cool down' },
     { day:4, type:'easy',     distance:5.0,  description:'Easy Run — simple, correct, necessary' },
     { day:6, type:'long',     distance:11.0, description:'The Comfortable Long One — building confidence for race week' }],
    [{ day:1, type:'easy',     distance:5.0,  description:'Trust Your Fitness — easy shakeout, the training is done, no late heroics' },
     { day:3, type:'interval', distance:3.0,  description:'The Taper Sharpener — 1km warm-up, 4×400m at 5K pace (full 2-min recovery), 1km cool down. Sharp, not broken.' },
     { day:4, type:'easy',     distance:2.0,  description:'Stay Loose — light jog, do not overdo the diligence' },
     { day:6, type:'race',     distance:10.0, description:'RACE DAY — run your best!' }],
  ],

  // ── HALF MARATHON BEGINNER (14 weeks, 4 runs/week) ────────────────────────
  // First half marathon — build to finish strong
  'half_beginner': [
    [{ day:1, type:'easy',  distance:5.0,  description:'The Foundation — easy aerobic run, fully conversational, this is where it all starts' },
     { day:3, type:'easy',  distance:5.0,  description:'The Second Foundation — comfortable effort, the base is being quietly laid' },
     { day:5, type:'easy',  distance:5.0,  description:'The Bimble — relax and enjoy, no pace goal, no agenda' },
     { day:7, type:'long',  distance:8.0,  description:'Just Showing Up — comfortable and conversational, the distance is the whole point' }],
    [{ day:1, type:'easy',  distance:5.0,  description:'Comfortable Nonsense — steady aerobic effort, nothing to prove' },
     { day:3, type:'tempo', distance:5.0,  description:'Sustainably Awful — 10 min warm-up, 20 min at threshold (harder than easy, not all-out, effort 7/10), 10 min cool down' },
     { day:5, type:'easy',  distance:5.0,  description:'The Recovery Shuffle — flush out the tempo, easy only, no cheating' },
     { day:7, type:'long',  distance:10.0, description:'The First Double Digits — conversational the whole way, this is a proper landmark' }],
    [{ day:1, type:'easy',  distance:6.0,  description:'The Comfortable Plod — building aerobic base, it sounds dull because it is, but it works' },
     { day:3, type:'tempo', distance:6.0,  description:'The Controlled Burn — 10 min warm-up, 25 min at threshold pace, 10 min cool down' },
     { day:5, type:'easy',  distance:5.0,  description:'The Bimble — easy run, you know the drill' },
     { day:7, type:'long',  distance:12.0, description:'The Big Dumb Long One — easy conversational pace, longer than last week and that\'s all' }],
    [{ day:1, type:'easy',  distance:5.0,  description:'The Absorb — very easy, secret firmware updates running in background, do not interfere' },
     { day:3, type:'easy',  distance:5.0,  description:'The Forgiveness Run — easy, recovery week, embrace the deliberately lower load' },
     { day:5, type:'easy',  distance:4.0,  description:'Keep It Easy — short and easy this week, that is the plan working perfectly' },
     { day:7, type:'long',  distance:8.0,  description:'The Smaller Big One — recovery week long run: shorter, slower, still excellent' }], // recovery
    [{ day:1, type:'easy',  distance:6.0,  description:'Back At It — refreshed after recovery week, keep it easy anyway' },
     { day:3, type:'tempo', distance:6.0,  description:'Dignified Suffering — 10 min warm-up, 30 min at threshold (comfortably hard), 10 min cool down' },
     { day:5, type:'easy',  distance:6.0,  description:'The Bimble — easy run, same as ever' },
     { day:7, type:'long',  distance:13.0, description:'The Growing Slog — building nicely, easy throughout, you are doing great' }],
    [{ day:1, type:'easy',  distance:7.0,  description:'Confident Aerobic Base — this is getting real and you are getting ready for it' },
     { day:3, type:'tempo', distance:7.0,  description:'The Threshold Dare — 10 min warm-up, 35 min at threshold pace, 10 min cool down. You can do this.' },
     { day:5, type:'easy',  distance:6.0,  description:'Easy Run — just run easy, honestly' },
     { day:7, type:'long',  distance:15.0, description:'The Big Endurance Block — big day, take it easy and enjoy where your legs have got to' }],
    [{ day:1, type:'easy',  distance:7.0,  description:'Solid Base Week — consistent and strong, the mileage is accumulating nicely' },
     { day:3, type:'tempo', distance:7.0,  description:'Sustainably Awful (Again) — 10 min warm-up, 35 min threshold, 10 min cool down. Same as last week. You\'ve got this.' },
     { day:5, type:'easy',  distance:6.5,  description:'Easy Run — nothing fancy, all necessary' },
     { day:7, type:'long',  distance:16.0, description:'The Slow Epic — big endurance builder, easy pace, this is where half marathon runners are made' }],
    [{ day:1, type:'easy',  distance:6.0,  description:'Strategic Laziness (Moving) — deliberately easy, the big weeks are accumulating nicely' },
     { day:3, type:'easy',  distance:6.0,  description:'The Adaptation Window — your fitness is consolidating during this quiet run' },
     { day:5, type:'easy',  distance:5.0,  description:'Easy Run — stay loose' },
     { day:7, type:'long',  distance:11.0, description:'The Smaller Long One — recovery week, well earned, do not resist it' }], // recovery
    [{ day:1, type:'easy',  distance:7.0,  description:'Back to Full Training — you look fresh, this is working' },
     { day:3, type:'tempo', distance:8.0,  description:'The Big Tempo — 10 min warm-up, 40 min at threshold (comfortably hard), 10 min cool down' },
     { day:5, type:'easy',  distance:7.0,  description:'The Day After — easy run, you earned it' },
     { day:7, type:'long',  distance:17.0, description:'Building Peak Fitness — big long run, easy pace, getting closer to the start line' }],
    [{ day:1, type:'easy',  distance:7.5,  description:'Strong Aerobic Base — feeling it now, keep it easy, save the aggression' },
     { day:3, type:'tempo', distance:8.0,  description:'The Grind, Dignified — 10 min warm-up, 40 min at threshold, 10 min cool down. Same again but stronger.' },
     { day:5, type:'easy',  distance:7.0,  description:'Easy Run — just run easy, the tempo was enough excitement' },
     { day:7, type:'long',  distance:18.0, description:'The Best Training Run of the Plan — big day, easy pace, savour every kilometre' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'Peak Fitness Phase — feeling strong, stay easy, peak week is here' },
     { day:3, type:'tempo', distance:9.0,  description:'The Throne Session — 10 min warm-up, 45 min at threshold (strongest effort of the plan), 10 min cool down. This is peak week.' },
     { day:5, type:'easy',  distance:7.5,  description:'Easy Run — save it for Sunday' },
     { day:7, type:'long',  distance:19.0, description:'PEAK WEEK — 19km at easy pace. Your biggest long run. Enormous. Have a snack. Be proud.' }],
    [{ day:1, type:'easy',  distance:6.5,  description:'Back Off — let the body absorb peak week, deliberately easy, no arguments' },
     { day:3, type:'easy',  distance:6.0,  description:'The Quiet Run — easy run, everything is happening in your legs right now' },
     { day:5, type:'easy',  distance:5.0,  description:'Easy Run — short, easy, essential' },
     { day:7, type:'long',  distance:13.0, description:'The Shorter Long One — recovery week, well deserved' }], // recovery
    [{ day:1, type:'easy',  distance:7.0,  description:'Taper Begins — trust your training, resist every urge to add more miles' },
     { day:3, type:'tempo', distance:6.0,  description:'Taper Tempo — 10 min warm-up, 25 min threshold, 10 min cool down. Sharper, fresher, nearly ready.' },
     { day:5, type:'easy',  distance:5.0,  description:'Easy Run — stay loose, do not catastrophise about not running enough' },
     { day:7, type:'long',  distance:14.0, description:'The Last Long One — relaxed and confident, goodbye to the big miles' }],
    [{ day:1, type:'easy',  distance:5.0,  description:'The Shakeout — stay loose, you are ready whether you feel it or not' },
     { day:3, type:'easy',  distance:3.0,  description:'Four Accelerations — short jog with 4×20-second strides, stay sharp' },
     { day:5, type:'easy',  distance:2.0,  description:'Literally Just A Jog — stay fresh, do not tire yourself being diligent' },
     { day:7, type:'race',  distance:21.1, description:'RACE DAY — enjoy every mile. You earned this.' }],
  ],

  // ── HALF MARATHON INTERMEDIATE (16 weeks, 5 runs/week) ────────────────────
  // For runners who have done a 10K, targeting a half marathon PB
  'half_intermediate': [
    [{ day:1, type:'easy',     distance:7.0,  description:'The Comfortable Plod — easy aerobic run, you know the pace, you know the feeling, off we go' },
     { day:3, type:'interval', distance:7.0,  description:'Goblin Mode — 1.5km warm-up, 6×800m at 5K pace (90s jog recovery), 1.5km cool down. Short, sharp, survivable.' },
     { day:4, type:'easy',     distance:6.0,  description:'The Flush — very easy after intervals, evict yesterday\'s effort politely from your legs' },
     { day:5, type:'easy',     distance:5.0,  description:'The Bimble — easy run, no agenda, no pressure, just outside' },
     { day:7, type:'long',     distance:11.0, description:'The Long Easy Mooch — conversational pace, solve your problems or invent new ones' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'Aerobic Housekeeping — easy run, base maintenance, nothing glamorous, all necessary' },
     { day:3, type:'interval', distance:8.0,  description:'Lung Meeting — 1.5km warm-up, 5×1km at 10K pace (2 min jog recovery), 1.5km cool down. Attendance mandatory.' },
     { day:4, type:'easy',     distance:6.0,  description:'The Aftermath — easy run, confirm you still exist, flush out the session' },
     { day:5, type:'easy',     distance:5.0,  description:'Active Soup — slow and comfortable, you are building something here' },
     { day:7, type:'long',     distance:13.0, description:'First Double Digits (Plus Three) — easy throughout, this is getting real' }],
    [{ day:1, type:'easy',     distance:8.0,  description:'Bread and Butter — easy aerobic run, the quiet work behind the headline sessions' },
     { day:3, type:'tempo',    distance:8.0,  description:'The Wolf Pace — 1.5km warm-up, 6km at threshold (comfortably hard, effort 7-8/10), 1.5km cool down. The pace of something that hunts.' },
     { day:4, type:'easy',     distance:6.0,  description:'The Day After — easy run, flush out the tempo effort, no heroics' },
     { day:5, type:'easy',     distance:6.0,  description:'The Bimble — easy run, same as ever, excellent as always' },
     { day:7, type:'long',     distance:14.0, description:'The Big Dumb Long One — easy throughout, the foundation is growing' }],
    [{ day:1, type:'easy',     distance:6.0,  description:'Strategic Laziness (Moving Edition) — deliberately easy, recovery week, embrace it' },
     { day:3, type:'easy',     distance:6.0,  description:'The Adaptation Window — your fitness is consolidating during this very unremarkable run' },
     { day:4, type:'easy',     distance:5.0,  description:'Recovery Week Top-Up — easy run, stay loose, do not be a hero' },
     { day:5, type:'easy',     distance:4.0,  description:'The Forgiveness Run — short, easy, part of the plan working perfectly' },
     { day:7, type:'long',     distance:10.0, description:'The Shorter Long One — recovery week, lower effort, still full credit' }], // recovery
    [{ day:1, type:'easy',     distance:8.0,  description:'Back and Refreshed — easy run, feeling suspiciously good after recovery week, stay easy anyway' },
     { day:3, type:'interval', distance:9.0,  description:'Controlled Detonations — 1.5km warm-up, 4×1.5km at 10K pace (90s jog recovery), 1.5km cool down. Each one ends. I promise.' },
     { day:4, type:'easy',     distance:7.0,  description:'The Afterglow Jog — recover well after cruise intervals, easy pace only' },
     { day:5, type:'easy',     distance:6.0,  description:'Just Show Up — easy run, the hard work was yesterday' },
     { day:7, type:'long',     distance:16.0, description:'The Growing Slog — easy throughout, the mileage is quietly doing its job' }],
    [{ day:1, type:'easy',     distance:9.0,  description:'Comfortable Aerobic Nonsense — base pace, nothing to prove, everything to build' },
     { day:3, type:'tempo',    distance:9.0,  description:'Sustainably Awful — 1.5km warm-up, 7km at threshold pace (comfortably hard), 1.5km cool down' },
     { day:4, type:'easy',     distance:7.0,  description:'The Flush — easy run, evict the tempo effort, stay slow' },
     { day:5, type:'easy',     distance:6.0,  description:'Easy Run — nothing fancy, all necessary' },
     { day:7, type:'long',     distance:17.0, description:'The Bigger Dumb Long One — easy run, building the engine, ignore the mileage' }],
    [{ day:1, type:'easy',     distance:9.0,  description:'The Solid Base — comfortable effort, your aerobic foundation is genuinely impressive now' },
     { day:3, type:'interval', distance:9.0,  description:'The Volcano — 1.5km warm-up, 3×3km at 10K pace (2 min jog recovery), 1.5km cool down. Three eruptions. You survive all of them.' },
     { day:4, type:'easy',     distance:7.0,  description:'Legs-Are-Still-Attached Check — easy run after hard session, confirm everything works' },
     { day:5, type:'easy',     distance:7.0,  description:'Easy Run — the tempo was enough excitement for this week' },
     { day:7, type:'long',     distance:18.0, description:'The Best Long Run Yet — easy pace, big day, be quietly proud' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'The Absorb — deliberately easy, the big weeks are accumulating, do not interfere' },
     { day:3, type:'easy',     distance:7.0,  description:'Comfortable Nonsense — easy run, nothing exciting, genuinely important' },
     { day:4, type:'easy',     distance:5.0,  description:'Recovery Week Easy — exactly what it says, nothing more' },
     { day:5, type:'easy',     distance:5.0,  description:'The Forgiveness Run — short, easy, necessary' },
     { day:7, type:'long',     distance:13.0, description:'The Shorter Big One — recovery week long run, enjoy the lower load' }], // recovery
    [{ day:1, type:'easy',     distance:9.0,  description:'Back to Full Training — fresh from recovery, stay easy anyway, the big session is Wednesday' },
     { day:3, type:'tempo',    distance:10.0, description:'The Grind, Dignified — 1.5km warm-up, 8km strong at threshold (comfortably hard), 1.5km cool down' },
     { day:4, type:'easy',     distance:7.0,  description:'The Day After — easy run, you earned this slow shuffle' },
     { day:5, type:'easy',     distance:7.0,  description:'Aerobic Housekeeping — easy run, the quiet kilometre that holds everything together' },
     { day:7, type:'long',     distance:19.0, description:'Nearly There — big long run, easy throughout, the fitness is very real now' }],
    [{ day:1, type:'easy',     distance:10.0, description:'Confident and Comfortable — double digits feels routine, that is an excellent sign' },
     { day:3, type:'interval', distance:10.0, description:'Brief Moments of Chaos — 1.5km warm-up, 4×2km at 10K pace (2 min jog recovery), 1.5km cool down. Controlled detonations at altitude.' },
     { day:4, type:'easy',     distance:8.0,  description:'The Recovery Run — flush out the intervals, easy pace, do not be a hero' },
     { day:5, type:'easy',     distance:7.0,  description:'Easy Run — base maintenance, all the good stuff' },
     { day:7, type:'long',     distance:20.0, description:'The Biggest Week — 20km, easy pace, snacks are permitted, you\'ve earned them' }],
    [{ day:1, type:'easy',     distance:10.0, description:'Peak Fitness Phase — feeling strong, stay easy, the threshold session needs you fresh' },
     { day:3, type:'tempo',    distance:11.0, description:'The Throne Session — 1.5km warm-up, 9km at threshold (peak session of the plan), 1.5km cool down. This is what all the other sessions were building towards.' },
     { day:4, type:'easy',     distance:8.0,  description:'The Aftermath — easy run, the hard work is done, enjoy moving slowly' },
     { day:5, type:'easy',     distance:7.0,  description:'Easy Run — save the aggression for race day' },
     { day:7, type:'long',     distance:21.0, description:'Race Distance In Training — 21km at easy pace, a full rehearsal, enormous and excellent' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'Back Off — recovery run, deliberately easy, the big weeks have done their work' },
     { day:3, type:'easy',     distance:7.0,  description:'Comfortable Nonsense — easy run, recovery week, embrace it fully' },
     { day:4, type:'easy',     distance:6.0,  description:'Recovery Week Easy — stay loose, nothing dramatic' },
     { day:5, type:'easy',     distance:5.0,  description:'Easy Run — short, easy, correct' },
     { day:7, type:'long',     distance:14.0, description:'The Shorter Long One — recovery week, well earned, do not resist it' }], // recovery
    [{ day:1, type:'easy',     distance:9.0,  description:'Taper Begins — trust your training, resist every urge to squeeze in extra miles' },
     { day:3, type:'interval', distance:8.0,  description:'The Taper Sharpener — 1.5km warm-up, 6×600m at 5K pace (90s jog recovery), 1.5km cool down. Sharp, not smashed.' },
     { day:4, type:'easy',     distance:7.0,  description:'Easy Run — taper is here, less is genuinely more' },
     { day:5, type:'easy',     distance:6.0,  description:'The Bimble — easy run, stay relaxed, the fitness is locked in' },
     { day:7, type:'long',     distance:19.0, description:'The Last Big Long One — easy pace, goodbye to the heavy miles, you\'ve done magnificently' }],
    [{ day:1, type:'easy',     distance:8.0,  description:'Trust Your Fitness — easy run, feel fresh, the training is real whether it feels like it or not' },
     { day:3, type:'tempo',    distance:7.0,  description:'Taper Tempo — 10 min warm-up, 25 min at threshold, 10 min cool down. Sharper, fresher, nearly ready.' },
     { day:4, type:'easy',     distance:6.0,  description:'Easy Run — taper maintenance, nothing more needed' },
     { day:5, type:'easy',     distance:5.0,  description:'The Light Shuffle — easy run, stay loose, do not catastrophise about not running enough' },
     { day:7, type:'long',     distance:16.0, description:'The Comfortable Long One — relaxed and confident, building race-day calm' }],
    [{ day:1, type:'easy',     distance:7.0,  description:'The Shakeout — easy run, the hard work is done, the taper is working even if it doesn\'t feel like it' },
     { day:3, type:'tempo',    distance:5.0,  description:'Final Tune-Up — 10 min warm-up, 15 min at threshold, 4 strides, 10 min cool down. Sharp and ready.' },
     { day:4, type:'easy',     distance:4.0,  description:'Easy Run — light, loose, not exhausted' },
     { day:5, type:'easy',     distance:3.0,  description:'Literally Just A Jog — stay fresh, do not tire yourself being diligent' },
     { day:7, type:'long',     distance:11.0, description:'Easy Long Run — short and relaxed, one final gentle confidence builder' }],
    [{ day:1, type:'easy',     distance:5.0,  description:'The Final Shakeout — stay loose, you are ready whether you feel it or not' },
     { day:3, type:'easy',     distance:3.0,  description:'Four Little Accelerations — short jog with 4×20-second strides at race effort, that\'s it' },
     { day:5, type:'easy',     distance:2.0,  description:'Stay Loose — light jog, do not exhaust yourself being diligent' },
     { day:7, type:'race',     distance:21.1, description:'RACE DAY — go run the race of your life. You earned every single step.' }],
  ],

  // ── MARATHON BEGINNER (18 weeks, 4 runs/week) ─────────────────────────────
  // Complete your first marathon
  'marathon_beginner': [
    [{ day:1, type:'easy',  distance:6.0,  description:'The Foundation — easy aerobic run, conversational pace, this is where the whole enormous thing begins' },
     { day:3, type:'easy',  distance:6.0,  description:'The Second Foundation — comfortable effort, the base is being quietly and magnificently laid' },
     { day:4, type:'easy',  distance:6.0,  description:'The Bimble — relax, no agenda, no heroics, just kilometres in the bank' },
     { day:7, type:'long',  distance:10.0, description:'Just Showing Up — slow and conversational, the distance is the whole point today' }],
    [{ day:1, type:'easy',  distance:6.0,  description:'Comfortable Nonsense — easy run, the kind where you solve your problems or invent new ones' },
     { day:3, type:'easy',  distance:6.0,  description:'The Blood Mover — aerobic base building, which just means run slowly and breathe' },
     { day:4, type:'easy',  distance:6.0,  description:'Active Soup — slow and warm and purposeful, even if it doesn\'t feel it' },
     { day:7, type:'long',  distance:11.0, description:'One More Than Last Week — easy throughout, this is how marathon runners are forged' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'Building Volume — the mileage is growing, the fitness is following, trust the sequence' },
     { day:3, type:'easy',  distance:8.0,  description:'The Comfortable Plod — aerobic effort, nothing fancy, every kilometre counts' },
     { day:4, type:'easy',  distance:6.0,  description:'The Bimble — easy run, you know the drill by now' },
     { day:7, type:'long',  distance:13.0, description:'The First Proper Long One — easy and consistent, the distance is starting to feel real' }],
    [{ day:1, type:'easy',  distance:6.0,  description:'Strategic Laziness (Moving) — deliberately easy, recovery week, the plan commands it' },
     { day:3, type:'easy',  distance:6.0,  description:'The Forgiveness Run — easy pace, your body is running background firmware updates' },
     { day:4, type:'easy',  distance:6.0,  description:'Recovery Week Easy — keep it light, everything is working even when it doesn\'t feel like it' },
     { day:7, type:'long',  distance:10.0, description:'The Amble — shorter this week by design, this is the plan being clever' }], // recovery
    [{ day:1, type:'easy',  distance:8.0,  description:'The Soft Comeback — refreshed after recovery week, the mileage resumes, stay easy' },
     { day:3, type:'easy',  distance:8.0,  description:'Bread and Butter — easy run, the quiet work behind the headline sessions' },
     { day:4, type:'easy',  distance:8.0,  description:'The Third Easy Run of the Week — yes, really, just go easy, this is the plan' },
     { day:7, type:'long',  distance:16.0, description:'The Biggest Run Yet — easy throughout, the long run is where marathon runners are made' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'Consistent and Comfortable — building aerobic base, the marathon is getting closer and you are getting readier' },
     { day:3, type:'easy',  distance:8.0,  description:'Easy Run — nothing exciting, extremely necessary' },
     { day:4, type:'easy',  distance:8.0,  description:'The Plod — easy effort, this is the mileage that makes race day feel like a reward' },
     { day:7, type:'long',  distance:18.0, description:'The Growing Slog — big endurance block, easy pace, you are doing something genuinely impressive' }],
    [{ day:1, type:'easy',  distance:10.0, description:'Double Figures Routine — easy run, 10km is starting to feel manageable, that\'s the plan working' },
     { day:3, type:'easy',  distance:10.0, description:'The Comfortable Kilometre-Eater — easy aerobic effort, your engine is getting bigger' },
     { day:4, type:'easy',  distance:8.0,  description:'The Bimble — easy run, keep it relaxed' },
     { day:7, type:'long',  distance:19.0, description:'The Long Contemplation — keep it easy, think about something nice, the kilometres will pass' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'The Absorb — deliberately easy, the big weeks are accumulating, let them settle' },
     { day:3, type:'easy',  distance:8.0,  description:'Recovery Week Middle Run — easy run, the plan is being kind, let it' },
     { day:4, type:'easy',  distance:8.0,  description:'Easy Run — short and easy this week, that is the plan working perfectly' },
     { day:7, type:'long',  distance:13.0, description:'The Shorter Long One — recovery week, well earned, do not resist it' }], // recovery
    [{ day:1, type:'easy',  distance:10.0, description:'Back to Full Training — fresh from recovery, easy pace, the tempo session is Wednesday' },
     { day:3, type:'tempo', distance:8.0,  description:'The Threshold Awakening — 10 min warm-up, 35 min at threshold (comfortably hard, effort 7/10), 10 min cool down. This is new and it works.' },
     { day:4, type:'easy',  distance:10.0, description:'The Day After — easy run, flush out the tempo, you earned this shuffle' },
     { day:7, type:'long',  distance:22.0, description:'The Serious Long Run — steady and controlled, well into half marathon territory now' }],
    [{ day:1, type:'easy',  distance:10.0, description:'Confident Base — double digits feels easy now, that is called fitness' },
     { day:3, type:'tempo', distance:8.0,  description:'Sustainably Awful — 10 min warm-up, 40 min at threshold pace, 10 min cool down. Uncomfortable, controlled, secretly impressive.' },
     { day:4, type:'easy',  distance:10.0, description:'Easy Run — the tempo was enough, rest of the week stays easy' },
     { day:7, type:'long',  distance:24.0, description:'The Confidence Builder — 24km at easy pace, a very big deal, act calm about it' }],
    [{ day:1, type:'easy',  distance:11.0, description:'Peak Mileage Phase — you are now running more than most people ever will, easy effort, carry on' },
     { day:3, type:'tempo', distance:10.0, description:'The Grind, Dignified — 10 min warm-up, 45 min at threshold, 10 min cool down. Strongest threshold of the plan so far.' },
     { day:4, type:'easy',  distance:10.0, description:'The Recovery Run — easy run, the tempo was enough excitement, no arguments' },
     { day:7, type:'long',  distance:26.0, description:'The Really Big Long Run — easy pace throughout, you are approaching peak week, be proud' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'Strategic Laziness — recovery run, the big weeks need digesting, let them' },
     { day:3, type:'easy',  distance:8.0,  description:'The Quiet Run — easy run, your fitness is consolidating during this very unremarkable jog' },
     { day:4, type:'easy',  distance:8.0,  description:'Recovery Week Easy — shorter, slower, all points awarded' },
     { day:7, type:'long',  distance:16.0, description:'The Shorter Long One — recovery week, well deserved, enjoy the relative brevity' }], // recovery
    [{ day:1, type:'easy',  distance:11.0, description:'Back to Full Training — refreshed, ready, stay easy, the big session is Wednesday' },
     { day:3, type:'tempo', distance:10.0, description:'The Long Threshold — 10 min warm-up, 45 min at threshold (comfortably hard), 10 min cool down. You know this pace now.' },
     { day:4, type:'easy',  distance:10.0, description:'Easy Run — the hard work is done, shuffle it out' },
     { day:7, type:'long',  distance:29.0, description:'The Very Big Day — 29km, easy pace all the way, this is a landmark, have a snack, be proud' }],
    [{ day:1, type:'easy',  distance:11.0, description:'Steady Aerobic Base — this is peak fitness, stay easy, let Wednesday do the work' },
     { day:3, type:'tempo', distance:10.0, description:'The Peak Threshold — 10 min warm-up, 50 min at threshold, 10 min cool down. Your biggest threshold session. You\'ve earned it.' },
     { day:4, type:'easy',  distance:11.0, description:'The Post-Peak Shuffle — easy run, the hard work is genuinely done, float along' },
     { day:7, type:'long',  distance:32.0, description:'PEAK LONG RUN — 32km at easy pace. Your longest training run. Enormous. Carry snacks. Have feelings about it.' }],
    [{ day:1, type:'easy',  distance:11.0, description:'Stepping Back From the Peak — easy run, absorb peak week, let the body do its thing' },
     { day:3, type:'tempo', distance:10.0, description:'Sustainably Awful (One More Time) — 10 min warm-up, 45 min at threshold, 10 min cool down. One last big one.' },
     { day:4, type:'easy',  distance:10.0, description:'Easy Run — the hard work is behind you now, honestly' },
     { day:7, type:'long',  distance:29.0, description:'The Step-Back Long Run — still enormous at 29km, easy pace, the taper is nearly here' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'Taper Begins — back off the mileage, resist every urge to add more, the fitness is locked in' },
     { day:3, type:'easy',  distance:8.0,  description:'Easy Run — taper is here, less is genuinely more, fight the instinct to do extra' },
     { day:4, type:'easy',  distance:8.0,  description:'Easy Run — stay loose, you are resting into fitness right now' },
     { day:7, type:'long',  distance:19.0, description:'The Shorter Long Run — trust the taper, it\'s working even when it feels like cheating' }],
    [{ day:1, type:'easy',  distance:8.0,  description:'Trust Your Training — easy run, everything is real, the taper legs are coming' },
     { day:3, type:'tempo', distance:6.0,  description:'Taper Tempo — 10 min warm-up, 20 min at threshold, 10 min cool down. Sharp, not smashed, nearly ready.' },
     { day:4, type:'easy',  distance:5.0,  description:'Easy Run — short, loose, not exhausted' },
     { day:7, type:'long',  distance:13.0, description:'The Last Long Run — short and relaxed, wave goodbye to the big miles, they served you well' }],
    [{ day:1, type:'easy',  distance:5.0,  description:'The Final Shakeout — stay loose, you are ready whether you feel it or not, the training is done' },
     { day:3, type:'easy',  distance:3.0,  description:'Four Little Accelerations — short jog with 4×20-second strides at race effort, stay sharp' },
     { day:4, type:'easy',  distance:2.0,  description:'Literally Just A Jog — stay fresh, do not tire yourself being diligent' },
     { day:7, type:'race',  distance:42.2, description:'RACE DAY — 26.2 miles of glory. You showed up every single week. Now go enjoy every step of it.' }],
  ],

  // ── MARATHON INTERMEDIATE (18 weeks, 5 runs/week) ─────────────────────────
  // For runners who have done a half marathon, targeting a marathon PB
  'marathon_intermediate': [
    [{ day:1, type:'easy',     distance:8.0,  description:'The Comfortable Plod — easy aerobic run, you know this pace, you know this feeling, off we go' },
     { day:3, type:'interval', distance:9.0,  description:'Goblin Mode — 1.5km warm-up, 6×1km at 10K pace (90s jog recovery), 1.5km cool down. Brief, sharp, survivable.' },
     { day:4, type:'easy',     distance:6.0,  description:'The Flush — very easy after intervals, evict yesterday\'s effort politely from your legs' },
     { day:5, type:'easy',     distance:6.0,  description:'The Bimble — easy run, no agenda, just movement and fresh air' },
     { day:7, type:'long',     distance:13.0, description:'The Long Easy Mooch — conversational pace, this is the aerobic foundation of everything' }],
    [{ day:1, type:'easy',     distance:8.0,  description:'Aerobic Housekeeping — easy run, base maintenance, nothing glamorous, all necessary' },
     { day:3, type:'tempo',    distance:9.0,  description:'The Wolf Pace — 1.5km warm-up, 6km at threshold (comfortably hard, effort 7-8/10), 1.5km cool down. The pace of something that hunts.' },
     { day:4, type:'easy',     distance:6.0,  description:'The Day After — easy run, flush out the tempo effort, no heroics please' },
     { day:5, type:'easy',     distance:6.0,  description:'Easy Run — bread and butter, the quiet work behind the headline sessions' },
     { day:7, type:'long',     distance:16.0, description:'The First Big Long One — easy throughout, you\'ve been here before but not in this context' }],
    [{ day:1, type:'easy',     distance:10.0, description:'Growing Volume — double digits on the Monday, that\'s just Tuesday now. Marathon training.' },
     { day:3, type:'interval', distance:10.0, description:'Controlled Detonations — 1.5km warm-up, 5×1.5km at 10K pace (2 min jog recovery), 1.5km cool down. Each one ends. I promise.' },
     { day:4, type:'easy',     distance:8.0,  description:'The Aftermath — easy run, confirm you still exist, flush out the session gently' },
     { day:5, type:'easy',     distance:6.0,  description:'Easy Run — nothing to see here, everything to build' },
     { day:7, type:'long',     distance:18.0, description:'The Growing Slog — big endurance builder, easy pace, the engine is getting larger' }],
    [{ day:1, type:'easy',     distance:6.0,  description:'Strategic Laziness — deliberately easy, recovery week, the plan commands it, do not argue' },
     { day:3, type:'easy',     distance:6.0,  description:'The Adaptation Window — your fitness is consolidating during this unremarkable run' },
     { day:4, type:'easy',     distance:6.0,  description:'Recovery Week Easy — easy run, stay loose, trust the process' },
     { day:5, type:'easy',     distance:5.0,  description:'The Forgiveness Run — short, easy, the plan being kind' },
     { day:7, type:'long',     distance:13.0, description:'The Shorter Long One — recovery week, well earned, enjoy the comparative brevity' }], // recovery
    [{ day:1, type:'easy',     distance:10.0, description:'Back and Better — fresh from recovery, easy pace, Wednesday has a big session waiting' },
     { day:3, type:'tempo',    distance:10.0, description:'Sustainably Awful — 1.5km warm-up, 8km at threshold (comfortably hard), 1.5km cool down. Getting serious now.' },
     { day:4, type:'easy',     distance:8.0,  description:'The Recovery Run — easy run, flush out the tempo, confirm existence' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — the tempo was enough excitement, stay easy' },
     { day:7, type:'long',     distance:21.0, description:'Half Marathon Distance in Training — easy throughout, you\'ve done this before but now it\'s a warm-up for the big thing' }],
    [{ day:1, type:'easy',     distance:10.0, description:'Bread and Butter — easy run, the quiet accumulation of aerobic work' },
     { day:3, type:'interval', distance:11.0, description:'Brief Moments of Chaos — 1.5km warm-up, 4×2km at 10K pace (2 min jog recovery), 1.5km cool down. Controlled chaos at altitude.' },
     { day:4, type:'easy',     distance:8.0,  description:'Legs-Are-Still-Attached Check — easy run after hard session, confirm everything works' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — the intervals were enough, today is just kilometres' },
     { day:7, type:'long',     distance:24.0, description:'The Confidence Builder — easy pace, 24km, this is real marathon preparation now' }],
    [{ day:1, type:'easy',     distance:11.0, description:'Peak Volume Phase — you are now running more than most people ever will, easy effort, good work' },
     { day:3, type:'tempo',    distance:11.0, description:'The Grind, Dignified — 1.5km warm-up, 9km at threshold (comfortably hard, effort 7-8/10), 1.5km cool down. Serious mileage, serious fitness.' },
     { day:4, type:'easy',     distance:8.0,  description:'The Recovery Run — easy run, the tempo was the session, the rest is just keeping loose' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — aerobic housekeeping, all the good boring work' },
     { day:7, type:'long',     distance:26.0, description:'The Really Big Long Run — easy pace all the way, approaching the distances that matter' }],
    [{ day:1, type:'easy',     distance:8.0,  description:'The Absorb — deliberately easy, the big weeks are stacking up beautifully, let them settle' },
     { day:3, type:'easy',     distance:8.0,  description:'Comfortable Nonsense — easy run, recovery week, not a weakness, a weapon' },
     { day:4, type:'easy',     distance:6.0,  description:'Recovery Week Easy — stay loose, do not be a hero' },
     { day:5, type:'easy',     distance:6.0,  description:'Easy Run — short, easy, correct' },
     { day:7, type:'long',     distance:16.0, description:'The Shorter Long One — recovery week, lower load, still full credit, enjoy it' }], // recovery
    [{ day:1, type:'easy',     distance:11.0, description:'Back to Full Training — fresh and ready, easy pace, the cruise intervals are on Wednesday' },
     { day:3, type:'interval', distance:11.0, description:'The Volcano — 1.5km warm-up, 3×3km at 10K pace (3 min jog recovery), 1.5km cool down. Three eruptions. You survive all of them.' },
     { day:4, type:'easy',     distance:10.0, description:'The Afterglow Jog — easy run after big intervals, confirm survival, flush out the session' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — the intervals were the session, everything else is recovery' },
     { day:7, type:'long',     distance:27.0, description:'The Serious Long Run — easy pace, 27km, this is where marathon runners are made' }],
    [{ day:1, type:'easy',     distance:11.0, description:'Peak Fitness Phase — feeling strong, stay easy, Wednesday has a monster session' },
     { day:3, type:'tempo',    distance:12.0, description:'The Throne Session — 1.5km warm-up, 10km at threshold (peak session of the plan), 1.5km cool down. This is what all the other sessions were building towards.' },
     { day:4, type:'easy',     distance:10.0, description:'The Post-Peak Shuffle — easy run, the hard work is genuinely done for this week' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — save the aggression for race day, stay easy' },
     { day:7, type:'long',     distance:29.0, description:'The Almost-Thirty — easy pace all the way, a very significant run, be quietly enormous about it' }],
    [{ day:1, type:'easy',     distance:13.0, description:'Highest Mileage Week — you are at peak training volume, easy effort, you\'ve never been fitter' },
     { day:3, type:'interval', distance:12.0, description:'The Grand Finale of Intervals — 1.5km warm-up, 2×5km at 10K pace (5 min recovery), 1.5km cool down. Long, controlled, extremely impressive.' },
     { day:4, type:'easy',     distance:10.0, description:'Easy Run — the intervals were enormous, today is just movement and recovery' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — aerobic maintenance, the mileage is doing its job' },
     { day:7, type:'long',     distance:32.0, description:'PEAK LONG RUN — 32km at easy pace. Your biggest training run. Enormous. Carry snacks. Have feelings.' }],
    [{ day:1, type:'easy',     distance:8.0,  description:'Back Off — recovery run, absorb peak week, the fitness is consolidating as you jog slowly' },
     { day:3, type:'easy',     distance:8.0,  description:'The Quiet Run — easy run, your body is quietly doing extraordinary things during this very ordinary jog' },
     { day:4, type:'easy',     distance:8.0,  description:'Recovery Week Easy — stay loose, everything is working' },
     { day:5, type:'easy',     distance:6.0,  description:'Easy Run — short, easy, part of the plan being clever' },
     { day:7, type:'long',     distance:19.0, description:'The Shorter Long One — recovery week, well deserved, do not resist it' }], // recovery
    [{ day:1, type:'easy',     distance:13.0, description:'Back to Full Training — refreshed, ready, the big sessions resume, stay easy until Wednesday' },
     { day:3, type:'tempo',    distance:12.0, description:'The Strong Tempo — 1.5km warm-up, 10km at threshold (strong, comfortably hard), 1.5km cool down. You know this feeling. It\'s yours.' },
     { day:4, type:'easy',     distance:10.0, description:'Easy Run — flush out the tempo, the hard work is behind you' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — aerobic housekeeping, all of it necessary' },
     { day:7, type:'long',     distance:32.0, description:'The Second Peak Long Run — easy pace throughout, very long, very significant, carry snacks' }],
    [{ day:1, type:'easy',     distance:13.0, description:'Peak Training Phase — the fitness is real, the mileage is enormous, stay easy and trust it' },
     { day:3, type:'interval', distance:13.0, description:'The Final Big Intervals — 1.5km warm-up, 4×2.5km at 10K pace (2 min jog recovery), 1.5km cool down. Last major interval session of the plan.' },
     { day:4, type:'easy',     distance:11.0, description:'Easy Run — the intervals were the session, today is just movement' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — easy, always easy the day before the long run' },
     { day:7, type:'long',     distance:35.0, description:'THE LONGEST RUN — 35km at easy pace. Your furthest ever. Enormous. Carry snacks and something to feel good about.' }],
    [{ day:1, type:'easy',     distance:13.0, description:'Final Peak Week — the biggest training block is here, easy run, save it all for Wednesday and Sunday' },
     { day:3, type:'tempo',    distance:12.0, description:'The Last Big Tempo — 1.5km warm-up, 10km at threshold, 1.5km cool down. One final monster session. Then the taper begins.' },
     { day:4, type:'easy',     distance:10.0, description:'Easy Run — the hard work is done, genuinely, the taper is coming' },
     { day:5, type:'easy',     distance:8.0,  description:'Easy Run — stay loose, race day is getting very close now' },
     { day:7, type:'long',     distance:32.0, description:'The Last Long Run Before Taper — easy pace, taper is imminent, make it count and say goodbye to the big miles' }],
    [{ day:1, type:'easy',     distance:10.0, description:'Taper Begins — reduce the load, resist every instinct to add more, the fitness is locked in now' },
     { day:3, type:'easy',     distance:10.0, description:'Easy Run — taper is here, less is genuinely more, the legs are getting fresh' },
     { day:4, type:'easy',     distance:8.0,  description:'Easy Run — stay loose, you\'re resting into your peak fitness right now' },
     { day:5, type:'easy',     distance:6.0,  description:'Easy Run — short and easy, taper week, embrace the lower load' },
     { day:7, type:'long',     distance:21.0, description:'The Taper Long Run — trust the taper, the fitness is real even when the reduced mileage feels like cheating' }],
    [{ day:1, type:'easy',     distance:10.0, description:'Trust Your Training — easy run, everything you\'ve done is real, the taper legs are coming' },
     { day:3, type:'tempo',    distance:8.0,  description:'Taper Tempo — 10 min warm-up, 25 min at threshold, strides, 10 min cool down. Sharp, not smashed. Nearly ready.' },
     { day:4, type:'easy',     distance:6.0,  description:'Easy Run — short and loose, taper maintenance, nothing more needed' },
     { day:5, type:'easy',     distance:5.0,  description:'The Light Shuffle — easy run, stay fresh, do not catastrophise about not running enough' },
     { day:7, type:'long',     distance:16.0, description:'The Last Long Run — short and relaxed, wave goodbye to the training miles, they served you magnificently' }],
    [{ day:1, type:'easy',     distance:5.0,  description:'The Final Shakeout — stay loose, you are ready whether you feel it or not, the training is complete' },
     { day:3, type:'easy',     distance:3.0,  description:'Four Little Accelerations — short jog with 4×20-second strides at race effort, sharp and calm' },
     { day:4, type:'easy',     distance:2.0,  description:'Literally Just A Jog — stay fresh, do not tire yourself being diligent' },
     { day:7, type:'race',     distance:42.2, description:'RACE DAY — you have earned every single metre of this. Go run your best marathon.' }],
  ],
};

function getMondayOf(dateStr) {
  const d = new Date(dateStr);
  const day = d.getDay() === 0 ? 7 : d.getDay();
  d.setDate(d.getDate() - (day - 1));
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

router.post('/generate', (req, res) => {
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  if (!profile?.race_goal || !profile?.plan_start_date) {
    return res.status(400).json({ error: 'Profile missing race_goal or plan_start_date' });
  }

  const level = profile.plan_level || 'beginner';
  const planKey = `${profile.race_goal}_${level}`;
  const planWeeks = PLANS[planKey];
  if (!planWeeks) return res.status(400).json({ error: `No plan found for ${planKey}` });

  db.prepare('DELETE FROM training_sessions').run();

  const startMonday = getMondayOf(profile.plan_start_date);

  const insert = db.prepare(`
    INSERT INTO training_sessions (week_number, day_of_week, session_date, session_type, target_distance_km, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((weeks) => {
    weeks.forEach((week, weekIdx) => {
      week.forEach(session => {
        const sessionDate = addDays(startMonday, (weekIdx * 7) + (session.day - 1));
        insert.run(weekIdx + 1, session.day, sessionDate, session.type, session.distance, session.description || null);
      });
    });
  });

  insertMany(planWeeks);

  res.json({
    message: 'Plan generated',
    plan: planKey,
    total_weeks: planWeeks.length,
    total_sessions: planWeeks.reduce((s, w) => s + w.length, 0),
  });
});

router.get('/sessions', (req, res) => {
  const { week } = req.query;
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();

  if (week === 'current') {
    if (!profile?.plan_start_date) {
      return res.json({ week: null, sessions: [] });
    }
    const today = new Date().toISOString().split('T')[0];
    const startMonday = getMondayOf(profile.plan_start_date);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate - startMonday) / (1000 * 60 * 60 * 24));
    const currentWeek = Math.max(1, Math.floor(diffDays / 7) + 1);

    const sessions = db.prepare(
      'SELECT * FROM training_sessions WHERE week_number = ? ORDER BY day_of_week ASC'
    ).all(currentWeek);
    return res.json({ week: currentWeek, sessions });
  }

  const sessions = db.prepare('SELECT * FROM training_sessions ORDER BY week_number ASC, day_of_week ASC').all();
  const grouped = sessions.reduce((acc, s) => {
    if (!acc[s.week_number]) acc[s.week_number] = [];
    acc[s.week_number].push(s);
    return acc;
  }, {});
  res.json({ weeks: grouped, total_weeks: Object.keys(grouped).length });
});

router.delete('/', (req, res) => {
  db.prepare('DELETE FROM training_sessions').run();
  res.json({ success: true });
});

// GET /api/plan/suggest — analyse recent runs and suggest the best plan
router.get('/suggest', (req, res) => {
  // Last 8 weeks of runs
  const runs = db.prepare(`
    SELECT date, distance_km, duration_min,
      CASE WHEN distance_km > 0 THEN duration_min / distance_km ELSE NULL END AS pace_min_per_km
    FROM run_log
    WHERE date >= date('now', '-56 days')
    ORDER BY date DESC
  `).all();

  // All-time longest run
  const allTimeRow = db.prepare('SELECT MAX(distance_km) AS max_km FROM run_log').get();
  const allTimeLongest = allTimeRow?.max_km || 0;

  // Past completed races (date already passed)
  const pastRaces = db.prepare("SELECT distance FROM races WHERE date < date('now')").all();
  function parseRaceKm(dist) {
    if (!dist) return 0;
    const d = dist.toLowerCase().trim();
    if (d.includes('marathon') && !d.includes('half')) return 42.2;
    if (d.includes('half')) return 21.1;
    if (d.includes('10k') || d === '10') return 10;
    if (d.includes('5k')  || d === '5')  return 5;
    const n = parseFloat(d);
    return isNaN(n) ? 0 : n;
  }
  const longestRaceKm = pastRaces.length > 0
    ? Math.max(...pastRaces.map(r => parseRaceKm(r.distance)))
    : 0;

  if (runs.length === 0 && allTimeLongest === 0 && longestRaceKm === 0) {
    return res.json({
      suggestedPlan: '5k_beginner',
      reason: 'No recent runs found — start with the 5K Beginner plan to build a solid base.',
      metrics: null,
    });
  }

  // Recent metrics
  const totalRuns = runs.length;
  const weeksWithData = 8;
  const runsPerWeek = totalRuns / weeksWithData;

  const totalKm = runs.reduce((s, r) => s + r.distance_km, 0);
  const avgWeeklyKm = totalKm / weeksWithData;
  const recentLongest = runs.length > 0 ? Math.max(...runs.map(r => r.distance_km)) : 0;

  const pacedRuns = runs.filter(r => r.pace_min_per_km && r.pace_min_per_km < 20);
  const avgPaceMinPerKm = pacedRuns.length > 0
    ? pacedRuns.reduce((s, r) => s + r.pace_min_per_km, 0) / pacedRuns.length
    : null;

  // Best ever evidence — for level determination only, not distance
  const bestEverKm = Math.max(recentLongest, allTimeLongest, longestRaceKm);

  // Distance: based on where you are NOW (recent runs), then step up one level
  // The goal is something achievable but slightly beyond current comfort zone
  let distance;
  if (recentLongest >= 21 || avgWeeklyKm >= 50) {
    distance = 'marathon';
  } else if (recentLongest >= 10 || avgWeeklyKm >= 25) {
    distance = 'half';
  } else if (recentLongest >= 5 || avgWeeklyKm >= 12) {
    distance = '10k';
  } else {
    distance = '5k';
  }

  // Level: beginner if they've never done this distance; intermediate if they have
  // (uses all-time history so past experience counts, regardless of recent activity)
  const distanceThresholds = { '5k': 5, '10k': 10, 'half': 21.1, 'marathon': 42.2 };
  const hasCompletedDistance = bestEverKm >= distanceThresholds[distance];
  const isIntermediate = hasCompletedDistance || (runsPerWeek >= 3 && avgWeeklyKm >= 20);

  const level = isIntermediate ? 'intermediate' : 'beginner';
  const suggestedPlan = `${distance}_${level}`;

  const paceStr = avgPaceMinPerKm
    ? `${Math.floor(avgPaceMinPerKm)}:${String(Math.round((avgPaceMinPerKm % 1) * 60)).padStart(2, '0')}/km`
    : 'unknown';

  const distanceLabels = { '5k': '5K', '10k': '10K', 'half': 'Half Marathon', 'marathon': 'Marathon' };
  const levelLabel = level === 'intermediate' ? 'Intermediate' : 'Beginner';

  const reasons = [];
  if (runs.length > 0) {
    reasons.push(`You've averaged ${avgWeeklyKm.toFixed(1)} km/week over the past 8 weeks.`);
    if (avgPaceMinPerKm) reasons.push(`Your average pace is ${paceStr}.`);
    reasons.push(`You run ${runsPerWeek.toFixed(1)} times per week on average.`);
  }
  if (allTimeLongest > recentLongest) reasons.push(`Your all-time longest run is ${allTimeLongest.toFixed(1)} km.`);
  else if (recentLongest > 0) reasons.push(`Your longest recent run is ${recentLongest.toFixed(1)} km.`);
  if (longestRaceKm > 0) reasons.push(`You've completed a ${longestRaceKm >= 42 ? 'marathon' : longestRaceKm >= 21 ? 'half marathon' : longestRaceKm + 'km race'} before.`);

  res.json({
    suggestedPlan,
    planLabel: `${distanceLabels[distance]} ${levelLabel}`,
    reason: reasons.join(' '),
    metrics: {
      avgWeeklyKm: parseFloat(avgWeeklyKm.toFixed(1)),
      longestRunKm: parseFloat(recentLongest.toFixed(1)),
      allTimeLongestKm: parseFloat(allTimeLongest.toFixed(1)),
      longestRaceKm: parseFloat(longestRaceKm.toFixed(1)),
      runsPerWeek: parseFloat(runsPerWeek.toFixed(1)),
      avgPaceMinPerKm: avgPaceMinPerKm ? parseFloat(avgPaceMinPerKm.toFixed(2)) : null,
      paceStr,
      totalRuns,
    },
  });
});

// GET /api/plan/analytics — week-by-week performance vs plan
router.get('/analytics', (req, res) => {
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();

  const weekData = db.prepare(`
    SELECT
      s.week_number,
      MIN(s.session_date)                          AS week_start,
      COUNT(s.id)                                  AS total_sessions,
      SUM(s.completed)                             AS completed_sessions,
      ROUND(SUM(s.target_distance_km), 2)          AS planned_km,
      ROUND(SUM(CASE WHEN s.completed THEN s.target_distance_km ELSE 0 END), 2) AS matched_km,
      ROUND(SUM(COALESCE(r.distance_km, 0)), 2)    AS actual_km,
      ROUND(AVG(CASE WHEN r.distance_km > 0 THEN r.duration_min / r.distance_km END), 3) AS avg_pace,
      ROUND(AVG(r.avg_heart_rate), 0)              AS avg_hr,
      ROUND(SUM(r.elevation_gain), 0)              AS total_elevation
    FROM training_sessions s
    LEFT JOIN run_log r ON s.run_log_id = r.id
    GROUP BY s.week_number
    ORDER BY s.week_number ASC
  `).all();

  // Determine current week number
  let currentWeek = null;
  if (profile?.plan_start_date) {
    const startMonday = new Date(profile.plan_start_date);
    const today = new Date();
    const diffDays = Math.floor((today - startMonday) / (1000 * 60 * 60 * 24));
    currentWeek = Math.max(1, Math.floor(diffDays / 7) + 1);
  }

  // Format pace as MM:SS string
  const formatted = weekData.map(w => ({
    ...w,
    pace_str: w.avg_pace
      ? `${Math.floor(w.avg_pace)}:${String(Math.round((w.avg_pace % 1) * 60)).padStart(2, '0')}`
      : null,
    completion_pct: w.total_sessions > 0
      ? Math.round((w.completed_sessions / w.total_sessions) * 100)
      : 0,
    is_current: w.week_number === currentWeek,
    is_past: currentWeek ? w.week_number < currentWeek : false,
  }));

  res.json({ weeks: formatted, current_week: currentWeek });
});

module.exports = router;
