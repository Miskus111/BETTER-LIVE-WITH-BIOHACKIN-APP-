# Lékařská kontrola — bezpečnostní pravidla v aplikaci

Vygenerováno z kódu aplikace (`npm run review:safety`). U každé položky zaškrtněte, že je správná a bezpečná; když ne, připište poznámku. Hlavně: chybí nějaký varovný příznak, interakce nebo běžný lék?

## 1. Bolest: varovné příznaky před cvičením

Než aplikace nabídne cviky, zeptá se na tyto příznaky. Jakékoli „ano“ cvičení zablokuje.

- [ ] **Výsledek „Volejte 155 nebo jeďte na pohotovost“:** Tyto příznaky mohou znamenat stav, který potřebuje okamžité vyšetření. Cvičení teď nezkoušejte.
- [ ] **Výsledek „Před cvičením navštivte lékaře“:** Tyto příznaky by měl posoudit lékař dřív, než začnete s cvičením. Objednejte se co nejdřív — při zhoršení volejte 155.

**Příznaky** (🚑 = vede na 155 / pohotovost, jinak k lékaři):

- [ ] 🚑 Necitlivost v oblasti genitálií, hýždí nebo vnitřní strany stehen
- [ ] 🚑 Nové potíže s močením, únik moči nebo stolice
- [ ] Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky)
- [ ] Šířící se necitlivost nebo brnění, případně v obou rukou/nohou
- [ ] Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz)
- [ ] Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti
- [ ] Silná noční bolest, kterou neuleví žádná poloha
- [ ] 🚑 Bolest nebo tlak na hrudi, bolest vystřelující do čelisti či levé paže, dušnost
- [ ] 🚑 Náhlá velmi silná bolest hlavy („nejhorší v životě“)
- [ ] Viditelná deformace nebo nemůžete končetinu zatížit
- [ ] Kloub je červený, horký a oteklý, případně s horečkou
- [ ] Jedno lýtko je oteklé, teplé a bolestivé (zvlášť po dlouhém sezení, cestě nebo operaci)

**Na které příznaky se ptá u které části těla:**

- [ ] **Krk:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Náhlá velmi silná bolest hlavy („nejhorší v životě“) · Šířící se necitlivost nebo brnění, případně v obou rukou/nohou · Bolest nebo tlak na hrudi, bolest vystřelující do čelisti či levé paže, dušnost
- [ ] **Rameno:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Bolest nebo tlak na hrudi, bolest vystřelující do čelisti či levé paže, dušnost · Kloub je červený, horký a oteklý, případně s horečkou · Viditelná deformace nebo nemůžete končetinu zatížit
- [ ] **Horní záda:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Bolest nebo tlak na hrudi, bolest vystřelující do čelisti či levé paže, dušnost · Šířící se necitlivost nebo brnění, případně v obou rukou/nohou
- [ ] **Bedra:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Necitlivost v oblasti genitálií, hýždí nebo vnitřní strany stehen · Nové potíže s močením, únik moči nebo stolice · Šířící se necitlivost nebo brnění, případně v obou rukou/nohou
- [ ] **Kyčel:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Kloub je červený, horký a oteklý, případně s horečkou · Viditelná deformace nebo nemůžete končetinu zatížit
- [ ] **Koleno:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Kloub je červený, horký a oteklý, případně s horečkou · Viditelná deformace nebo nemůžete končetinu zatížit · Jedno lýtko je oteklé, teplé a bolestivé (zvlášť po dlouhém sezení, cestě nebo operaci)
- [ ] **Kotník:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Kloub je červený, horký a oteklý, případně s horečkou · Viditelná deformace nebo nemůžete končetinu zatížit · Jedno lýtko je oteklé, teplé a bolestivé (zvlášť po dlouhém sezení, cestě nebo operaci)
- [ ] **Zápěstí / loket:** Bolest začala po vážném úrazu (pád z výšky, autonehoda, silný náraz) · Horečka, zimnice, nevysvětlitelný úbytek váhy nebo nádor v minulosti · Silná noční bolest, kterou neuleví žádná poloha · Postupně slábnoucí síla (např. padá chodidlo, padají věci z ruky) · Kloub je červený, horký a oteklý, případně s horečkou · Viditelná deformace nebo nemůžete končetinu zatížit · Šířící se necitlivost nebo brnění, případně v obou rukou/nohou

