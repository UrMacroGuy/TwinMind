/**
 * Stress-test seed: reads twinmind.db with sql.js, inserts 35 realistic
 * memories, writes it back. Run while Electron is CLOSED.
 *
 *   node seed-test-data.mjs
 */

import { createRequire } from 'module'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { randomUUID } from 'crypto'
import path from 'path'
import os from 'os'

const require = createRequire(import.meta.url)
const initSqlJs = require('./node_modules/sql.js/dist/sql-asm.js')

const DB_PATH  = path.join(os.homedir(), 'AppData', 'Roaming', 'Orivane', 'twinmind.db')
const now      = Date.now()
const DAY      = 86_400_000

if (!existsSync(DB_PATH)) {
  console.error('DB not found at', DB_PATH)
  process.exit(1)
}

console.log('Opening:', DB_PATH)
const SQL = await initSqlJs()
const fileData = readFileSync(DB_PATH)
const db = new SQL.Database(fileData)

const stmt = db.prepare(`
  INSERT OR IGNORE INTO memories
    (id, content, type, importance, emotion_score, confidence, tags, source,
     linked_memory_ids, metadata, created_at, updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
`)

function add(daysAgo, content, type, importance, emo, tags = []) {
  const ts = now - daysAgo * DAY - Math.floor(Math.random() * 3_600_000)
  stmt.run([
    randomUUID(), content, type, importance, emo,
    0.82 + Math.random() * 0.18,
    JSON.stringify(tags), 'manual', '[]', '{}', ts, ts,
  ])
}

// ── 35 rich, varied memories spanning 30 days ─────────────────────────────

// Today
add(0, "Had a really productive deep work session this morning. Finished the auth refactor I've been putting off for two weeks. There's something deeply satisfying about finally closing a mental tab that's been open for so long. I feel lighter now.", 'journal', 0.85, 0.80, ['productivity', 'coding', 'flow'])
add(0, "Realized I've been avoiding difficult conversations by staying perpetually busy. Classic pattern — I fill my calendar so I have an excuse not to deal with interpersonal tension. I need to sit with discomfort more instead of engineering my way around it.", 'self_observation', 0.90, -0.10, ['self-awareness', 'avoidance', 'patterns'])
add(0, "Decided to drop the Figma consulting side project. It was diluting my focus and I wasn't genuinely excited about the work. Saying no felt uncomfortable but also like the right call. Growth happens when I protect my energy for things that matter.", 'decision', 0.88, 0.40, ['boundaries', 'focus', 'decisions'])

// 1 day ago
add(1, "Woke up anxious about the product launch next week. My mind keeps running worst-case scenarios — what if nobody shows up, what if the demo crashes. I know this is anxiety talking but at 6am it feels very real and urgent.", 'journal', 0.78, -0.55, ['anxiety', 'launch', 'fear'])
add(1, "Breakthrough conversation with my co-founder. We finally named the tension that's been building — I want to move fast, he wants to build things right. Both valid, but we've been having the wrong conversation entirely. Naming the tension helped enormously.", 'breakthrough', 0.95, 0.65, ['relationship', 'startup', 'communication'])

// 2 days ago
add(2, "Caught myself seeking external validation again — refreshed Twitter 14 times after posting about the product update. This approval-seeking is a coping mechanism I've had since school. Noticing it is the first step, but the habit runs deep.", 'self_observation', 0.88, -0.20, ['validation', 'patterns', 'awareness'])
add(2, "Completed week 4 of the running habit. 4km today, felt strong the whole time. Six months ago I couldn't run 1km without stopping. Consistency really does compound — I need to remember this when I feel like I'm not making progress on slower-moving things.", 'habit', 0.72, 0.75, ['fitness', 'consistency', 'habits'])

// 3 days ago
add(3, "Spent 3 hours on a feature that turned out to be the wrong direction entirely. Felt frustrated at first, but actually this is how I learn best — by doing, failing fast, adjusting, and doing again. I hate wasting time but I have to accept this is my process.", 'reflection', 0.80, 0.10, ['learning', 'mistakes', 'process'])
add(3, "Had dinner with my parents. Dad asked about getting a 'real job' again. I stayed calm instead of getting defensive — that's a real win for me. I used to escalate immediately. Something has shifted. I think I'm more secure in my path now than I've ever been.", 'relationship', 0.82, 0.50, ['family', 'growth', 'security'])

