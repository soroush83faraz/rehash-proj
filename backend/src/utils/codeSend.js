const { Resend } = require("resend");
require("dotenv").config();

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendEmail({ to, code }) {
  try {
    await resend.emails.send({
      to,
      from: "Rehash <onboarding@resend.dev>", // sandbox mode
      subject: "کد تایید شما",
      html: `
        <div style="font-family: sans-serif; text-align: center;">
          <h2>کد تایید</h2>
          <p style="font-size: 22px; font-weight: bold;">${code}</p>
          <p>این کد به مدت ${process.env.VERIFICATION_CODE_EXPIRY_MINUTES} دقیقه معتبر است.</p>
        </div>
      `
    });

    return true;
  } catch (err) {
    console.error("Resend Email Error:", err);

    // In your app this should bubble to error middleware
    throw {
      status: 500,
      code: "EMAIL_SEND_FAILED",
      message: "ارسال کد تایید با مشکل مواجه شد"
    };
  }
}

// Export for use in the app
module.exports = { sendEmail };

// // Optional: allow this file to be run directly for testing
// if (require.main === module) {
//   (async () => {
//     try {
//       await sendEmail({
//         to: "salehshafaghi@gmail.com",
//         code: 1234
//       });
//       console.log("Email sent");
//     } catch (err) {
//       console.error("Test send failed:", err);
//     } finally {
//       process.exit(0);
//     }
//   })();
// }
