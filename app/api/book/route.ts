import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, skillLevel, sessionType, details } = body;

    // Validate required fields
    if (!name || !email || !skillLevel || !sessionType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // ── EMAIL INTEGRATION ──────────────────────────────────────────────────
    // Option 1: Resend (recommended — free 3,000 emails/month)
    //
    // import { Resend } from 'resend';
    // const resend = new Resend(process.env.RESEND_API_KEY);
    // await resend.emails.send({
    //   from: 'no-reply@yourdomain.com',
    //   to: 'aneesh@youremail.com',
    //   subject: `New Booking Request — ${sessionType} from ${name}`,
    //   html: `
    //     <h2>New Booking Request</h2>
    //     <p><strong>Name:</strong> ${name}</p>
    //     <p><strong>Email:</strong> ${email}</p>
    //     <p><strong>Skill Level:</strong> ${skillLevel}</p>
    //     <p><strong>Session:</strong> ${sessionType}</p>
    //     <p><strong>Details:</strong> ${details}</p>
    //   `,
    // });
    //
    // Option 2: Nodemailer with Gmail
    // Option 3: Formspree / EmailJS (no backend needed)
    //
    // For now, log and return success so the form works
    console.log('📅 New booking request:', { name, email, skillLevel, sessionType, details });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Booking API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
