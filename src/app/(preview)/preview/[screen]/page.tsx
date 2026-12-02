import { weekOverview } from '@/lib/today/week'
import { PainChartLazy } from '@/components/mobility/PainChartLazy'
import { EXERCISE_BY_SLUG } from '@/data/exercises'
import { RoutineList } from '@/components/mobility/RoutineList'
import { rankRoutines } from '@/lib/pain/routine-fit'
import { ProfileSuggestions } from '@/components/supplements/ProfileSuggestions'
import { profileSuggestions } from '@/lib/supplements/suggestions'
import { TodayView } from '@/components/today/TodayView'
import { todayRings, trainingWeek } from '@/lib/today/rings'
import { readiness } from '@/lib/today/readiness'
import { readingFor } from '@/lib/today/reading'
import { todayTip } from '@/lib/today/tip'
import { getLocale, getTranslations } from 'next-intl/server'
import { Apple, Dumbbell } from 'lucide-react'
import { LooksHabits } from '@/components/looks/LooksHabits'
import { ProgressCharts } from '@/components/train/ProgressCharts'
import { WeightTracker } from '@/components/body/WeightTracker'
import { PhotoJournal } from '@/components/body/PhotoJournal'
import { Paywall } from '@/components/app/Paywall'
import { exerciseProgress, weeklyVolume, type ProgressSet } from '@/lib/train/progress'
import { PILLARS } from '@/data/looksmaxing'
import { CoachChat } from '@/components/coach/CoachChat'
import { LabsClient } from '@/components/labs/LabsClient'
import { notFound } from 'next/navigation'
import { BodyHub } from '@/components/body/BodyHub'
import { bodySummary } from '@/lib/body/summary'
import StorePage from '@/app/(app)/store/page'
import { foodById } from '@/data/foods'
import { TrainHome } from '@/components/train/TrainHome'
import { TEMPLATES } from '@/data/exercises/templates'
import { rankTemplates } from '@/lib/train/template-fit'
import { WorkoutLogger } from '@/components/train/WorkoutLogger'
import { HistoryView } from '@/components/train/HistoryView'
import { HealthConnect } from '@/components/app/HealthConnect'
import { BarcodeScan } from '@/components/eat/BarcodeScan'
import { ReportView } from '@/components/body/ReportView'
import { buildReport } from '@/lib/report'
import { RecoveryView } from '@/components/body/RecoveryView'
import { recoveryHistory } from '@/lib/body/recovery'
import { workoutCards } from '@/lib/train/history'
import { milestones, nextMilestone } from '@/lib/train/milestones'
import { ExerciseLibrary } from '@/components/train/ExerciseLibrary'
import { PainFlow } from '@/components/mobility/PainFlow'
import { PainMap } from '@/components/mobility/PainMap'
import { RoutinePlayer } from '@/components/mobility/RoutinePlayer'
import { StackTracker } from '@/components/supplements/StackTracker'
import { FoodDiary } from '@/components/eat/FoodDiary'
import { TargetsCard } from '@/components/eat/TargetsCard'
import { SportForm } from '@/components/train/SportForm'
import { ROUTINES } from '@/data/mobility'
import { targetsFor } from '@/lib/eat/targets'
import { dayDaysAgo } from '@/lib/dates'

export const dynamic = 'force-dynamic'

