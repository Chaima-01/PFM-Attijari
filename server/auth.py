"""Authentification des clients : mots de passe hachés et jetons de session signés.

Uniquement la bibliothèque standard (pas de dépendance en plus pour Vercel) :
  • mot de passe : PBKDF2-SHA256 avec sel aléatoire, format « pbkdf2_sha256$itérations$sel$empreinte » ;
  • jeton : « données.signature » en base64url, signé en HMAC-SHA256, valable JETON_DUREE secondes.

La clé de signature vient de AUTH_SECRET si elle est définie, sinon elle est dérivée de
DATABASE_URL (déjà secrète et présente sur le serveur) : rien à configurer en plus.
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time

ITERATIONS = 120_000
JETON_DUREE = 7 * 24 * 3600  # 7 jours


def hacher_mot_de_passe(mot_de_passe: str, iterations: int = ITERATIONS) -> str:
    sel = secrets.token_hex(16)
    empreinte = hashlib.pbkdf2_hmac("sha256", mot_de_passe.encode(), sel.encode(), iterations).hex()
    return f"pbkdf2_sha256${iterations}${sel}${empreinte}"


def verifier_mot_de_passe(mot_de_passe: str, stocke: str | None) -> bool:
    try:
        _, iterations, sel, empreinte = (stocke or "").split("$")
        calcul = hashlib.pbkdf2_hmac("sha256", mot_de_passe.encode(), sel.encode(), int(iterations)).hex()
    except ValueError:
        return False
    return hmac.compare_digest(calcul, empreinte)


def _cle() -> bytes:
    secret = os.environ.get("AUTH_SECRET") or ("pfm-auth:" + os.environ.get("DATABASE_URL", ""))
    return hashlib.sha256(secret.encode()).digest()


def _b64(octets: bytes) -> str:
    return base64.urlsafe_b64encode(octets).rstrip(b"=").decode()


def _deb64(texte: str) -> bytes:
    return base64.urlsafe_b64decode(texte + "=" * (-len(texte) % 4))


def creer_jeton(client_id: str) -> str:
    donnees = _b64(json.dumps({"sub": client_id, "exp": int(time.time()) + JETON_DUREE}).encode())
    signature = _b64(hmac.new(_cle(), donnees.encode(), hashlib.sha256).digest())
    return f"{donnees}.{signature}"


def lire_jeton(jeton: str) -> str | None:
    """Renvoie l'identifiant du client si le jeton est valide et non expiré, sinon None."""
    try:
        donnees, signature = jeton.split(".")
        attendu = _b64(hmac.new(_cle(), donnees.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(attendu, signature):
            return None
        contenu = json.loads(_deb64(donnees))
    except (ValueError, json.JSONDecodeError):
        return None
    return contenu["sub"] if contenu.get("exp", 0) > time.time() else None