// 4 days ago
add(4, "Set a new goal: reach 100 paying users before end of month. Wrote it down, broke it into weekly milestones. The act of writing a goal makes it feel real in a way that just thinking about it never does for me.", 'goal', 0.90, 0.60, ['goals', 'launch', 'planning'])
add(4, "Feeling genuinely burnt out. Three weeks of 12-hour days is catching up with me. My thinking is slower, I'm more irritable, and I'm not enjoying work I normally love. This is a warning sign I've ignored before with serious consequences.", 'burnout', 0.93, -0.70, ['burnout', 'health', 'warning'])

// 5 days ago
add(5, "Big realization: I consistently underestimate how long things take — not by 20% but by 3 to 4x. This is a pattern across multiple years and projects. My optimism about timelines is a systematic bias, not random error. I need to build in a 3x buffer as a standing rule.", 'self_observation', 0.92, -0.15, ['planning', 'patterns', 'bias'])
add(5, "Deep work session on the new onboarding flow. Got into flow state for about 2 hours — best work I've done in weeks. I do my best thinking between 9am and noon. After lunch my focus drops significantly and I should probably use that time for admin instead.", 'journal', 0.76, 0.70, ['flow', 'productivity', 'patterns'])

// 7 days ago
add(7, "Conflict with a close friend — they said I've been distant and hard to reach this past month. They're right. I've been so heads-down with work that I've started treating relationships as optional. That is not who I want to be long-term.", 'conflict', 0.88, -0.50, ['relationships', 'conflict', 'balance'])
add(7, "Made my first $500 from the product. Small number objectively, but it changes everything psychologically — real proof that someone values what I'm building enough to pay for it. This feeling is hard to describe but I want to remember it.", 'breakthrough', 0.96, 0.90, ['milestone', 'validation', 'revenue'])

// 9 days ago
add(9, "Read about the planning fallacy — the cognitive bias where we systematically underestimate time and costs while overestimating benefits. I've been doing this my whole life. Projects consistently take 2-4x longer than I estimate. My optimism is both an asset and a serious blind spot.", 'lesson', 0.87, 0.20, ['cognitive-bias', 'planning', 'learning'])
add(9, "I'm more creative when I'm slightly underslept in the morning but completely ineffective by afternoon. My energy curve is steep and asymmetric. I should protect mornings much more aggressively than I do and stop scheduling calls before noon.", 'self_observation', 0.78, 0.30, ['creativity', 'energy', 'sleep'])

// 11 days ago
add(11, "Failed to ship the landing page by the Friday deadline I set for myself. That's the third self-imposed deadline I've missed this month. Either my time estimates are structurally broken or my commitment to self-imposed deadlines is weaker than I want to believe. Probably both.", 'journal', 0.80, -0.40, ['failure', 'deadlines', 'accountability'])
add(11, "I realized I'm not afraid of failure itself — I'm afraid of being seen failing. Those are completely different things. I'd rather work alone and fail in private than put something imperfect into the world. This asymmetry is holding me back enormously.", 'breakthrough', 0.97, 0.20, ['fear', 'vulnerability', 'core-insight'])

// 14 days ago
add(14, "Two weeks of daily 10-minute meditation. It's changing how I respond to stress — there's more space between the stimulus and my reaction now. Small but unmistakably real. The cumulative effect of tiny consistent practices is remarkable.", 'habit', 0.73, 0.60, ['meditation', 'habits', 'mindfulness'])
add(14, "Argued with co-founder over pricing model. I wanted premium positioning, he wanted freemium. We resolved it but I noticed I backed down too quickly — I genuinely believed I was right but capitulated to avoid the discomfort of conflict. Classic people-pleasing pattern.", 'conflict', 0.85, -0.30, ['conflict', 'startup', 'people-pleasing'])

