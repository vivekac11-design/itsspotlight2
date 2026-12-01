import { Router } from "express";
import crypto from "crypto";
import { withTransaction } from "../config/db";
import { enqueueConfirmationNotifications } from "../services/notification.service";
import { broadcastEvent } from "../services/sse";

const router = Router();
router.post("/webhook/razorpay", async (req, res) => {
  const signature = req.headers["x-razorpay-signature"] as string;
  const eventId = req.headers["x-razorpay-event-id"] as string;
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature || !eventId) return res.status(400).json({ error: "Missing webhook headers" });
  const expected = crypto.createHmac("sha256", secret).update(JSON.stringify(req.body)).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return res.status(401).json({ error: "Invalid signature" });

  const orderId = req.body?.payload?.payment?.entity?.order_id;
  const eventType = req.body?.event;
  try {
    const confirmedBookingId = await withTransaction(async (client) => {
      const pRes = await client.query(`SELECT * FROM payments WHERE provider_order_id = $1 FOR UPDATE`, [orderId]);
      const payment = pRes.rows[0];
      if (!payment) throw { status: 404, message: "Payment order not found" };
      const txCheck = await client.query(`SELECT 1 FROM payment_transactions WHERE provider_event_id = $1`, [eventId]);
      if (txCheck.rows.length) return null;
      await client.query(`INSERT INTO payment_transactions (payment_id, provider_event_id, event_type, signature_verified, raw_payload) VALUES ($1,$2,$3,TRUE,$4)`, [payment.id, eventId, eventType, JSON.stringify(req.body)]);
      if (eventType !== "payment.captured") return null;
      const unapproved = await client.query(`SELECT 1 FROM booking_items bi JOIN creative_uploads cu ON cu.id = bi.creative_upload_id WHERE bi.booking_id = $1 AND cu.status <> 'APPROVED'`, [payment.booking_id]);
      if (unapproved.rows.length) throw { status: 409, message: "Creative not yet approved" };
      await client.query(`UPDATE payments SET status = 'VERIFIED_PAID', updated_at = NOW() WHERE id = $1`, [payment.id]);
      await client.query(`UPDATE bookings SET status = 'CONFIRMED', updated_at = NOW() WHERE id = $1`, [payment.booking_id]);
      await client.query(`UPDATE campaigns SET status = 'SCHEDULED', updated_at = NOW() WHERE booking_id = $1`, [payment.booking_id]);
      return payment.booking_id;
    });
    if (confirmedBookingId) { await enqueueConfirmationNotifications(confirmedBookingId); broadcastEvent("booking_confirmed", { bookingId: confirmedBookingId }); }
    return res.json({ received: true });
  } catch (err: any) { return res.status(err.status || 500).json({ error: err.message }); }
});
export default router;
