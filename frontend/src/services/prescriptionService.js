import api from './api.js';

const prescriptionService = {
  getAll() {
    return api.get('/prescriptions');
  },
};

export default prescriptionService;