/**
 * Generic learning-platform domain model, shared by every subject (piano,
 * mathematics, ICT, science…) and by client and (future) server code.
 *
 * Hierarchy:
 *   Student → Course (curriculum + level + subject) → Topic → Activity
 *           → Assessment → Attempt → AttemptItem → Progress
 *
 * These are plain serialisable types: they map 1:1 to future database tables
 * and API payloads, and are what localStorage holds today.
 */

export type ID = string
/** ISO-8601 timestamp, e.g. "2026-10-02T17:00:00.000Z" */
export type ISODateTime = string

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

export type Student = {
  id: ID
  displayName: string
}

// ---------------------------------------------------------------------------
// Curriculum
// ---------------------------------------------------------------------------

export type Subject = {
  id: ID // 'piano', 'mathematics', 'ict', 'science'
  name: string
  /** Short line for children */
  tagline: string
  emoji: string
  /** CSS colour (usually a theme variable) */
  color: string
  softColor: string
  /** 'available' subjects have content; 'coming-soon' are shown but locked */
  status: 'available' | 'coming-soon'
}

export type Curriculum = {
  id: ID // 'skillsteps', 'edexcel'
  name: string
  board?: string
}

export type Level = {
  id: ID // 'beginner', 'year-7', 'gcse'
  curriculumId: ID
  name: string
  sortOrder: number
}

export type Course = {
  id: ID
  subjectId: ID
  curriculumId: ID
  levelId: ID
  title: string
  description?: string
  /** Length of the course plan in days (configurable; 365 by default) */
  plannedDays: number
  topics: Topic[]
}

export type Topic = {
  id: ID
  courseId: ID
  parentTopicId?: ID | null
  title: string
  /** e.g. an exam-board specification reference */
  specReference?: string
  sortOrder: number
  activities: Activity[]
}

// ---------------------------------------------------------------------------
// Activities — anything a student does inside a topic
// ---------------------------------------------------------------------------

/**
 * Activity kinds. Each kind has its own `config` shape (see ActivityConfigMap).
 * New subjects add kinds here rather than new top-level structures.
 */
export type ActivityKind = 'piano_lesson' | 'lesson' | 'video' | 'practice' | 'assessment'

export type ActivityBase<K extends ActivityKind = ActivityKind> = {
  id: ID
  kind: K
  subjectId: ID
  courseId: ID
  topicId: ID
  title: string
  sortOrder: number
  estimatedMinutes?: number
  /** Best percentage needed to count the activity as completed */
  completionPercent: number
}

export type ActivityConfigMap = {
  /** Piano: see lib/piano/lessons.ts for the lesson shape */
  piano_lesson: { lessonId: ID }
  lesson: { body: string }
  video: { provider: 'youtube' | 'vimeo' | 'mux' | 'url'; src: string; durationSeconds?: number }
  /** Untimed topic practice drawn from the question bank */
  practice: { questionCount: number }
  /** Timed test, mock exam or past paper */
  assessment: { assessmentId: ID }
}

export type Activity<K extends ActivityKind = ActivityKind> = K extends ActivityKind
  ? ActivityBase<K> & { config: ActivityConfigMap[K] }
  : never

// ---------------------------------------------------------------------------
// Questions & assessments (used by future maths/ICT/science content)
// ---------------------------------------------------------------------------

export type QuestionType = 'multiple_choice' | 'multi_select' | 'numeric' | 'short_text' | 'written'

export type Question = {
  id: ID
  topicId: ID
  type: QuestionType
  /** Markdown */
  prompt: string
  options?: { id: ID; label: string }[]
  /** Option id(s), number, accepted strings… depending on `type` */
  answer: unknown
  marks: number
  difficulty?: 1 | 2 | 3 | 4 | 5
  explanation?: string
  source?: { kind: 'original' } | { kind: 'past_paper'; pastPaperId: ID; questionNumber: string }
}

export type AssessmentKind = 'topic_practice' | 'topic_test' | 'mock_exam' | 'past_paper'

export type Assessment = {
  id: ID
  kind: AssessmentKind
  courseId: ID
  /** null for whole-course mocks / past papers */
  topicId: ID | null
  title: string
  /** null = untimed */
  timeLimitSeconds: number | null
  /** The exam board's official duration, when it differs from the configured limit */
  officialDurationSeconds?: number | null
  items: { questionId: ID; marks: number }[]
  /** Pick `questionCount` random questions from the topic instead of fixed items */
  randomSelection?: { questionCount: number }
}

// ---------------------------------------------------------------------------
// Attempts — one model for exams, practice and piano
// ---------------------------------------------------------------------------

export type AttemptStatus = 'in_progress' | 'submitted' | 'timed_out' | 'abandoned'

export type InputMode = 'microphone' | 'touch' | 'keyboard'

export type ItemOutcome = 'correct' | 'incorrect' | 'partial' | 'unanswered'

export type AttemptItem = {
  position: number
  /** Stable key within the attempt, e.g. 'note-3' or a question id */
  itemKey: string
  questionId?: ID | null
  /** What was expected (e.g. { note: 'D4' }) — optional, for review screens */
  expected?: unknown
  /** What the student gave */
  response?: unknown
  outcome: ItemOutcome
  marksAwarded: number
  maxMarks: number
  /** Wrong tries before the final outcome (piano retries, re-answers) */
  incorrectTries?: number
  timeSpentMs?: number
  answeredAt?: ISODateTime
}

export type Attempt = {
  id: ID
  studentId: ID
  subjectId: ID
  courseId: ID
  topicId: ID
  activityId: ID
  assessmentId?: ID | null
  status: AttemptStatus
  /** 1 for the first attempt at this activity, 2 for the second… */
  attemptNumber: number
  startedAt: ISODateTime
  submittedAt?: ISODateTime | null
  durationMs: number
  /** null = untimed */
  timeLimitMs?: number | null
  /** Raw marks */
  score: number
  maxScore: number
  /**
   * Headline 0–100 result as defined by the activity's scorer. For simple
   * question sets this is score ÷ maxScore; piano uses its note-accuracy
   * formula (which also weighs wrong tries).
   */
  percent: number
  inputMode?: InputMode
  items: AttemptItem[]
  /** Activity-specific extra numbers, e.g. piano rhythm/tempo */
  metrics: Record<string, number>
}

// ---------------------------------------------------------------------------
// Progress — always derivable from attempts (cached server-side later)
// ---------------------------------------------------------------------------

export type ActivityProgress = {
  activityId: ID
  attempts: Attempt[] // oldest first
  attemptCount: number
  bestPercent: number
  latestPercent: number
  firstPercent: number
  /** latest − first, in percentage points (0 with fewer than two attempts) */
  improvement: number
  lastAttemptAt: ISODateTime | null
  completed: boolean
}

export type TopicProgress = {
  topicId: ID
  activityCount: number
  completedActivities: number
  attemptCount: number
  /** 0–1. Average best result across the topic's activities (unstarted = 0). */
  mastery: number
  lastAttemptAt: ISODateTime | null
}

export type SubjectProgress = {
  subjectId: ID
  attemptCount: number
  totalMinutes: number
  streakDays: number
  lastAttemptAt: ISODateTime | null
  activityCount: number
  completedActivities: number
  /** 0–1 across all the subject's topics */
  mastery: number
}

export type EarnedBadge = { id: ID; subjectId: ID; earnedAt: ISODateTime }
