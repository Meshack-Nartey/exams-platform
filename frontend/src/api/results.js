import api from './axiosInstance'

export const getExamLeaderboard = (examId) => api.get(`/results/exam/${examId}`)
export const getMyHistory = () => api.get('/results/me')