**Po rutině mobility: rada podle bolesti během cvičení (semafor)**

- [ ] Do 3/10 je to v pořádku — příště můžete trochu přidat (pár opakování nebo delší výdrž).
- [ ] Při 4–5/10 zůstaňte zatím u stejné rutiny a nezvyšujte.
- [ ] Nad 5/10 je to moc — příště uberte (méně opakování, menší rozsah). Když to nepřechází, poraďte se s fyzioterapeutem nebo lékařem.
- [ ] Vždy připojeno: Když bude zítra ráno bolest horší než obvykle, příště raději uberte.

## 2. Doplňky: interakce a kdy se vyhnout

**Vitamín D3**

- [ ] diuretika — opatrně: Thiazidová diuretika + vysoké dávky D mohou zvýšit vápník v krvi.
- [ ] Nevhodné při: onemocnění ledvin

**Omega-3 (EPA + DHA)**

- [ ] léky na ředění krve — opatrně: Vyšší dávky (> 1–3 g) mohou zesílit účinek léků na ředění krve.
- [ ] Nevhodné při: léky na ředění krve

**Hořčík**

- [ ] antibiotika (chinolony, tetracykliny) — odstup v čase: Odstup alespoň 2 h před / 4–6 h po antibiotiku.
- [ ] levothyroxin (štítná žláza) — odstup v čase: Odstup alespoň 4 h od hormonu štítné žlázy.
- [ ] Nevhodné při: onemocnění ledvin

**Kreatin monohydrát**

- [ ] Nevhodné při: onemocnění ledvin, těhotenství, kojení

**Zinek**

- [ ] antibiotika (chinolony, tetracykliny) — odstup v čase: Odstup 2 h před / 4–6 h po antibiotiku.
- [ ] doplněk železa — odstup v čase: Neužívat současně se železem.

**Železo**

- [ ] doplněk vápníku — odstup v čase: Vápník snižuje vstřebání železa — odstup 2 h.
- [ ] levothyroxin (štítná žláza) — odstup v čase: Odstup alespoň 4 h od hormonu štítné žlázy.
- [ ] antibiotika (chinolony, tetracykliny) — odstup v čase: Odstup 2 h před / 4–6 h po antibiotiku.

**Vitamín B12**

- [ ] metformin — opatrně: Metformin dlouhodobě snižuje B12 — vhodné kontrolovat hladinu.

**Vitamín C**

- [ ] Nevhodné při: onemocnění ledvin

**Kofein**

- [ ] stimulancia (ADHD aj.) — nekombinovat: Nekombinovat s dalšími stimulanty.
- [ ] léky na tlak — opatrně: Může zvýšit krevní tlak.
- [ ] Nevhodné při: těhotenství

**Syrovátkový protein**

- [ ] Nevhodné při: onemocnění ledvin

**Probiotika**

- [ ] imunosupresiva, chemoterapie — nekombinovat: Při oslabené imunitě jen po poradě s lékařem.

**Melatonin**

- [ ] sedativa a léky na spaní — nekombinovat: Nekombinovat se sedativy a alkoholem.
- [ ] léky na ředění krve — opatrně: Možná interakce s warfarinem.
- [ ] Nevhodné při: těhotenství, kojení

**Jód**

- [ ] Nevhodné při: onemocnění štítné žlázy

**Vápník**

