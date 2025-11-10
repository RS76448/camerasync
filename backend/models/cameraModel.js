import { executeQuery } from "../config/database.js";

// Get all cameras for a specific patrol
export const getCamerasByPatrolId = async (patrolId) => {
  const query =
    "SELECT * FROM cameras WHERE patrol_id = ? ORDER BY created_at DESC";
  return executeQuery(query, [patrolId]);
};

// Get all cameras
export const getAllCameras = async () => {
  const query = "SELECT * FROM cameras ORDER BY created_at DESC";
  return executeQuery(query);
};

// Get camera by ID
export const getCameraById = async (id) => {
  const query = "SELECT * FROM cameras WHERE id = ?";
  const results = await executeQuery(query, [id]);
  return results[0];
};

// Create new camera
export const createCamera = async (cameraData) => {
  const {
    patrol_id,
    name,
    ip,
    port,
    external_link,
    account,
    password,
    camera_type,
    live_stream,
    is_360_stream,
  } = cameraData;

  const query = `
  INSERT INTO cameras (
    patrol_id, name, ip, port, external_link, account, password, 
    camera_type, live_stream, is_360_stream, created_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
`;

  const result = await executeQuery(query, [
    patrol_id,
    name,
    ip,
    port,
    external_link,
    account,
    password,
    camera_type,
    live_stream,
    is_360_stream,
  ]);

  return result.insertId;
};

// Update camera
export const updateCamera = async (id, cameraData) => {
  const {
    name,
    ip,
    port,
    external_link,
    account,
    password,
    camera_type,
    live_stream,
    position_x,
    position_y,
    is_360_stream,
  } = cameraData;

  // Build dynamic query based on provided fields
  let query = "UPDATE cameras SET ";
  const fields = [];
  const values = [];

  if (name !== undefined) {
    fields.push("name = ?");
    values.push(name);
  }
  if (ip !== undefined) {
    fields.push("ip = ?");
    values.push(ip);
  }
  if (port !== undefined) {
    fields.push("port = ?");
    values.push(port);
  }
  if (external_link !== undefined) {
    fields.push("external_link = ?");
    values.push(external_link);
  }
  if (account !== undefined) {
    fields.push("account = ?");
    values.push(account);
  }
  if (password !== undefined) {
    fields.push("password = ?");
    values.push(password);
  }
  if (camera_type !== undefined) {
    fields.push("camera_type = ?");
    values.push(camera_type);
  }
  if (live_stream !== undefined) {
    fields.push("live_stream = ?");
    values.push(live_stream);
  }
  if (is_360_stream !== undefined) {
    fields.push("is_360_stream = ?");
    values.push(is_360_stream);
  }
  if (position_x !== undefined) {
    fields.push("position_x = ?");
    values.push(position_x);
  }
  if (position_y !== undefined) {
    fields.push("position_y = ?");
    values.push(position_y);
  }

  fields.push("updated_at = NOW()");
  query += fields.join(", ") + " WHERE id = ?";
  values.push(id);

  const result = await executeQuery(query, values);
  return result.affectedRows;
};

// Delete camera
export const deleteCamera = async (id) => {
  const query = "DELETE FROM cameras WHERE id = ?";
  const result = await executeQuery(query, [id]);
  return result.affectedRows;
};
