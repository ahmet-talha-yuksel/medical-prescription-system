import api from './api.js';

const prescriptionService = {
  getAll() {
    return api.get('/prescriptions');
  },
  getById(id) {
    return api.get(`/prescriptions/${id}`);
  },
  create(data) {
    return api.post('/prescriptions', data);
  },
  update(id, data) {
    return api.put(`/prescriptions/${id}`, data);
  },
  remove(id) {
    return api.delete(`/prescriptions/${id}`);
  },
  submit(id) {
    return api.post(`/prescriptions/${id}/submit`);
  },
};

export default prescriptionService;