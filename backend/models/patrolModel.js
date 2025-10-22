import { executeQuery } from "../config/database.js";

// Get all patrol records
export const getAllPatrols = async () => {
  const query = "SELECT * FROM patrols ORDER BY created_at DESC";
  return await executeQuery(query);
};

// Get patrol by ID
export const getPatrolById = async (id) => {
  const query = "SELECT * FROM patrols WHERE id = ?";
  const results = await executeQuery(query, [id]);
  return results[0];
};

// Create new patrol record
export const createPatrol = async (patrolData) => {
  const { name, location, status, notes } = patrolData;
  const query = `
    INSERT INTO patrols (name, location, status, notes, created_at) 
    VALUES (?, ?, ?, ?, NOW())
  `;
  const result = await executeQuery(query, [name, location, status, notes]);
  return result.insertId;
};

// Update patrol record
export const updatePatrol = async (id, patrolData) => {
  const { name, location, status, notes } = patrolData;
  const query = `
    UPDATE patrols 
    SET name = ?, location = ?, status = ?, notes = ?, updated_at = NOW()
    WHERE id = ?
  `;
  const result = await executeQuery(query, [name, location, status, notes, id]);
  return result.affectedRows;
};

// Delete patrol record
export const deletePatrol = async (id) => {
  const query = "DELETE FROM patrols WHERE id = ?";
  const result = await executeQuery(query, [id]);
  return result.affectedRows;
};
