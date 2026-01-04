const nodemailer = require("nodemailer");
const Kavenegar = require("kavenegar");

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

function sendOtpSms(phoneNumber, code) {
  const api = getKavenegarClient();

  return new Promise((resolve, reject) => {
    api.Send(
      {
        receptor: phoneNumber,
        message: `کد تایید شما: ${code}`,
        // اگر خط اختصاصی داری، فقط در این صورت sender را فعال کن و مقدار درست بده:
        // sender: process.env.KAVENEGAR_SENDER,
      },
      (response, status) => {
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
