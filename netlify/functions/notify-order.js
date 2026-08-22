/**
 * Netlify Function — HTTP-эндпоинт для отправки уведомления в Telegram.
 * Вызывается из app.js после создания заказа (POST /api/notify-order).
 */
const { sendOrderNotification } = require("./telegramBot");

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod === "GET") {
    const hasToken = Boolean(process.env.TELEGRAM_BOT_TOKEN);
    const hasChat = Boolean(
      process.env.TELEGRAM_ADMIN_GROUP_CHAT_ID || process.env.TELEGRAM_CHAT_ID
    );
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: hasToken && hasChat,
        telegramConfigured: hasToken && hasChat,
        hasToken,
        hasChatId: hasChat,
        hint: hasToken && hasChat
          ? "Telegram настроен. POST с данными заказа отправит сообщение."
          : "Добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_ADMIN_GROUP_CHAT_ID в Netlify → Environment variables → redeploy",
      }),
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ ok: false, error: "Method not allowed" }),
    };
  }

  let order;
  try {
    order = JSON.parse(event.body || "{}");
  } catch {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: "Некорректный JSON" }),
    };
  }

  if (!order.id || !order.customerPhone) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: "Недостаточно данных заказа" }),
    };
  }

  try {
    await sendOrderNotification(order);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true }),
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({
        ok: false,
        error: err.message || "Ошибка отправки в Telegram",
      }),
    };
  }
};
