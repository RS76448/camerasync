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
  const { name, location, floor_image } = patrolData;
  const query = `
    INSERT INTO patrols (name, location, floor_image, created_at) 
    VALUES (?, ?, ?, NOW())
  `;
  const result = await executeQuery(query, [name, location, floor_image]);
  return result.insertId;
};

// Update patrol record
export const updatePatrol = async (id, patrolData) => {
  const { name, location, floor_image } = patrolData;

  // Build dynamic query based on provided fields
  let query = "UPDATE patrols SET ";
  const fields = [];
  const values = [];

  if (name !== undefined) {
    fields.push("name = ?");
    values.push(name);
  }
  if (location !== undefined) {
    fields.push("location = ?");
    values.push(location);
  }
  if (floor_image !== undefined) {
    fields.push("floor_image = ?");
    values.push(floor_image);
  }

  fields.push("updated_at = NOW()");
  query += fields.join(", ") + " WHERE id = ?";
  values.push(id);

  const result = await executeQuery(query, values);
  return result.affectedRows;
};

// Delete patrol record
export const deletePatrol = async (id) => {
  const query = "DELETE FROM patrols WHERE id = ?";
  const result = await executeQuery(query, [id]);
  return result.affectedRows;
};
