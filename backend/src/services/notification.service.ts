import { pool } from "../config/db";
export async function enqueueConfirmationNotifications(bookingId: string) {
  const { rows } = await pool.query(
    `SELECT b.id, b.booking_ref, b.total_amount, c.user_id, c.email_opt_in, c.whatsapp_opt_in, c.phone_verified, u.email, u.phone
     FROM bookings b JOIN customers c ON c.id = b.customer_id JOIN users u ON u.id = c.user_id WHERE b.id = $1`, [bookingId]
  );
  const b = rows[0];
  if (!b) return;
  const payload = JSON.stringify({ bookingRef: b.booking_ref, totalAmount: b.total_amount, email: b.email, phone: b.phone });
  if (b.email_opt_in) {
    await pool.query(`INSERT INTO notifications (user_id, idempotency_key, channel, template_name, delivery_status, payload) VALUES ($1,$2,'EMAIL','booking_payment_confirmed','QUEUED',$3) ON CONFLICT (idempotency_key) DO NOTHING`, [b.user_id, `confirm_email:${b.id}`, payload]);
  }
  if (b.whatsapp_opt_in && b.phone_verified) {
    await pool.query(`INSERT INTO notifications (user_id, idempotency_key, channel, template_name, delivery_status, payload) VALUES ($1,$2,'WHATSAPP','wa_booking_confirmed_v1','QUEUED',$3) ON CONFLICT (idempotency_key) DO NOTHING`, [b.user_id, `confirm_wa:${b.id}`, payload]);
  }
}
