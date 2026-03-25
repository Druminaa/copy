from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from io import BytesIO
from datetime import datetime


def generate_report_pdf(report: dict, candidate: dict, session: dict) -> bytes:
    """Generate a professional PDF report for a candidate interview."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )

    styles = getSampleStyleSheet()
    INDIGO = colors.HexColor("#6366f1")
    DARK = colors.HexColor("#1e293b")
    MUTED = colors.HexColor("#64748b")
    GREEN = colors.HexColor("#22c55e")
    RED = colors.HexColor("#ef4444")
    story = []

    # ── Header ──────────────────────────────────────────────────────────────
    title_style = ParagraphStyle("Title", parent=styles["Title"], textColor=INDIGO, fontSize=22, spaceAfter=4)
    sub_style = ParagraphStyle("Sub", parent=styles["Normal"], textColor=MUTED, fontSize=11, spaceAfter=16)
    story.append(Paragraph("🎯 Interview Assessment Report", title_style))
    story.append(Paragraph(f"{report.get('app_name', 'Interviews Portal')}", sub_style))
    story.append(HRFlowable(width="100%", thickness=1, color=INDIGO, spaceAfter=16))

    # ── Candidate Info ───────────────────────────────────────────────────────
    label = ParagraphStyle("Label", parent=styles["Normal"], textColor=MUTED, fontSize=9, spaceAfter=2)
    value = ParagraphStyle("Value", parent=styles["Normal"], textColor=DARK, fontSize=11, spaceAfter=10, fontName="Helvetica-Bold")
    story.append(Paragraph("CANDIDATE INFORMATION", label))
    info_data = [
        ["Name", candidate.get("full_name", "N/A"), "Role", report.get("job_role", "N/A")],
        ["Email", candidate.get("email", "N/A"), "Date", report.get("generated_at", datetime.utcnow().strftime("%Y-%m-%d"))],
        ["Status", session.get("status", "completed").upper(), "Duration", f"{report.get('time_taken_minutes', 0):.0f} min"],
    ]
    info_table = Table(info_data, colWidths=[1.2 * inch, 2.6 * inch, 1.2 * inch, 2.0 * inch])
    info_table.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("TEXTCOLOR", (0, 0), (0, -1), MUTED),
        ("TEXTCOLOR", (2, 0), (2, -1), MUTED),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
        ("PADDING", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("ROUNDEDCORNERS", (0, 0), (-1, -1), [4, 4, 4, 4]),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 16))

    # ── Overall Score ────────────────────────────────────────────────────────
    overall = report.get("overall_score", 0)
    score_color = GREEN if overall >= 7 else (INDIGO if overall >= 5 else RED)
    score_style = ParagraphStyle("Score", parent=styles["Normal"], textColor=score_color, fontSize=36, fontName="Helvetica-Bold", alignment=TA_CENTER)
    story.append(Paragraph("OVERALL SCORE", label))
    score_table = Table([[Paragraph(f"{overall:.1f} / 10", score_style)]], colWidths=[7 * inch])
    score_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f1f5f9")),
        ("PADDING", (0, 0), (-1, -1), 12),
        ("ROUNDEDCORNERS", (0, 0), (-1, -1), [8, 8, 8, 8]),
    ]))
    story.append(score_table)
    story.append(Spacer(1, 16))

    # ── Category Scores ──────────────────────────────────────────────────────
    story.append(Paragraph("CATEGORY SCORES", label))
    cat = report.get("category_scores", {})
    cat_data = [["Category", "Score", "Rating"]]
    categories = [
        ("Relevance", cat.get("relevance", 0)),
        ("Technical Accuracy", cat.get("technical_accuracy", 0)),
        ("Communication", cat.get("communication", 0)),
        ("Confidence", cat.get("confidence", 0)),
    ]
    for name, score in categories:
        rating = "Excellent" if score >= 8 else ("Good" if score >= 6 else ("Fair" if score >= 4 else "Needs Work"))
        cat_data.append([name, f"{score:.1f}/10", rating])
    cat_table = Table(cat_data, colWidths=[3.5 * inch, 1.5 * inch, 2 * inch])
    cat_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INDIGO),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("PADDING", (0, 0), (-1, -1), 8),
        ("ALIGN", (1, 0), (2, -1), "CENTER"),
    ]))
    story.append(cat_table)
    story.append(Spacer(1, 16))

    # ── Strengths & Weaknesses ───────────────────────────────────────────────
    bullet = ParagraphStyle("Bullet", parent=styles["Normal"], textColor=DARK, fontSize=10, leftIndent=16, spaceAfter=4)
    sw_data = [
        [Paragraph("<b>✅ Strengths</b>", ParagraphStyle("H", parent=styles["Normal"], textColor=GREEN, fontSize=11, fontName="Helvetica-Bold")),
         Paragraph("<b>⚠️ Areas for Improvement</b>", ParagraphStyle("H", parent=styles["Normal"], textColor=RED, fontSize=11, fontName="Helvetica-Bold"))],
        [
            "\n".join([f"• {s}" for s in report.get("strengths", [])]),
            "\n".join([f"• {w}" for w in report.get("weaknesses", [])])
        ]
    ]
    sw_table = Table(sw_data, colWidths=[3.5 * inch, 3.5 * inch])
    sw_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 1), (0, 1), colors.HexColor("#f0fdf4")),
        ("BACKGROUND", (1, 1), (1, 1), colors.HexColor("#fef2f2")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("PADDING", (0, 0), (-1, -1), 10),
        ("FONTSIZE", (0, 1), (-1, 1), 10),
    ]))
    story.append(sw_table)
    story.append(Spacer(1, 16))

    # ── AI Summary ───────────────────────────────────────────────────────────
    story.append(Paragraph("AI ASSESSMENT SUMMARY", label))
    summary_style = ParagraphStyle("Summary", parent=styles["Normal"], textColor=DARK, fontSize=10, leading=16, spaceAfter=8)
    summary_box = Table([[Paragraph(report.get("ai_summary", ""), summary_style)]], colWidths=[7 * inch])
    summary_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#eff6ff")),
        ("LEFTPADDING", (0, 0), (-1, -1), 16),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16),
        ("TOPPADDING", (0, 0), (-1, -1), 12),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
        ("LINEBEFORE", (0, 0), (0, -1), 3, INDIGO),
    ]))
    story.append(summary_box)
    story.append(Spacer(1, 8))

    # ── Cheating Flags ───────────────────────────────────────────────────────
    flags = report.get("cheating_flags", [])
    if flags or report.get("tab_switches", 0) > 0:
        story.append(Paragraph("INTEGRITY FLAGS", label))
        flag_text = f"Tab switches: {report.get('tab_switches', 0)} | Events: {', '.join(flags) if flags else 'None'}"
        flag_box = Table([[Paragraph(f"⚠️ {flag_text}", ParagraphStyle("F", parent=styles["Normal"], textColor=RED, fontSize=10))]], colWidths=[7 * inch])
        flag_box.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fef2f2")),
            ("PADDING", (0, 0), (-1, -1), 10),
            ("LINEBEFORE", (0, 0), (0, -1), 3, RED),
        ]))
        story.append(flag_box)

    # ── Footer ───────────────────────────────────────────────────────────────
    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e2e8f0")))
    footer_style = ParagraphStyle("Footer", parent=styles["Normal"], textColor=MUTED, fontSize=8, alignment=TA_CENTER, spaceBefore=8)
    story.append(Paragraph(f"Generated by Interviews Portal • {datetime.utcnow().strftime('%B %d, %Y')}", footer_style))

    doc.build(story)
    return buffer.getvalue()
