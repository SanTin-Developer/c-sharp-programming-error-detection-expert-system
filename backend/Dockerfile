FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DOTNET_ROOT=/usr/share/dotnet \
    PATH="/usr/share/dotnet:${PATH}"

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl libicu-dev \
    && rm -rf /var/lib/apt/lists/*

# The C# analyzer targets .NET 10, so the image needs the .NET 10 SDK (it includes Roslyn).
RUN curl -fsSL https://dot.net/v1/dotnet-install.sh -o /tmp/dotnet-install.sh \
    && bash /tmp/dotnet-install.sh --channel 10.0 --install-dir /usr/share/dotnet \
    && rm /tmp/dotnet-install.sh \
    && dotnet --version

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Build the analyzer once while building the image, so the first request is fast on Render.
RUN python -c "from pedes import extractor; extractor.build()"

ENV PORT=10000
EXPOSE 10000

CMD ["sh", "-c", "gunicorn app:app --bind 0.0.0.0:${PORT} --workers 1 --threads 8 --timeout 60"]