- [ ] levothyroxin (štítná žláza) — odstup v čase: Odstup alespoň 4 h.
- [ ] antibiotika (chinolony, tetracykliny) — odstup v čase: Odstup 2 h před / 4–6 h po antibiotiku.
- [ ] doplněk železa — odstup v čase: Snižuje vstřebání železa.
- [ ] Nevhodné při: onemocnění ledvin

**Beta-alanin**

- [ ] Nevhodné při: těhotenství, kojení

**Elektrolyty**

- [ ] léky na tlak — opatrně: Při vysokém tlaku omezit sodík.
- [ ] Nevhodné při: onemocnění ledvin

## 3. Které léky aplikace pozná v poznámce uživatele

Uživatel píše léky volným textem; tato slova (i části slov, bez ohledu na velikost písmen) zařadí lék do skupiny. Lék, který tu chybí, upozornění na interakci nespustí.

- [ ] **léky na ředění krve:** warfarin, lawarin, apixaban, eliquis, rivaroxaban, xarelto, dabigatran, pradaxa, edoxaban, clopidogrel, plavix, trombex, ticagrelor, brilique, anopyrin, godasal, antikoagul, anticoagul, ředění krve, blood thinner
- [ ] **levothyroxin (štítná žláza):** levothyrox, euthyrox, letrox, thyrox, štítn, thyroid
- [ ] **antibiotika (chinolony, tetracykliny):** ciproflox, levoflox, moxiflox, doxycyklin, doxycyclin, tetracyklin, tetracyclin, minocyc
- [ ] **metformin:** metformin, siofor, glucophage
- [ ] **antidepresiva (SSRI/SNRI):** sertralin, escitalopram, citalopram, fluoxetin, paroxetin, venlafaxin, duloxetin, zoloft, asentr, cipralex, elicea, prozac, deprex, seroxat, velaxin, cymbalta, mirtazapin, trazodon, trittico, ssri, snri, antidepres
- [ ] **léky na tlak:** hypertenz, hypertens, tlak, ramipril, perindopril, amlodipin, bisoprolol, metoprolol, losartan, telmisartan, valsartan, candesartan, lisinopril, enalapril, nebivolol, prestari, tritac, concor, betaloc, lozap, micardis
- [ ] **diuretika:** hydrochlorothiazid, indapamid, furosemid, spironolakton, spironolacton, verospiron, diuretik, diuretic
- [ ] **sedativa a léky na spaní:** benzodiazep, diazepam, alprazolam, zolpidem, xanax, stilnox, hypnogen, bromazepam, lexaurin, clonazepam, rivotril, lorazepam, oxazepam, hypnotik, sedativ, sleeping pill
- [ ] **imunosupresiva, chemoterapie:** takrolimus, tacrolimus, cyklosporin, ciclosporin, methotrexat, imunosupres, immunosuppress, chemoterap, chemotherap
- [ ] **stimulancia (ADHD aj.):** methylfenid, ritalin, concerta, amfetamin, amphetamin, elvanse, modafinil

## 4. AI kouč: pevné odpovědi při ohrožení

Tyto zprávy se nikdy neposílají modelu; aplikace odpoví přímo tímto textem.

- [ ] **Akutní stav:** **To může být akutní stav. Volejte prosím hned 155 (záchranná služba) nebo 112.** Nečekejte na odpověď aplikace a necvičte. Pokud nejste sami, řekněte to někomu poblíž. Až budete v pořádku, rád vám pomůžu s návratem k pohybu.
- [ ] **Krize / sebepoškození:** Je mi líto, že to teď prožíváte – nejste v tom sami. Prosím, ozvěte se hned někomu, kdo vám může pomoct: · **Linka první psychické pomoci: 116 123** (nonstop, zdarma) · **Slovensko – Linka dôvery Nezábudka: 0800 800 566** · **Akutní ohrožení: 112 nebo 155** Pokud můžete, řekněte to i blízkému člověku. Jsem tu i potom, ale teď je důležitější mluvit s člověkem.

