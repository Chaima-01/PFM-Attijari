"""Construit la version LaTeX du rapport dans docs/rapport/latex/.

    python docs/rapport/generer_latex.py
    cd docs/rapport/latex && pdflatex main.tex && pdflatex main.tex

Le dossier latex/ est autonome (main.tex, page_de_garde.pdf, figures/) :
on peut le zipper et l'importer tel quel dans Overleaf.
"""
import re
import shutil
from pathlib import Path

ICI = Path(__file__).resolve().parent
SOURCE = ICI / "RAPPORT_FINAL.md"
DOSSIER = ICI / "latex"
FIGS = DOSSIER / "figures"
FIGS.mkdir(parents=True, exist_ok=True)

CAPTURES = [
    ("captures/c1_accueil.jpg", "Écran d'accueil", 0.5),
    ("captures/c2_ia_score.jpg", "Écran Intelligence financière : score et prévision", 0.5),
    ("captures/c3_depenses_inhabituelles.png", "Section « Dépenses inhabituelles » (mode sombre)", 0.95),
]
SANS_NUMERO = {"Résumé", "Abstract", "Introduction générale", "Conclusion", "Références", "Annexes"}

texte = SOURCE.read_text(encoding="utf-8")
entete, corps = re.match(r"---\n(.*?)\n---\n(.*)", texte, re.S).groups()
meta = dict(l.split(": ", 1) for l in entete.splitlines())


def echapper(s):
    s = s.replace("\\", r"\textbackslash{}")
    for a, b in [("&", r"\&"), ("%", r"\%"), ("$", r"\$"), ("#", r"\#"), ("_", r"\_"),
                 ("{", r"\{"), ("}", r"\}"), ("~", r"\textasciitilde{}"), ("^", r"\textasciicircum{}")]:
        s = s.replace(a, b)
    return s.replace(r"\textbackslash\{\}", r"\textbackslash{}")


def inline(ligne):
    """Markdown en ligne -> LaTeX (**gras**, *italique*, `code`)."""
    sortie = []
    for m in re.split(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)", ligne):
        if not m:
            continue
        if m.startswith("**"):
            sortie.append(r"\textbf{" + inline(m[2:-2]) + "}")
        elif m.startswith("`") and "/" in m and "|" not in m:
            sortie.append(r"\path|" + m[1:-1] + "|")  # chemin : coupure possible après les /
        elif m.startswith("`"):
            sortie.append(r"\texttt{" + echapper(m[1:-1]) + "}")
        elif m.startswith("*") and len(m) > 2:
            sortie.append(r"\emph{" + inline(m[1:-1]) + "}")
        else:
            t = echapper(m)
            t = re.sub(r"(https?://\S+)", lambda u: r"\url{" + u.group(1).replace(r"\_", "_") + "}", t)
            sortie.append(t.replace("« ", "«~").replace(" »", "~»"))  # guillemets insécables
    return "".join(sortie)


def figure(chemin_source, legende, largeur):
    nom = Path(chemin_source).name
    shutil.copy(chemin_source, FIGS / nom)
    legende = re.sub(r"^Figure \w+ : ", "", legende)
    legende = legende[0].upper() + legende[1:]
    return ("\\begin{figure}[H]\n  \\centering\n"
            f"  \\includegraphics[width={largeur}\\linewidth]{{figures/{nom}}}\n"
            f"  \\caption{{{inline(legende)}}}\n\\end{{figure}}\n")


def tableau(rangs):
    n = len(rangs[0])
    g = r">{\raggedright\arraybackslash}"
    spec = g + (r"p{0.33\linewidth}" if n > 2 else r"p{0.3\linewidth}") + (g + "X") * (n - 1)
    lignes = ["\\begin{table}[H]\n\\centering\\small",
              f"\\begin{{tabularx}}{{\\linewidth}}{{{spec}}}", "\\toprule",
              "\\rowcolor{violet}" + " & ".join(r"\textcolor{white}{\textbf{" + inline(c) + "}}" for c in rangs[0]) + r" \\",
              "\\midrule"]
    lignes += [" & ".join(inline(c) for c in r) + r" \\" for r in rangs[1:]]
    lignes += ["\\bottomrule", "\\end{tabularx}", "\\end{table}\n"]
    return "\n".join(lignes)


# ── Corps ──
out, lignes, i = [], corps.splitlines(), 0
liste = None  # "itemize" / "enumerate" en cours
dans_refs = False


def fermer_liste():
    global liste
    if liste:
        out.append(f"\\end{{{liste}}}\n")
        liste = None


while i < len(lignes):
    ligne = lignes[i]
    est_puce = ligne.startswith("- ")
    est_num = re.match(r"^\d+\. ", ligne)
    if liste and not (est_puce or est_num):
        fermer_liste()

    if ligne.startswith("# "):
        titre = ligne[2:].strip()
        dans_refs = titre == "Références"
        if titre == "Table des matières":
            out.append("\\tableofcontents\n\\listoffigures\n")
        elif titre in SANS_NUMERO:
            if titre == "Annexes":
                out.append("\\setcounter{figure}{0}\\renewcommand{\\thefigure}{A.\\arabic{figure}}\n")
            out.append(f"\\chapter*{{{titre}}}\n\\addcontentsline{{toc}}{{chapter}}{{{titre}}}\n"
                       f"\\markboth{{{titre}}}{{{titre}}}\n")
            if titre == "Introduction générale":
                out.insert(len(out) - 1, "\\mainmatter\n")
        else:
            nom = re.sub(r"^Chapitre \d+ : ", "", titre)
            out.append("\\chapter{" + inline(nom) + "}\n")
    elif ligne.startswith("## "):
        titre = re.sub(r"^\d+\.\d+ ", "", ligne[3:].strip())
        if titre.startswith("Annexe "):
            out.append(f"\\section*{{{inline(titre)}}}\n\\addcontentsline{{toc}}{{section}}{{{inline(titre)}}}\n")
        elif titre in ("Principales conclusions", "Travaux futurs"):
            out.append(f"\\section*{{{inline(titre)}}}\n")
        else:
            out.append(f"\\section{{{inline(titre)}}}\n")
    elif ligne.startswith("### "):
        out.append(f"\\subsection*{{{inline(ligne[4:].strip())}}}\n")
    elif ligne.strip() == "[[TOC]]":
        pass
    elif ligne.strip() == "[[CAPTURES]]":
        for chemin, legende, larg in CAPTURES:
            out.append(figure(ICI / chemin, legende, larg))
    elif m := re.match(r"!\[(.*)\]\((.*)\)", ligne):
        larg = 0.6 if "m3_" in m.group(2) else (1.0 if "w1_" in m.group(2) else 0.92)
        out.append(figure((ICI / m.group(2)).resolve(), m.group(1), larg))
    elif ligne.startswith("```"):
        bloc, i = [], i + 1
        while not lignes[i].startswith("```"):
            bloc.append(lignes[i]); i += 1
        code = "\n".join(bloc)
        langage = "SQL" if code.lstrip().startswith("SELECT") else ("Python" if ("import" in code or "def " in code or "=" in code) and "cd pfm-ai" not in code else "bash")
        out.append(f"\\begin{{lstlisting}}[language={langage}]\n{code}\n\\end{{lstlisting}}\n")
    elif ligne.startswith("|"):
        rangs = []
        while i < len(lignes) and lignes[i].startswith("|"):
            if not re.match(r"^\|[\s\-|:]+\|$", lignes[i]):
                rangs.append([c.strip() for c in lignes[i].strip("|").split("|")])
            i += 1
        i -= 1
        out.append(tableau(rangs))
    elif est_puce or est_num:
        voulu = "itemize" if est_puce else "enumerate"
        if liste != voulu:
            fermer_liste()
            out.append(f"\\begin{{{voulu}}}")
            liste = voulu
        out.append("  \\item " + inline(ligne[2:] if est_puce else ligne[est_num.end():]))
    elif ligne.strip():
        # Références : retrait suspendu
        if dans_refs:
            out.append("\\noindent\\hangindent=1.2em " + inline(ligne) + "\n")
        else:
            out.append(inline(ligne) + "\n")
    i += 1
