import express, { type Express } from "express";
import http from "node:http";
import https from "node:https";
import { Server as SocketIOServer } from 'socket.io'
import type { IConfig } from "./config/index.ts";
import defaultConfig from "./config/index.ts";
import type { PeerServerEvents } from "./instance.ts";
import { createInstance } from "./instance.ts";
import type { IClient } from "./models/client.ts";
import type { IMessage } from "./models/message.ts";
import config from "./services/videoChatRooms/config.ts";
import { LOG_LISTENING_ON } from "./services/videoChatRooms/core.constants.ts";
export type { MessageType } from "./enums.ts";
export type { IConfig, PeerServerEvents, IClient, IMessage };



function ExpressPeerServer(
	server: https.Server | http.Server,
	options?: Partial<IConfig>,
) {
	const app = express();

	const newOptions: IConfig = {
		...defaultConfig,
		...options,
	};

	if (newOptions.proxied) {
		app.set(
			"trust proxy",
			newOptions.proxied === "false" ? false : !!newOptions.proxied,
		);
	}

	app.on("mount", () => {
		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
		if (!server) {
			throw new Error(
				"Server is not passed to constructor - " + "can't start PeerServer",
			);
		}

		createInstance({ app, server, options: newOptions });
	});

	return app as Express & PeerServerEvents;
}

function PeerServer(
	options: Partial<IConfig> = {},
	callback?: (server: https.Server | http.Server) => void,
) {
	const app = express();

	let newOptions: IConfig = {
		...defaultConfig,
		...options,
	};

	const port = newOptions.port;
	const host = newOptions.host;
	
	let server: https.Server | http.Server;

	const { ssl, ...restOptions } = newOptions;
	if (ssl && Object.keys(ssl).length) {
		server = https.createServer(ssl, app);
		
		server.listen(3016, () => {
		  console.log(LOG_LISTENING_ON + config.listenIp + ':' + '3016')
		})
		newOptions = restOptions;
	} else {
		server = http.createServer(app);
		server.listen(config.listenPort, () => {
		  console.log(LOG_LISTENING_ON + config.listenIp + ':' + config.listenPort)
		})
		
	}

	const peerjs = ExpressPeerServer(server, newOptions);
	app.use(peerjs);

	// server.listen(port, host, () => callback?.(server));

	return peerjs;
}

export { ExpressPeerServer, PeerServer };
