import { Resend } from "resend";
import {
    RESEND_API_KEY,
    CONTACT_TO_EMAIL,
    CONTACT_FROM_EMAIL,
} from "astro:env/server";

export const prerender = false;

function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);
}

export async function POST({ request, redirect }) {
    const formData = await request.formData();

    if (formData.get("website")) {
        return redirect("/thanks", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        message.length > 2000
    ) {
        return redirect("/error", 303);
    }

    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/error", 303);
    }

    const resend = new Resend(RESEND_API_KEY);
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\r\n|\r|\n/g, "<br>");
    const sender = CONTACT_FROM_EMAIL || "Jory Jey Caro <onboarding@resend.dev>";

    let result;
    try {
        result = await resend.emails.send({
            from: sender,
            to: [CONTACT_TO_EMAIL],
            replyTo: email,
            subject: `New website message from ${name}`,
            text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
            html: `
            <!doctype html>
            <html lang="en">
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1">
                    <title>New website contact message</title>
                </head>
                <body style="margin:0;padding:24px 12px;background-color:#172554;font-family:Arial,Helvetica,sans-serif;color:#172554;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                            <td align="center">
                                <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:3px solid #dc2626;box-shadow:5px 5px 0 #2563eb;">
                                    <tr>
                                        <td style="height:8px;background-color:#facc15;font-size:0;line-height:0;">&nbsp;</td>
                                    </tr>
                                    <tr>
                                        <td style="padding:28px 32px;background-color:#2563eb;border-bottom:4px solid #dc2626;">
                                            <p style="margin:0 0 18px;color:#facc15;font-size:13px;font-weight:bold;letter-spacing:2px;">JORY JEY CARO</p>
                                            <p style="display:inline-block;margin:0 0 12px;padding:6px 10px;background-color:#facc15;color:#172554;font-size:11px;font-weight:bold;letter-spacing:1px;">NEW MESSAGE</p>
                                            <h1 style="margin:0;color:#ffffff;font-size:28px;line-height:1.2;">Someone reached out!</h1>
                                            <p style="margin:10px 0 0;color:#ffffff;font-size:14px;line-height:1.5;">A new message came in through your website contact form.</p>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:28px 32px;">
                                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                                <tr>
                                                    <td style="padding:0 0 8px;color:#2563eb;font-size:11px;font-weight:bold;letter-spacing:1px;">FROM</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding:0 0 18px;color:#172554;font-size:17px;font-weight:bold;">${safeName}</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding:18px 0 8px;color:#2563eb;font-size:11px;font-weight:bold;letter-spacing:1px;">EMAIL</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding:0 0 24px;color:#2563eb;font-size:15px;word-break:break-word;">${safeEmail}</td>
                                                </tr>
                                                <tr>
                                                    <td style="padding:20px;background-color:#eff6ff;border:2px solid #dc2626;color:#172554;font-size:15px;line-height:1.7;word-break:break-word;">${safeMessage}</td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:18px 32px;background-color:#172554;color:#ffffff;font-size:12px;line-height:1.5;">
                                            Reply to this email to respond directly to ${safeEmail}.
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
            </html>
        `,
        });
    } catch (sendError) {
        console.error("Failed to send contact email", sendError);
        return redirect("/error", 303);
    }

    if (result.error) {
        console.error("Resend rejected contact email", result.error);
        return redirect("/error", 303);
    }

    return redirect("/thanks", 303);
}