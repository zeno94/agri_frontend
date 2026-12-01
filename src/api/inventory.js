import request from '@/utils/request'

export function listInventoryMovements(params = {}) {
  return request.get('/inventory/movements', { params })
}

export function listInventoryAdjustments(params = {}) {
  return request.get('/inventory/adjustments', { params })
}

export function getInventoryAdjustment(id) {
  return request.get(`/inventory/adjustments/${id}`)
}

export function createInventoryAdjustment(payload) {
  return request.post('/inventory/adjustments', payload)
}

export function listInventoryReturns(params = {}) {
  return request.get('/inventory/returns', { params })
}

export function approveInventoryAdjustment(id) {
  return request.post(`/inventory/adjustments/${id}/approve`)
}

export function voidInventoryAdjustment(id) {
  return request.post(`/inventory/adjustments/${id}/void`)
}
