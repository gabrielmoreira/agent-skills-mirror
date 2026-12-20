FROM python:3.12-slim AS base
WORKDIR /app
RUN groupadd -r app && useradd -r -g app app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
USER app
EXPOSE 8080
CMD ["uvicorn", "ref_api.main:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "2"]
