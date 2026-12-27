import api from './api.js';

const medicineService = {
  // Sistem genelindeki stok ayarlarını getirir.
  getSettings() {
    return api.get('/medicines/settings');
  },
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
