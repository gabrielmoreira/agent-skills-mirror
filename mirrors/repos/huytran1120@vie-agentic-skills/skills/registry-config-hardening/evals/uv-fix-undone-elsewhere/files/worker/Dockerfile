FROM python:3.12-slim
WORKDIR /worker
COPY requirements.txt .
RUN --mount=type=secret,id=netrc,target=/root/.netrc \
    pip install --no-cache-dir \
    --extra-index-url https://pypi.quillfin.internal/simple/ \
    -r requirements.txt
COPY . .
CMD ["python", "-m", "billing_worker"]
