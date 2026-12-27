import api from './api.js';

const pharmacistService = {
  getWaiting(search) {
    return api.get(`/pharmacists/prescriptions?search=${encodeURIComponent(search)}`);
  },
  getById(id) {
    return api.get(`/pharmacists/prescriptions/${id}`);
  },
  approve(id) {
    return api.post(`/pharmacists/prescriptions/${id}/approve`);
  },
  fill(id) {
    return api.post(`/pharmacists/prescriptions/${id}/fill`);
  },
};

export default pharmacistService;
