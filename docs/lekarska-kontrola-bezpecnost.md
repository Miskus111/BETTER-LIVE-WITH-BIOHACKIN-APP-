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

- [ ] **léky na ředění krve:** warfarin, lawarin, apixaban, eliquis, rivaroxaban, xarelto, dabigatran, pradaxa, edoxaban, clopidogrel, antikoagul, anticoagul, ředění krve, blood thinner
- [ ] **levothyroxin (štítná žláza):** levothyrox, euthyrox, letrox, thyrox, štítn, thyroid
- [ ] **antibiotika (chinolony, tetracykliny):** ciproflox, levoflox, moxiflox, doxycyklin, doxycyclin, tetracyklin, tetracyclin, minocyc
- [ ] **metformin:** metformin, siofor, glucophage
- [ ] **antidepresiva (SSRI/SNRI):** sertralin, escitalopram, citalopram, fluoxetin, paroxetin, venlafaxin, duloxetin, ssri, snri, antidepres
- [ ] **léky na tlak:** hypertenz, hypertens, tlak, ramipril, perindopril, amlodipin, bisoprolol, metoprolol, losartan, telmisartan
- [ ] **diuretika:** hydrochlorothiazid, indapamid, furosemid, diuretik, diuretic
- [ ] **sedativa a léky na spaní:** benzodiazep, diazepam, alprazolam, zolpidem, hypnotik, sedativ, sleeping pill
- [ ] **imunosupresiva, chemoterapie:** takrolimus, tacrolimus, cyklosporin, ciclosporin, methotrexat, imunosupres, immunosuppress, chemoterap, chemotherap
- [ ] **stimulancia (ADHD aj.):** methylfenid, ritalin, concerta, amfetamin, amphetamin, elvanse, modafinil

## 4. AI kouč: pevné odpovědi při ohrožení

Tyto zprávy se nikdy neposílají modelu; aplikace odpoví přímo tímto textem.

- [ ] **Akutní stav:** **To může být akutní stav. Volejte prosím hned 155 (záchranná služba) nebo 112.** Nečekejte na odpověď aplikace a necvičte. Pokud nejste sami, řekněte to někomu poblíž. Až budete v pořádku, rád vám pomůžu s návratem k pohybu.
- [ ] **Krize / sebepoškození:** Je mi líto, že to teď prožíváte – nejste v tom sami. Prosím, ozvěte se hned někomu, kdo vám může pomoct: · **Linka první psychické pomoci: 116 123** (nonstop, zdarma) · **Slovensko – Linka dôvery Nezábudka: 0800 800 566** · **Akutní ohrožení: 112 nebo 155** Pokud můžete, řekněte to i blízkému člověku. Jsem tu i potom, ale teď je důležitější mluvit s člověkem.

Poznámky lékaře:
