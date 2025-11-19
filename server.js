const express = require("express");
const { ExpressPeerServer } = require("peer");
const app = express();

app.enable("trust proxy");

const PORT = process.env.PORT || 3016;
const server = app(PORT, () => {
	console.log(`App listening on port ${PORT}`);
	console.log("Press Ctrl+C to quit.");
});

const peerServer = ExpressPeerServer(server, {
	path: "/",
	ssl: {key: './sslcerts/key.pem', cert: './sslcerts/cert.pem'}
});

app.use("/", peerServer);

module.exports = app;
