import aiosmtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from app.config import settings


async def send_email(to_email: str, subject: str, html_body: str):
    """Send email via SMTP."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            start_tls=True,
        )
        return True
    except Exception as e:
        print(f"❌ Email send failed: {e}")
        return False


async def send_candidate_credentials(email: str, full_name: str, password: str):
    """Send login credentials to new candidate."""
    subject = f"Your Interview Portal Access — {settings.APP_NAME}"
    html = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 12px; padding: 32px; text-align: center; margin-bottom: 32px;">
            <h1 style="color: white; margin: 0; font-size: 24px;">🎯 Interview Portal</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0;">Your interview invitation</p>
        </div>
        <h2 style="color: #1e293b;">Hello, {full_name}!</h2>
        <p style="color: #475569; line-height: 1.6;">
            You have been invited to participate in an interview. Please use the credentials below to access your interview:
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; margin: 24px 0;">
            <p style="margin: 0 0 8px;"><strong style="color: #64748b;">Login URL:</strong> <a href="{settings.FRONTEND_URL}/candidate/login" style="color: #6366f1;">{settings.FRONTEND_URL}/candidate/login</a></p>
            <p style="margin: 0 0 8px;"><strong style="color: #64748b;">Email:</strong> <span style="color: #1e293b;">{email}</span></p>
            <p style="margin: 0;"><strong style="color: #64748b;">Password:</strong> <span style="color: #1e293b; font-family: monospace; background: #e2e8f0; padding: 2px 8px; border-radius: 4px;">{password}</span></p>
        </div>
        <p style="color: #475569; font-size: 14px;">
            ⚠️ Please keep your credentials safe. You can change your password after logging in.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;">
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">
            This is an automated message from {settings.APP_NAME}. Do not reply to this email.
        </p>
    </div>
    """
    await send_email(email, subject, html)


async def send_interview_complete_notification(admin_email: str, candidate_name: str, score: float, job_role: str):
    """Notify admin when interview is complete."""
    subject = f"Interview Completed — {candidate_name} | Score: {score:.1f}/10"
    html = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #1e293b;">✅ Interview Completed</h2>
        <p style="color: #475569;">A candidate has completed their interview session:</p>
        <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin: 16px 0;">
            <p><strong>Candidate:</strong> {candidate_name}</p>
            <p><strong>Role:</strong> {job_role}</p>
            <p><strong>Overall Score:</strong> <span style="color: #6366f1; font-size: 18px; font-weight: bold;">{score:.1f}/10</span></p>
        </div>
        <p style="color: #475569;">Visit your <a href="{settings.FRONTEND_URL}/admin/reports" style="color: #6366f1;">Admin Dashboard</a> to view the full report.</p>
    </div>
    """
    await send_email(admin_email, subject, html)
