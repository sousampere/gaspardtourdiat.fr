import mysql from 'mysql2/promise'
import { env } from './env.js'

export const pool = mysql.createPool({
  ...env.db,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: true,
})

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params)
  return rows
}

/** Runs an INSERT/UPDATE/DELETE and returns the raw result (insertId, affectedRows…). */
export async function execute(sql, params = []) {
  const [result] = await pool.execute(sql, params)
  return result
}

export async function withTransaction(fn) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}
