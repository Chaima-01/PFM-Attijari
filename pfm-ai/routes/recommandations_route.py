from fastapi import APIRouter
from pydantic import BaseModel
import json
import os
from groq import Groq

router = APIRouter()

class RecommandationRequest(BaseModel):
    totalDepenses:  float
    totalRevenus:   float
    parCategorie:   dict  = {}
    budgets:        list  = []
    objectifs:      list  = []
    score:          int   = 0

def rule_based_recommandations(req) -> list:
    reco = []
    taux = (req.totalDepenses / req.totalRevenus * 100) if req.totalRevenus > 0 else 0
    top_cat = max(req.parCategorie.items(), key=lambda x: x[1]) if req.parCategorie else None

    if taux > 80:
        reco.append({
            "titre": "Réduisez vos dépenses",
            "description": f"Taux de dépense : {taux:.0f}%. Objectif : rester sous 70%.",
            "impact": "élevé",
            "icone": "trending-down-outline"
        })
    if top_cat:
        reco.append({
            "titre": f"Optimisez {top_cat[0]}",
            "description": f"{top_cat[1]:.3f} TND dépensés. Réduire de 15% = {top_cat[1]*0.15:.3f} TND économisés.",
            "impact": "moyen",
            "icone": "wallet-outline"
        })
    if not req.objectifs:
        reco.append({
            "titre": "Créez un objectif d'épargne",
            "description": "Un objectif vous aide à épargner plus efficacement.",
            "impact": "moyen",
            "icone": "flag-outline"
        })
    epargne = req.totalRevenus - req.totalDepenses
    if epargne > 0:
        reco.append({
            "titre": "Investissez votre épargne",
            "description": f"{epargne:.3f} TND disponibles. Placez-les dans un compte épargne Attijari.",
            "impact": "élevé",
            "icone": "bulb-outline"
        })
    return reco

@router.post("/recommandations")
async def get_recommandations(req: RecommandationRequest):
    taux = (req.totalDepenses / req.totalRevenus * 100) if req.totalRevenus > 0 else 0

    api_key = os.getenv("GROQ_API_KEY")
    if api_key:
        try:
            client = Groq(api_key=api_key)
            prompt = f"""Tu es un conseiller financier expert de Attijari Bank Tunisie.
Données client (mois en cours) :
- Dépenses totales : {req.totalDepenses:.3f} TND
- Revenus totaux   : {req.totalRevenus:.3f} TND
- Solde net        : {req.totalRevenus - req.totalDepenses:.3f} TND
- Taux de dépense  : {taux:.0f}%
- Score financier  : {req.score}/100
- Répartition      : {json.dumps(req.parCategorie, ensure_ascii=False)}
- Objectifs actifs : {len(req.objectifs)}

Génère exactement 4 recommandations financières personnalisées et pratiques en français.
Réponds UNIQUEMENT avec ce JSON valide, sans markdown ni texte avant/après :
{{"recommandations": [{{"titre": "titre court", "description": "conseil pratique en 1-2 phrases", "impact": "élevé", "icone": "bulb-outline"}}]}}"""

            completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=800,
            )
            text = completion.choices[0].message.content
            # Nettoie le JSON
            text = text.strip()
            if "```" in text:
                text = text.split("```")[1]
                if text.startswith("json"):
                    text = text[4:]
            result = json.loads(text.strip())
            if "recommandations" in result:
                return result
        except Exception as e:
            print(f"Erreur Groq: {e}")

    return {"recommandations": rule_based_recommandations(req)}