import { apiClient, unwrap } from './client'
import type { ReviewReport, SavedReview } from '@/types/review.types'

function toFormData(file: File, jobDescription?: string): FormData {
  const fd = new FormData()
  fd.append('resume', file)
  if (jobDescription && jobDescription.trim().length > 50) {
    fd.append('jobDescription', jobDescription.trim())
  }
  return fd
}

export const reviewApi = {
  analyzeGuest: (file: File, jobDescription?: string) =>
    apiClient
      .post<{ data: ReviewReport }>('/review/analyze', toFormData(file, jobDescription), {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrap),

  analyzeAndSave: (file: File, jobDescription?: string) =>
    apiClient
      .post<{ data: ReviewReport }>('/review/analyze/save', toFormData(file, jobDescription), {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrap),

  getHistory: () =>
    apiClient.get<{ data: SavedReview[] }>('/review/history').then(unwrap),

  getById: (id: string) =>
    apiClient.get<{ data: SavedReview }>(`/review/${id}`).then(unwrap),

  delete: (id: string) =>
    apiClient.delete(`/review/${id}`).then((r) => r.data),
}
