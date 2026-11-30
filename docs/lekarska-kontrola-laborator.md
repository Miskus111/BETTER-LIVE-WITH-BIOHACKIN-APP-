# Lékařská kontrola — laboratorní hodnoty v aplikaci

Vygenerováno 2026-11-30 z `src/lib/labs/markers.ts` (`npm run review:labs`).

**Jak kontrolovat:** U každé hodnoty zaškrtněte, že obecné rozmezí a kritické meze jsou pro dospělé správné. Obecné
rozmezí se použije, jen když výsledek z laboratoře žádné rozmezí nemá — rozmezí laboratoře má vždy přednost.
Kritická mez znamená, že aplikace uživateli doporučí lékaře ještě ten den.

Hodnot: 34.

## Metabolismus a cukr

- [ ] **Glukóza** (mmol/L) — obecné rozmezí 3,9 – 5,6; kritické: pod 2,8 / nad 25; převod z mg/dl × 0,0555
- [ ] **HbA1c (glykovaný hemoglobin)** (mmol/mol) — obecné rozmezí 20 – 42; bez kritické meze; převod z % podle IFCC: (% − 2,15) × 10,929
- [ ] **Inzulin** (mU/L) — obecné rozmezí 2 – 25; bez kritické meze; převod z uiu/ml × 1, miu/l × 1, pmol/l × 0,144

Poznámky lékaře:

## Tuky v krvi

- [ ] **Cholesterol celkový** (mmol/L) — obecné rozmezí < 5; bez kritické meze; převod z mg/dl × 0,02586
- [ ] **LDL cholesterol** (mmol/L) — obecné rozmezí < 3; bez kritické meze; převod z mg/dl × 0,02586
- [ ] **HDL cholesterol** (mmol/L) — obecné rozmezí > 1; bez kritické meze; převod z mg/dl × 0,02586
- [ ] **Triacylglyceroly** (mmol/L) — obecné rozmezí < 1,7; bez kritické meze; převod z mg/dl × 0,01129

Poznámky lékaře:

## Játra

- [ ] **ALT** (µkat/L) — obecné rozmezí < 0,8; bez kritické meze; převod z u/l × 0,01667, iu/l × 0,01667
- [ ] **AST** (µkat/L) — obecné rozmezí < 0,72; bez kritické meze; převod z u/l × 0,01667, iu/l × 0,01667
- [ ] **GGT** (µkat/L) — obecné rozmezí < 0,84; bez kritické meze; převod z u/l × 0,01667, iu/l × 0,01667

Poznámky lékaře:

## Ledviny

- [ ] **Kreatinin** (µmol/L) — obecné rozmezí 44 – 104; bez kritické meze; převod z mg/dl × 88,4
- [ ] **eGFR** (mL/min/1.73m²) — obecné rozmezí > 60; bez kritické meze; převod z ml/s/1.73m2 × 60, ml/s × 60
- [ ] **Kyselina močová** (µmol/L) — obecné rozmezí 200 – 420; bez kritické meze; převod z mg/dl × 59,48

Poznámky lékaře:

## Štítná žláza

- [ ] **TSH** (mU/L) — obecné rozmezí 0,27 – 4,2; bez kritické meze; převod z miu/l × 1, uiu/ml × 1
- [ ] **fT4** (pmol/L) — obecné rozmezí 12 – 22; bez kritické meze; převod z ng/dl × 12,87

Poznámky lékaře:

## Krevní obraz

- [ ] **Hemoglobin** (g/L) — obecné rozmezí 120 – 175; kritické: pod 70; převod z g/dl × 10
- [ ] **Hematokrit** (ratio) — obecné rozmezí 0,36 – 0,52; bez kritické meze; převod z % × 0,01
- [ ] **Leukocyty** (10⁹/L) — obecné rozmezí 4 – 10; kritické: pod 1 / nad 30
- [ ] **Trombocyty** (10⁹/L) — obecné rozmezí 150 – 400; kritické: pod 50
- [ ] **Erytrocyty** (10¹²/L) — obecné rozmezí 3,8 – 5,8; bez kritické meze
- [ ] **MCV (střední objem erytrocytu)** (fL) — obecné rozmezí 80 – 100; bez kritické meze
- [ ] **MCH (hemoglobin v erytrocytu)** (pg) — obecné rozmezí 27 – 34; bez kritické meze
- [ ] **MCHC (koncentrace hemoglobinu v erytrocytech)** (g/L) — obecné rozmezí 320 – 360; bez kritické meze; převod z g/dl × 10

Poznámky lékaře:

## Železo

- [ ] **Feritin** (µg/L) — obecné rozmezí 30 – 300; bez kritické meze; převod z ng/ml × 1
- [ ] **Železo** (µmol/L) — obecné rozmezí 9 – 30; bez kritické meze; převod z ug/dl × 0,179

Poznámky lékaře:

## Vitamíny

- [ ] **Vitamín D (25-OH)** (nmol/L) — obecné rozmezí 50 – 250; bez kritické meze; převod z ng/ml × 2,496, ug/l × 2,496
- [ ] **Vitamín B12** (pmol/L) — obecné rozmezí 145 – 569; bez kritické meze; převod z pg/ml × 0,738, ng/l × 0,738
- [ ] **Kyselina listová (folát)** (nmol/L) — obecné rozmezí > 7; bez kritické meze; převod z ng/ml × 2,266, ug/l × 2,266

Poznámky lékaře:

## Minerály

- [ ] **Hořčík** (mmol/L) — obecné rozmezí 0,66 – 1,07; bez kritické meze; převod z mg/dl × 0,4114
- [ ] **Draslík** (mmol/L) — obecné rozmezí 3,5 – 5,1; kritické: pod 2,8 / nad 6,2
- [ ] **Sodík** (mmol/L) — obecné rozmezí 136 – 145; kritické: pod 125 / nad 155
- [ ] **Vápník** (mmol/L) — obecné rozmezí 2,15 – 2,55; kritické: pod 1,75 / nad 3,2; převod z mg/dl × 0,2495

Poznámky lékaře:

## Zánět

- [ ] **CRP** (mg/L) — obecné rozmezí < 5; bez kritické meze; převod z mg/dl × 10

Poznámky lékaře:

## Hormony

- [ ] **Testosteron** (nmol/L) — obecné rozmezí —; bez kritické meze; převod z ng/dl × 0,0347, ng/ml × 3,47

Poznámky lékaře:
