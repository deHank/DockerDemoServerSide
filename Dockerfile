FROM node:22 as build-stage
WORKDIR /usr/src/

RUN \
	set -x \
	&& apt-get update \
	&& apt-get install -y python3 python3-pip && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm install
RUN npm install mediasoup@3
COPY . .
RUN npm run build
COPY . .

CMD ["npm", "start"]