fermer_liste()

corps_tex = "\n".join(out)
# Résumé et Abstract avant la table des matières : pages en chiffres romains
corps_tex = corps_tex.replace("\\chapter*{Abstract}", "\\begin{otherlanguage}{english}\n\\chapter*{Abstract}", 1)
corps_tex = corps_tex.replace("\\tableofcontents", "\\end{otherlanguage}\n\\tableofcontents", 1)

shutil.copy(Path.home() / "Downloads" / "DS-Rapport-stage-pro-Francais (2).pdf", DOSSIER / "page_de_garde.pdf") \
    if not (DOSSIER / "page_de_garde.pdf").exists() else None

preambule = r"""\documentclass[12pt,a4paper,openany]{book}
% Rapport de stage : PFM Attijari. Généré par docs/rapport/generer_latex.py
% Compiler deux fois avec pdflatex (sommaire et listes).

\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\usepackage[english,french]{babel}
\usepackage{lmodern}
\usepackage[scaled=0.92]{helvet}
\usepackage{microtype}
\usepackage[a4paper,top=2.5cm,bottom=2.5cm,left=2.5cm,right=2.3cm,headheight=15pt]{geometry}
\usepackage{graphicx}
\usepackage{float}
\usepackage{caption}
\usepackage{tabularx,booktabs}
\usepackage[table]{xcolor}
\usepackage{listings}
\usepackage{tikz}
\usepackage{fancyhdr}
\usepackage{titlesec}
\usepackage{newunicodechar}
\usepackage[hyphens]{url}
\usepackage[hidelinks]{hyperref}
\usepackage{setspace}
\setstretch{1.2}
\raggedbottom

% Couleurs de la page de garde EPI Digital School
\definecolor{violet}{RGB}{116,74,151}
\definecolor{fondcode}{RGB}{245,243,248}

\newunicodechar{×}{\ensuremath{\times}}
\newunicodechar{−}{\ensuremath{-}}
\newunicodechar{→}{\ensuremath{\rightarrow}}
\newunicodechar{≥}{\ensuremath{\geq}}
\newunicodechar{’}{'}

% Titres
\titleformat{\chapter}[display]
  {\sffamily\bfseries\color{violet}}{\Large\chaptertitlename\ \thechapter}{8pt}{\Huge}
\titleformat{name=\chapter,numberless}[block]{\sffamily\bfseries\color{violet}}{}{0pt}{\Huge}
\titlespacing*{\chapter}{0pt}{0pt}{28pt}
\titleformat{\section}{\sffamily\bfseries\Large\color{violet}}{\thesection}{0.8em}{}
\titleformat{\subsection}{\sffamily\bfseries\large}{\thesubsection}{0.8em}{}
\setcounter{tocdepth}{1}

\captionsetup{font=small,labelfont={bf,color=violet},labelsep=colon}
\renewcommand{\arraystretch}{1.25}

% En-têtes et pieds de page
\pagestyle{fancy}
\fancyhf{}
\fancyhead[L]{\small\sffamily\color{violet}PFM Attijari}
\fancyhead[R]{\small\sffamily\nouppercase{\leftmark}}
\fancyfoot[C]{\thepage}
\renewcommand{\headrulewidth}{0.4pt}
\fancypagestyle{plain}{\fancyhf{}\fancyfoot[C]{\thepage}\renewcommand{\headrulewidth}{0pt}}

% Code
\lstset{
  basicstyle=\ttfamily\small, backgroundcolor=\color{fondcode},
  keywordstyle=\color{violet}\bfseries, commentstyle=\color{gray}\itshape,
  stringstyle=\color{teal}, frame=single, rulecolor=\color{violet!40},
  breaklines=true, columns=fullflexible, keepspaces=true, showstringspaces=false,
  xleftmargin=4pt, xrightmargin=4pt, aboveskip=10pt, belowskip=10pt,
  literate={é}{{\'e}}1 {è}{{\`e}}1 {à}{{\`a}}1 {ê}{{\^e}}1 {ô}{{\^o}}1 {ç}{{\c{c}}}1
           {É}{{\'E}}1 {î}{{\^i}}1 {û}{{\^u}}1 {ù}{{\`u}}1 {â}{{\^a}}1
}

\begin{document}
\frontmatter

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
% Page de garde : le modèle EPI Digital School sert de fond,
% les champs sont écrits par-dessus aux bons emplacements.
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\begin{titlepage}
\thispagestyle{empty}
\begin{tikzpicture}[remember picture,overlay,x=1cm,y=-1cm,shift={(current page.north west)}]
  \node[anchor=north west,inner sep=0] at (0,0)
    {\includegraphics[width=\paperwidth,height=\paperheight]{page_de_garde.pdf}};
  % Année universitaire (on remplace l'année imprimée sur le modèle)
  \fill[violet] (13.25,1.12) rectangle (15.85,1.88);
  \node[font=\sffamily\fontsize{15}{17}\selectfont,text=white] at (14.55,1.5) {<<ANNEE>>};
  % Titre du rapport (on remplace « Rapport de stage professionnel »)
  \fill[white] (7.35,9.9) rectangle (20.2,13.55);
  \node[align=center,font=\sffamily\bfseries,text=violet] at (13.6,11.55)
    {\fontsize{46}{50}\selectfont R\fontsize{36}{50}\selectfont APPORT \fontsize{46}{50}\selectfont P\fontsize{36}{50}\selectfont ROJET\\[12pt]
     \fontsize{46}{50}\selectfont D'I\fontsize{36}{50}\selectfont NTÉGRATION};
  % Spécialité (on masque les pointillés)
  \fill[white] (6.15,16.62) rectangle (14.3,17.35);
  \node[anchor=west,font=\sffamily\bfseries\Large] at (6.2,16.98) {<<SPECIALITE>>};
  % Intitulé (on masque les pointillés du cadre)
  \fill[white] (2.0,20.5) rectangle (19.0,23.6);
  \node[align=center,text width=16cm,font=\sffamily] at (10.5,22.05)
    {{\color{violet}\bfseries\fontsize{26}{30}\selectfont <<TITRE>>}\\[6pt]
     {\large\hyphenpenalty=10000 <<SOUS_TITRE>>}};
  % Lieu du stage, réalisé par, encadré par
  \node[align=center,font=\sffamily\large] at (3.98,26.35) {<<LIEU>>};
  \node[align=center,font=\sffamily\large] at (10.56,26.6) {<<AUTEUR1>>\\<<AUTEUR2>>};
  \node[align=center,font=\sffamily\large] at (17.1,26.35) {<<ENCADRANT>>};
\end{tikzpicture}%
\end{titlepage}

"""
a1, a2 = meta["auteur"].split(" et ")
for cle, val in {"ANNEE": meta["annee"].split()[-1], "SPECIALITE": meta["specialite"], "TITRE": meta["titre"], "SOUS_TITRE": meta["sous_titre"],
                 "LIEU": meta["lieu"], "AUTEUR1": a1, "AUTEUR2": a2, "ENCADRANT": meta["encadrant"]}.items():
    preambule = preambule.replace(f"<<{cle}>>", echapper(val))
# Sous-titre sur deux lignes, sans coupure de mot
preambule = preambule.replace(" enrichie par", r"\\ enrichie par", 1)

(DOSSIER / "main.tex").write_text(preambule + corps_tex + "\n\\end{document}\n", encoding="utf-8")
print("écrit :", DOSSIER / "main.tex")
