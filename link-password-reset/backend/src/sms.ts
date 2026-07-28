export async function sendResetLinkSms(phoneNumber: string, resetLink: string): Promise<void> {
    console.log(`[development SMS] ${phoneNumber}: ${resetLink}`);
}
