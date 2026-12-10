"""Convertit RAPPORT_FINAL.md en RAPPORT_FINAL.docx (page de garde, sommaire, figures).

    pip install python-docx
    python docs/rapport/generer_docx.py

Dans Word, faire un clic droit sur le sommaire puis « Mettre à jour les champs »
pour afficher les numéros de page.
"""
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ICI = Path(__file__).resolve().parent
SOURCE, SORTIE = ICI / "RAPPORT_FINAL.md", ICI / "RAPPORT_FINAL.docx"
ORANGE, NOIR, GRIS = RGBColor(0xE0, 0x5A, 0x00), RGBColor(0x22, 0x22, 0x22), RGBColor(0x66, 0x66, 0x66)
CAPTURES = [
    ("captures/c1_accueil.jpg", "Figure A1 : écran d'accueil"),
    ("captures/c2_ia_score.jpg", "Figure A2 : écran Intelligence financière (score et prévision)"),
    ("captures/c3_depenses_inhabituelles.png", "Figure A3 : section « Dépenses inhabituelles » (mode sombre)"),
]

texte = SOURCE.read_text(encoding="utf-8")
entete, corps = re.match(r"---\n(.*?)\n---\n(.*)", texte, re.S).groups()
meta = dict(l.split(": ", 1) for l in entete.splitlines())

doc = Document()
sec = doc.sections[0]
sec.page_height, sec.page_width = Cm(29.7), Cm(21)
for cote in ("left_margin", "right_margin"):
    setattr(sec, cote, Cm(2.5))
sec.top_margin = sec.bottom_margin = Cm(2.3)

styles = doc.styles
styles["Normal"].font.name = "Calibri"
styles["Normal"].font.size = Pt(11.5)
styles["Normal"].paragraph_format.space_after = Pt(6)
styles["Normal"].paragraph_format.line_spacing = 1.2
for nom, taille, couleur in [("Heading 1", 20, ORANGE), ("Heading 2", 14.5, NOIR), ("Heading 3", 12.5, NOIR)]:
    s = styles[nom]
    s.font.name, s.font.size, s.font.color.rgb, s.font.bold = "Calibri", Pt(taille), couleur, True
    s.paragraph_format.space_before = Pt(18 if nom == "Heading 1" else 12)
    s.paragraph_format.space_after = Pt(8)


def runs(p, ligne):
    """Ajoute le texte avec **gras**, *italique* et `code`."""
    for morceau in re.split(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)", ligne):
        if not morceau:
            continue
        if morceau.startswith("**"):
            p.add_run(morceau[2:-2]).bold = True
        elif morceau.startswith("`"):
            r = p.add_run(morceau[1:-1])
            r.font.name, r.font.size = "Consolas", Pt(10)
        elif morceau.startswith("*") and len(morceau) > 2:
            p.add_run(morceau[1:-1]).italic = True
        else:
            p.add_run(morceau)


def champ(p, instruction):
    r = p.add_run()
    for type_, val in (("begin", None), (None, instruction), ("separate", None), ("end", None)):
        if type_:
            el = OxmlElement("w:fldChar"); el.set(qn("w:fldCharType"), type_)
        else:
            el = OxmlElement("w:instrText"); el.set(qn("xml:space"), "preserve"); el.text = val
        r._r.append(el)


def ombrer(cellule, couleur):
    tc = cellule._tc.get_or_add_tcPr()
    sh = OxmlElement("w:shd"); sh.set(qn("w:val"), "clear"); sh.set(qn("w:fill"), couleur)
    tc.append(sh)


def figure(chemin, legende, largeur=15.5):
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(chemin), width=Cm(largeur))
    c = doc.add_paragraph(); c.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = c.add_run(legende); r.italic, r.font.size, r.font.color.rgb = True, Pt(10), GRIS


# ── Page de garde ──
for _ in range(3):
    doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(meta["etablissement"]); r.font.size, r.font.color.rgb = Pt(13), GRIS
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(meta["module"]); r.font.size, r.bold = Pt(14), True
for _ in range(4):
    doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(meta["titre"]); r.font.size, r.bold, r.font.color.rgb = Pt(34), True, ORANGE
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(meta["sous_titre"]); r.font.size, r.font.color.rgb = Pt(15), NOIR
for _ in range(7):
    doc.add_paragraph()
