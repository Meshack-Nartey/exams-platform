import api from './axiosInstance'

export const createQuestion = (data) => api.post('/questions', data)
export const updateQuestion = (id, data) => api.put(`/questions/${id}`, data)
export const deleteQuestion = (id) => api.delete(`/questions/${id}`)
export const addTestCase = (questionId, data) => api.post(`/questions/${questionId}/test-cases`, data)
export const deleteTestCase = (id) => api.delete(`/questions/test-cases/${id}`)
