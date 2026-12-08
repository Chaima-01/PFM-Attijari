# Point d'entrée de la fonction Python Vercel : toutes les routes /api/* arrivent ici
# (voir vercel.json). Le code de l'API est dans server/app.py.
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server.app import app  # noqa: E402,F401
