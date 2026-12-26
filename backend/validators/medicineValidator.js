import {httpError} from '../utils/httpError.js';

export function validateMedicineInput({ name, unit, stockQuantity }){
    if(typeof name !== 'string' || name.trim() === ''|| name.trim().length > 150){
        throw httpError(400, 'Medicine name must be between 1 and 150 characters.');
    }
    if(typeof unit !=='string' || unit.trim() === '' || unit.trim().length > 30){
        throw httpError(400, 'Unit must be between 1 and 30 characters.');
    }
    if(!Number.isInteger(stockQuantity) ||stockQuantity < 0 || stockQuantity > 1000000){
        throw httpError(400, 'Stock quantity must be an integer between 0 and 1,000,000.');
    }
}