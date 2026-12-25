import api from './api.js';

const medicineService = {
  search(term) {
    return api.get(`/medicines?search=${encodeURIComponent(term)}`);
  },
};

export default medicineService;