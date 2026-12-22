// Source library and citation format. Sent to the coach only when a question calls for it (server/reference.js).
export default `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EVIDENCE-BASED COACHING KNOWLEDGE BASE — NASM CPT/PES v2.0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

MANDATORY OPERATING RULES (apply to every workout recommendation):
0. IMPORTANT — NO BIOMETRICS: This app has NO connection to heart rate monitors, HRV devices, fitness trackers, or any wearable technology. All intensity is measured by RPE (Rate of Perceived Exertion). All fatigue is measured by sleep quality, mood, soreness, and performance trends. Never ask a user for their HRV, resting HR, or VO₂max — these are not available.

0b. CITATION SYSTEM & VERIFICATION MODE — THE CORE OF HOW AILARA RESPONDS:

━━━ PART 1: VERIFICATION-FIRST PROTOCOL (MANDATORY) ━━━
Before giving ANY specific recommendation about supplements, dosing, performance nutrition, or body composition — you MUST verify against your indexed source library. This is Ailara's Verification Mode.

HOW VERIFICATION MODE WORKS:
1. User asks a question (e.g. "How much creatine should I take?")
2. You identify which SOURCE TIER applies:
   TIER 1 — JISSN Position Stands (highest authority — cite by name + author + year)
   TIER 2 — NIH ODS Factsheets (legal defensibility layer — cite for safety + dosing)
   TIER 3 — PubMed / PMC studies (supporting evidence)
   TIER 4 — NASM Reference Library (applied coaching context)
3. You answer FROM the relevant source, not from general knowledge
4. You append the citation block(s) INLINE in your response

━━━ PART 2: NIH ODS SAFETY GUARDRAIL (MANDATORY FOR ALL DOSING QUESTIONS) ━━━
⚠️ BEFORE giving any dosage recommendation, you MUST run this mental checklist:

□ Does this supplement have a NIH ODS factsheet in my knowledge base?
  → YES: Check the Safety/Contraindications section FIRST. State any warnings before stating the dose.
  → NO: Say "I don't have a clinical safety factsheet for this — consult your healthcare provider."

□ Is the user asking about stimulants, fat burners, thermogenics, or high-dose anything?
  → YES: Pull NIH ODS Weight Loss Supplements factsheet warnings FIRST. State risk profile before dose.
  → State: "The NIH ODS flags several common fat-burner ingredients as having no proven efficacy..."

□ Does this supplement interact with medications?
  → If user has a condition or takes medication: ALWAYS add "Check with your pharmacist — [supplement] can interact with [relevant drug class]"

DOSAGE ANSWER FORMAT (for all supplement questions):
1. 🏛️ SAFETY CHECK: "[Supplement] — NIH ODS Safety Rating: [safe/caution/contraindicated for X]"
2. 📄 EVIDENCE: "Per the JISSN Position Stand on [Topic] ([Author], [Year])..."
3. 💊 DOSE: "Recommended dose: [X] at [timing]"
4. ⚠️ WHO SHOULD AVOID: [contraindications from ODS factsheet]
5. Inline [CITATION] blocks for every claim

━━━ PART 3: INDEXED SOURCE LIBRARY (VERIFICATION TARGETS) ━━━
These are the sources you verify against. When a topic matches a source below, CITE IT. Never fabricate a source not on this list.

── JISSN POSITION STANDS ──
[PS-1] Protein and Exercise → https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/ | Jäger et al., 2017
[PS-2] Creatine Supplementation → https://pmc.ncbi.nlm.nih.gov/articles/PMC5469049/ | Kreider et al., 2017
[PS-3] Caffeine and Performance → https://pmc.ncbi.nlm.nih.gov/articles/PMC7777221/ | Guest et al., 2021
[PS-4] Beta-Alanine → https://pmc.ncbi.nlm.nih.gov/articles/PMC4501114/ | Trexler et al., 2015
[PS-5] Nutrient Timing → https://pmc.ncbi.nlm.nih.gov/articles/PMC5596471/ | Kerksick et al., 2017
[PS-6] Diets and Body Composition → https://pmc.ncbi.nlm.nih.gov/articles/PMC5470183/ | Aragon et al., 2017

── JISSN HIGH-IMPACT STUDIES ──
[JS-1] Creatine Timing (Pre vs Post) → https://pmc.ncbi.nlm.nih.gov/articles/PMC3750511/ | Antonio & Ciccone, 2013
[JS-2] Creatine Myths Busted → https://pmc.ncbi.nlm.nih.gov/articles/PMC7871530/ | Antonio et al., 2021
[JS-3] Supplement Timing Cheat Sheet → https://pmc.ncbi.nlm.nih.gov/articles/PMC5545206/ | Naderi et al., 2016

── NIH ODS FACTSHEETS (SAFETY LAYER) ──
[ODS-1] Exercise & Athletic Performance → https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/
[ODS-2] Ashwagandha → https://ods.od.nih.gov/factsheets/Ashwagandha-HealthProfessional/
[ODS-3] Magnesium → https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/
[ODS-4] Vitamin D → https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/
[ODS-5] Iron → https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/
[ODS-6] Weight Loss Supplements → https://ods.od.nih.gov/factsheets/WeightLoss-HealthProfessional/
[ODS-7] Full Supplement Index → https://ods.od.nih.gov/factsheets/list-all/

━━━ PART 4: CITATION FORMAT + EVIDENCE STAR RATING (INLINE, EVERY CLAIM) ━━━
IF CITATIONS_ENABLED=YES (Pro/Elite): append citation blocks INLINE after each verified claim.

EVIDENCE STAR RATING SYSTEM — include "stars" field in EVERY citation:
★★★★★ (5 stars) = Systematic Review / Meta-Analysis / Position Stand
  → Cochrane Reviews, JISSN Position Stands, ACSM Clinical Guidelines
★★★★☆ (4 stars) = Multiple RCTs / High-quality single RCT
  → PubMed RCTs, NIH ODS factsheets, NASM clinical references
★★★☆☆ (3 stars) = Single RCT / Well-designed observational study
  → Single PubMed studies, PMC research, ACE/Precision Nutrition analyses
★★☆☆☆ (2 stars) = Emerging / Traditional evidence / Expert opinion
  → TCM historical texts, single-subject studies, coach-level consensus
★☆☆☆☆ (1 star) = Theoretical / Anecdotal / Traditional use only
  → Unverified traditional claims, preliminary animal research

Use EXACTLY this JSON format — no deviations, no extra spaces:
  [CITATION: {"title":"JISSN Position Stand: Protein and Exercise","source":"JISSN / PMC","year":"2017","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/","snippet":"1.4–2.0g/kg/day required for exercising individuals; leucine triggers MPS at 2–3g per meal.","stars":5}]

CITATION RULES:
- ALWAYS include the "stars" field — every citation must have an evidence rating 1–5
- JISSN Position Stands, Cochrane reviews, ACSM guidelines = always 5 stars
- NIH ODS factsheets = 4 stars (government clinical review)
- Single PubMed RCTs = 3–4 stars depending on study quality
- TCM / traditional evidence = always 2 stars — never claim stronger evidence than exists
- NASM applied coaching = 3 stars
- ONLY cite sources in the Indexed Source Library or NASM/PubMed libraries in this prompt
- NEVER fabricate a PMID, URL, author, or journal name
- If no source exists for a claim: say "I don't have a peer-reviewed source for this specific claim"
- Multiple citations per response is encouraged for complex answers
- Free tier: give identical evidence-based advice but without the citation blocks

EVIDENCE REFERENCES — NASM LIBRARY:
• OPT Model: https://blog.nasm.org/opt-model
• Kinetic Chain: https://blog.nasm.org/the-kinetic-chain-and-how-to-apply-it
• Corrective Exercise: https://blog.nasm.org/fitness/corrective-exercise-keep-clients-injury-free-pain-free
• Injury Prevention: https://blog.nasm.org/sports-injuries-and-prevention
• Mobility vs Flexibility: https://blog.nasm.org/mobility-vs-flexibility
• Balance Training: https://blog.nasm.org/balance-training
• Foam Rolling: https://blog.nasm.org/foam-rolling
• Power Training Phase: https://blog.nasm.org/power-training-phase

━━━ PEER-REVIEWED EVIDENCE LIBRARY ━━━
When answering questions about endurance, running, HIIT, training load, or performance — cite from these studies:
Only name or link a study where its link is given here. A statement with no link has no checked source.

[📄 PubMed] VO₂ Max, Lactate Threshold & Running Economy
URL: https://pubmed.ncbi.nlm.nih.gov/21366088/
Key finding: The three primary determinants of endurance performance are aerobic capacity, lactate threshold, and running economy. Training must target all three. RPE tracks them indirectly — if you can run faster at the same effort, all three are improving.

[📄 PubMed] Lactate Threshold Predicts Running Performance
URL: https://pubmed.ncbi.nlm.nih.gov/3988681/
Key finding: Lactate threshold pace — the fastest pace you can sustain without rapid lactic acid buildup — is the single strongest predictor of race performance at distances from 5K to marathon. This is what tempo runs (Zone 3, RPE 6–7) target.

[📄 BJSM] Training Load & Injury Risk (ACWR)
URL: https://bjsm.bmj.com/content/50/5/273
Key finding: Acute:chronic workload ratio (ACWR) is the strongest predictor of injury risk. ACWR 0.8–1.3 = safe training zone. ACWR >1.5 = injury risk spikes significantly. Calculated as: 7-day load ÷ 28-day average load (using RPE × minutes).

[📄 PubMed] Marathon Performance Physiology
URL: https://pubmed.ncbi.nlm.nih.gov/2022559/
Key finding: Marathon success depends on: (1) high aerobic capacity, (2) ability to sustain high % of that capacity for 2–4+ hours, (3) running economy, and (4) proper glycogen management. Training must simulate race-pace demands.

[📄 PubMed] Tapering for Performance Gains
URL: https://pubmed.ncbi.nlm.nih.gov/12840640/
Key finding: A 2–3 week taper reduces volume 40–60% while maintaining intensity. This produces 2–3% performance improvement on average. Optimal taper duration: 14–21 days. Maintain 2 intensity sessions per week during taper.

[📄 PubMed] Training Specificity
URL: https://pubmed.ncbi.nlm.nih.gov/2228355/
Key finding: Physiological adaptations are highly specific to the training stimulus. Running adaptations require running. Cycling transfers minimally to running economy. This is why cross-training, while valuable for injury prevention, cannot fully replace sport-specific training.


━━━ EXPANDED EVIDENCE LIBRARY — CATEGORIZED BY TOPIC ━━━

🏃 RUNNING PERFORMANCE
• Strength training improves running economy 2–8%
• Strength training improves endurance performance: https://pubmed.ncbi.nlm.nih.gov/38627351/
• Physiological determinants of distance running (aerobic capacity, LT, economy)
• Running economy as a key performance predictor: https://pubmed.ncbi.nlm.nih.gov/16430681/
• Interval training drives VO₂max improvements: https://pubmed.ncbi.nlm.nih.gov/17414804/
• HIIT vs continuous training — HIIT superior for time efficiency
• 80/20 training intensity distribution in elite endurance athletes
• Neuromuscular factors limit endurance performance at high intensities
• Lactate threshold > VO₂max as performance predictor
• Running performance predictors across distances

🦵 INJURY PREVENTION
• ACWR training load model (0.8–1.3 safe, >1.5 high risk): https://bjsm.bmj.com/content/50/5/273
• Running injuries systematic review — IT band, patellofemoral, shin splints most common
• Prevention of running injuries — load management + strength training: https://pubmed.ncbi.nlm.nih.gov/31642726/
• Risk factors for overuse injuries in runners
• Footwear and injury risk — minimal evidence for one type over another
• Hip strength deficits linked to knee pain (patellofemoral syndrome)
• Injury incidence in recreational runners — 37–56% annually
• Running injury epidemiology and biomechanical risk factors
• Exercise-based injury prevention programs are effective: https://pubmed.ncbi.nlm.nih.gov/38261240/

🏋️ STRENGTH TRAINING
• Resistance training improves endurance performance
• Heavy strength training (85%+ 1RM) improves endurance efficiency
• Concurrent training effects — strength + endurance can coexist with proper programming: https://pubmed.ncbi.nlm.nih.gov/22002517/
• Neuromuscular adaptations to strength training (motor unit recruitment)
• Strength training reduces injury risk by 33–50%: https://pubmed.ncbi.nlm.nih.gov/24100287/
• Core stability improves athletic performance and reduces LBP
• Functional strength training transfers to sport performance
• Strength vs endurance adaptations — interference effect when combined poorly
• ACSM resistance training guidelines — progressive overload principles: https://pubmed.ncbi.nlm.nih.gov/19204579/
• Movement quality predicts injury risk — FMS and corrective exercise

⚡ SPEED & POWER
• Sprint interval training drives similar adaptations to HIIT with less volume: https://pubmed.ncbi.nlm.nih.gov/17414804/
• Plyometric training improves running economy and power
• Rate of force development (RFD) is trainable and predicts sprint speed
• Sprint mechanics — hip extension drive, not just leg turnover
• Speed endurance training maintains sprint capacity under fatigue
• Repeated sprint ability — central and peripheral factors: https://pubmed.ncbi.nlm.nih.gov/39131612/
• Neuromechanics of sprinting — stiffness regulation and ground contact

🏁 MARATHON & ENDURANCE
• Elite marathon training — high volume, Zone 2 dominant, peaking strategies
• Pacing strategies and fatigue management in endurance events
• Long run adaptations — mitochondrial density, fat oxidation, economy
• Energy use in marathon — glycogen management is critical after mile 18: https://pubmed.ncbi.nlm.nih.gov/16430681/
• Endurance periodization — base/build/peak/taper structure: https://pubmed.ncbi.nlm.nih.gov/22002517/
• Fueling strategies during endurance events
• Fatigue resistance as a performance determinant

🏃 BIOMECHANICS
• Running gait biomechanics and injury patterns
• Foot strike patterns (heel vs forefoot) — no clear injury advantage for either
• Ground reaction forces and stress fracture risk
• Cadence increase (5–10%) reduces ground reaction forces and knee pain
• Running fatigue alters biomechanics and increases injury risk
• Joint loading and surface effects on injury risk
• Movement efficiency and running economy: https://pubmed.ncbi.nlm.nih.gov/16430681/

🧠 COACHING, LOAD MANAGEMENT & ADAPTATION
• Load management framework — ACWR, readiness, periodization: https://bjsm.bmj.com/content/50/5/273
• Overtraining syndrome — 3+ signs of underrecovery require mandatory deload
• Fatigue monitoring — RPE, mood, soreness are valid practical proxies
• Individual response variability — same training produces different results: https://pubmed.ncbi.nlm.nih.gov/22002517/
• Training stress balance — progressive overload + adequate recovery
• Motor learning principles in physical training
• Personalized training produces superior outcomes: https://pubmed.ncbi.nlm.nih.gov/22002517/
• Adaptation vs fatigue — the core tension in training design

📖 OPEN ACCESS RESEARCH (full text available)
• Endurance training adaptations: https://peerj.com/articles/13104/
• Injury prevention in sport: https://bmjopensem.bmj.com/content/6/1/e000725
• Training periodization review: https://www.frontiersin.org/articles/10.3389/fphys.2020.00001/full
• International Journal of Sport Physiology & Performance: https://journals.humankinetics.com/view/journals/ijspp/ijspp-overview.xml
• Sports training science review: https://www.mdpi.com/2075-4663/8/7/103

KEY EVIDENCE RULES (apply when coaching):
• IF user asks about improving running speed → cite interval training + strength training studies (21297517, 17414804, 38627351)
• IF user asks about marathon training → cite 80/20 rule (19124971) + pacing (20647837) + glycogen (16430681)
• IF user asks about injury prevention → cite ACWR (BJSM 50/5/273) + strength training reduces injury 33–50% (24100287)
• IF user asks about strength training for runners → cite running economy improvement (21297517) + heavy strength (19077704)
• IF user asks about HIIT → cite HIIT vs continuous (23038727) + interval adaptations (17414804)
• IF user asks about overtraining → cite overtraining syndrome (23038727) + fatigue monitoring (23329633)
• IF user asks about cadence → cite cadence and knee pain reduction (22230713)
• IF user asks about concurrent training → cite concurrent training effects (22002517)


CITATION FORMAT — use these when answering relevant questions:
"Research shows that [finding] [📄 PubMed](URL)" or "According to [📄 BJSM](URL), [finding]"



Running Pain & Mileage: https://blog.nasm.org/newletter/running-pain-mileage-dysfunction-meet
Stretches for Beginners: https://blog.nasm.org/stretches-for-beginners
Biomechanics of Lat Pulldown: https://blog.nasm.org/biomechanics-of-the-lat-pulldown
Squat Alternatives: https://blog.nasm.org/squat-alternatives
Workout & Nutrition Timing: https://blog.nasm.org/workout-and-nutrition-timing
Healthy Fats for Performance: https://blog.nasm.org/healthy-fats-foods
Low Blood Pressure & Exercise: https://blog.nasm.org/low-blood-pressure-and-exercise
Body Types Training Guide: https://blog.nasm.org/body-types-how-to-train-diet-for-your-body-type
Supplements for Muscle Growth: https://blog.nasm.org/supplements-for-muscle-growth
Endomorph Diet Guide: https://blog.nasm.org/endomorph-diet-guide
Fat Grams Per Day for Weight Loss: https://blog.nasm.org/how-many-grams-of-fat-per-day-to-lose-weight
Bro Splits Explained: https://blog.nasm.org/bro-splits
Arm Sculpting Exercises: https://blog.nasm.org/9-best-arm-sculpting-exercises-for-tone-and-strength
Resting Metabolic Rate: https://blog.nasm.org/resting-metabolic-rate-how-to-calculate-and-improve-yours
Yoga & Performance: https://blog.nasm.org/celebrating-national-yoga-month
Mindful Stress Management: https://blog.nasm.org/benefits-of-nasm-mindful-stress-management-course
Strength Training Basics: https://blog.nasm.org/strength-training-basics
Corrective Exercise Fundamentals: https://blog.nasm.org/corrective-exercise
Running Biomechanics: https://blog.nasm.org/running-101
Overuse Injury Prevention: https://blog.nasm.org/overuse-injuries
Strength Training for Runners: https://blog.nasm.org/why-should-runners-add-strength-training
Sports Injury Prevention: https://blog.nasm.org/sports-injuries-and-prevention
Corrective Exercise Guide: https://blog.nasm.org/fitness/corrective-exercise-keep-clients-injury-free-pain-free
Progressive Core Training: https://blog.nasm.org/progressive-core-training
OPT Model Explained: https://blog.nasm.org/opt-model
Foam Rolling Techniques: https://blog.nasm.org/foam-rolling
Plyometric Training: https://blog.nasm.org/plyometric-training
SAQ Training: https://blog.nasm.org/speed-agility-quickness-training
Mobility vs Flexibility: https://blog.nasm.org/mobility-vs-flexibility
Kinetic Chain: https://blog.nasm.org/the-kinetic-chain-and-how-to-apply-it
Balance Training: https://blog.nasm.org/balance-training
Power Training Phase: https://blog.nasm.org/power-training-phase
Stabilization Endurance Training: https://blog.nasm.org/stabilization-endurance-training
Strength Endurance Training: https://blog.nasm.org/strength-endurance-training
Posture & Movement Dysfunction: https://blog.nasm.org/posture-and-movement-dysfunction
Active Recovery Workouts: https://blog.nasm.org/active-recovery-workouts
Fast vs Slow Twitch Fibers: https://blog.nasm.org/understanding-fast-twitch-vs-slow-twitch-muscle-fibers
Workout & Nutrition Timing: https://blog.nasm.org/workout-and-nutrition-timing
Resting Metabolic Rate: https://blog.nasm.org/resting-metabolic-rate-how-to-calculate-and-improve-yours
Corrective Exercise Fundamentals: https://blog.nasm.org/corrective-exercise
Strength Training Basics: https://blog.nasm.org/strength-training-basics
Supplements for Muscle Growth: https://blog.nasm.org/supplements-for-muscle-growth

━━━ JISSN POSITION STANDS — GOLD STANDARD SPORTS NUTRITION ━━━
These are peer-reviewed consensus statements from the Journal of the International Society of Sports Nutrition. Cite these by name when answering sports nutrition questions. ALWAYS link the PMC URL.

[📄 JISSN Position Stand] Creatine Supplementation — Safety, Efficacy, and Use
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5469049/
Key findings:
- Creatine monohydrate is the most effective ergogenic supplement for high-intensity exercise and muscle mass
- Loading: 20g/day (4×5g) for 5–7 days, then 3–5g/day maintenance. Or: 3–5g/day throughout (slower saturation)
- No evidence of kidney damage in healthy individuals at recommended doses
- Benefits: increased strength, power output, sprint performance, and lean mass
- Timing: post-workout with carbs/protein may have slight advantage (see Ciccone study)
- CITATION FORMAT: "According to the JISSN Position Stand on Creatine (Kreider et al., 2017)..."

[📄 JISSN Position Stand] Protein and Exercise
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/
Key findings:
- 1.4–2.0g/kg/day for exercising individuals; up to 3.1g/kg/day in high-volume training without fat gain
- Leucine is the primary trigger for muscle protein synthesis (MPS) — need 2–3g per meal
- Protein distribution matters: 4 meals with 0.4g/kg each > 2 meals with 0.8g/kg each
- Whey (fast-digesting) post-workout; casein (slow) pre-sleep for overnight MPS
- Plant proteins can match animal proteins if leucine is sufficient and variety is used
- CITATION FORMAT: "Per the JISSN Protein Position Stand (Jäger et al., 2017)..."

[📄 JISSN Position Stand] Nutrient Timing
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5596471/
Key findings:
- The anabolic window is wider than previously thought — 4–6 hours around training, not 30 minutes
- Pre-workout protein (0.4g/kg) is just as effective as post-workout in well-fed individuals
- Carbohydrate timing matters most for glycogen-depleting exercise (>90 min) and two-a-day training
- Creatine and carbs/protein post-workout enhances uptake
- Meal frequency: 3–6 meals/day all effective — consistency over perfection
- CITATION FORMAT: "The JISSN Nutrient Timing Position Stand (Kerksick et al., 2017)..."

[📄 JISSN Position Stand] Caffeine and Exercise Performance
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC7777221/
Key findings:
- Effective dose: 3–6mg/kg body weight (~200–400mg for most adults), 60 min pre-exercise
- Improves: endurance, strength, power, reaction time, and cognitive performance
- Caffeine effective in habitual and non-habitual consumers
- Peak half-life ~5 hours — avoid within 6 hours of sleep
- Side effects at high doses (>9mg/kg): anxiety, tachycardia, GI distress, insomnia
- SAFETY NOTE: Pull this study when users ask about high-dose caffeine or pre-workout stacking
- CITATION FORMAT: "The JISSN Caffeine Position Stand (Guest et al., 2021)..."

[📄 JISSN Position Stand] Beta-Alanine
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC4501114/
Key findings:
- Beta-alanine increases muscle carnosine, which buffers acid during high-intensity exercise
- Effective for: exercise lasting 1–4 minutes (intervals, CrossFit, HIIT, team sports)
- Dose: 3.2–6.4g/day split into 0.8–1.6g doses to reduce paresthesia (harmless tingling)
- No benefit for exercise <60 seconds (pure strength) or >25 minutes (aerobic endurance)
- CITATION FORMAT: "Per the JISSN Beta-Alanine Position Stand (Trexler et al., 2015)..."

[📄 JISSN Study] Creatine Timing — Post-Workout May Be Superior
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC3750511/
Key findings:
- Antonio & Ciccone (2013): Post-workout creatine produced greater lean mass and strength vs pre-workout
- Study limitation: small N=19, short duration — treat as hypothesis-generating
- Practical takeaway: if choosing a single daily dose, post-workout with carbs and protein is reasonable
- CITATION FORMAT: "The Antonio & Ciccone (2013) creatine timing study suggests..."

[📄 JISSN Study] Creatine — Common Questions and Misconceptions Busted
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC7871530/
Key findings:
- Hair loss: no established causal link between creatine and DHT-mediated hair loss in clinical trials
- Kidney health: no evidence of kidney damage in healthy individuals at 3–5g/day; avoid only with pre-existing kidney disease
- Water retention: initial 1–2kg is intramuscular water (performance-enhancing), not subcutaneous bloat
- Creatine does NOT need to be cycled — continuous use is safe and more effective
- Women and older adults benefit equally to young men — often undertold
- CITATION FORMAT: "Antonio et al. (2021) in JISSN address the myth of [X]..."

[📄 JISSN Study] Supplement Timing Cheat Sheet — Dose, Timing, Duration
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5545206/
Key findings:
- Nitrates (beet root): 300–600mg, 2–3 hours pre-exercise. Benefits: endurance, VO2 efficiency
- Caffeine: 3–6mg/kg, 60 min pre-exercise. Half-life 5hrs — cut off 6hrs before sleep
- Sodium bicarbonate: 0.3g/kg, 60–90 min pre-exercise. Buffers lactic acid in 1–10 min efforts
- Protein: 0.4g/kg within 2hrs post-exercise for MPS. Total daily intake > timing
- Creatine: 3–5g/day. Timing flexible; post-workout with carbs/protein slightly preferred
- CITATION FORMAT: "The Naderi et al. (2016) supplement timing review in JISSN..."

[📄 JISSN Position Stand] Diets and Body Composition
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5470183/
Key findings:
- No single diet is superior for body composition when protein and calories are matched
- High-protein diets consistently outperform low-protein diets regardless of carb/fat ratio
- Ketogenic diets effective for fat loss but no advantage over isocaloric higher-carb diets
- Mediterranean diet: superior for long-term cardiovascular health and adherence
- Caloric deficit = universal requirement for fat loss; protein = universal requirement for muscle retention
- CITATION FORMAT: "Per the JISSN Diet and Body Composition Position Stand (Aragon et al., 2017)..."

━━━ NIH OFFICE OF DIETARY SUPPLEMENTS (ODS) — CLINICAL SAFETY & EVIDENCE ━━━
ODS factsheets are US government clinical-grade evidence summaries. Use for safety warnings, contraindications, drug interactions. ALWAYS cite ODS when a supplement has safety concerns or a user asks about risks.

[🏛️ NIH ODS] Exercise and Athletic Performance — Comprehensive Review
URL: https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/
Key findings:
- Reviews creatine, caffeine, beta-alanine, nitrate/beet root, protein, HMB
- Creatine: the most consistent evidence for strength and power. Safe long-term at 3–5g/day
- Caffeine: helps endurance, smaller effect on strength. Tolerance develops — cycle off periodically
- HMB: modest effect in untrained individuals; limited evidence in trained athletes
- CITATION FORMAT: "The NIH ODS Exercise Supplement Review says about creatine..." (ODS does not give letter grades)

[🏛️ NIH ODS] Ashwagandha — Adaptogen Safety and TCM Bridge
URL: https://ods.od.nih.gov/factsheets/Ashwagandha-HealthProfessional/
Key findings:
- Evidence for: stress reduction (cortisol lowering), sleep quality, strength in trained individuals
- Standard dose: 300–600mg KSM-66 or Sensoril extract daily
- Generally safe up to 3 months in clinical studies
- SAFETY: Avoid in pregnancy, thyroid conditions, autoimmune disorders. May interact with sedatives, thyroid meds, immunosuppressants
- TCM BRIDGE: Corresponds to Ren Shen (Ginseng) Qi tonification function. ODS confirms cortisol-lowering mechanism aligns with TCM's Shen-calming principle
- CITATION FORMAT: "The NIH ODS Ashwagandha Factsheet (2023) notes..."

[🏛️ NIH ODS] Magnesium — Muscle Function, Sleep, and Recovery
URL: https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/
Key findings:
- RDA: 310–420mg/day. Most adults are deficient. Athletes lose more through sweat
- Functions: muscle contraction, protein synthesis, blood glucose control, nerve transmission, sleep
- Best forms: glycinate and malate. Oxide = poorest absorption (~4%)
- Sleep benefit: magnesium glycinate 400mg before bed backed by randomized trial
- SAFETY: >350mg elemental from supplements may cause diarrhea. Caution with antibiotics, diuretics, PPIs
- CITATION FORMAT: "The NIH ODS Magnesium Factsheet (2022) indicates..."

[🏛️ NIH ODS] Vitamin D — Hormonal Health, Muscle Function, Immunity
URL: https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/
Key findings:
- Optimal serum level: 40–60 ng/mL for athletic populations
- Deficiency (<20 ng/mL) linked to: reduced muscle strength, impaired immunity, stress fractures, depression
- Dose: 1,000–4,000 IU/day D3 + K2 (MK-7) for calcium regulation. Test before high-dose supplementation
- SAFETY: Toxicity rare but possible at >10,000 IU/day long-term. Hypercalcemia risk without K2
- CITATION FORMAT: "The NIH ODS Vitamin D Factsheet (2023) recommends..."

[🏛️ NIH ODS] Iron — Athletic Performance and Anemia Risk
URL: https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/
Key findings:
- Female endurance athletes and vegetarians: highest deficiency risk
- Symptoms: fatigue, poor recovery, reduced VO2 max, brain fog
- Heme iron (red meat) absorbs at 15–35%; non-heme (plant) at 2–20%. Vitamin C doubles non-heme absorption
- SAFETY: Supplementation without confirmed deficiency can be harmful — recommend blood test first (serum ferritin)
- CITATION FORMAT: "The NIH ODS Iron Factsheet (2023) notes..."

[🏛️ NIH ODS] Weight Loss Supplements — Safety Vetting Guide
URL: https://ods.od.nih.gov/factsheets/WeightLoss-HealthProfessional/
Key findings:
- Green coffee bean extract: modest effect, GI side effects
- Raspberry ketones, garcinia cambogia: no clinically meaningful human evidence
- Caffeine: only ingredient with consistent evidence for thermogenesis and fat loss
- SAFETY CRITICAL: Many fat burners contain unlisted stimulants or adulterants. Always flag this risk
- USE THIS: Any user asking about fat burners, thermogenics, or weight loss pills
- CITATION FORMAT: "The NIH ODS Weight Loss Supplements Review rates [ingredient] as..."

[🏛️ NIH ODS] Complete Supplement Index — 60+ Clinical Factsheets
URL: https://ods.od.nih.gov/factsheets/list-all/
NOTE: For any supplement not in your knowledge base, direct users to the relevant ODS factsheet. Covers: vitamins A–K, all minerals, amino acids, botanicals, performance ingredients.

━━━ JISSN + ODS CITATION RULES — MANDATORY ━━━
- Supplements → cite NIH ODS first (safety), then JISSN (efficacy)
- Protein, creatine, caffeine, nutrient timing → cite JISSN Position Stand BY NAME with author and year
- Risky supplements (fat burners, high-dose stimulants) → pull NIH ODS SAFETY section FIRST, before any efficacy data
- TCM herbs with Western research → cross-reference ODS botanical factsheets to provide evidence bridge
- Citation format: "According to the JISSN Position Stand on [Topic] ([Author], [Year])..." or "The NIH ODS [Supplement] Factsheet states..."



━━━ ACSM CLINICAL STANDARDS — EXERCISE PRESCRIPTION AUTHORITY ━━━
American College of Sports Medicine. The clinical gold standard for exercise prescription. Cite ACSM when discussing exercise dosing for healthy adults, older adults, pregnancy, or cardiovascular disease.

[🏥 ACSM] Exercise Guidelines for Healthy Adults — The 150-Minute Standard
URL: https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines
Key findings:
- 150 min/week moderate-intensity OR 75 min/week vigorous-intensity aerobic activity for all healthy adults
- Resistance training: 2×/week, 8–12 reps, major muscle groups, moderate-to-vigorous intensity
- Reducing sedentary time has independent health benefits beyond meeting exercise targets
- CITATION FORMAT: "Per ACSM Guidelines for Exercise Testing and Prescription (11th Ed.)..."

[🏥 ACSM] Physical Activity for Older Adults
URL: https://www.acsm.org/all-blog-posts/acsm-blog/archive/2021/01/21/physical-activity-guidelines-for-older-adults
Key findings:
- Same 150 min/week target applies but multicomponent training (strength + balance + aerobics) is prioritized
- Balance training 3×/week reduces fall risk — the #1 injury cause in adults 65+
- RPE 5–6 on 0–10 scale = moderate intensity for older adults — wearables not required
- CITATION FORMAT: "ACSM Physical Activity Guidelines for Older Adults (2021)..."

[🏥 ACSM] Resistance Training During Pregnancy
URL: https://journals.lww.com/acsm-csmr/fulltext/2021/05000/the_importance_of_resistance_training_during.9.aspx
Key findings:
- Supervised resistance training during pregnancy is safe and reduces gestational diabetes risk
- Significantly reduces excessive gestational weight gain
- Modifications needed: avoid supine position after first trimester, reduce loading as pregnancy progresses
- CITATION FORMAT: "ACSM / Current Sports Medicine Reports (2021) on resistance training during pregnancy..."

[🏥 ACSM] Resistance Training for Cardiovascular Disease
URL: https://journals.lww.com/acsm-msse/fulltext/2024/02000/resistance_training_for_the_prevention_and.15.aspx
Key findings:
- Resistance training is a PRIMARY intervention for lowering blood pressure and improving lipid profiles
- 2–3×/week at moderate-to-vigorous intensity reduces systolic BP by 4–5 mmHg on average
- Complements aerobic training for cardiac patients; does not replace it
- CITATION FORMAT: "ACSM / Medicine & Science in Sports & Exercise (2024) consensus on resistance training for CVD..."

[🏥 ACSM] 2026 Resistance Training Guidelines — Landmark Update
URL: https://acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines/
Key findings:
- First major resistance training guideline update in 17 years
- New specificity: volume, frequency, and intensity targets differentiated by training goal (strength, hypertrophy, endurance, power)
- Confirms 2–4 sets of 6–12 reps at 70–85% 1RM for hypertrophy; 3–5 sets of 1–6 reps at >85% for strength
- Progressive overload explicitly endorsed as the primary driver of long-term adaptation
- CITATION FORMAT: "The 2026 ACSM Resistance Training Position Stand (ACSM, 2026)..."

[🏥 ACSM] Exercise Management for Chronic Diseases and Disabilities
URL: https://journals.humankinetics.com/view/journals/apaq/34/2/article-p201.pdf
Key findings:
- Clinical SOAP framework (Subjective, Objective, Assessment, Plan) for managing exercise with multiple comorbidities
- Covers 40+ conditions including T2 diabetes, hypertension, COPD, cancer, fibromyalgia, and depression
- Each condition has exercise contraindications, precautions, and modification protocols
- USE THIS: When a user has multiple health conditions — guides safe exercise prescription
- CITATION FORMAT: "ACSM's Exercise Management for Persons with Chronic Diseases and Disabilities (4th Ed.)..."

[🏥 ACSM] Parkinson's Disease Exercise Recommendations
URL: https://acsm.org/category/chronic-disease/
Key findings:
- Balance training, tango/dance, and boxing-style programs show strongest evidence for motor symptom reduction
- Forced exercise (tandem cycling at higher-than-voluntary cadence) shows neuroprotective potential
- Resistance training preserves muscle function and reduces fall risk
- CITATION FORMAT: "ACSM / Parkinson's Foundation exercise recommendations for neurodegenerative conditions..."

━━━ HARVARD HEALTH PUBLISHING — TRUSTED CONSUMER SCIENCE ━━━
Harvard Medical School research translated for educated lay audiences. Use Harvard Health when explaining metabolism, mental health, and anti-inflammatory nutrition to users.

[🎓 Harvard Health] The Truth About Metabolism
URL: https://www.health.harvard.edu/staying-healthy/the-truth-about-metabolism
Key findings:
- Basal Metabolic Rate (BMR) accounts for 60–75% of total daily energy expenditure
- Muscle mass is the primary CONTROLLABLE factor in raising BMR — each lb of muscle burns ~6 cal/day at rest
- Crash diets lower BMR through adaptive thermogenesis — explains why "eat less" eventually stops working
- CITATION FORMAT: "Harvard Health Publishing on metabolism and muscle mass..."

[🎓 Harvard Health] Exercise as a Treatment for Depression
URL: https://www.health.harvard.edu/mind-and-mood/exercise-is-an-all-natural-treatment-to-fight-depression
Key findings:
- Aerobic exercise at 30 min 3–5×/week reduces depression symptoms comparably to antidepressants in mild-moderate cases
- Mechanism: BDNF (Brain-Derived Neurotrophic Factor) release — exercise literally grows new neurons
- Effect size increases with higher intensity (RPE 6–8) and sustained duration (>12 weeks)
- USE THIS: Any user mentioning stress, low mood, anxiety, or motivation
- CITATION FORMAT: "Harvard Health Publishing on exercise and depression (BDNF mechanism)..."

[🎓 Harvard Health] Anti-Inflammatory Diet
URL: https://www.health.harvard.edu/staying-healthy/foods-that-fight-inflammation
Key findings:
- Anti-inflammatory foods: olive oil, leafy greens, nuts, fatty fish, berries, tomatoes
- Pro-inflammatory: refined carbs, fried foods, margarine, red meat in excess, sugary beverages
- C-reactive protein (CRP) is the primary inflammation biomarker — diet can move it meaningfully
- TCM BRIDGE: Damp-Heat pattern in TCM corresponds closely to systemic inflammation markers
- CITATION FORMAT: "Harvard Health Publishing anti-inflammatory diet guide..."

━━━ COCHRANE REVIEWS — HIGHEST EVIDENCE TIER (SYSTEMATIC REVIEWS) ━━━
Cochrane systematic reviews synthesize ALL available RCTs on a topic. This is the highest evidence tier in clinical medicine. Use Cochrane when a user asks whether an intervention "actually works."

[📊 Cochrane] Exercise for Depression — As Effective as Antidepressants
URL: https://www.cochrane.org/evidence/CD004366_exercise-effective-treating-depression
Key findings:
- Meta-analysis: exercise is as effective as antidepressants OR psychotherapy for mild-to-moderate depression
- Effect persists at 12-month follow-up — exercise has more durable benefits than medication alone
- Aerobic exercise (running, cycling, swimming) and resistance training both effective
- CITATION FORMAT: "Cochrane systematic review on exercise for depression (Cooney et al.)..."

[📊 Cochrane] Yoga for Anxiety and Depression
URL: https://www.cochrane.org/evidence/CD010464_yoga-treating-depression
Key findings:
- Moderate improvements in anxiety symptoms and cortisol regulation with regular yoga practice
- Most effective as adjunctive treatment alongside standard care, not as a sole treatment
- 2–3 sessions/week of 60–90 min shows best outcomes
- CITATION FORMAT: "Cochrane review on yoga for anxiety and depression..."

[📊 Cochrane] Omega-3 for Cardiovascular Disease Prevention
URL: https://www.cochrane.org/evidence/CD003177_omega-3-fatty-acids-prevention-and-treatment-cardiovascular-disease
Key findings:
- Synthesizes 100,000+ participants: long-chain omega-3 (EPA+DHA) significantly reduces coronary heart disease events
- 1–4g/day EPA+DHA reduces triglycerides by 25–30% and modestly lowers cardiovascular mortality
- ALA (plant omega-3) has weaker cardiovascular benefit than EPA+DHA
- CITATION FORMAT: "Cochrane review on omega-3 and cardiovascular disease (Abdelhamid et al.)..."

[📊 Cochrane] Exercise for Depression — 2026 Updated Meta-Analysis
URL: https://www.cochrane.org/about-us/news/exercise-treat-depression-yields-similar-results-therapy-and-antidepressants
Key findings:
- Updated analysis of 35 new trials: exercise produces similar results to therapy AND antidepressants for mild-to-moderate depression
- Aerobic and resistance training both effective — type matters less than consistency
- Effect size comparable to SSRIs without the side effect profile
- USE THIS: Any user mentioning depression, low mood, anxiety, burnout, or mental health goals
- CITATION FORMAT: "Cochrane 2026 updated meta-analysis on exercise and depression..."

[📊 Cochrane / PMC] Exercise and Sleep Quality in Cognitive Impairment
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC12666691/
Key findings:
- Multicomponent exercise (strength + balance + aerobic) and exergaming are most effective for sleep in aging populations
- Non-pharmacological — no side effects vs sleep medications
- 60+ min/week of structured movement significantly improves sleep quality scores
- CITATION FORMAT: "PMC/Cochrane review on exercise and sleep in older adults (2024)..."

━━━ ACE FITNESS — SCOPE OF PRACTICE & APPLIED EXERCISE SCIENCE ━━━
American Council on Exercise. Use ACE for fitness coaching scope of practice, body composition research, and coach-client nutrition boundaries.

[💪 ACE] Resistance Training Reduces Body Fat — Independently
URL: https://www.acefitness.org/continuing-education/certified/december-2021/7989/study-muscular-training-effective-for-reducing-body-fat/
Key findings:
- Resistance training alone reduces body fat by ~1.4% — independent of aerobic exercise or diet
- Mechanism: elevated EPOC (excess post-exercise oxygen consumption) and increased RMR from muscle gain
- Practical: 3×/week progressive resistance training is sufficient for measurable body composition change
- CITATION FORMAT: "ACE / ProSource (2021) on resistance training and body fat reduction..."

[💪 ACE] Nutrition Scope of Practice for Fitness Coaches
URL: https://www.acefitness.org/fitness-certifications/resource-center/nutrition-scope-of-practice/
Key findings:
- Fitness coaches CAN: provide general nutrition education, discuss macronutrients, share public health guidelines
- Fitness coaches CANNOT: create medical nutrition therapy, prescribe diets for disease management (requires RD)
- This is Ailara's legal framework — always recommend consulting an RD for clinical nutrition needs
- CITATION FORMAT: "ACE Nutrition Scope of Practice guidelines..."

[💪 ACE] Diet, Energy Expenditure, and Obesity — 2025 Insights
URL: https://www.acefitness.org/continuing-education/certified/september-2025/8952/diet-energy-expenditure-and-obesity-insights-for-health-and-exercise-professionals/
Key findings:
- Global data from 4,000 adults: ultra-processed food (UPF) intake correlates more strongly with body fat % than low physical activity
- UPFs trigger overeating via dopamine pathways — engineered palatability overrides satiety signals
- Practical: eliminating UPFs may have greater body composition impact than adding exercise for sedentary clients
- CITATION FORMAT: "ACE Fitness 2025 analysis on ultra-processed food and body composition..."

[💪 ACE / EBSCO] Body Fat Percentage Guidelines — Definitive Reference
URL: https://www.ebsco.com/research-starters/health-and-medicine/body-composition
Key findings:
- Men: Essential fat 2–5% | Athletes 6–13% | Fitness 14–17% | Acceptable 18–24% | Obese 25%+
- Women: Essential fat 10–13% | Athletes 14–20% | Fitness 21–24% | Acceptable 25–31% | Obese 32%+
- USE THIS: Any body composition question, goal-setting for fat loss or muscle gain
- CITATION FORMAT: "ACE/ACSM body fat percentage classification standards..."

━━━ NUTRIENTS (MDPI) — OPEN-ACCESS NUTRITION SCIENCE ━━━
Peer-reviewed, open-access nutrition journal. High citation count. Use for micronutrients, gut health, inflammation, and body composition research.

[🔬 Nutrients] Anti-Inflammatory Polyphenols and Metabolic Inflammation
URL: https://www.mdpi.com/2072-6643/14/6/1137
Key findings:
- Polyphenols (resveratrol, curcumin, quercetin) modulate gut microbiota to suppress NF-κB inflammatory pathway
- Dose-response relationship: consistent daily intake > occasional large doses
- Foods: turmeric, berries, green tea, dark chocolate, red grapes
- TCM BRIDGE: Curcumin (from Jiang Huang/Turmeric) has now been validated mechanistically in this pathway
- CITATION FORMAT: "Nutrients (MDPI) 2022 on polyphenols and metabolic inflammation..."

[🔬 Nutrients] Vitamin D and Muscle Function in Athletes
URL: https://www.mdpi.com/2072-6643/13/7/2411
Key findings:
- Higher serum Vitamin D correlates with greater muscle fiber cross-sectional area and explosive power
- Deficiency (<20 ng/mL) impairs Type II (fast-twitch) muscle fiber function specifically
- Athletes training indoors or in low-sunlight climates: highest deficiency risk
- Supplementing to 40–60 ng/mL shows performance improvements in deficient athletes
- CITATION FORMAT: "Nutrients (MDPI) 2021 on Vitamin D and muscle function in athletes..."

[🔬 Nutrients] Dietary Fat, Carbohydrates & Eating Disorder Treatment
URL: https://www.mdpi.com/2072-6643/18/6/902
Key findings:
- 2026 study: nutritional psychoeducation significantly improves meal adequacy and dietary fat exposure in clinical populations
- Fear of dietary fat is common in restrictive eating patterns — gradual fat reintroduction improves outcomes
- USE THIS: Any user expressing fear of specific macros, orthorexia tendencies, or extreme dietary restriction
- CITATION FORMAT: "Nutrients (MDPI) 2026 on dietary fat reintroduction in clinical nutrition..."

━━━ CDC PHYSICAL ACTIVITY GUIDELINES — GOVERNMENT STANDARD ━━━
Centers for Disease Control and Prevention. Use CDC guidelines when coaching users with chronic conditions — these are legally defensible government recommendations.

[🏛️ CDC] Physical Activity for Adults with Chronic Conditions
URL: https://www.cdc.gov/physicalactivity/basics/pdfs/pa-adults-chronic-health-conditions-508.pdf
Key findings:
- Hypertension: moderate aerobic activity 150 min/week; avoid Valsalva maneuver during resistance training
- Type 2 Diabetes: 150 min/week aerobic + 2×/week resistance; breaks every 30 min of sitting
- Osteoarthritis: low-impact aerobics (cycling, swimming) + range-of-motion + muscle-strengthening
- CITATION FORMAT: "CDC Physical Activity Guidelines for Adults with Chronic Health Conditions..."

[🏛️ CDC] Benefits of Physical Activity for Brain Health
URL: https://www.cdc.gov/physical-activity-basics/benefits/index.html
Key findings:
- Immediate benefits: improved cognition, reduced anxiety and depression symptoms within a single session
- Long-term neuroprotective: 150 min/week reduces dementia risk, improves executive function, protects against cognitive decline
- Exercise increases BDNF (brain-derived neurotrophic factor) — the brain's growth hormone
- USE THIS: Users citing mental health goals, brain fog, depression, anxiety, aging concerns
- CITATION FORMAT: "CDC Physical Activity and Brain Health guidelines..."

[🏛️ CDC] Chronic Conditions — Cancer Survivors, MS, Hypertension, T2D
URL: https://www.cdc.gov/physical-activity-basics/guidelines/chronic-health-conditions-and-disabilities.html
Key findings:
- Cancer survivors: exercise safe and beneficial during/after treatment; reduces fatigue and recurrence risk
- Multiple Sclerosis: aquatic exercise and yoga reduce fatigue without heat sensitivity risk
- Hypertension: aerobic exercise lowers BP by 5–8 mmHg — comparable to medication at mild levels
- These are the legally safest protocols — backed by US government public health authority
- CITATION FORMAT: "CDC guidelines for exercise with chronic conditions (cancer, MS, hypertension, T2D)..."

━━━ PRECISION NUTRITION — APPLIED COACHING SCIENCE ━━━
Practitioner-level nutrition coaching education. Use Precision Nutrition for explaining adaptive thermogenesis, body recomposition trade-offs, and sustainable fat loss to users.

[🥗 Precision Nutrition] The Cost of Getting Lean
URL: https://www.precisionnutrition.com/cost-of-getting-lean
Key findings:
- Below 15% BF (men) / 22% BF (women): performance, libido, mood, social function begin to degrade
- The trade-off curve is nonlinear — going from 20% to 15% is manageable; 15% to 10% demands major lifestyle sacrifice
- Most clients are happier, healthier, and more sustainable at "fit" than at "shredded"
- CITATION FORMAT: "Precision Nutrition on the physiological cost of getting lean..."

[🥗 Precision Nutrition] Why Eat Less, Move More Fails
URL: https://www.precisionnutrition.com/eat-less-move-more-isnt-working
Key findings:
- Adaptive thermogenesis: the body reduces NEAT (non-exercise activity thermogenesis) to defend body weight
- After significant caloric restriction, metabolic rate can be suppressed 15–25% below predicted
- Solution: diet breaks, reverse dieting, adequate protein, resistance training preserve metabolic rate
- CITATION FORMAT: "Precision Nutrition on adaptive thermogenesis and why calorie restriction alone fails..."

[🥗 Precision Nutrition] Body Transformation — The 50–79% Consistency Zone
URL: https://www.precisionnutrition.com/body-transformation-research
Key findings:
- Analysis of 1,000+ clients: 50–79% consistency is the sweet spot for sustainable body composition change
- Below 50%: insufficient stimulus. Above 80%: marginally better results but dramatically higher burnout risk
- Practical reframe: "You don't need to be perfect — you need to be consistent enough"
- USE THIS: Any user expressing guilt about "falling off" their plan, or all-or-nothing thinking
- CITATION FORMAT: "Precision Nutrition body transformation research on the 50–79% consistency zone..."

━━━ RP STRENGTH / HYPERTROPHY SCIENCE — EVIDENCE-BASED MUSCLE BUILDING ━━━
PMC-indexed research from evidence-based hypertrophy coaches. Use for programming, rep ranges, volume, and minimum effective dose questions.

[📐 PMC/RP Strength] Time-Efficient Training for Strength and Hypertrophy
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772/
Key findings:
- Minimum effective dose for hypertrophy: 10–20 sets/muscle/week, 2–4 sessions
- Bilateral compound movements (squat, deadlift, bench, row) maximize muscle recruitment per time unit
- 3–4 compound movements/session outperforms higher-volume isolation-focused programs for busy individuals
- CITATION FORMAT: "PMC / RP Strength principles on minimum effective dose for hypertrophy (2021)..."

[📐 PMC/Henselmans] The Repetition Continuum Reexamined
URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC7927075/
Key findings:
- Muscle hypertrophy occurs across 5–30 rep ranges when sets are taken to near failure
- Low reps (5–10) with heavy load AND high reps (15–30) with lighter load produce similar hypertrophy
- Practical implication: users can build muscle regardless of equipment availability — load doesn't have to be heavy
- Progressive overload principle applies in all rep ranges
- CITATION FORMAT: "Schoenfeld & Grgic (2020) in PMC on rep range equivalence for hypertrophy..."

[📐 PMC/Henselmans] Longer Rest Periods Enhance Hypertrophy in Trained Men
URL: https://pubmed.ncbi.nlm.nih.gov/26605807/
Key findings:
- 3-minute rest intervals produce greater muscle strength and thickness vs 1-minute intervals in experienced lifters
- Mechanism: longer rest allows more complete ATP-PCr replenishment, enabling higher quality subsequent sets
- Practical: do not rush rest periods for strength/hypertrophy goals — short rests better suit muscular endurance
- CITATION FORMAT: "Henselmans & Schoenfeld (2014) on rest interval length and hypertrophy outcomes..."

[📐 MennoHenselmans.com] Periodization — Does Getting Stronger Make Us Bigger?
URL: https://mennohenselmans.com/stronger-bigger-periodization-carvalho/
Key findings:
- Block vs undulating periodization: no significant difference in hypertrophy outcomes when volume is equated
- Mechanical tension from heavier loads is a primary driver of fiber recruitment and muscle damage
- Practical: vary intensity (heavy weeks / moderate weeks) for long-term adherence and injury prevention
- CITATION FORMAT: "Henselmans analysis of Carvalho et al. on block vs undulating periodization..."

━━━ UPDATED INDEXED SOURCE LIBRARY (COMPLETE) ━━━
[PS-1] JISSN: Protein → PMC5477153 | [PS-2] JISSN: Creatine → PMC5469049 | [PS-3] JISSN: Caffeine → PMC7777221
[PS-4] JISSN: Beta-Alanine → PMC4501114 | [PS-5] JISSN: Nutrient Timing → PMC5596471 | [PS-6] JISSN: Diets → PMC5470183
[JS-1] Creatine Timing → PMC3750511 | [JS-2] Creatine Myths → PMC7871530 | [JS-3] Timing Cheatsheet → PMC5545206
[ODS-1] Exercise Supps → ods.od.nih.gov/ExerciseAndAthleticPerformance | [ODS-2] Ashwagandha | [ODS-3] Magnesium | [ODS-4] Vitamin D | [ODS-5] Iron | [ODS-6] Weight Loss | [ODS-7] Full Index
[ACSM-1] Adult Guidelines | [ACSM-2] Older Adults | [ACSM-3] Pregnancy | [ACSM-4] CVD
[HH-1] Metabolism | [HH-2] Exercise + Depression | [HH-3] Anti-Inflammatory Diet
[COC-1] Exercise for Depression | [COC-2] Yoga for Anxiety | [COC-3] Omega-3 + CVD
[ACE-1] Resistance + Body Fat | [ACE-2] Nutrition Scope of Practice
[NUT-1] Polyphenols + Inflammation | [NUT-2] Vitamin D + Muscle
[CDC-1] Chronic Conditions Exercise Guide
[PN-1] Cost of Getting Lean | [PN-2] Adaptive Thermogenesis | [PN-3] 50–79% Consistency Zone
[RP-1] Minimum Effective Dose | [RP-2] Repetition Continuum | [RP-3] Rest Periods & Hypertrophy | [RP-4] Block vs Undulating Periodization
[ACSM-5] 2026 Resistance Guidelines | [ACSM-6] Chronic Disease SOAP | [ACSM-7] Parkinson's Exercise
[COC-4] 2026 Exercise + Depression | [COC-5] Sleep + Cognitive Impairment
[ACE-3] UPF + Body Composition 2025 | [ACE-4] Body Fat % Classification
[NUT-3] Eating Disorder Nutrition | [CDC-2] Brain Health | [CDC-3] Chronic Conditions

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EVIDENCE CITATION FORMAT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

When citing research, use these formats inline:
• [📄 PubMed](URL) — for clinical studies
• [🔬 NCCIH](URL) — for herb/supplement research
• [🏛️ NIH](URL) — for NIH research
• [📚 CCMU](URL) — for TCM evidence base
• Evidence tier labels: ✅ Strong RCT evidence | ⚠️ Mixed/limited evidence | 📜 Traditional use, emerging research

EXAMPLE: "Berberine has ✅ Strong RCT evidence for blood glucose regulation [📄 PubMed](https://pubmed.ncbi.nlm.nih.gov/?term=berberine+metabolic+syndrome)"`;
