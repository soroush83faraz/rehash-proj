const nodemailer = require("nodemailer");
const Kavenegar = require("kavenegar");
const logger = require("../config/logger");

// ---------------------------
// Email
// ---------------------------
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  // Force IPv4 — some hosts resolve smtp.gmail.com to IPv6 but have no IPv6
  // route (ENETUNREACH), which breaks OTP email delivery.
  family: 4,
  // Bound the SMTP handshake/transfer so a hung mail server can't stall the
  // HTTP request that triggered the send.
  connectionTimeout: 10000, // ms to establish the TCP connection
  greetingTimeout: 10000,   // ms to wait for the SMTP greeting
  socketTimeout: 20000,     // ms of socket inactivity
});

function sendEmail({ to, subject, text, html }) {
  return transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });
}

async function sendOtpEmail(to, code) {
  const subject = "Your Verification Code";
  const text = `Your verification code is: ${code}`;
  const html = `
    <div style="font-family: Arial; font-size: 16px;">
      <p>Your verification code is:</p>
      <h2>${code}</h2>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
}

// ---------------------------
// SMS (Kavenegar)
// ---------------------------
function getKavenegarClient() {
  const apiKey = process.env.KAVENEGAR_API_KEY;

  if (!apiKey) {
    throw {
      status: 500,
      code: "KAVENEGAR_NOT_CONFIGURED",
      message: "KAVENEGAR_API_KEY تنظیم نشده است",
      details: {
        provider: "kavenegar",
        hint: "در فایل .env مقدار KAVENEGAR_API_KEY را تنظیم کنید",
      },
    };
  }

  return Kavenegar.KavenegarApi({ apikey: apiKey });
}

/**
 * Normalizes Kavenegar callback payloads into { apiStatus, apiMessage, entries }
 * Kavenegar REST responses usually include: { return: { status, message }, entries: [...] }
 * If status is 200 => method executed successfully; otherwise it's an API-level error.
 */
function normalizeKavenegarResponse(response, statusArg) {
  const apiStatus =
    typeof statusArg === "number"
      ? statusArg
      : response?.return?.status;

  const apiMessage =
    response?.return?.message ||
    (typeof response === "string" ? response : undefined);

  const entries = response?.entries;

  return { apiStatus, apiMessage, entries, raw: response };
}

const SMS_TIMEOUT_MS = 10000;

function sendOtpSms(phoneNumber, code) {
  const api = getKavenegarClient();

  return new Promise((resolve, reject) => {
    // The Kavenegar SDK has no built-in timeout; guard the callback so a hung
    // provider can't leave the HTTP request pending forever.
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject({
        status: 504,
        code: "SMS_TIMEOUT",
        message: "ارسال پیامک با تأخیر مواجه شد؛ لطفاً بعداً تلاش کنید.",
        details: { provider: "kavenegar" },
      });
    }, SMS_TIMEOUT_MS);

    api.Send(
      {
        receptor: phoneNumber,
        message: `کد تایید شما: ${code}`,
        // اگر خط اختصاصی داری، فقط در این صورت sender را فعال کن و مقدار درست بده:
        // sender: process.env.KAVENEGAR_SENDER,
      },
      (response, status) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const apiStatus = status;

        const apiMessage =
          response?.return?.message ||
          response?.message ||
          response?.error ||
          null;

        // اگر 200 نبود یا response null بود، خطا را کامل گزارش کن
        if (apiStatus !== 200) {
          return reject({
            status: 502,
            code: "KAVENEGAR_API_ERROR",
            message: "ارسال پیامک ناموفق بود (Kavenegar API Error)",
            details: {
              provider: "kavenegar",
              apiStatus,
              apiMessage,
              // 412 یعنی مشکل sender
              hint:
                apiStatus === 412
                  ? "کد 412 یعنی sender/خط ارسال‌کننده نامعتبر است یا متعلق به شما نیست. اگر sender ست کرده‌اید حذف کنید یا خط معتبر/ثبت‌شده در پنل قرار دهید؛ برای OTP بهتر است از Verification Template استفاده کنید."
                  : "مشکل می‌تواند از API Key، محدودیت IP، دسترسی متد، گیرنده/فرستنده، یا اعتبار حساب باشد.",
              raw: response ?? null,
            },
          });
        }

        // موفق
        return resolve({
          provider: "kavenegar",
          apiStatus,
          apiMessage,
          raw: response ?? null,
        });
      }
    );
  });
}


/**
 * This is the missing function your otp.service.js is calling.
 * parsed is output of parseIdentifier(): { type: "email"|"phoneNumber"|..., email, phoneNumber }
 */
async function sendOtpByIdentifier(parsed, code) {
  if (!parsed || parsed.type === "invalid") {
    throw {
      status: 400,
      code: "INVALID_IDENTIFIER_FORMAT",
      message: "فرمت ایمیل یا شماره معتبر نیست",
    };
  }

  // Free local/dev delivery: when a real mail/SMS provider isn't reachable
  // (e.g. the network blocks outbound SMTP), set OTP_DELIVERY=console to print
  // the code to the server log instead of sending it. Refused in production so
  // verification codes are never written to logs there.
  if (process.env.OTP_DELIVERY === "console" && process.env.NODE_ENV !== "production") {
    const target = parsed.email || parsed.phoneNumber;
    logger.warn({ target, code }, "[DEV] OTP delivered to console (OTP_DELIVERY=console) — not emailed/texted");
    return { delivered: "console" };
  }

  if (parsed.type === "email") {
    return sendOtpEmail(parsed.email, code);
  }

  if (parsed.type === "phoneNumber") {
    return sendOtpSms(parsed.phoneNumber, code);
  }

  throw {
    status: 400,
    code: "INVALID_IDENTIFIER_FORMAT",
    message: "فرمت ایمیل یا شماره معتبر نیست",
  };
}

module.exports = {
  sendEmail,
  sendOtpEmail,
  sendOtpSms,
  sendOtpByIdentifier,
};
