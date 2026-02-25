import api from './axiosInstance'

export const submitCode = (data) => api.post('/submissions', data)
export const getSubmission = (id) => api.get(`/submissions/${id}`)
export const getSessionSubmissions = (sessionId) => api.get(`/submissions/session/${sessionId}`)
export const getBestSubmission = (questionId) => api.get(`/submissions/question/${questionId}/best`)
