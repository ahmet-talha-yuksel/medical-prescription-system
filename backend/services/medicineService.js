import pool from '../db.js';
import {httpError} from '../utils/httpError.js';
import {validateMedicineInput} from '../validators/medicineValidator.js';
// Finds medicines whose name contains the search text (max 20 results).
// The "?" placeholder keeps the query safe from SQL injection.
export async function searchMedicines(search = '') {
  const [rows] = await pool.execute(
    `SELECT id, name, unit, stock_quantity
     FROM medicines
     WHERE name LIKE ?
     ORDER BY name
     LIMIT 20`,
    [`%${search.trim()}%`]
  );
  return rows;
}

export async function getMedicineById(id){
  const [rows] = await pool.execute(
    'SELECT id, name, unit, stock_quantity FROM medicines WHERE id = ?',[id]
  );
  if(rows.length === 0) throw httpError(404, 'Medicine not found.');
  return rows[0];
}

//Saves the medicine with first stock movment
export async function createMedicine(userId, data){
  validateMedicineInput(data);
  const connection = await pool.getConnection();

  try{
    await connection.beginTransaction();

    const [result] = await connection.execute(
      'INSERT INTO medicines (name, unit, stock_quantity) VALUES (?, ?, ?)',
      [data.name.trim(), data.unit.trim(), data.stockQuantity]
    );
    if(data.stockQuantity > 0){
      await connection.execute(
        `INSERT INTO stock_movements (medicine_id, user_id, change_amount, reason) VALUES (?,?,?, 'initial')`,
        [result.insertId, userId, data.stockQuantity]
      );
    }
    await connection.commit();
    return {id: result.insertId};
  }catch(error){
    await connection.rollback();
    if(error.code === 'ER_DUP_ENTRY'){
      throw httpError(400, 'Medicine with this name already exists.');
    }
    throw error;
  }finally{
    connection.release();
  }
}

//Updates if the stock change .and  the difference is recorded too
export async function updateMedicine(userId, id, data){
  validateMedicineInput(data);
  const connection = await pool.getConnection();

  try{
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT stock_quantity FROM medicines WHERE id = ? FOR UPDATE',[id]
    );
    if(rows.length === 0) throw httpError(404, 'Medicine not found.');

    await connection.execute(
      'UPDATE medicines SET name = ?, unit = ?, stock_quantity = ? WHERE id = ?',
      [data.name.trim(), data.unit.trim(), data.stockQuantity, id]
    );
    const difference = data.stockQuantity - rows[0].stock_quantity;
    if(difference !== 0){
      await connection.execute(
        `INSERT INTO stock_movements (medicine_id, user_id, change_amount, reason) VALUES (?,?,?, 'adjustment')`,
        [id, userId, difference]
      );
    }
    await connection.commit();
    return {id};
  }catch(error){
    await connection.rollback();
    if(error.code === 'ER_DUP_ENTRY'){
      throw httpError(400, 'Medicine with this name already exists.');
    }
    throw error;
  }finally{
    connection.release();
  }
}

export async function deleteMedicine(id){
  try{
    const [result] = await pool.execute(
      'DELETE FROM medicines WHERE id = ?',[id]
    );
    if(result.affectedRows === 0) throw httpError(404, 'Medicine not found.');
  }catch(error){
    if(error.code === 'ER_ROW_IS_REFERENCED_2'){
      throw httpError(400, 'This medicine is used in a prescription and cannot be deleted.');
    }
    throw error;
  }    
}