t = doc.add_table(rows=2, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
for i, (a, b) in enumerate([("Réalisé par :", meta["auteur"]), ("Encadré par :", meta["encadrant"])]):
    t.cell(i, 0).text, t.cell(i, 1).text = a, b
    t.cell(i, 1).paragraphs[0].runs[0].bold = True
for _ in range(4):
    doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(meta["annee"]); r.font.color.rgb = GRIS
doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

# ── Corps ──
lignes = corps.splitlines()
i, premier_titre = 0, True
while i < len(lignes):
    ligne = lignes[i]
    if ligne.startswith("# "):
        if not premier_titre:
            doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
        premier_titre = False
        doc.add_heading(ligne[2:].strip(), level=1)
    elif ligne.startswith("## "):
        doc.add_heading(ligne[3:].strip(), level=2)
    elif ligne.startswith("### "):
        doc.add_heading(ligne[4:].strip(), level=3)
    elif ligne.strip() == "[[TOC]]":
        champ(doc.add_paragraph(), 'TOC \\o "1-2" \\h \\z \\u')
        n = doc.add_paragraph()
        r = n.add_run("(Clic droit puis « Mettre à jour les champs » pour afficher le sommaire.)")
        r.italic, r.font.size, r.font.color.rgb = True, Pt(9), GRIS
    elif ligne.strip() == "[[CAPTURES]]":
        for chemin, legende in CAPTURES:
            figure(ICI / chemin, legende, largeur=9 if chemin.endswith("jpg") else 15)
    elif m := re.match(r"!\[(.*)\]\((.*)\)", ligne):
        figure((ICI / m.group(2)).resolve(), m.group(1), largeur=9.5 if "m3_" in m.group(2) else 15.5)
    elif ligne.startswith("```"):
        bloc = []
        i += 1
        while not lignes[i].startswith("```"):
            bloc.append(lignes[i]); i += 1
        t = doc.add_table(rows=1, cols=1); c = t.cell(0, 0); ombrer(c, "F4F2EF")
        c.paragraphs[0].paragraph_format.space_after = Pt(0)
        for k, b in enumerate(bloc):
            p = c.paragraphs[0] if k == 0 else c.add_paragraph()
            p.paragraph_format.space_after, p.paragraph_format.line_spacing = Pt(0), 1.0
            r = p.add_run(b); r.font.name, r.font.size = "Consolas", Pt(9)
        doc.add_paragraph()
    elif ligne.startswith("|"):
        rangs = []
        while i < len(lignes) and lignes[i].startswith("|"):
            if not re.match(r"^\|[\s\-|:]+\|$", lignes[i]):
                rangs.append([c.strip() for c in lignes[i].strip("|").split("|")])
            i += 1
        i -= 1
        t = doc.add_table(rows=len(rangs), cols=len(rangs[0])); t.style = "Table Grid"
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        for a, rang in enumerate(rangs):
            for b, val in enumerate(rang):
                cel = t.cell(a, b); cel.text = ""
                p = cel.paragraphs[0]; p.paragraph_format.space_after = Pt(0)
                runs(p, val)
                for r in p.runs:
                    r.font.size = Pt(10)
                    if a == 0:
                        r.bold, r.font.color.rgb = True, RGBColor(0xFF, 0xFF, 0xFF)
                if a == 0:
                    ombrer(cel, "E05A00")
        doc.add_paragraph()
    elif m := re.match(r"^(\d+)\. (.*)", ligne):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent, p.paragraph_format.first_line_indent = Cm(1), Cm(-0.6)
        runs(p, f"{m.group(1)}. {m.group(2)}")
    elif ligne.startswith("- "):
        runs(doc.add_paragraph(style="List Bullet"), ligne[2:])
    elif ligne.strip():
        p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        runs(p, ligne)
    i += 1

# Numéros de page en pied de page
pied = sec.footer.paragraphs[0]; pied.alignment = WD_ALIGN_PARAGRAPH.CENTER
champ(pied, "PAGE")
sec.different_first_page_header_footer = True

doc.save(SORTIE)
print("écrit :", SORTIE)
