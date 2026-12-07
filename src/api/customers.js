import request from '@/utils/request'
import {
  normalizeBusinessOption,
  normalizeCollection,
} from '@/utils/normalize'

export async function getCustomers() {
  const response = await request.get('/customers/options')
  return normalizeCollection(response).items
    .map(normalizeBusinessOption)
    .filter((customer) => customer.id !== undefined && customer.id !== null)
}

export async function getCustomerPage(params = {}) {
  const response = await request.get('/customers', { params })
  return normalizeCollection(response)
}

export function getCustomerDetail(customerId) {
  return request.get(`/customers/${customerId}`)
}

export function createCustomer(payload, config = {}) {
  return request.post('/customers', payload, config)
}

export function createQuickCustomer(payload, config = {}) {
  return request.post('/customers/quick', payload, config)
}

export function updateCustomer(customerId, payload, config = {}) {
  return request.patch(`/customers/${customerId}`, payload, config)
}

export function deleteCustomer(customerId, config = {}) {
  return request.delete(`/customers/${customerId}`, config)
}

export function addCustomerFollowup(customerId, payload) {
  return request.post(`/customers/${customerId}/followups`, payload)
}
