import { executeQuery } from "../config/database.js";

// Get lines data for a specific patrol
export const getPatrolLines = async (patrolId) => {
  const query = "SELECT * FROM patrol_lines WHERE patrol_id = ?";
  const results = await executeQuery(query, [patrolId]);
  return results[0];
};

// Save or update lines data for a patrol
export const savePatrolLines = async (patrolId, linesData) => {
  // First, try to update existing record
  const updateQuery = `
    UPDATE patrol_lines 
    SET lines_data = ?, updated_at = NOW() 
    WHERE patrol_id = ?
  `;

  const updateResult = await executeQuery(updateQuery, [
    JSON.stringify(linesData),
    patrolId,
  ]);

  // If no rows were updated, insert a new record
  if (updateResult.affectedRows === 0) {
    const insertQuery = `
      INSERT INTO patrol_lines (patrol_id, lines_data, created_at) 
      VALUES (?, ?, NOW())
    `;
    const insertResult = await executeQuery(insertQuery, [
      patrolId,
      JSON.stringify(linesData),
    ]);
    return insertResult.insertId;
  }

  return updateResult.affectedRows;
};

// Delete lines data for a patrol
export const deletePatrolLines = async (patrolId) => {
  const query = "DELETE FROM patrol_lines WHERE patrol_id = ?";
  const result = await executeQuery(query, [patrolId]);
  return result.affectedRows;
};

// Get all patrol lines
export const getAllPatrolLines = async () => {
  const query = "SELECT * FROM patrol_lines ORDER BY updated_at DESC";
  return executeQuery(query);
};
