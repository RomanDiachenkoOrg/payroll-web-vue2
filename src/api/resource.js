import http, { listWithTotal } from './http'

/**
 * Small CRUD helper around a json-server collection.
 * @param {string} name collection name, e.g. 'employees'
 */
export default function resource (name) {
  const base = `/${name}`
  return {
    list (params = {}) {
      return http.get(base, { params }).then(r => r.data)
    },
    page (params = {}) {
      return listWithTotal(base, params)
    },
    get (id, params) {
      return http.get(`${base}/${id}`, { params }).then(r => r.data)
    },
    create (data, config) {
      return http.post(base, data, config).then(r => r.data)
    },
    update (id, data, config) {
      return http.put(`${base}/${id}`, data, config).then(r => r.data)
    },
    patch (id, data, config) {
      return http.patch(`${base}/${id}`, data, config).then(r => r.data)
    },
    remove (id, config) {
      return http.delete(`${base}/${id}`, config).then(r => r.data)
    }
  }
}
