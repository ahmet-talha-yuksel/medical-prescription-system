import pool from '../db.js';
import {httpError} from '../utils/httpError.js';

//screen submit and approved prescriptions oldest first

export async function getWaitingPrescriptions(search = '') {
    const [rows] = await pool.execute(
        `SELECT id, patient_reference, status , created_at 
        FROM prescriptions
        WHERE status IN ('pending','approved') AND patient_reference LIKE ?
        ORDER BY created_at, id`,
        [`%${search.trim()}%`]
    );
    return rows;
}

//one prescription with the current stock of each medicine

export async function getPrescriptionForPharmacist(id){
    const [rows] = await pool.execute(
        `SELECT id, patient_reference, status, created_at
        FROM prescriptions
        WHERE id = ? AND status <> 'draft'`,
        [id]
    );
    if(rows.length === 0) throw httpError(404, 'Prescription not found.');
    
    const [items] = await pool.execute(
        `SELECT pi.medicine_id, m.name, m.unit, m.stock_quantity, pi.dosage, pi.quantity, pi.instructions
        FROM prescription_items pi
        JOIN medicines m ON m.id = pi.medicine_id
        WHERE pi.prescription_id = ?`,
        [id]
    );
    return{ ...rows[0], items};
}

//pending to approved
export async function approvePrescription(id){
    const [result] = await pool.execute(
        "UPDATE prescriptions SET status = 'approved' WHERE id = ? AND status = 'pending'",
        [id]
    );
    if(result.affectedRows === 0) throw httpError(409, 'Only pending prescriptions can be approved.');
    return {id, status: 'approved'};
}

//approved to filled.Stock movements and status change togerher or not at all
export async function fillPrescription(UserId, id){
    const connection = await pool.getConnection();
    try{
        await connection.beginTransaction();
        const [rows] = await connection.execute(
            'SELECT status FROM prescriptions WHERE id = ? FOR UPDATE',
            [id]
        );
        if(rows.length === 0) throw httpError(404, 'Prescription not found.');
        if(rows[0].status !== 'approved') throw httpError(409, 'Only approved prescriptions can be filled.');

        const [items] = await connection.execute(
            `SELECT m.id, m.name, m.unit, m.stock_quantity, pi.quantity
            FROM  prescription_items pi
            JOIN medicines m ON m.id = pi.medicine_id
            WHERE pi.prescription_id = ?
            ORDER BY m.id
            FOR UPDATE`,
            [id]
        );

        const missing = items.filter((item) => item.stock_quantity < item.quantity);
        if (missing.length > 0) {
            const details = missing.map((item) => `${item.name}: ${item.quantity - item.stock_quantity} ${item.unit} missing`)
            .join(', ');
            throw httpError(409, `Not enough stock. ${details}`);
        }

        //Decrease stock and recod each movment
        for(const item of items){
            await connection.execute(
                'UPDATE medicines SET stock_quantity = stock_quantity - ? WHERE id = ?',
                [item.quantity, item.id]
            );
            await connection.execute(
                'INSERT INTO stock_movements (medicine_id, prescription_id, user_id, change_amount, reason) VALUES (?, ?, ?, ?, "fulfillment")',
                [item.id, id, UserId, -item.quantity]
            );
        }
        //Close the prescription
        await connection.execute(
            "UPDATE prescriptions SET status = 'filled' WHERE id = ?",
            [id]
        );
        await connection.commit();
        return {id, status: 'filled'};
    } catch (error) {
        await connection.rollback();
        throw error;
    }finally{
        connection.release();
    }
}

