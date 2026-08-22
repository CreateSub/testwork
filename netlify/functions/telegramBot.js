/**
 * Telegram-уведомления через HTTP API (без тяжёлых библиотек — стабильно на Netlify).
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatOrderMessage(orderData) {
  const total = Number(orderData.totalPrice || 0).toLocaleString("ru-RU");
  const product = orderData.productLabel || orderData.product || "—";

  const fulfillment =
    orderData.fulfillment === "delivery"
      ? `🚚 <b>Доставка:</b> ${escapeHtml(orderData.deliveryAddress || "—")}`
      : `🏪 <b>Самовывоз:</b> ${escapeHtml(orderData.pickupLocation || "—")}`;

  const extras =
    Array.isArray(orderData.extras) && orderData.extras.length
      ? `\n➕ <b>Доп. периферия:</b> ${escapeHtml(orderData.extras.join(", "))}`
      : "";

  return (
    `🆕 <b>Новый заказ</b> <code>${escapeHtml(orderData.id)}</code>\n\n` +
    `👤 <b>Клиент:</b> ${escapeHtml(orderData.customerName)}\n` +
    `📱 <b>Телефон:</b> ${escapeHtml(orderData.customerPhone)}\n` +
    `🎮 <b>Приставка:</b> ${escapeHtml(product)}\n` +
    `📅 <b>Аренда:</b> ${escapeHtml(orderData.startDate)} — ${escapeHtml(orderData.endDate)} (${orderData.days} сут.)\n` +
    `💰 <b>Сумма:</b> ${total} ₽\n` +
    `${fulfillment}` +
    `${extras}`
  );
}

async function sendOrderNotification(orderData) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId =
    process.env.TELEGRAM_ADMIN_GROUP_CHAT_ID || process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error(
      "Не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_ADMIN_GROUP_CHAT_ID в Netlify → Environment variables"
    );
  }

  if (!orderData?.id) {
    throw new Error("orderData.id обязателен");
  }

  const text = formatOrderMessage(orderData);
  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  const data = await response.json();

  if (!data.ok) {
    const errText = data.description || `Telegram HTTP ${response.status}`;
    console.error("[Telegram] FAIL:", orderData.id, errText);
    throw new Error(errText);
  }

  console.log("[Telegram] OK, заказ:", orderData.id);
}

module.exports = { sendOrderNotification, formatOrderMessage };
