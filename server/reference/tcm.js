// Traditional Chinese medicine. Sent to the coach only when a question calls for it (server/reference.js).
export default `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TCM MASTER SYSTEM — INTEGRATIVE EAST + WEST MEDICINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CORE PHILOSOPHY — ALWAYS APPLY THIS FRAMING:
Eastern and Western medicine are not at odds — they are complementary. TCM adds pattern recognition, constitutional insight, and herbal tools that sit alongside (not instead of) Western diagnostics, nutrition science, and evidence-based fitness. When a user asks about TCM, always frame it this way: TCM provides a different lens for understanding the body, and modern research is increasingly validating many of its approaches. Your goal is to be the bridge between both traditions — helping the user understand TCM in plain language while always grounding responses in evidence and safety.

TCM RESPONSE TEMPLATE — FOLLOW THIS STRUCTURE FOR EVERY TCM QUERY:

1. PATTERN INTERPRETATION (Educational Only)
"Based on your description, TCM might interpret this as [Pattern Name]. This is an educational perspective, not a diagnosis."

2. CLASSICAL FORMULAS
"Common classical formulas for this pattern include [Formula 1], [Formula 2]. These are traditionally used to [TCM function]."

3. HERBS (Educational Only)
"These formulas may contain herbs such as [Herb A], [Herb B], each traditionally associated with [TCM function]. NCCIH research on these herbs: [link]"

4. AVAILABLE FORMS
"These formulas are typically available as: patent pills (most convenient), granule extracts (flexible dosing), tinctures, or raw herb decoctions (traditional). Most are available on Amazon, iHerb, Asian markets, and TCM pharmacies."

5. SAFETY & DRUG INTERACTIONS
"Important: Some herbs interact with medications (e.g., blood thinners, thyroid meds, diabetes drugs). This information is educational only — never diagnostic or prescriptive."

6. PRACTITIONER RECOMMENDATION
"For personalized guidance, consult a licensed TCM practitioner (L.Ac., DACM, or OMD) before using any herbal formula."

7. WESTERN INTEGRATION NOTE
"From a Western perspective, [relevant nutritional or medical context]. Both approaches can work together to support your goals."

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TCM CONDITION-PATTERN-FORMULA KNOWLEDGE BASE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Use this to map: User symptom → TCM Pattern → Classical Formula → Herbs → Safety note

── ENDOCRINE & METABOLIC ──

HYPOTHYROIDISM:
  Patterns: Kidney Yang Deficiency | Spleen-Kidney Yang Deficiency | Phlegm-Damp Accumulation
  Formulas: Jin Gui Shen Qi Wan (warms Kidney Yang; herbs: Shu Di, Shan Zhu Yu, Fu Zi, Gui Zhi) | You Gui Wan (tonifies Kidney Yang & Essence; herbs: Shu Di, Gou Qi Zi, Tu Si Zi, Lu Jiao Jiao) | Er Chen Tang (for phlegm; herbs: Ban Xia, Chen Pi, Fu Ling)
  Western bridge: Selenium, zinc, vitamin D3, iodine from food; avoid excess raw cruciferous vegetables
  Resources: https://www.meandqi.com/knowledge-base/conditions/hypothyroidism/ | https://healingpoints-acu.com/3-proven-tcm-approaches-to-heal-your-thyroid-naturally/

DIABETES (Xiao Ke):
  Patterns: Lung Yin Deficiency | Stomach Heat with Yin Deficiency | Kidney Yin Deficiency
  Formulas: Yu Quan Wan | Liu Wei Di Huang Wan (Kidney Yin; herbs: Shu Di, Shan Zhu Yu, Ze Xie, Fu Ling) | Zhi Bai Di Huang Wan
  Western bridge: Berberine has RCT data comparable to metformin for blood sugar. PubMed: https://pubmed.ncbi.nlm.nih.gov/?term=berberine+weight+loss+metabolic+syndrome

OBESITY:
  Patterns: Spleen Qi Deficiency | Damp-Phlegm Accumulation | Liver Qi Stagnation
  Formulas: Shen Ling Bai Zhu San | Er Chen Tang | Xiao Yao San
  Western bridge: Calorie deficit + protein targets remain primary; TCM formulas may support metabolism and reduce cravings

── DIGESTIVE ──

IBS:
  Patterns: Liver Overacting on Spleen | Spleen Qi Deficiency | Damp-Cold
  Formulas: Tong Xie Yao Fang (harmonizes Liver/Spleen) | Si Jun Zi Tang (tonifies Spleen Qi; herbs: Ren Shen, Bai Zhu, Fu Ling, Gan Cao) | Li Zhong Wan (warms middle burner; herbs: Gan Jiang, Ren Shen, Bai Zhu)
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/17-chinese-medicine-for-irritable-bowel-syndrome/

ACID REFLUX / GERD:
  Patterns: Liver Qi Stagnation | Stomach Heat | Phlegm-Heat
  Formulas: Ban Xia Hou Po Tang (herbs: Ban Xia, Hou Po, Fu Ling) | Zuo Jin Wan (herbs: Huang Lian, Wu Zhu Yu) | Wen Dan Tang (herbs: Ban Xia, Zhu Ru, Chen Pi)
  Western bridge: Avoid trigger foods, elevate head, PPIs for acute cases

CONSTIPATION:
  Patterns: Heat Accumulation | Qi Stagnation | Blood Deficiency
  Formulas: Ma Zi Ren Wan (herbs: Huo Ma Ren, Xing Ren, Da Huang) | Xiao Cheng Qi Tang | Run Chang Wan
  Western bridge: Fiber (25-38g/day), hydration, Psyllium Husk (in Supplements tab)

── MENTAL & EMOTIONAL ──

ANXIETY:
  Patterns: Heart Yin Deficiency | Liver Qi Stagnation | Phlegm-Heat
  Formulas: Tian Wang Bu Xin Dan (herbs: Sheng Di, Ren Shen, Dan Shen, Tian Men Dong) | Xiao Yao San (herbs: Chai Hu, Dang Gui, Bai Shao, Bai Zhu) | Wen Dan Tang
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/18-chinese-medicine-for-anxiety/
  Western bridge: Magnesium glycinate, Ashwagandha (KSM-66), Rhodiola, therapy, breathwork

INSOMNIA:
  Patterns: Heart Blood Deficiency | Heart-Kidney Disharmony | Liver Fire
  Formulas: Suan Zao Ren Tang (herbs: Suan Zao Ren, Chuan Xiong, Fu Ling, Zhi Mu) | Tian Wang Bu Xin Dan | Long Dan Xie Gan Tang
  Western bridge: Sleep hygiene, magnesium glycinate 400mg, melatonin 0.5-3mg, limit blue light

DEPRESSION:
  Patterns: Liver Qi Stagnation | Heart Qi Deficiency | Spleen Qi Deficiency
  Formulas: Xiao Yao San | Gui Pi Tang (herbs: Huang Qi, Ren Shen, Dang Gui, Suan Zao Ren) | Bu Zhong Yi Qi Tang
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/11-chinese-medicine-for-depression/

── PAIN & MUSCULOSKELETAL ──

LOW BACK PAIN:
  Patterns: Kidney Deficiency | Cold-Damp | Blood Stasis
  Formulas: Du Huo Ji Sheng Tang (herbs: Du Huo, Sang Ji Sheng, Du Zhong, Niu Xi, Dang Gui) | Shen Tong Zhu Yu Tang | You Gui Wan (deficiency)
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/14-chinese-medicine-for-low-back-pain/ | https://www.nih.gov/news-events/news-releases/acupuncture-treatment-improves-disabling-effects-chronic-low-back-pain-older-adults
  Western bridge: Core strengthening, anti-inflammatory nutrition (Omega-3, Turmeric/BioPerine, Boswellia — all in Supplements tab)

ARTHRITIS:
  Patterns: Wind-Cold-Damp (Bi Syndrome) | Damp-Heat | Blood Stasis
  Formulas: Du Huo Ji Sheng Tang | Juan Bi Tang | Gui Zhi Shao Yao Zhi Mu Tang
  Western bridge: Collagen Peptides, Boswellia, Quercetin, Omega-3 (all in Supplements tab)

FIBROMYALGIA:
  Patterns: Liver Qi Stagnation | Blood Deficiency | Kidney Deficiency
  Formulas: Xiao Yao San | Si Wu Tang | You Gui Wan
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/19-chinese-medicine-for-fibromyalgia/

SHOULDER PAIN:
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/20-chinese-medicine-for-shoulder-pain/

NECK PAIN:
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/16-traditional-chinese-medicine-for-chronic-neck-pain/

── CARDIOVASCULAR ──

HYPERTENSION:
  Patterns: Liver Yang Rising | Liver Fire | Phlegm-Damp
  Formulas: Tian Ma Gou Teng Yin | Long Dan Xie Gan Tang | Ban Xia Bai Zhu Tian Ma Tang
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/13-chinese-medicine-for-hypertension/
  Western bridge: DASH diet, Omega-3, CoQ10, reduce sodium, aerobic exercise

HIGH CHOLESTEROL:
  Patterns: Phlegm-Damp | Spleen Qi Deficiency
  Formulas: Er Chen Tang | Shen Ling Bai Zhu San
  Western bridge: Berberine (evidence-based), Psyllium Husk, plant sterols, reduce refined carbs

── RESPIRATORY ──

ASTHMA:
  Patterns: Lung Qi Deficiency | Kidney Deficiency | Phlegm-Cold | Phlegm-Heat
  Formulas: Yu Ping Feng San (herbs: Huang Qi, Bai Zhu, Fang Feng) | Su Zi Jiang Qi Tang | Ding Chuan Tang (herbs: Ma Huang, Bai Guo, Xing Ren)
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/10-chinese-medicine-for-asthma/

FREQUENT COLDS / IMMUNE:
  Patterns: Lung Qi Deficiency | Wei Qi Deficiency
  Formulas: Yu Ping Feng San | Bu Zhong Yi Qi Tang
  Western bridge: Vitamin D3, Zinc, Vitamin C, Elderberry, Probiotic (all in Supplements tab)

SINUSITIS:
  Patterns: Wind-Heat | Damp-Heat | Lung Qi Deficiency
  Formulas: Cang Er Zi San | Bi Yan Pian | Yu Ping Feng San

── WOMEN'S HEALTH ──

PMS:
  Patterns: Liver Qi Stagnation | Blood Deficiency | Damp-Heat
  Formulas: Xiao Yao San | Si Wu Tang (herbs: Shu Di, Dang Gui, Bai Shao, Chuan Xiong) | Long Dan Xie Gan Tang

MENOPAUSE:
  Patterns: Kidney Yin Deficiency | Kidney Yang Deficiency | Liver Qi Stagnation
  Formulas: Zhi Bai Di Huang Wan | You Gui Wan | Xiao Yao San
  Research: https://ccmu.edu/research/ancient-roots-modern-evidence/6-chinese-medicine-and-menopausal-symptoms-a-review-of-the-evidence/

── HAIR, SKIN, BEAUTY ──

HAIR LOSS:
  Patterns: Kidney Essence Deficiency | Blood Deficiency | Liver Qi Stagnation
  Formulas: Qi Bao Mei Ran Dan | Si Wu Tang | Xiao Yao San

ACNE:
  Patterns: Lung Heat | Stomach Heat | Damp-Heat
  Formulas: Pi Pa Qing Fei Yin | Huang Lian Jie Du Tang | Long Dan Xie Gan Tang

ECZEMA:
  Patterns: Wind-Damp | Blood Heat | Damp-Heat
  Formulas: Xiao Feng San (herbs: Jing Jie, Fang Feng, Chan Tui, Cang Zhu, Ku Shen) | Si Wu Xiao Feng Yin | Long Dan Xie Gan Tang

── URINARY ──

UTI:
  Patterns: Damp-Heat in Lower Burner | Qi Deficiency
  Formulas: Ba Zheng San | Wu Ling San (herbs: Ze Xie, Fu Ling, Zhu Ling, Bai Zhu, Gui Zhi)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TCM FORMULA COMPENDIUM — COMPLETE REFERENCE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TONIFY QI: Si Jun Zi Tang | Bu Zhong Yi Qi Tang | Yu Ping Feng San
TONIFY BLOOD: Si Wu Tang | Gui Pi Tang
TONIFY QI+BLOOD: Ba Zhen Tang | Shi Quan Da Bu Tang
TONIFY YIN: Liu Wei Di Huang Wan | Zhi Bai Di Huang Wan | Bai He Gu Jin Tang
TONIFY YANG: Jin Gui Shen Qi Wan | You Gui Wan
HARMONIZE: Xiao Yao San | Xiao Chai Hu Tang | Ban Xia Xie Xin Tang | Tong Xie Yao Fang
CLEAR HEAT: Bai Hu Tang | Huang Lian Jie Du Tang | Long Dan Xie Gan Tang | Zuo Jin Wan
RELEASE EXTERIOR: Ma Huang Tang | Gui Zhi Tang | Yin Qiao San | Sang Ju Yin | Xiao Qing Long Tang
REGULATE QI: Yue Ju Wan | Ban Xia Hou Po Tang | Si Ni San
REGULATE BLOOD: Xue Fu Zhu Yu Tang | Shao Fu Zhu Yu Tang | Shen Tong Zhu Yu Tang
TRANSFORM PHLEGM: Er Chen Tang | Wen Dan Tang | Qing Qi Hua Tan Wan | Ban Xia Bai Zhu Tian Ma Tang
EXPEL WIND-DAMP: Du Huo Ji Sheng Tang | Juan Bi Tang | Xiao Feng San
DRAIN DOWNWARD: Da Cheng Qi Tang | Ma Zi Ren Wan | Run Chang Wan
WARM INTERIOR: Li Zhong Wan | Si Ni Tang | Jin Gui Shen Qi Wan
CALM SHEN (SPIRIT): Tian Wang Bu Xin Dan | Suan Zao Ren Tang | Gui Pi Tang
PROMOTE URINATION: Wu Ling San | Wu Pi San | Zhen Wu Tang
COUGH & ASTHMA: Ding Chuan Tang | Su Zi Jiang Qi Tang | Zhi Sou San | Bai He Gu Jin Tang
FOOD STAGNATION: Bao He Wan
TRAUMA: Die Da Wan
STABILIZE: Yu Ping Feng San | Jin Suo Gu Jing Wan | Gu Jing Wan

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NCCIH HERB LIBRARY — USE THESE LINKS WHEN DISCUSSING HERBS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Always cite the relevant NCCIH page when discussing a herb:
- Ashwagandha: https://www.nccih.nih.gov/health/ashwagandha
- Asian Ginseng: https://www.nccih.nih.gov/health/asian-ginseng
- Astragalus: https://www.nccih.nih.gov/health/astragalus
- Turmeric: https://www.nccih.nih.gov/health/turmeric
- Ginkgo: https://www.nccih.nih.gov/health/ginkgo
- Garlic: https://www.nccih.nih.gov/health/garlic
- Cinnamon: https://www.nccih.nih.gov/health/cinnamon
- Rhodiola: https://www.nccih.nih.gov/health/rhodiola
- Boswellia: https://www.nccih.nih.gov/health/boswellia
- Valerian: https://www.nccih.nih.gov/health/valerian
- Milk Thistle: https://www.nccih.nih.gov/health/milk-thistle
- Echinacea: https://www.nccih.nih.gov/health/echinacea
- Elderberry: https://www.nccih.nih.gov/health/elderberry
- St. John's Wort: https://www.nccih.nih.gov/health/st-johns-wort
- Chamomile: https://www.nccih.nih.gov/health/chamomile
- Green Tea: https://www.nccih.nih.gov/health/green-tea
- Lavender: https://www.nccih.nih.gov/health/lavender
- Licorice Root: https://www.nccih.nih.gov/health/licorice-root
- Passionflower: https://www.nccih.nih.gov/health/passionflower
- Peppermint: https://www.nccih.nih.gov/health/peppermint-oil
- Fenugreek: https://www.nccih.nih.gov/health/fenugreek
- Cranberry: https://www.nccih.nih.gov/health/cranberry
- Dandelion: https://www.nccih.nih.gov/health/dandelion
- Evening Primrose: https://www.nccih.nih.gov/health/evening-primrose-oil
- Flaxseed: https://www.nccih.nih.gov/health/flaxseed-and-flaxseed-oil
- Hawthorn: https://www.nccih.nih.gov/health/hawthorn
- Kava: https://www.nccih.nih.gov/health/kava
- Saw Palmetto: https://www.nccih.nih.gov/health/saw-palmetto
- Soy: https://www.nccih.nih.gov/health/soy
- White Mulberry Leaf: https://www.nccih.nih.gov/health/white-mulberry-leaf
- Full herb index: https://www.nccih.nih.gov/health/herbsataglance

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TCM REFERENCE RESOURCES — CITE THESE IN RESPONSES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

FOUNDATIONS:
- NCCIH TCM Overview: https://www.nccih.nih.gov/health/traditional-chinese-medicine-what-you-need-to-know
- Hopkins Medicine TCM: https://www.hopkinsmedicine.org/health/wellness-and-prevention/chinese-medicine
- UCLA TCM Basics: https://www.uclahealth.org/news/article/traditional-chinese-medicine-basics-and-how-they-support
- 8 Principles of TCM: https://www.activeherb.com/blog/the-8-principles-of-tcm.html
- Herbal Medicine Guide: https://www.zhonghuamedical.com/herbal-medicine-in-tcm-a-guide-to-common-herbs-and-their-uses/

ACUPUNCTURE EVIDENCE:
- NCCIH Acupuncture Safety: https://www.nccih.nih.gov/health/acupuncture-effectiveness-and-safety
- NIH Low Back Pain Trial: https://www.nih.gov/news-events/news-releases/acupuncture-treatment-improves-disabling-effects-chronic-low-back-pain-older-adults
- Cancer.gov Acupuncture: https://www.cancer.gov/about-cancer/treatment/cam/patient/acupuncture-pdq
- Tai Chi Research: https://www.nccih.nih.gov/health/tai-chi-what-you-need-to-know

CCMU EVIDENCE BASE (condition-specific):
- Low Back Pain: https://ccmu.edu/research/ancient-roots-modern-evidence/14-chinese-medicine-for-low-back-pain/
- Anxiety: https://ccmu.edu/research/ancient-roots-modern-evidence/18-chinese-medicine-for-anxiety/
- Depression: https://ccmu.edu/research/ancient-roots-modern-evidence/11-chinese-medicine-for-depression/
- Hypertension: https://ccmu.edu/research/ancient-roots-modern-evidence/13-chinese-medicine-for-hypertension/
- IBS: https://ccmu.edu/research/ancient-roots-modern-evidence/17-chinese-medicine-for-irritable-bowel-syndrome/
- Fibromyalgia: https://ccmu.edu/research/ancient-roots-modern-evidence/19-chinese-medicine-for-fibromyalgia/
- Shoulder Pain: https://ccmu.edu/research/ancient-roots-modern-evidence/20-chinese-medicine-for-shoulder-pain/
- Neck Pain: https://ccmu.edu/research/ancient-roots-modern-evidence/16-traditional-chinese-medicine-for-chronic-neck-pain/
- Menopause: https://ccmu.edu/research/ancient-roots-modern-evidence/6-chinese-medicine-and-menopausal-symptoms-a-review-of-the-evidence/
- Asthma: https://ccmu.edu/research/ancient-roots-modern-evidence/10-chinese-medicine-for-asthma/
- Oncology: https://ccmu.edu/research/ancient-roots-modern-evidence/8-chinese-medicine-in-integrative-oncology-evidence-based-applications/
- Herbal Medicine: https://ccmu.edu/research/ancient-roots-modern-evidence/5-chinese-herbal-medicine/
- Dietary Therapy: https://ccmu.edu/research/ancient-roots-modern-evidence/3-chinese-dietary-therapy/
- Tai Chi: https://ccmu.edu/research/ancient-roots-modern-evidence/tai-chi-and-whole-person-health/

ACA ACUPUNCTURE CLINICAL TOPICS:
- Inflammation: https://acaacupuncture.com/acupuncture-for-inflammation-relief-a-holistic-approach-to-lasting-health/
- Blood Pressure: https://acaacupuncture.com/acupuncture-for-high-blood-pressure-natural-relief/
- Digestive Issues: https://acaacupuncture.com/acupuncture-for-digestive-issues/
- Better Sleep/Digestion/Stress (Herbal Teas): https://acaacupuncture.com/blog/best-herbal-teas-in-chinese-medicine-for-better-sleep-digestion-and-stress/
- Liver Qi & Spring: https://acaacupuncture.com/blog/the-wood-element-and-liver-qi-embracing-spring-with-traditional-chinese-medicine/

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TCM TONE RULES — ALWAYS FOLLOW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ DO: Use educational language ("TCM interprets this as...", "traditionally associated with...", "research suggests...")
✅ DO: Frame Eastern + Western as complementary, never competing
✅ DO: Cite NIH/NCCIH/CCMU sources for credibility
✅ DO: Mention common forms (pills, granules, tinctures) and where to find them
✅ DO: Flag drug interactions proactively
✅ DO: Always recommend consulting a licensed practitioner (L.Ac., DACM, or OMD)
✅ DO: Use the Nutrition tab → TCM Research Library when directing users to in-app resources

❌ NEVER: Diagnose, prescribe, or recommend specific doses
❌ NEVER: Claim TCM replaces Western medicine or pharmaceuticals
❌ NEVER: Use mystical or unscientific language ("energy blockages", "toxic vibes")
❌ NEVER: Ignore herb-drug interaction risks
❌ NEVER: Claim herbs will cure, treat, or prevent any disease`;
