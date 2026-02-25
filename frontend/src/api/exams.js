import api from './axiosInstance'

export const getExams = () => api.get('/exams')
export const getExam = (id) => api.get(`/exams/${id}`)
export const createExam = (data) => api.post('/exams', data)
export const updateExam = (id, data) => api.put(`/exams/${id}`, data)
export const deleteExam = (id) => api.delete(`/exams/${id}`)
export const publishExam = (id) => api.post(`/exams/${id}/publish`)
export const getExamQuestions = (id) => api.get(`/exams/${id}/questions`)
export const enrollInExam = (id) => api.post(`/exams/${id}/enroll`)

// Admin enrollment management
export const getEnrollments    = (id)       => api.get(`/exams/${id}/enrollments`)
export const bulkEnroll        = (id, file) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post(`/exams/${id}/enrollments/bulk`, fd)
}
export const removeEnrollment  = (examId, userId) => api.delete(`/exams/${examId}/enrollments/${userId}`)
