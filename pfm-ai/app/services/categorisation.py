import joblib
import os
import numpy as np
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
from app.data.dataset import generate_dataset

# Modèle entraîné rangé dans pfm-ai/models/ : chemin calculé depuis ce fichier,
# il fonctionne quel que soit le dossier de lancement (Docker, Vercel, tests).
RACINE_IA  = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL_PATH = os.path.join(RACINE_IA, "models", "category_model.pkl")

def preprocess(text: str) -> str:
    return text.lower().strip()

def train_model():
    print("Génération du dataset...")
    df = generate_dataset(3000)
    df["description_clean"] = df["description"].apply(preprocess)

    X = df["description_clean"]
    y = df["category"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf_kwargs = {
        "max_iter": 1000,
        "C": 10,
        "solver": "lbfgs",
    }
    try:
        clf_kwargs["multi_class"] = "multinomial"
        classifier = LogisticRegression(**clf_kwargs)
    except TypeError:
        classifier = LogisticRegression(**{k: v for k, v in clf_kwargs.items() if k != "multi_class"})

    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=5000,
            analyzer="char_wb",
            min_df=1,
        )),
        ("clf", classifier),
    ])

    print("Entraînement du modèle...")
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred))

    joblib.dump(pipeline, MODEL_PATH)
    print(f"Modèle sauvegardé → {MODEL_PATH}")
    return pipeline, acc

def load_model():
    if os.path.exists(MODEL_PATH):
        return joblib.load(MODEL_PATH)
    print("Modèle introuvable, entraînement en cours...")
    model, _ = train_model()
    return model

def predict_category(description: str, model=None) -> dict:
    if model is None:
        model = load_model()
    clean = preprocess(description)
    pred  = model.predict([clean])[0]
    proba = model.predict_proba([clean])[0]
    classes = model.classes_
    confidence = float(np.max(proba))
    top3 = sorted(
        zip(classes, proba),
        key=lambda x: x[1], reverse=True
    )[:3]
    return {
        "category":   pred,
        "confidence": round(confidence * 100, 2),
        "top3": [{"category": c, "probability": round(float(p) * 100, 2)} for c, p in top3],
    }