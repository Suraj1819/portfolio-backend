// Mail functionality - Optional
export const sendEmail = async ({ to, subject, text }) => {
  console.log(`📧 Email would be sent to ${to}: ${subject}`);
  return { success: true };
};