export default async function Preview({
  params,
  searchParams,
}: {
  params: Promise<{ screen: string }>
  searchParams: Promise<{ add?: string; finished?: string }>
}) {
  if (process.env.ENABLE_PREVIEW !== '1') notFound()
  const { screen } = await params
  // same ?add=<food id> deep link as /eat, so the prefilled diary can be tested without a login
  const sp = await searchParams
  const addFood = foodById(sp.add ?? '')
  switch (screen) {
    case 'train':
      return (
        <TrainHome
          finished={sp.finished === '1'}
          base="/preview"
          // sample profile: a runner training at home without equipment
          fit={rankTemplates(TEMPLATES, { equipment: ['none'], sports: ['running'] })}
        />
      )
    case 'recovery': {
      const today = dayDaysAgo(0)
      const sleep = Array.from({ length: 30 }, (_, i) => ({
        night_of: dayDaysAgo(i + 1),
        duration_min: i % 6 === 3 ? null : 400 + ((i * 37) % 80),
      }))
      const rec = Array.from({ length: 30 }, (_, i) => ({
        logged_on: dayDaysAgo(i),
        steps: 5000 + ((i * 1733) % 7000),
        resting_hr: 56 + ((i * 3) % 7),
        hrv_ms: i < 20 ? 38 + ((i * 5) % 15) : null,
        water_ml: i % 3 ? 1800 + ((i * 97) % 900) : null,
      }))
      return <RecoveryView metrics={recoveryHistory(sleep, rec, today).metrics} connected={false} />
    }
    case 'recovery-empty':
      return <RecoveryView metrics={recoveryHistory([], [], dayDaysAgo(0)).metrics} connected />
    case 'report':
      return (
        <ReportView
          name="Jana"
          report={buildReport({
            today: dayDaysAgo(0),
            weighIns: Array.from({ length: 40 }, (_, i) => ({
              date: dayDaysAgo(39 - i),
              weightKg: 82 - i * 0.05,
            })),
            sleep: Array.from({ length: 30 }, (_, i) => ({
              night_of: dayDaysAgo(i + 1),
              duration_min: 410 + (i % 5) * 10,
            })),
            recovery: Array.from({ length: 30 }, (_, i) => ({
              logged_on: dayDaysAgo(i),
              steps: 7000 + (i % 4) * 900,
              resting_hr: 57 + (i % 3),
              hrv_ms: null,
              water_ml: 2000,
            })),
            workouts: [
              { started_at: `${dayDaysAgo(2)}T17:00:00Z`, finished_at: `${dayDaysAgo(2)}T17:55:00Z` },
            ],
            sports: [{ duration_min: 45 }],
            labs: [{ marker: 'ferritin', value: 14, unit: 'µg/l', flag: 'low', taken_on: dayDaysAgo(20) }],
            supplements: ['vitamin-d3', 'omega-3'],
          })}
        />
      )
    case 'health':
      return <HealthConnect connected={false} />
    case 'health-on':
      return <HealthConnect connected lastImport={{ at: '2026-12-01T20:30:00Z', days: 3 }} />
    case 'history': {
      const at = (d: number, h: number) => `${dayDaysAgo(d)}T${String(h).padStart(2, '0')}:00:00Z`
      const workouts = [
        { id: 'w3', name: 'Tah', started_at: at(1, 17), finished_at: at(1, 18) },
        { id: 'w2', name: 'Tlak', started_at: at(3, 17), finished_at: '' },
        { id: 'w1', name: 'Nohy', started_at: at(9, 7), finished_at: at(9, 8) },
      ].map((w) => ({ ...w, finished_at: w.finished_at || null }))
      const set = (workout_id: string, exercise_id: string, weight_kg: number, reps: number) => ({
        workout_id,
        exercise_id,
        weight_kg,
        reps,
        set_type: 'normal' as const,
      })
      const sets = [
        set('w3', 'barbell-row', 70, 8),
        set('w3', 'barbell-row', 75, 6),
        set('w3', 'pull-up', 0, 10),
        set('w2', 'barbell-bench-press', 80, 8),
        set('w2', 'barbell-bench-press', 80, 8),
        set('w1', 'back-squat', 100, 5),
      ]
      const name = (slug: string) => EXERCISE_BY_SLUG[slug]?.name.cs ?? slug
      return (
        <HistoryView
          cards={workoutCards(workouts, sets, [{ exercise_id: 'barbell-row', achieved_at: at(1, 18) }])}
          exerciseName={Object.fromEntries(sets.map((s) => [s.exercise_id, name(s.exercise_id)]))}
          week={{ workouts: 2, sets: 5, volumeKg: 2370 }}
          perMuscle={{}}
          records={[
            { slug: 'barbell-row', name: name('barbell-row'), e1rm: 89.2, maxWeight: 75, maxReps: 10 },
            { slug: 'back-squat', name: name('back-squat'), e1rm: 112.5, maxWeight: 100, maxReps: 8 },
          ]}
          sports={[{ id: 's1', label: 'Běh', detail: '28. 11. · 42 min · 7,5 km' }]}
          milestones={milestones({ workouts: 12, records: 0, weighIns: 400 })}
        />
      )
    }
    case 'session':
      return <WorkoutLogger home="/preview/train" />
    case 'library':
      return <ExerciseLibrary />
    case 'sport':
      return <SportForm />
    case 'pain-map':
      return <PainMap latest={{ lower_back: 6, knee: 3 }} trend={{ lower_back: 2, knee: -2.7, neck: 0.3 }} />
    case 'pain-lower-back':
      return <PainFlow region="lower_back" />
    case 'routine':
      return <RoutinePlayer routine={ROUTINES[0]} />
    case 'stack-load-error':
      return <StackTracker medications={null} rows={[]} loadFailed />
    case 'stack':
      return (
        <StackTracker
          medications="Warfarin"
          rows={[
            {
              id: 'a',
              slug: 'omega-3',
              dose_amount: 1000,
              timing: 'S večeří',
              reminder_time: '19:00:00',
              takenToday: true,
              week: [true, true, false, true, true, true, true],
            },
            {
              id: 'b',
              slug: 'vitamin-d3',
              dose_amount: 125,
              timing: 'Ráno',
              reminder_time: null,
              takenToday: false,
              week: [true, false, false, true, false, false, false],
            },
          ]}
        />
      )
    case 'progress': {
      // ten weeks of a slowly progressing squat, three sessions a week
      const now = new Date()
      const sets: ProgressSet[] = []
      for (let w = 9; w >= 0; w--)
        for (const d of [0, 2, 4]) {
          const date = new Date(now.getTime() - (w * 7 + d) * 864e5).toISOString()
          for (let s = 0; s < 3; s++)
            sets.push({
              workoutId: `${w}-${d}`,
              exercise: 'back-squat',
              date,
              reps: 5,
              weightKg: 80 + (9 - w) * 2.5,
              type: 'normal',
            })
        }
      return (
        <ProgressCharts
          weeks={weeklyVolume(sets, 12, now)}
          exercises={[
            {
              slug: 'back-squat',
              name: EXERCISE_BY_SLUG['back-squat'].name[(await getLocale()) === 'en' ? 'en' : 'cs'],
              points: exerciseProgress(sets).get('back-squat')!,
            },
          ]}
        />
      )
    }
    case 'weight': {
      const today = dayDaysAgo(0)
      const rows = Array.from({ length: 40 }, (_, i) => ({
        id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
        measured_at: dayDaysAgo(39 - i),
        weight_kg: Math.round((84 - i * 0.04 + ((i * 7) % 5) * 0.2) * 10) / 10,
        waist_cm: i % 7 === 0 ? 89 - i * 0.05 : null,
        hips_cm: null,
        chest_cm: null,
        arm_cm: null,
        thigh_cm: null,
      }))
      return <WeightTracker rows={rows} today={today} goal="lose" heightCm={175} />
    }
    case 'photos': {
      const today = new Date().toISOString().slice(0, 10)
      const photos = [
        {
          id: 'a',
          taken_at: '2026-09-14',
          pose: 'front' as const,
          notes: null,
          url: '/pwa-icon/512',
          weightKg: 83.8,
        },
        {
          id: 'b',
          taken_at: '2026-10-15',
          pose: 'side' as const,
          notes: null,
          url: '/pwa-icon/512',
          weightKg: 82.9,
        },
        {
          id: 'c',
          taken_at: '2026-11-16',
          pose: 'front' as const,
          notes: 'ráno',
          url: '/pwa-icon/512',
          weightKg: 81.8,
        },
      ]
      return <PhotoJournal photos={photos} userId="00000000-0000-4000-8000-000000000000" today={today} />
    }
    case 'store':
      return <StorePage />
    case 'body': {
      const weighIns = Array.from({ length: 40 }, (_, i) => ({
        date: dayDaysAgo(39 - i),
        weightKg: Math.round((84 - i * 0.05 + ((i * 7) % 5) * 0.2) * 10) / 10,
      }))
      return <BodyHub summary={bodySummary(weighIns, ['2026-09-14', '2026-11-16'], dayDaysAgo(0))} />
    }
    case 'body-empty':
      return <BodyHub summary={bodySummary([], [], dayDaysAgo(0))} />
    case 'paywall':
      return <Paywall feature="photos" />
    case 'looks':
      return (
        <LooksHabits
          habits={PILLARS.map((p) => ({
            id: p.id,
            title: p.title,
            howTo: p.howTo[0] ?? p.lead,
            level: p.level,
          }))}
        />
      )
    case 'coach':
      return (
        <CoachChat
          conversations={[]}
          conversationId={null}
          initial={[]}
          aiEnabled
          endpoint="/api/preview/coach"
        />
      )
    case 'labs':
      return (
        <LabsClient
          aiEnabled={false}
          reports={[{ id: 'r1', kind: 'blood', taken_on: '2026-10-02', lab_name: 'Synlab' }]}
          comps={[
            {
              measured_on: '2026-10-05',
              weight_kg: 82.4,
              skeletal_muscle_kg: 37.1,
              body_fat_pct: 17.8,
              visceral_fat_level: 6,
            },
          ]}
          values={[
            {
              marker: 'vitd',
              value: 38,
              unit: 'nmol/L',
              flag: 'low',
              taken_on: '2026-03-01',
              ref_low: 75,
              ref_high: 250,
            },
            {
              marker: 'vitd',
              value: 71,
              unit: 'nmol/L',
              flag: 'low',
              taken_on: '2026-10-02',
              ref_low: 75,
              ref_high: 250,
            },
            {
              marker: 'ferritin',
              value: 84,
              unit: 'µg/L',
              flag: 'normal',
              taken_on: '2026-10-02',
              ref_low: 30,
              ref_high: 300,
            },
            {
              marker: 'glucose',
              value: 5.1,
              unit: 'mmol/L',
              flag: 'normal',
              taken_on: '2026-10-02',
              ref_low: 3.9,
              ref_high: 5.6,
            },
            {
              marker: 'ldl',
              value: 3.4,
              unit: 'mmol/L',
              flag: 'high',
              taken_on: '2026-10-02',
              ref_low: null,
              ref_high: 3.0,
            },
          ]}
        />
      )
    case 'pain-chart':
      return (
        <PainChartLazy
          reports={[6, 5, 5, 4, 3].map((score, i) => ({
            region: 'lower_back',
            score,
            reported_at: `${dayDaysAgo(20 - i * 5)}T08:00:00Z`,
          }))}
        />
      )
    case 'mobility': {
      // sample person: desk job, lower back pain, runs
      const { routines, forYou } = rankRoutines(ROUTINES, {
        sports: ['running'],
        workPattern: 'desk',
        painAreas: ['lower_back'],
      })
      return <RoutineList routines={routines} forYou={forYou} />
    }
    case 'supplements': {
      // sample person: vegan, in November, nothing in the stack yet
      return (
        <ProfileSuggestions
          suggestions={profileSuggestions({ diet: 'vegan', allergies: [], month: 11, stack: [] })}
        />
      )
    }
    case 'today-load-error':
    case 'today': {
      // sample person: weight loss first, then muscle; lower back pain 7/10 reported yesterday; runs
      const tt = await getTranslations('today')
      const mob = await getTranslations('mob')
      const tip = todayTip({
        outOfRange: 0,
        sleepMin: 420,
        hour: 9,
        protein: 0,
        proteinTarget: 140,
        workouts: 1,
        trainingDays: 3,
        weekday: 3,
        pain: { score: 7, region: 'lower_back', ageDays: 1 },
      })
      return (
        <TodayView
          loadFailed={screen === 'today-load-error'}
          name="Jana"
          tip={
            tip.key === 'tipPain'
              ? tt('tipPain', {
                  score: tip.score,
                  region: mob(`regions.${tip.region}` as 'regions.neck').toLowerCase(),
                })
              : tt('tipDefault')
          }
          cards={[
            { href: '/train', icon: Dumbbell, label: tt('workout'), value: '1 / 3', unit: tt('thisWeek') },
            {
              href: '/eat',
              icon: Apple,
              label: tt('meals'),
              value: '640',
              unit: tt('ofKcal', { target: 1900 }),
            },
          ]}
          reading={readingFor({
            goals: ['fat_loss', 'muscle'],
            painAreas: ['lower_back'],
            sports: ['running'],
          })}
          today="2026-11-22"
          rings={todayRings({
            workouts: 1,
            trainingDays: 3,
            kcal: 640,
            kcalTarget: 1900,
            protein: 52,
            proteinTarget: 140,
            steps: 6400,
            water: 1250,
            waterTarget: 2800,
          })}
          trainingDays={trainingWeek(['2026-11-21T08:00:00Z'], '2026-11-22')}
          streak={1}
          water={{ ml: 1250, goal: 2800 }}
          fromHealth
          readiness={readiness(
            [{ night_of: dayDaysAgo(1), duration_min: 405 }],
            [
              ...Array.from({ length: 10 }, (_, i) => ({
                logged_on: dayDaysAgo(i + 1),
                resting_hr: 57,
                hrv_ms: 48,
              })),
              { logged_on: dayDaysAgo(0), resting_hr: 60, hrv_ms: 44 },
            ],
            dayDaysAgo(0),
          )}
          badge={nextMilestone(milestones({ workouts: 12, records: 4, weighIns: 400 }))}
          week={weekOverview(
            Array.from({ length: 12 }, (_, i) => ({
              night_of: dayDaysAgo(i + 1),
              duration_min: i < 6 ? 410 + (i % 3) * 15 : 380,
            })),
            Array.from({ length: 13 }, (_, i) => ({
              logged_on: dayDaysAgo(i),
              steps: i < 7 ? 8200 + i * 150 : 6400,
              water_ml: i < 7 ? 1900 : 1500,
              resting_hr: null,
            })),
            dayDaysAgo(0),
          )}
          checkIn={{
            sleep_hours: 7,
            sleep_quality: 4,
            steps: null,
            water_ml: null,
            hrv_ms: null,
            resting_hr: null,
            stress: null,
          }}
        />
      )
    }
    case 'eat': {
      const t = targetsFor({
        sex: 'male',
        weightKg: 82,
        heightCm: 181,
        age: 32,
        level: 'moderate',
        goal: 'muscle',
      })
      return (
        <div className="space-y-6">
          <TargetsCard
            result={{ status: 'ok', targets: t }}
            totals={{ kcal: 1450, protein: 96, fat: 52, carbs: 150, fiber: 18 }}
            week={{ days: 5, kcal: 2310, protein: 128 }}
          />
          <BarcodeScan day="2026-11-16" />
          <FoodDiary
            day="2026-11-16"
            history={[
              { logged_on: '2026-11-15', meal: 'snack', title: 'Jablko|apple', grams: 180 },
              { logged_on: '2026-11-14', meal: 'snack', title: 'Jablko|apple', grams: 150 },
              { logged_on: '2026-11-15', meal: 'breakfast', title: 'Bílý jogurt|yogurt', grams: 150 },
            ]}
            prefill={
              addFood
                ? { name: (await getLocale()) === 'en' ? addFood.nameEn : addFood.name, meal: 'lunch' }
                : undefined
            }
            profile={{ diet: 'vegetarian', allergies: ['nuts'], dislikes: [] }}
            rows={[
              {
                id: '1',
                meal: 'breakfast',
                title: 'Ovesné vločky|oats',
                grams: 80,
                kcal: 311,
                protein_g: 13.5,
                fat_g: 5.5,
                carbs_g: 53,
                fiber_g: 8.5,
              },
              {
                id: '2',
                meal: 'breakfast',
                title: 'Řecký jogurt|greek-yogurt',
                grams: 200,
                kcal: 194,
                protein_g: 18,
                fat_g: 10,
                carbs_g: 8,
                fiber_g: 0,
              },
              {
                id: '3',
                meal: 'lunch',
                title: 'Losos obecný|salmon',
                grams: 180,
                kcal: 374,
                protein_g: 36.7,
                fat_g: 24.1,
                carbs_g: 0,
                fiber_g: 0,
              },
            ]}
          />
        </div>
      )
    }
    default:
      notFound()
  }
}