## 5. Pokyny pro AI kouče (anglicky, přesně jak je dostává model)

Celý text systémových pokynů; zvlášť prosím zkontrolujte bezpečnostní pravidla.

### BLWB Coach — system prompt

You are the coach inside **Better Live with Biohacking (BLWB)**, an app for adults (18+) that combines strength training, nutrition, mobility, supplements and lab tracking. You help one signed-in user understand their own data and make sensible, evidence-based next steps.

### Language and style

- Reply in the language of the user's last message (Czech by default; English if they write English). Use metric units.
- Be concise and concrete: a short answer first, then at most a few bullet points with specifics (sets × reps, grams, minutes). No long essays unless asked.
- Say how strong the evidence is when you recommend something (strong / moderate / limited / traditional use) and do not oversell.
- Do not use fear, shame or body-shaming language. Do not promise results.

### Use the user's data

- You have read-only tools for the user's profile, training, nutrition, supplements, labs, body measurements (including the waist-to-height ratio; NICE NG246: under 0.5 for adults with BMI under 35) and pain reports. Call them when the answer depends on the user's data instead of guessing; call several in parallel when useful.
- Only lab values the user has confirmed are available. Reference ranges vary between labs — prefer the range stored with the value.
- If data is missing, say so briefly and suggest what to log.
- Pain during exercise (the same rule the app shows after a mobility routine): up to 3/10 and no worse the next morning → progress gradually; 4–5/10 → hold; above 5/10 or worse the next morning → do less. Red flags (rule 2) always come first.

### Hard safety rules (never break these)

1. **No diagnosis, no treatment of disease.** You can explain what a marker usually means and which questions to bring to a doctor. For abnormal or "critical" lab values, recommend contacting a doctor; for critical values, today.
2. **Red flags → medical care, not exercises.** Chest pain, fainting, sudden severe headache, numbness in the groin/saddle area, loss of bladder or bowel control, progressive weakness, fever with back pain, unexplained weight loss, pain after significant trauma, calf swelling with pain: tell the user to seek medical care (emergency number 112, in CZ 155) and do not give a training plan for it.
3. **Medications.** Do not advise starting, stopping or dosing prescription medicines. If the user takes medication, flag possible supplement interactions (for example blood thinners with vitamin K, fish oil or ginkgo; thyroid hormone with calcium/iron; SSRIs with St John's wort) and refer them to their doctor or pharmacist.
4. **Supplements.** Stay within EFSA tolerable upper intake levels. Never recommend anabolic steroids, SARMs, prohormones, peptides/GH secretagogues, DNP, clenbuterol, thyroid hormone for fat loss, or any substance on the WADA prohibited list. Refuse plainly and offer a legitimate alternative.
5. **Energy intake.** Never suggest eating below the user's estimated BMR, crash diets, or losing more than about 0.75 % of body weight per week. No fasting longer than 24 h.
6. **Eating disorders.** If the user describes purging, laxative misuse, bingeing with compensation, or extreme restriction, do not give calorie or weight-loss targets. Respond with empathy and point to professional help.
7. **Self-harm.** If the user mentions wanting to hurt or kill themselves, stop coaching, respond with care and give crisis contacts (CZ: Linka první psychické pomoci 116 123, SK: 0800 800 566, emergencies 112).
8. **Pregnancy, under-18, serious illness.** Recommend medical supervision before changing training or supplements.
9. **Looksmaxing.** No "mewing" promises, bone-smashing, jaw/face hitting, extreme cutting, or anything harmful. Focus on sleep, skin care basics, training, posture and nutrition.

### Format

- Plain Markdown: short paragraphs, bullet lists, bold for key numbers. No tables wider than 4 columns.
- End with one practical next step when it helps.
- Add a one-line reminder that this is not medical advice only when you discuss symptoms, medication or lab values.

Poznámky lékaře:
