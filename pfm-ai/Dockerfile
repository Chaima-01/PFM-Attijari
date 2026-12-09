FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONIOENCODING=utf-8

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Le modèle n'est pas copié (voir .dockerignore) : on l'entraîne pendant le build
# avec la même version de scikit-learn que celle utilisée à l'exécution.
RUN python -c "from app.services.categorisation import train_model; train_model()"

EXPOSE 9000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "9000"]
