import request from '@/utils/request'

export function getMe() {
  return request.get('/auth/me')
}

export function changePassword(payload) {
  return request.post('/auth/change-password', payload)
}
