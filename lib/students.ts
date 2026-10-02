import type { Student } from '@/lib/domain/types'

/**
 * The student using this device. Until accounts exist (Phase 4) there is a
 * single local profile; change the name here.
 */
export const LOCAL_STUDENT: Student = { id: 'local-student', displayName: 'Maya' }
