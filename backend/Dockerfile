FROM node:20-bookworm

RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-venv \
    python-is-python3 \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

RUN pip3 install --break-system-packages \
    pandas \
    numpy \
    scikit-learn \
    joblib \
    matplotlib

EXPOSE 5001

CMD ["npm", "start"]
