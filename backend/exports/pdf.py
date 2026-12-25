"""Complete research-report PDF export helpers with ResearchMate AI branding."""

from __future__ import annotations

import html
import io
import re
import unicodedata
from xml.sax.saxutils import escape

# Brand palette matching the web platform
_NAVY = "#0F1A2B"
_SLATE = "#1F2E44"
_TEAL = "#0F766E"
_TEAL_LIGHT = "#E6F4F2"
_BRASS = "#A68246"
_TEXT = "#1E293B"
_MUTED = "#64748B"
_BORDER = "#CBD5E1"
_SURFACE = "#F8FAFC"


def _pdf_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", str(text))
    return normalized.encode("cp1252", "replace").decode("cp1252")


def _inline_markup(text: str) -> str:
    text = _pdf_text(text)
    links: list[str] = []

    def hold_link(match: re.Match) -> str:
        label = escape(match.group(1))
        url = html.escape(match.group(2), quote=True)
        links.append(f'<link href="{url}" color="{_TEAL}">{label}</link>')
        return f"RM_LINK_{len(links) - 1}_TOKEN"

    text = re.sub(
        r"\[([^\]]+)\]\(\s*<?(https?://[^)\s>]+)>?\s*\)",
        hold_link,
        text,
    )
    text = escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<i>\1</i>", text)
    text = re.sub(r"`([^`]+)`", r'<font name="Courier" color="#0F1A2B">\1</font>', text)
    for index, link in enumerate(links):
        text = text.replace(f"RM_LINK_{index}_TOKEN", link)
    return text


def _table_cells(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def _markdown_flowables(markdown_text: str, styles: dict, usable_width: float) -> list:
    from reportlab.lib import colors
    from reportlab.platypus import HRFlowable, Paragraph, Spacer, Table, TableStyle

    lines = _pdf_text(markdown_text).splitlines()
    flowables = []
    index = 0
    while index < len(lines):
        line = lines[index].strip()
        if not line:
            flowables.append(Spacer(1, 4))
            index += 1
            continue

        if re.fullmatch(r"[-*_]{3,}", line):
            flowables.extend(
                [
                    Spacer(1, 6),
                    HRFlowable(
                        width="100%",
                        thickness=0.6,
                        color=colors.HexColor(_BORDER),
                        spaceAfter=8,
                    ),
                ]
            )
            index += 1
            continue

        if line.startswith("|") and index + 1 < len(lines):
            separator = lines[index + 1].strip()
            if separator.startswith("|") and re.fullmatch(r"[\s|:-]+", separator):
                table_lines = [line]
                index += 2
                while index < len(lines) and lines[index].strip().startswith("|"):
                    table_lines.append(lines[index].strip())
                    index += 1
                data = [
                    [
                        Paragraph(
                            _inline_markup(cell),
                            styles["table_header"] if row_idx == 0 else styles["table"],
                        )
                        for cell in _table_cells(row)
                    ]
                    for row_idx, row in enumerate(table_lines)
                ]
                column_count = max((len(row) for row in data), default=1)
                for row in data:
                    while len(row) < column_count:
                        row.append(Paragraph("", styles["table"]))
                widths = [usable_width / column_count] * column_count
                table = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
                table.setStyle(
                    TableStyle(
                        [
                            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(_NAVY)),
                            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor(_SURFACE)]),
                            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor(_BORDER)),
                            ("VALIGN", (0, 0), (-1, -1), "TOP"),
                            ("LEFTPADDING", (0, 0), (-1, -1), 7),
                            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                            ("TOPPADDING", (0, 0), (-1, -1), 5),
                            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                        ]
                    )
                )
                flowables.extend([table, Spacer(1, 10)])
                continue

        heading = re.match(r"^(#{1,4})\s+(.+)$", line)
        if heading:
            level = min(len(heading.group(1)), 3)
            flowables.append(Paragraph(_inline_markup(heading.group(2)), styles[f"h{level}"]))
        elif re.match(r"^[-*]\s+", line):
            body = re.sub(r"^[-*]\s+", "", line)
            flowables.append(
                Paragraph(
                    f'<font color="{_TEAL}">&bull;</font>&nbsp;&nbsp;{_inline_markup(body)}',
                    styles["bullet"],
                )
            )
        elif re.match(r"^\d+[.)]\s+", line):
            numbered = re.match(r"^(\d+)[.)]\s+(.*)$", line)
            flowables.append(
                Paragraph(
                    f'<b>{numbered.group(1)}.</b>&nbsp;{_inline_markup(numbered.group(2))}',
                    styles["bullet"],
                )
            )
        elif line.startswith(">"):
            flowables.append(Paragraph(_inline_markup(line[1:].strip()), styles["quote"]))
        else:
            flowables.append(Paragraph(_inline_markup(line), styles["body"]))
        index += 1
    return flowables


