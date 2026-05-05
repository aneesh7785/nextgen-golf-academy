import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // ── EMAIL INTEGRATION ──────────────────────────────────────────────────
    // Option 1: Resend (recommended)
    //
    // import { Resend } from 'resend';
    // const resend = new Resend(process.env.RESEND_API_KEY);
    // await resend.emails.send({
    //   from: 'no-reply@yourdomain.com',
    //   to: 'aneesh@youremail.com',
    //   subject: `New Contact Message from ${name}`,
    //   html: `
    //     <h2>New Contact Message</h2>
    //     <p><strong>From:</strong> ${name} (${email})</p>
    //     <p><strong>Message:</strong></p>
    //     <p>${message}</p>
    //   `,
    // });

    console.log('📬 New contact message:', { name, email, message });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Contact API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
