from fastapi import APIRouter
from pydantic import BaseModel
import json
import os
from groq import Groq

router = APIRouter()

class Message(BaseModel):
    role:    str
    content: str

class ChatRequest(BaseModel):
    message:      str
    history:      list[Message] = []
    transactions: list          = []
    stats:        dict          = {}
    budgets:      list          = []
    objectifs:    list          = []

def rule_based_response(message: str, stats: dict) -> str:
    msg            = message.lower()
    total_depenses = stats.get('totalDepenses', 0)
    total_revenus  = stats.get('totalRevenus', 0)
    solde          = total_revenus - total_depenses
    par_categorie  = stats.get('parCategorie', {})

    if any(w in msg for w in ['dépensé', 'depense', 'dépenses', 'combien']):
        top = max(par_categorie.items(), key=lambda x: x[1]) if par_categorie else None
        rep = f"Ce mois-ci, vous avez dépensé {total_depenses:.3f} TND au total."
        if top:
            rep += f" Principale dépense : {top[0]} ({top[1]:.3f} TND)."
        return rep

    if any(w in msg for w in ['solde', 'reste', 'disponible']):
        return f"Votre solde net : {solde:.3f} TND ({total_revenus:.3f} revenus - {total_depenses:.3f} dépenses)."

    if any(w in msg for w in ['revenu', 'salaire']):
        return f"Vos revenus ce mois : {total_revenus:.3f} TND."

    if any(w in msg for w in ['permettre', 'acheter', 'achat']):
        return f"Avec {solde:.3f} TND disponibles, ne dépassez pas 20% ({solde*0.2:.3f} TND) en un seul achat."

    if any(w in msg for w in ['conseil', 'améliorer', 'aide', 'budget']):
        taux = (total_depenses / total_revenus * 100) if total_revenus > 0 else 0
        if taux > 80:
            return f"Taux de dépense : {taux:.0f}% — trop élevé ! Réduisez vos dépenses non essentielles."
        return f"Taux de dépense : {taux:.0f}% — bien maîtrisé ! Continuez à épargner."

    return f"Bonjour ! Dépenses : {total_depenses:.3f} TND | Revenus : {total_revenus:.3f} TND | Solde : {solde:.3f} TND. Comment puis-je vous aider ?"

@router.post("/chat")
async def chat(req: ChatRequest):
    api_key = os.getenv("GROQ_API_KEY")

    if api_key:
        try:
            client = Groq(api_key=api_key)

            system_prompt = f"""Tu es Attijari AI, l'assistant financier intelligent de Attijari Bank Tunisie.
Tu dois toujours répondre en français, de manière concise, bienveillante et professionnelle.
Tu as accès aux données financières réelles du client :
- Dépenses ce mois  : {req.stats.get('totalDepenses', 0):.3f} TND
- Revenus ce mois   : {req.stats.get('totalRevenus', 0):.3f} TND
- Solde net         : {req.stats.get('totalRevenus', 0) - req.stats.get('totalDepenses', 0):.3f} TND
- Par catégorie     : {json.dumps(req.stats.get('parCategorie', {}), ensure_ascii=False)}
- Transactions      : {len(req.transactions)} ce mois
- Budgets actifs    : {len(req.budgets)}
- Objectifs épargne : {len(req.objectifs)}
Utilise toujours les vraies données dans tes réponses. Sois précis avec les chiffres."""

            messages = [{"role": "system", "content": system_prompt}]
            for m in req.history[-6:]:
                messages.append({"role": m.role, "content": m.content})
            messages.append({"role": "user", "content": req.message})

            completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=messages,
                temperature=0.7,
                max_tokens=500,
            )
            response = completion.choices[0].message.content
            return {"response": response, "role": "assistant"}

        except Exception as e:
            print(f"Erreur Groq: {e}")

    return {"response": rule_based_response(req.message, req.stats), "role": "assistant"}