def _draw_logo_mark(canvas, x: float, y: float, size: float) -> None:
    """Draw the geometric ResearchMate AI prism/lens emblem in vector form."""
    from reportlab.lib import colors

    canvas.saveState()
    cx = x + size / 2
    cy = y + size / 2
    r = size / 2
    canvas.setFillColor(colors.HexColor(_NAVY))
    canvas.roundRect(x, y, size, size, size * 0.22, stroke=0, fill=1)
    # Outer diamond
    canvas.setStrokeColor(colors.HexColor("#2DD4BF"))
    canvas.setLineWidth(1.2)
    path = canvas.beginPath()
    path.moveTo(cx, cy + r * 0.62)
    path.lineTo(cx + r * 0.62, cy)
    path.lineTo(cx, cy - r * 0.62)
    path.lineTo(cx - r * 0.62, cy)
    path.close()
    canvas.drawPath(path, stroke=1, fill=0)
    # Center focal node
    canvas.setFillColor(colors.HexColor(_BRASS))
    canvas.circle(cx, cy, r * 0.19, stroke=0, fill=1)
    canvas.restoreState()


def make_report_pdf(question: str, result: dict) -> bytes:
    """Create a paginated, branded PDF containing the complete report and evidence."""
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_LEFT
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas as pdf_canvas
    from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    page_width, page_height = A4
    left_margin = right_margin = 18 * mm
    usable_width = page_width - left_margin - right_margin

    class NumberedCanvas(pdf_canvas.Canvas):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self._saved_page_states: list[dict] = []

        def showPage(self):
            self._saved_page_states.append(dict(self.__dict__))
            self._startPage()

        def save(self):
            total_pages = len(self._saved_page_states)
            for state in self._saved_page_states:
                self.__dict__.update(state)
                self._draw_chrome(total_pages)
                super().showPage()
            super().save()

        def _draw_chrome(self, total_pages: int):
            self.saveState()
            # Top accent bar on first page, subtle running header on subsequent pages
            if self._pageNumber == 1:
                self.setFillColor(colors.HexColor(_NAVY))
                self.rect(0, page_height - 5 * mm, page_width, 5 * mm, stroke=0, fill=1)
                self.setFillColor(colors.HexColor(_TEAL))
                self.rect(0, page_height - 6.2 * mm, page_width * 0.65, 1.2 * mm, stroke=0, fill=1)
                self.setFillColor(colors.HexColor(_BRASS))
                self.rect(page_width * 0.65, page_height - 6.2 * mm, page_width * 0.35, 1.2 * mm, stroke=0, fill=1)
                _draw_logo_mark(self, left_margin, page_height - 25 * mm, 9 * mm)
                self.setFont("Helvetica-Bold", 11)
                self.setFillColor(colors.HexColor(_NAVY))
                self.drawString(left_margin + 12 * mm, page_height - 20.5 * mm, "ResearchMate AI")
                self.setFont("Helvetica", 7.8)
                self.setFillColor(colors.HexColor(_MUTED))
                self.drawString(
                    left_margin + 12 * mm,
                    page_height - 24 * mm,
                    "Evidence-Driven Research Report",
                )
            else:
                self.setFont("Helvetica-Bold", 7.8)
                self.setFillColor(colors.HexColor(_NAVY))
                self.drawString(left_margin, page_height - 11.5 * mm, "ResearchMate AI")
                self.setFont("Helvetica", 7.8)
                self.setFillColor(colors.HexColor(_MUTED))
                truncated_q = _pdf_text(question)[:72]
                if len(question) > 72:
                    truncated_q += "..."
                self.drawRightString(page_width - right_margin, page_height - 11.5 * mm, truncated_q)
                self.setStrokeColor(colors.HexColor(_BORDER))
                self.setLineWidth(0.5)
                self.line(left_margin, page_height - 13.5 * mm, page_width - right_margin, page_height - 13.5 * mm)

            # Footer
            self.setStrokeColor(colors.HexColor(_BORDER))
            self.setLineWidth(0.5)
            self.line(left_margin, 13.5 * mm, page_width - right_margin, 13.5 * mm)
            self.setFont("Helvetica", 7.5)
            self.setFillColor(colors.HexColor(_MUTED))
            self.drawString(
                left_margin,
                9.2 * mm,
                "ResearchMate AI  |  Verify important claims against linked primary sources",
            )
            self.setFont("Helvetica-Bold", 7.8)
            self.setFillColor(colors.HexColor(_SLATE))
            self.drawRightString(
                page_width - right_margin,
                9.2 * mm,
                f"Page {self._pageNumber} of {total_pages}",
            )
            self.restoreState()

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=right_margin,
        leftMargin=left_margin,
        topMargin=22 * mm,
        bottomMargin=19 * mm,
        title="ResearchMate AI - Research Report",
        author="ResearchMate AI",
    )
    base = getSampleStyleSheet()
    styles = {
        "title": ParagraphStyle(
            "RMTitle",
            parent=base["Title"],
            textColor=colors.HexColor(_NAVY),
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=25,
            alignment=TA_LEFT,
            spaceBefore=10,
            spaceAfter=6,
        ),
        "meta": ParagraphStyle(
            "RMMeta",
            parent=base["Normal"],
            textColor=colors.HexColor(_MUTED),
            fontSize=8.5,
            leading=12,
            spaceAfter=6,
        ),
        "h1": ParagraphStyle(
            "RMH1",
            parent=base["Heading1"],
            textColor=colors.HexColor(_NAVY),
            fontName="Helvetica-Bold",
            fontSize=14.5,
            leading=19,
            spaceBefore=14,
            spaceAfter=6,
            keepWithNext=True,
        ),
        "h2": ParagraphStyle(
            "RMH2",
            parent=base["Heading2"],
            textColor=colors.HexColor(_TEAL),
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            spaceBefore=11,
            spaceAfter=4,
            keepWithNext=True,
        ),
        "h3": ParagraphStyle(
            "RMH3",
            parent=base["Heading3"],
            textColor=colors.HexColor(_SLATE),
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=14,
            spaceBefore=8,
            spaceAfter=3,
            keepWithNext=True,
        ),
        "body": ParagraphStyle(
            "RMBody",
            parent=base["BodyText"],
            textColor=colors.HexColor(_TEXT),
            fontName="Helvetica",
            fontSize=9.4,
            leading=14.2,
            spaceAfter=5.5,
        ),
        "bullet": ParagraphStyle(
            "RMBullet",
            parent=base["BodyText"],
            textColor=colors.HexColor(_TEXT),
            fontSize=9.3,
            leading=13.8,
            leftIndent=12,
            firstLineIndent=-4,
            spaceAfter=3.8,
        ),
        "quote": ParagraphStyle(
            "RMQuote",
            parent=base["BodyText"],
            textColor=colors.HexColor(_SLATE),
            fontSize=9.0,
            leading=13,
            leftIndent=10,
            borderColor=colors.HexColor(_TEAL),
            borderWidth=2,
            borderPadding=7,
            backColor=colors.HexColor(_TEAL_LIGHT),
            spaceBefore=4,
            spaceAfter=8,
        ),
        "table_header": ParagraphStyle(
            "RMTableHeader",
            parent=base["BodyText"],
            textColor=colors.white,
            fontName="Helvetica-Bold",
            fontSize=8.0,
            leading=10.5,
        ),
        "table": ParagraphStyle(
            "RMTable",
            parent=base["BodyText"],
            textColor=colors.HexColor(_TEXT),
            fontSize=8.0,
            leading=10.8,
        ),
        "source": ParagraphStyle(
            "RMSource",
            parent=base["BodyText"],
            textColor=colors.HexColor(_NAVY),
            fontSize=9.0,
            leading=12.5,
            spaceAfter=2,
        ),
        "excerpt": ParagraphStyle(
            "RMExcerpt",
            parent=base["BodyText"],
            textColor=colors.HexColor(_MUTED),
            fontSize=8.2,
            leading=11.6,
            leftIndent=8,
            spaceAfter=7,
        ),
    }

    report_title = str(result.get("title") or question).strip()
    depth = str(result.get("depth") or result.get("mode") or "Standard Research")
    generated_at = str(result.get("generated_at") or "")
    sources = result.get("sources") or []
    rounds = result.get("rounds_executed")
    clusters = result.get("clusters") or result.get("topic_breakdown") or []

    meta_items = [f"<b>Mode:</b> {escape(_pdf_text(depth))}"]
    if generated_at:
        meta_items.append(f"<b>Generated:</b> {escape(_pdf_text(generated_at))}")
    meta_items.append(f"<b>Cited Sources:</b> {len(sources)}")
    if rounds:
        meta_items.append(f"<b>Research Rounds:</b> {rounds}")

    story: list = [
        Spacer(1, 10),
        Paragraph(_inline_markup(report_title), styles["title"]),
        Paragraph(
            f"<b>Research Question:</b> {_inline_markup(question)}",
            styles["meta"],
        ),
        Spacer(1, 4),
    ]

    meta_table = Table(
        [[Paragraph("  |  ".join(meta_items), styles["meta"])]],
        colWidths=[usable_width],
    )
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(_SURFACE)),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor(_BORDER)),
                ("LEFTPADDING", (0, 0), (-1, -1), 9),
                ("RIGHTPADDING", (0, 0), (-1, -1), 9),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )
    story.extend([meta_table, Spacer(1, 10)])

    if result.get("note"):
        story.append(
            Paragraph(
                f"<b>Research Note:</b> {_inline_markup(str(result['note']))}",
                styles["quote"],
            )
        )

    # Render full report markdown body
    answer_text = str(result.get("answer") or result.get("answer_markdown") or "")
    story.extend(_markdown_flowables(answer_text, styles, usable_width))

    # Topic breakdown (optional TF-IDF / K-Means clusters)
    if clusters:
        story.extend(
            [
                Spacer(1, 8),
                HRFlowable(width="100%", thickness=0.6, color=colors.HexColor(_BORDER), spaceAfter=6),
                Paragraph("Topic-wise Lexical Grouping (TF-IDF / K-Means)", styles["h1"]),
                Paragraph(
                    "Note: Groups reflect shared word usage across extracted text chunks rather than semantic verification.",
                    styles["meta"],
                ),
            ]
        )
        for cluster in clusters:
            label = str(cluster.get("label") or "Topic")
            keywords = ", ".join(str(k) for k in (cluster.get("keywords") or [])[:8])
            summary = str(cluster.get("summary") or "")
            story.append(Paragraph(f"<b>{escape(_pdf_text(label))}</b>", styles["h3"]))
            if keywords:
                story.append(Paragraph(f"<i>Keywords:</i> {escape(_pdf_text(keywords))}", styles["meta"]))
            if summary:
                story.append(Paragraph(_inline_markup(summary[:500]), styles["body"]))

    # Gaps & limitations
    gaps = result.get("gaps_and_limitations") or []
    if gaps:
        story.extend(
            [
                Spacer(1, 8),
                HRFlowable(width="100%", thickness=0.6, color=colors.HexColor(_BORDER), spaceAfter=6),
                Paragraph("Research Gaps &amp; Limitations", styles["h1"]),
            ]
        )
        for item in gaps:
            story.append(
                Paragraph(
                    f'<font color="{_BRASS}">&bull;</font>&nbsp;&nbsp;{_inline_markup(str(item))}',
                    styles["bullet"],
                )
            )

    # Evidence & References
    if sources:
        story.extend(
            [
                Spacer(1, 10),
                HRFlowable(width="100%", thickness=0.6, color=colors.HexColor(_BORDER), spaceAfter=6),
                Paragraph("Sources &amp; References", styles["h1"]),
            ]
        )
        for idx, source in enumerate(sources, 1):
            raw_id = str(source.get("id", f"S{idx}"))
            try:
                num = int(raw_id.removeprefix("S"))
            except ValueError:
                num = idx
            title = escape(_pdf_text(str(source.get("title") or source.get("url") or "Source")))
            story.append(Paragraph(f"<b>[{num}] {title}</b>", styles["source"]))
            publisher = str(source.get("publisher") or "").strip()
            published = str(source.get("published_date") or "").strip()
            retrieved_as = str(source.get("retrieved_as") or "search snippet")
            details = [
                "Fetched page content" if retrieved_as == "page" else "Search snippet only"
            ]
            if publisher:
                details.append(f"Publisher: {_pdf_text(publisher)}")
            if published:
                details.append(f"Published: {_pdf_text(published)}")
            story.append(Paragraph(_inline_markup(" | ".join(details)), styles["meta"]))
            url = str(source.get("url") or "").strip()
            if url.startswith(("https://", "http://")):
                safe_url = html.escape(url, quote=True)
                story.append(
                    Paragraph(
                        f'<link href="{safe_url}" color="{_TEAL}">{escape(_pdf_text(url))}</link>',
                        styles["source"],
                    )
                )
            excerpt = str(source.get("content") or source.get("snippet") or "").strip()
            if excerpt:
                story.append(Paragraph(_inline_markup(excerpt[:900]), styles["excerpt"]))
            story.append(Spacer(1, 3))

    doc.build(story, canvasmaker=NumberedCanvas)
    return buffer.getvalue()
