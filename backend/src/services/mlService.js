const axios = require('axios')

const mlBaseUrl = (process.env.ML_SERVICE_URL || 'http://localhost:8000').trim().replace(/\/+$/, '')

const mlClient = axios.create({
  baseURL: mlBaseUrl,
  timeout: 60000
})

const sendFrameForAnalysis = async payload => {
  const { data } = await mlClient.post('/detect', payload)
  return data
}

const getHealth = async () => {
  const { data } = await mlClient.get('/health')
  return data
}

module.exports = { sendFrameForAnalysis, getHealth }
