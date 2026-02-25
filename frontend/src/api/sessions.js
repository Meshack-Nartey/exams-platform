import api from './axiosInstance'

export const startSession = (examId, accessCode) => api.post('/sessions/start', { examId, accessCode: accessCode || null })
export const getSession = (sessionId) => api.get(`/sessions/${sessionId}`)
export const submitSession = (sessionId, data) => api.post(`/sessions/${sessionId}/submit`, data)
export const logViolation = (sessionId, data) => api.post(`/sessions/${sessionId}/violations`, data)
