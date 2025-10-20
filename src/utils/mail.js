import Mailgen from "mailgen";
import nodemailer from "nodemailer";

const sendEmail = async ({ email, subject, mailgenContent }) => {
  const mailGenerator = new Mailgen({
    theme: "default",
    product: {
      name: "Task Manager",
      link: "https://taskmanager.com",
    },
  });






  const emailTextual = mailGenerator.generatePlaintext(mailgenContent);
  const emailHtml = mailGenerator.generate(mailgenContent);

  const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_SMTP_HOST,
    port: process.env.MAILTRAP_SMTP_PORT,
    auth: {
      user: process.env.MAILTRAP_SMTP_USER,
      pass: process.env.MAILTRAP_SMTP_PASS,
    },
  });

  const mail = {
    from: "mail.taskmanager@example.com",
    to: email,
    subject,
    text: emailTextual,
    html: emailHtml,
  };

  try {
    await transporter.sendMail(mail);
  } catch (error) {
    console.error("Email failed:", error.message);
  }
};

const emailVerificationMailgenContent = (username, verificationUrl) => ({
  body: {
    name: username,
    intro: "Welcome to our App! We're excited to have you on board.",
    action: {
      instruction: "To verify your email, please click the button below:",
      button: {
        color: "#22BC66",
        text: "Verify Your Email",
        link: verificationUrl,
      },
    },
    outro:
      "Need help or have questions? Just reply to this email, we'd love to help.",
  },
});

const forgotPasswordMailgenContent = (username, passwordResetUrl) => ({
  body: {
    name: username,
    intro: "We received a request to reset the password of your account.",
    action: {
      instruction: "To reset your password, please click the button below:",
      button: {
        color: "#22BC66",
        text: "Reset Password",
        link: passwordResetUrl,
      },
    },
    outro:
      "Need help or have questions? Just reply to this email, we'd love to help.",
  },
});

export { sendEmail, emailVerificationMailgenContent, forgotPasswordMailgenContent };
