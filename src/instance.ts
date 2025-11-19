
import type express from "express";

import type { Server as HttpServer } from "node:http";
import type { Server as HttpsServer } from "node:https";
import path from "node:path";
import type { IRealm } from "./models/realm.ts";
import { Realm } from "./models/realm.ts";
import { CheckBrokenConnections } from "./services/checkBrokenConnections/index.ts";
import type { IMessagesExpire } from "./services/messagesExpire/index.ts";
import { MessagesExpire } from "./services/messagesExpire/index.ts";
import type { IWebSocketServer } from "./services/webSocketServer/index.ts";
import { WebSocketServer } from "./services/webSocketServer/index.ts";
import { MessageHandler } from "./messageHandler/index.ts";
import * as mediasoup from 'mediasoup';
import { Api } from "./api/index.ts";
import type { IClient } from "./models/client.ts";
import type { IMessage } from "./models/message.ts";
import type { IConfig } from "./config/index.ts";
import { Server as SocketIOServer } from 'socket.io'
import { ERROR_NOT_CURRENTLY_IN_ROOM, ERROR_NOT_IN_A_ROOM, ERROR_ROOM_DOES_NOT_EXIST, LOG_CONNECT_TRANSPORT, LOG_CONSUMING, LOG_CREATE_WEBRTC_TRANSPORT, LOG_CREATED_ROOM, LOG_DISCONNECT, LOG_EXIT_ROOM, LOG_GET_PRODUCERS, LOG_GET_ROUTER_RTP_CAPABILITIES, LOG_MEDIASOUP_WORKER_DIED, LOG_PRODUCE, LOG_PRODUCER_CLOSE, LOG_USER_JOINED, PROCESS_EXIT_DELAY, RESPONSE_ALREADY_EXISTS, RESPONSE_SUCCESS, RESPONSE_SUCCESSFULLY_EXITED_ROOM, SOCKET_EVENT_CONNECT_TRANSPORT, SOCKET_EVENT_CONNECTION, SOCKET_EVENT_CONSUME, SOCKET_EVENT_CREATE_ROOM, SOCKET_EVENT_CREATE_WEBRTC_TRANSPORT, SOCKET_EVENT_DISCONNECT, SOCKET_EVENT_EXIT_ROOM, SOCKET_EVENT_GET_MY_ROOM_INFO, SOCKET_EVENT_GET_PRODUCERS, SOCKET_EVENT_GET_ROOM_LIST, SOCKET_EVENT_GET_ROUTER_RTP_CAPABILITIES, SOCKET_EVENT_JOIN, SOCKET_EVENT_NEW_PRODUCERS, SOCKET_EVENT_PRODUCE, SOCKET_EVENT_PRODUCER_CLOSED, SOCKET_EVENT_RESUME } from "./services/videoChatRooms/core.constants.ts";
// import Peer from "peerjs";
import Room from "./services/videoChatRooms/Room.ts";
import { Worker } from "mediasoup/types";
import config from './services/videoChatRooms/config.ts'
import Peer from "./services/videoChatRooms/Peer.ts";

export interface PeerServerEvents {
	on(event: "connection", listener: (client: IClient) => void): this;
	on(
		event: "message",
		listener: (client: IClient, message: IMessage) => void,
	): this;
	// eslint-disable-next-line @typescript-eslint/unified-signatures
	on(event: "disconnect", listener: (client: IClient) => void): this;
	on(event: "error", listener: (client: Error) => void): this;
}

