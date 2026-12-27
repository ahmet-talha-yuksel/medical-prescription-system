import api from './api.js';

const medicineService = {
  search(term) {
    return api.get(`/medicines?search=${encodeURIComponent(term)}`);
  },
  getById(id) {
    return api.get(`/medicines/${id}`);
  },
  create(data) {
    return api.post('/medicines', data);
  },
  update(id, data) {
    return api.put(`/medicines/${id}`, data);
  },
  remove(id) {
    return api.delete(`/medicines/${id}`);
  },
};

export default medicineService;