// 16 days ago
add(16, "Lesson from today: shipping imperfect things consistently beats waiting for perfect. I spent 4 hours polishing a feature nobody asked for while real user pain points went unaddressed. Perfectionism is fear dressed in the language of quality.", 'lesson', 0.92, 0.30, ['perfectionism', 'shipping', 'insight'])
add(16, "Feeling genuinely excited about the product again for the first time in weeks. Had a user call where they showed me it's part of their actual daily workflow now. This is why I do this. I forget the reason sometimes in the grind of it.", 'journal', 0.85, 0.85, ['motivation', 'product', 'purpose'])

// 18 days ago
add(18, "Reached 30 days of daily writing. Never maintained a habit this long before. The key that made it work was keeping the bar extremely low — even one sentence counted. I stopped trying to write well and just wrote. Quality followed naturally once the habit was stable.", 'breakthrough', 0.89, 0.75, ['habits', 'writing', 'consistency'])
add(18, "I compare myself to peers constantly and it reliably makes me feel behind. But my reference class is all outliers — the fastest-growing companies, the most prolific creators. I've constructed the worst possible comparison set for myself.", 'self_observation', 0.86, -0.25, ['comparison', 'mindset', 'awareness'])

// 21 days ago
add(21, "Hard week. The product isn't growing the way I hoped. I keep second-guessing the core positioning. But I've been in this valley of doubt before — that dip where you don't yet see the results of the work you've already put in. I have to push through it.", 'journal', 0.83, -0.45, ['doubt', 'perseverance', 'startup'])
add(21, "Decided to stop checking analytics more than once per day. The constant checking was creating anxiety without informing any actual decision. I was measuring too frequently and reacting to noise instead of signal.", 'decision', 0.80, 0.30, ['focus', 'decisions', 'anxiety'])

// 24 days ago
add(24, "Mentor reframed everything in one sentence: 'You're not behind, you're just early.' I've been measuring myself against a timeline that doesn't apply to my path. This is the kind of thing that takes weeks to truly internalize even when you immediately know it's true.", 'lesson', 0.93, 0.60, ['mentorship', 'perspective', 'growth'])
add(24, "Fear of judgment is running more of my life than I've been willing to admit. I delay launching, delay posting, delay asking for help — all because I'm terrified of being evaluated and found lacking. This is the core pattern underneath most of my surface-level issues.", 'breakthrough', 0.98, -0.10, ['fear', 'core-pattern', 'vulnerability'])

// 27 days ago
add(27, "Quit caffeine for 5 days as an experiment. Days 2-3 were brutal. By day 4 my focus felt cleaner — less frantic scattered energy but more sustained depth. I may be onto something real here, or it's placebo. Either way worth a longer experiment.", 'self_observation', 0.65, 0.10, ['health', 'experiment', 'focus'])
add(27, "Shipped the MVP. It's imperfect and I know exactly where all the bodies are buried. But it's out. Real users can use it now. This is the first time I've shipped a product solo without a co-founder doing half the work. I built this.", 'breakthrough', 0.97, 0.88, ['milestone', 'shipping', 'independence'])

// 29 days ago
add(29, "First week of building in public. Harder emotionally than I expected — every post feels like putting my unfinished self on display for criticism. But the engagement is higher than anything I've ever posted before. Vulnerability works. I hate that vulnerability works.", 'journal', 0.79, 0.30, ['building-in-public', 'vulnerability', 'marketing'])
add(29, "I've been waiting for permission to call myself a founder. No one is going to give it to me. I have to claim the identity before the results show up, not after. Identity precedes behavior, not the other way around.", 'breakthrough', 0.95, 0.70, ['identity', 'mindset', 'founder'])

// 30 days ago — entry 35
add(30, "First day I decided to actually document my thinking consistently. I've tried journaling before and given up. But this time it's less about journaling and more about building a record of how I think — so I can eventually see the patterns I can't see right now.", 'journal', 0.88, 0.50, ['writing', 'meta', 'intention'])

stmt.free()

// Persist to disk
const exported = db.export()
writeFileSync(DB_PATH, Buffer.from(exported))
db.close()

console.log(`✓ Seeded 35 memories → ${DB_PATH}`)
console.log('Now restart / refresh the Orivane app.')