export const createInstance = ({
	app,
	server,
	options,
}: {
	app: express.Application;
	server: HttpServer | HttpsServer;
	options: IConfig;
}): void => {
	const instanceConfig = options;
	
	const realm: IRealm = new Realm();
	console.log('INSTANTIATING A SERVER');
	// var apn = require("@parse/node-apn");
	// var apnOptions = {
	// 	cert: "src/certs/cert.pem",
	// 	key: "src/certs/key.pem",
	// 	production: false,
	// };
	// var apnProvider = new apn.Provider(apnOptions);

	// const messageHandler = new MessageHandler(realm, apnProvider);
	const io = new SocketIOServer(server, {
        cors: options.corsOptions // Assuming IConfig has a property corsOptions of type ServerOptions['cors']
    });
	const api = Api({ config: instanceConfig, realm, corsOptions: options.corsOptions });
	// const messagesExpire: IMessagesExpire = new MessagesExpire({
	// 	realm,
	// 	config: instanceConfig,
	// 	messageHandler,
	// });
	const checkBrokenConnections = new CheckBrokenConnections({
		realm,
		config: instanceConfig,
		onClose: (client) => {
			app.emit("disconnect", client);
		},
	});

	//use mountpath for WS server
	// const customConfig = {
	// 	...config: instanceConfig,
	// 	path: path.posix.join(app.path(), options.path, "/"),
	// };

	app.use(options.path, api);
	let workers: Worker[] = []
	let nextMediasoupWorkerIdx = 0

	/**
	 * roomList
	 * {
	 *  room_id: Room {
	 *      id:
	 *      router:
	 *      peers: {
	 *          id:,
	 *          name:,
	 *          master: [boolean],
	 *          transports: [Map],
	 *          producers: [Map],
	 *          consumers: [Map],
	 *          rtpCapabilities:
	 *      }
	 *  }
	 * }
	 */
	let roomList = new Map<string, Room>()

	;(async () => {
	await createWorkers()
	})()


	async function createWorkers(): Promise<void> {
		// const { numWorkers } = config
		const numWorkers = 2;
		for (let i = 0; i < numWorkers; i++) {
		  const worker = await mediasoup.createWorker({
			logLevel: config.mediasoup.worker.logLevel as any,
			logTags: config.mediasoup.worker.logTags as any,
			rtcMinPort: config.mediasoup.worker.rtcMinPort,
			rtcMaxPort: config.mediasoup.worker.rtcMaxPort
		  })
	  
		  worker.on('died', () => {
			console.error(LOG_MEDIASOUP_WORKER_DIED, worker.pid)
			setTimeout(() => process.exit(1), PROCESS_EXIT_DELAY)
		  })
		  workers.push(worker)
	  
		  // log worker resource usage
		  /*setInterval(async () => {
				  const usage = await worker.getResourceUsage();
	  
				  console.info('mediasoup Worker resource usage [pid:%d]: %o', worker.pid, usage);
			  }, 120000);*/
		}
	}


io.on(SOCKET_EVENT_CONNECTION, (socket: any) => {
	console.log('new connection');
	/* This server receives a message from the client asking the server to create a room
	The server checks for if a room exists, otherwise it creates one with the room_id provided
	by the client */
	socket.on(SOCKET_EVENT_CREATE_ROOM, async ({ room_id }: { room_id: string }, callback: (result: string) => void) => {
		console.log('hit create room socket listener');
		if (roomList.has(room_id)) {
			callback(RESPONSE_ALREADY_EXISTS)
	  	} else {
			console.log(LOG_CREATED_ROOM, { room_id: room_id })
			const worker = await getMediasoupWorker()
			roomList.set(room_id, new Room(room_id, worker, io))
			callback(room_id)
	  }
	})
	/* A client sends a join event 
	We add that peer to the room_id they specified */
	socket.on(SOCKET_EVENT_JOIN, ({ room_id, name }: { room_id: string; name: string }, cb: (result: any) => void) => {
	  console.log('SOCKET EVENT JOIN CALLEd');
		console.log(LOG_USER_JOINED, {
		room_id: room_id,
		name: name
	  })
  
	  if (!roomList.has(room_id)) {
		return cb({
		  error: ERROR_ROOM_DOES_NOT_EXIST
		})
	  }
  
	  roomList.get(room_id)!.addPeer(new Peer(socket.id, name))
	  socket.room_id = room_id
  
	  cb(roomList.get(room_id)!.toJson())
	})
  
	socket.on(SOCKET_EVENT_GET_PRODUCERS, () => {
	  if (!roomList.has(socket.room_id)) return
	  console.log(LOG_GET_PRODUCERS, { name: `${roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}` })
  
	  // send all the current producer to newly joined member
	  const producerList = roomList.get(socket.room_id)!.getProducerListForPeer()
  
	  socket.emit(SOCKET_EVENT_NEW_PRODUCERS, producerList)
	})
	
	/* A client asks for the Realtime Transport Protocol 
	capabilities */
	socket.on(SOCKET_EVENT_GET_ROUTER_RTP_CAPABILITIES, (_: any, callback: (result: any) => void) => {
		console.log('hit socket get routerRTPCapabilities');
		console.log(LOG_GET_ROUTER_RTP_CAPABILITIES, {
		
		name: `${roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`
	  })
  
	  try {
		//console.log('RTP CAPS', roomList.get(socket.room_id)!.getRtpCapabilities());
		callback(roomList.get(socket.room_id)!.getRtpCapabilities())
	  } catch (e: any) {
		callback({
		  error: e.message
		})
	  }
	})
	
	/* A client asks to create a transport. A transport can be thought of as 
	The object where the streams will be sent */
	socket.on(SOCKET_EVENT_CREATE_WEBRTC_TRANSPORT, async (_: any, callback: (result: any) => void) => {
	  console.log(LOG_CREATE_WEBRTC_TRANSPORT, {
		name: `${roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`
	  })
  
	  try {
		const { params } = await roomList.get(socket.room_id)!.createWebRtcTransport(socket.id)
  
		callback(params)
	  } catch (err: any) {
		console.error(err)
		callback({
		  error: err.message
		})
	  }
	})

	// client requests a list of rooms
	socket.on(SOCKET_EVENT_GET_ROOM_LIST, (_: any, callback: (result: string[]) => void) => {
		console.log('Received request for room list.');

		// Convert the Map keys (room IDs) into an array of strings
		const roomIds = Array.from(roomList.keys());

		// Send the array of room IDs back to the client
		callback(roomIds);
	});
	
	/* A client requests to actually connect that transport */
	socket.on(
	  SOCKET_EVENT_CONNECT_TRANSPORT,
	  async (
		{ transport_id, dtlsParameters }: { transport_id: string; dtlsParameters: any },
		callback: (result: string) => void
	  ) => {
		console.log(LOG_CONNECT_TRANSPORT, { name: `${roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}` })
  
		if (!roomList.has(socket.room_id)) return
		await roomList.get(socket.room_id)!.connectPeerTransport(socket.id, transport_id, dtlsParameters)
  
		callback(RESPONSE_SUCCESS)
	  }
	)
	
	/* A produce event is the event that makes the media begin to flow */
	socket.on(
	  SOCKET_EVENT_PRODUCE,
	  async (
		{ kind, rtpParameters, producerTransportId }: { kind: string; rtpParameters: any; producerTransportId: string },
		callback: (result: any) => void
	  ) => {
		console.log("EVENT PRODUCE CALED");
		if (!roomList.has(socket.room_id)) {
		  return callback({ error: ERROR_NOT_IN_A_ROOM })
		}
  
		const producer_id = await roomList
		  .get(socket.room_id)!
		  .produce(socket.id, producerTransportId, rtpParameters, kind)
  
		console.log(LOG_PRODUCE, {
		  type: `${kind}`,
		  name: `${roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`,
		  id: `${producer_id}`
		})
  
		callback({
		  producer_id
		})
	  }
	)
	
	/* A client asks to consume the producer of other clients 
	This means that a client asks for the available streams (producers) it can receive*/
	socket.on(
	  SOCKET_EVENT_CONSUME,
	  async (
		{
		  consumerTransportId,
		  producerId,
		  rtpCapabilities
		}: { consumerTransportId: string; producerId: string; rtpCapabilities: any },
		callback: (result: any) => void
	  ) => {
		//TODO null handling
		const params = await roomList
		  .get(socket.room_id)!
		  .consume(socket.id, consumerTransportId, producerId, rtpCapabilities)
  
		console.log(LOG_CONSUMING, {
		  name: `${roomList.get(socket.room_id) && roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`,
		  producer_id: `${producerId}`,
		  consumer_id: `${params.id}`
		})
  
		callback(params)
	  }
	)
  
	socket.on(SOCKET_EVENT_RESUME, async (data: any, callback: () => void) => {
	  // Note: consumer is not defined in the original code, this might be a bug
	  // await consumer.resume()
	  callback()
	})
  
	socket.on(SOCKET_EVENT_GET_MY_ROOM_INFO, (_: any, cb: (result: any) => void) => {
	  cb(roomList.get(socket.room_id)!.toJson())
	})
  
	socket.on(SOCKET_EVENT_DISCONNECT, () => {
	  console.log(LOG_DISCONNECT, {
		name: `${roomList.get(socket.room_id) && roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`
	  })
  
	  if (!socket.room_id) return
	  roomList.get(socket.room_id)!.removePeer(socket.id)
	})
  
	socket.on(SOCKET_EVENT_PRODUCER_CLOSED, ({ producer_id }: { producer_id: string }) => {
	  console.log(LOG_PRODUCER_CLOSE, {
		name: `${roomList.get(socket.room_id) && roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`
	  })
  
	  roomList.get(socket.room_id)!.closeProducer(socket.id, producer_id)
	})
  
	socket.on(SOCKET_EVENT_EXIT_ROOM, async (_: any, callback: (result: any) => void) => {
	  console.log(LOG_EXIT_ROOM, {
		name: `${roomList.get(socket.room_id) && roomList.get(socket.room_id)!.getPeers().get(socket.id)?.name}`
	  })
  
	  if (!roomList.has(socket.room_id)) {
		callback({
		  error: ERROR_NOT_CURRENTLY_IN_ROOM
		})
		return
	  }
	  // close transports
	  await roomList.get(socket.room_id)!.removePeer(socket.id)
	  if (roomList.get(socket.room_id)!.getPeers().size === 0) {
		roomList.delete(socket.room_id)
	  }
  
	  socket.room_id = null
  
	  callback(RESPONSE_SUCCESSFULLY_EXITED_ROOM)
	})
  })

  /**
	 * Get next mediasoup Worker.
	 */
	function getMediasoupWorker(): Worker | undefined {
		const worker = workers[nextMediasoupWorkerIdx]
		//if (++nextMediasoupWorkerIdx === workers.length) nextMediasoupWorkerIdx = 0
		return worker;
  }
  
	// const wss: IWebSocketServer = new WebSocketServer({
	// 	server,
	// 	realm,
	// 	config: customConfig,
	// });

	

	// wss.on("connection", (client: IClient) => {
	// 	const messageQueue = realm.getMessageQueueById(client.getId());

	// 	if (messageQueue) {
	// 		let message: IMessage | undefined;

	// 		// while ((message = messageQueue.readMessage())) {
	// 		// 	messageHandler.handle(client, message);
	// 		// }
	// 		realm.clearMessageQueue(client.getId());
	// 	}

	// 	app.emit("connection", client);
	// });

	

	// wss.on("message", (client: IClient, message: IMessage) => {
	// 	app.emit("message", client, message);
	// 	//console.log("socket message", message);
	// 	messageHandler.handle(client, message);
	// });

	// wss.on("close", (client: IClient) => {
	// 	app.emit("disconnect", client);
	// });

	// wss.on("error", (error: Error) => {
	// 	app.emit("error", error);
	// });

	// messagesExpire.startMessagesExpiration();
	checkBrokenConnections.start();
};
